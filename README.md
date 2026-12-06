# Blue Duck website

Static site, no build step. To preview it, just double-click `index.html`.

Opened from disk, videos open on YouTube instead of playing inline (YouTube blocks embeds on `file://` pages). To test inline playback, serve the folder with any static server, for example `npx serve` or `python -m http.server 8080`.

## Where things live

| File | What it's for |
| --- | --- |
| `data/config.js` | **Edit this.** Bio, socials, mods, side projects, media-kit copy. Search for `TODO`. |
| `data/videos.js` | Video list and 12-month totals, generated from a YouTube Studio export. |
| `data/stats.js` | Newest uploads and live channel totals, refreshed daily by GitHub Actions. |
| `assets/` | CSS, JS and images. |

## Updating stats

**From a YouTube Studio export** (no API keys needed):

1. YouTube Studio → Analytics → Advanced mode → Content → Export → CSV.
2. Unzip it into `analytics/` (git-ignored, because the export includes revenue).
3. Run:

```bash
node scripts/import-youtube-export.mjs analytics/Content_YYYY-MM-DD_YYYY-MM-DD_Blue_Duck
```

Keep the folder's original name: the date range in it labels the media-kit figures. Revenue is never written to `videos.js`.

**Daily auto-sync** (optional): set `youtube.channelId` in `data/config.js`, or add a `CHANNEL_ID` repository variable. The workflow in `.github/workflows/stats.yml` then pulls the newest uploads from the public RSS feed. Add a `YOUTUBE_API_KEY` secret as well to get the live subscriber count and total channel views.

**Mod downloads** load live from Modrinth in the visitor's browser. Each mod's `fallbackDownloads` value in the config is shown if that request fails.

## Hosting

Any static host works: GitHub Pages (Settings → Pages → deploy from branch), Netlify, Cloudflare Pages or Vercel.
