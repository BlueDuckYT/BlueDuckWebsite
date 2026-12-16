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
| `videos/`, `mods/`, `shop/`, `media-kit/`, `airtotv/` | The full pages. The menu and footer come from `assets/js/main.js`, so they're the same everywhere. |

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

## AirToTV page and search engines

`airtotv/index.html` is written for search: all its text is plain HTML, with a descriptive title, meta description, a link-preview image (`assets/img/airtotv/og.jpg`) and structured data (app info + FAQ) in its `<head>`. If you change the FAQ, change the matching JSON-LD block too. ### Releasing AirToTV (pay what you want)

The Download button opens a pop-up with **Download free** and **Support & download**. Both start the download; the second also opens your tip page in a new tab. The site never handles payments.

1. Make a GitHub release (in the AirToTV repo, or this one) and attach the installer. Copy the installer's download link.
2. Make a free [Ko-fi](https://ko-fi.com) page and connect Stripe and/or PayPal so it can take payments.
3. In `data/config.js`, on the AirToTV project, set `download` to the installer link and `support` to your Ko-fi link. Bump `version` when you release a new one.

Until `download` is set, the button says "Download coming soon". Leave `support` empty and the button just downloads, with no pop-up.

**Releasing a new version:** `download` uses GitHub's `releases/latest/download/AirToTV-Setup.exe` link, so a new GitHub release with the same file name is picked up automatically. Only the version number needs changing on the site: `version` in `data/config.js`, plus `v0.1.0` / `0.1.0` in `airtotv/index.html` (hero label, specs and the JSON-LD `softwareVersion` and `releaseNotes`), and in `airtotv/llms.txt`.

The installer isn't code-signed, so the page tells people how to get past Windows SmartScreen. Remove those `att-warn` notes (and the matching FAQ entry) if it ever gets signed.

`sitemap.xml` lists every page. To get indexed faster, add the site in [Google Search Console](https://search.google.com/search-console) and submit `https://blueduck.fun/sitemap.xml`. If the domain ever changes, update the full URLs in each page's `<head>`, the sitemap, `robots.txt` and both `llms.txt` files.

**llms.txt:** `llms.txt` (the whole site) and `airtotv/llms.txt` (AirToTV in detail) describe the products in plain Markdown for AI assistants and search tools. They're written by hand, so update them when you add a product or a big mod, or when AirToTV's version or features change.

## Hosting on GitHub Pages

The workflow in `.github/workflows/pages.yml` deploys the site. It publishes only the pages, `assets/` and `data/`; scripts and docs stay out.

One-time setup:

1. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to the default branch, or run **Actions → Deploy to GitHub Pages → Run workflow**.
3. The site goes live at https://blueduck.fun/ (the old https://blueduckyt.github.io/BlueDuckWebsite/ address redirects there).

It redeploys on every push to the default branch, and after each daily stats sync.

**Custom domain:** the site runs on `blueduck.fun`. The domain is set in the repo's Settings → Pages (not a `CNAME` file), and Cloudflare's DNS points it at GitHub Pages: four `A` records on `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and a `CNAME` for `www` to `blueduckyt.github.io`, all set to "DNS only" (grey cloud). See [GitHub's guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site).
