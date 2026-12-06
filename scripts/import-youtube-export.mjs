#!/usr/bin/env node
/**
 * Turns a YouTube Studio "Content" export into data/videos.json for the site.
 *
 *   1. YouTube Studio → Analytics → Advanced mode → Content tab → Export (CSV)
 *   2. Unzip it anywhere (e.g. ./analytics/, which is git-ignored)
 *   3. node scripts/import-youtube-export.mjs ./analytics
 *
 * Only public-safe fields are written. Revenue columns are never read into the
 * output, so the raw export can stay private.
 *
 * No dependencies; Node 18+.
 */
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const input = process.argv[2];
if (!input) {
  console.error("Usage: node scripts/import-youtube-export.mjs <export folder or 'Table data.csv'>");
  process.exit(1);
}
const tablePath = statSync(input).isDirectory() ? join(input, "Table data.csv") : input;
if (!existsSync(tablePath)) {
  console.error(`Couldn't find ${tablePath}`);
  process.exit(1);
}

// Small RFC 4180 CSV parser (handles quotes, commas and newlines in fields).
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((v) => v !== ""));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ""])));
}

const num = (v) => (v === "" || v == null ? null : Number(v));
const toISODate = (s) => {
  const d = new Date(`${s} UTC`);
  return isNaN(d) ? null : d.toISOString().slice(0, 10);
};
const hmsToSec = (s) => (s || "").split(":").reduce((a, n) => a * 60 + Number(n), 0) || null;

const rows = parseCSV(readFileSync(tablePath, "utf8"));
const totalRow = rows.find((r) => r.Content === "Total");

const videos = rows
  // IDs that start with "-" come out of Studio with a leading space.
  .map((r) => ({ ...r, Content: r.Content.trim() }))
  .filter((r) => /^[\w-]{11}$/.test(r.Content) && toISODate(r["Video publish time"]))
  .map((r) => {
    const duration = num(r.Duration);
    return {
      id: r.Content,
      title: r["Video title"],
      published: toISODate(r["Video publish time"]),
      duration,
      // YouTube Shorts can run up to 3 minutes. Close enough for this channel.
      short: duration != null && duration <= 180,
      views: num(r.Views),
    };
  })
  .sort((a, b) => b.published.localeCompare(a.published) || b.views - a.views);

// The export's filename carries its date window: Content_2025-12-06_2026-12-06_<channel>.zip
const windowMatch = basename(input).match(/(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})/);
const latestDate = videos[0]?.published;
const windowEnd = windowMatch?.[2] ?? latestDate;
const windowStart =
  windowMatch?.[1] ??
  (windowEnd && new Date(new Date(windowEnd).getTime() - 365 * 864e5).toISOString().slice(0, 10));

const inWindow = videos.filter((v) => v.published >= windowStart);
const summary = totalRow && {
  window: { start: windowStart, end: windowEnd },
  views: num(totalRow.Views),
  engagedViews: num(totalRow["Engaged views"]),
  watchHours: Math.round(num(totalRow["Watch time (hours)"])),
  subscribersGained: num(totalRow.Subscribers),
  impressions: num(totalRow["Thumbnail impressions"]),
  ctr: num(totalRow["Thumbnail click-through rate (%)"]),
  avgViewDuration: hmsToSec(totalRow["Average view duration"]),
  avgPercentViewed: num(totalRow["Average percentage viewed (%)"]),
  uploads: inWindow.length,
  longUploads: inWindow.filter((v) => !v.short).length,
  shortUploads: inWindow.filter((v) => v.short).length,
  // revenue deliberately omitted
};

const out = {
  source: "YouTube Studio export",
  imported: new Date().toISOString(),
  note: rows.some((r) => /top 500/i.test(r.Content)) ? "Export is capped at the top 500 videos by views." : undefined,
  summary,
  videos,
};
const dest = join(root, "data", "videos.json");
writeFileSync(dest, JSON.stringify(out, null, 1) + "\n");
console.log(`Wrote ${videos.length} videos to data/videos.json`);
if (summary) console.log(summary);
