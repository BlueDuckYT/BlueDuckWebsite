# Blue Duck website

Static site, no build step. To preview it, just double-click `index.html`.

Opened from disk, videos open on YouTube instead of playing inline (YouTube blocks embeds on `file://` pages). To test inline playback, serve the folder with any static server, for example `npx serve` or `python -m http.server 8080`.

## Where things live

| File | What it's for |
| --- | --- |
| `data/config.js` | **Edit this.** Bio, socials, mods, side projects, media-kit copy. Search for `TODO`. |
| `data/videos.js` | Video list and 12-month totals, generated from a YouTube Studio export. |
| `data/stats.js` | Newest uploads and live channel totals, refreshed daily by GitHub Actions. |
| `data/mods.js` | Snapshot of every mod on your CurseForge profile, refreshed daily. |
| `assets/` | CSS, JS and images. |
| `index.html` | Home page: a short version of every section, each with a "See more" button. |
| `videos/`, `mods/`, `shop/`, `media-kit/` | The full pages. The menu and footer come from `assets/js/main.js`, so they're the same everywhere. |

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

**Mods**: every mod on the CurseForge profile shows automatically, with CurseForge download counts (Modrinth downloads aren't counted). CurseForge has no keyless API, so the data comes from [ModPackIndex](https://www.modpackindex.com), which mirrors it: `modpackIndexAuthor` in the config picks the author. Mods under `mods.minDownloads` (50,000) are hidden. Counts refresh live in the browser, with `data/mods.js` as the fallback.

## Shop

Products load live from Fourthwall's Storefront API using `shop.storefrontToken` in the config. That token is public and read-only by design. Never put the private Open API username/password in this repo. Checkout happens on Fourthwall.

## Hosting on GitHub Pages

The workflow in `.github/workflows/pages.yml` deploys the site. It publishes only the pages, `assets/` and `data/`; scripts and docs stay out.

One-time setup:

1. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to the default branch, or run **Actions → Deploy to GitHub Pages → Run workflow**.
3. The site goes live at https://blueduckyt.github.io/BlueDuckWebsite/.

It redeploys on every push to the default branch, and after each daily stats sync.

**Custom domain:** add a `CNAME` file containing just the domain (for example `blueduck.dev`) and point the domain's DNS at GitHub Pages ([GitHub's guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)). Then update the full URLs in the `<head>` of `index.html`, and change `<base href="/BlueDuckWebsite/">` in `404.html` to `<base href="/">`.
