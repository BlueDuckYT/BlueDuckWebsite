#!/usr/bin/env node
/**
 * Refreshes data/stats.js with the channel's subscriber count and newest
 * uploads. Runs daily in GitHub Actions (.github/workflows/stats.yml); you can
 * also run it locally:  node scripts/fetch-stats.mjs
 *
 * Works with no setup, using the channel handle from `youtube.url` in
 * data/config.js:
 *   - the public channel page gives the channel ID and subscriber count
 *     (YouTube shows it rounded, e.g. "10.9K")
 *   - the public uploads RSS feed gives the latest ~15 videos and their views
 * With a YOUTUBE_API_KEY secret it also gets total channel views and video
 * durations from the official API, which takes over the subscriber count.
 *
 * No dependencies; Node 18+.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = readFileSync(join(root, "data", "config.js"), "utf8");
const channelUrl = config.match(/url:\s*"(https:\/\/www\.youtube\.com\/[^"]+)"/)?.[1];
let channelId = process.env.CHANNEL_ID || config.match(/channelId:\s*"(UC[\w-]{22})"/)?.[1];
const apiKey = process.env.YOUTUBE_API_KEY;

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
  // Skip the EU cookie-consent interstitial.
  Cookie: "CONSENT=YES+1; SOCS=CAI",
};

const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const isoToSec = (d) => {
  const m = d?.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : null;
};
/** "10.9K" → 10900, "1.2M" → 1200000, "987" → 987 */
const parseCount = (s) => {
  const m = s?.replace(/,/g, "").match(/^([\d.]+)\s*([KMB])?$/i);
  if (!m) return null;
  return Math.round(Number(m[1]) * ({ K: 1e3, M: 1e6, B: 1e9 }[m[2]?.toUpperCase()] || 1));
};

/** Channel page → channel ID and (rounded) subscriber count. */
async function scrapeChannelPage(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`channel page ${res.status}`);
  const html = await res.text();
  const id =
    html.match(/"externalId":"(UC[\w-]{22})"/)?.[1] ||
    html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/)?.[1] ||
    html.match(/"channelId":"(UC[\w-]{22})"/)?.[1];
  // YouTube has used several layouts for this; try each.
  const subsText =
    html.match(/"(?:content|simpleText|text)":"([\d.,]+\s*[KMB]?) subscribers"/i)?.[1] ||
    html.match(/"subscriberCountText":\{[^}]*?"simpleText":"([\d.,]+\s*[KMB]?) subscribers"/i)?.[1] ||
    html.match(/"label":"([\d.,]+\s*(?:thousand|million)?) subscribers"/i)?.[1]?.replace(/ thousand/i, "K").replace(/ million/i, "M");
  if (!subsText) {
    // Log what the page looks like so the patterns above can be updated.
    const near = [...html.matchAll(/.{0,100}subscriber.{0,60}/gi)].slice(0, 4).map((m) => m[0]);
    console.log("Subscriber count not found. Nearby text:\n  " + (near.join("\n  ") || "(none)"));
  }
  return { id, subscribers: parseCount(subsText), subsText };
}

async function rss() {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`RSS ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: e.match(/<yt:videoId>([^<]+)/)?.[1],
    title: decode(e.match(/<title>([^<]*)/)?.[1] ?? ""),
    published: e.match(/<published>([^<]+)/)?.[1]?.slice(0, 10),
    views: Number(e.match(/<media:statistics views="(\d+)"/)?.[1] ?? NaN) || null,
    short: /\/shorts\//.test(e.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? ""),
  })).filter((v) => v.id);
}

async function api(path, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  Object.entries({ ...params, key: apiKey }).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`YouTube API ${path} ${res.status}: ${await res.text()}`);
  return res.json();
}

// Start from the previous file so one failed source doesn't wipe good data.
const statsPath = join(root, "data", "stats.js");
let prev = {};
try {
  if (existsSync(statsPath)) prev = JSON.parse(readFileSync(statsPath, "utf8").replace(/^[\s\S]*?window\.STATS = /, "").replace(/;\s*$/, ""));
} catch { /* start fresh */ }

const now = new Date().toISOString();
const out = { generated: now, youtube: prev.youtube || null, videos: prev.videos || [] };
let changed = false;

if (channelUrl) {
  try {
    const page = await scrapeChannelPage(channelUrl);
    console.log(`Channel page: id=${page.id ?? "?"} subscribers="${page.subsText ?? "?"}" → ${page.subscribers ?? "?"}`);
    channelId ||= page.id;
    if (page.subscribers) {
      out.youtube = { ...out.youtube, subscribers: page.subscribers, subscribersSource: "channel page", fetched: now };
      changed = true;
    }
  } catch (e) {
    console.warn(`Channel page failed: ${e.message}`);
  }
}

if (channelId) {
  try {
    const vids = await rss();
    if (vids.length) { out.videos = vids; changed = true; }
    console.log(`RSS: ${vids.length} recent videos`);
  } catch (e) {
    console.warn(`RSS failed: ${e.message}`);
  }
} else {
  console.log("No channel ID found; skipping the uploads feed.");
}

if (apiKey && channelId) {
  try {
    const ch = await api("channels", { part: "statistics", id: channelId });
    const st = ch.items?.[0]?.statistics;
    if (st) {
      out.youtube = {
        ...out.youtube,
        fetched: now,
        ...(st.hiddenSubscriberCount ? {} : { subscribers: Number(st.subscriberCount), subscribersSource: "YouTube API" }),
        views: Number(st.viewCount),
        videoCount: Number(st.videoCount),
      };
      changed = true;
    }
    if (out.videos.length) {
      const v = await api("videos", { part: "contentDetails,statistics", id: out.videos.map((x) => x.id).join(",") });
      const byId = new Map(v.items.map((i) => [i.id, i]));
      for (const x of out.videos) {
        const i = byId.get(x.id);
        if (!i) continue;
        x.duration = isoToSec(i.contentDetails?.duration);
        x.views = Number(i.statistics?.viewCount ?? x.views);
      }
    }
    console.log("API:", out.youtube);
  } catch (e) {
    console.warn(`API failed: ${e.message}`);
  }
}

// Only rewrite (and so commit and redeploy) when a number actually changed.
const essence = (d) => JSON.stringify([d.youtube?.subscribers, d.youtube?.views, d.youtube?.videoCount, d.videos]);
if (!changed || essence(out) === essence(prev)) {
  console.log("No new numbers; leaving data/stats.js as it was.");
  process.exit(0);
}
writeFileSync(statsPath, `// Generated by scripts/fetch-stats.mjs. Do not edit by hand.\nwindow.STATS = ${JSON.stringify(out, null, 1)};\n`);
console.log("Wrote data/stats.js");
