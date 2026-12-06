#!/usr/bin/env node
/**
 * Refreshes data/stats.json with the channel's newest uploads and, if an API key
 * is available, live channel totals. Runs daily in GitHub Actions
 * (.github/workflows/stats.yml); you can also run it locally:
 *
 *   CHANNEL_ID=UCxxxx YOUTUBE_API_KEY=... node scripts/fetch-stats.mjs
 *
 * - Without a key: reads the public uploads RSS feed (latest ~15 videos + views).
 * - With YOUTUBE_API_KEY: also subscriber count, total views and video durations.
 *
 * The channel ID can also come from `channelId` in data/config.js.
 * No dependencies; Node 18+.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = readFileSync(join(root, "data", "config.js"), "utf8");
const channelId = process.env.CHANNEL_ID || config.match(/channelId:\s*"(UC[\w-]{22})"/)?.[1];
const apiKey = process.env.YOUTUBE_API_KEY;

if (!channelId) {
  console.log("No channel ID set (CHANNEL_ID or youtube.channelId in data/config.js). Nothing to do.");
  process.exit(0);
}

const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const isoToSec = (d) => {
  const m = d?.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : null;
};

async function rss() {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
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

const out = { generated: new Date().toISOString(), youtube: null, videos: [] };

try {
  out.videos = await rss();
  console.log(`RSS: ${out.videos.length} recent videos`);
} catch (e) {
  console.warn(`RSS failed: ${e.message}`);
}

if (apiKey) {
  try {
    const ch = await api("channels", { part: "statistics", id: channelId });
    const st = ch.items?.[0]?.statistics;
    if (st) {
      out.youtube = {
        fetched: out.generated,
        subscribers: st.hiddenSubscriberCount ? null : Number(st.subscriberCount),
        views: Number(st.viewCount),
        videoCount: Number(st.videoCount),
      };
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

// Don't wipe good data with an empty result.
if (!out.videos.length && !out.youtube) {
  console.log("Nothing fetched; leaving data/stats.json as it was.");
  process.exit(0);
}
writeFileSync(join(root, "data", "stats.json"), JSON.stringify(out, null, 1) + "\n");
console.log("Wrote data/stats.json");
