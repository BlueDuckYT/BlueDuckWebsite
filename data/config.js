/*
 * ─────────────────────────────────────────────────────────────
 *  BLUE DUCK — SITE CONFIG
 *  Everything you'd normally want to change lives here.
 *  Leave a url as "" and that link shows as "coming soon".
 *  Anything marked TODO is a guess or a placeholder: please check it.
 * ─────────────────────────────────────────────────────────────
 */
window.SITE = {
  name: "Blue Duck",
  handle: "BlueDuckYT",
  tagline: "Videos, Minecraft mods, and the occasional side project.",
  bio:
    "I'm Blue Duck. I make Minecraft videos and build mods like Compound V, The Outer End and Jellyfishing, " +
    "and tinker with side projects when an idea won't leave me alone.",

  // ── YouTube ───────────────────────────────────────────────
  youtube: {
    // Video lists come from data/videos.json (run scripts/import-youtube-export.mjs on a
    // YouTube Studio export). The channel ID is only needed for the daily auto-sync
    // (.github/workflows/stats.yml). Find it at youtube.com/account_advanced.
    channelId: "", // TODO
    url: "https://www.youtube.com/@BlueDuckYT",
    // Subscriber goal bar: shows the first goal above the current count, and
    // moves on to the next one by itself once it's passed.
    goals: [15000, 25000, 50000, 100000],
    // Hand-picked videos for the "Recommended" row. Use the ID from the video URL
    // (youtube.com/watch?v=THIS_PART). Title/blurb are optional overrides.
    // Leave empty to show your 4 most-viewed long-form videos.
    // Subscriber count, shown at the top of the page and in the media kit. Only a
    // fallback: the daily sync reads the live number off your channel page.
    subscribers: 10900,
    recommended: [
      // { id: "dQw4w9WgXcQ", title: "My favourite video", blurb: "Why it's worth a watch." },
    ],
  },

  // ── Mods ──────────────────────────────────────────────────
  // Every mod on your CurseForge profile shows up automatically, with its icon,
  // description, links and CurseForge download count (Modrinth downloads aren't
  // counted). The data comes from modpackindex.com, which mirrors CurseForge.
  modpackIndexAuthor: 24897, // CurseForge user "blueduck" on modpackindex.com
  mods: {
    // Hide mods with fewer CurseForge downloads than this.
    minDownloads: 50000,
    // Headline total. Leave null to add up every mod's CurseForge downloads.
    totalDownloads: 47900000,
    // Shown as big cards, in this order (CurseForge slugs).
    featured: ["compound-v", "the-outer-end"],
    // Mods to leave off even if they pass minDownloads.
    hide: [],
    // Per-mod extras, keyed by CurseForge slug. All optional:
    //   video: YouTube video ID for a "Watch the video" button
    //   blurb: your own description instead of the CurseForge summary
    extras: {
      "compound-v": { video: "BwBdjFgIwLg" }, // "I Added Compound V to Minecraft"
    },
  },

  // ── Shop (Fourthwall) ─────────────────────────────────────
  // Products load live from Fourthwall's Storefront API. The storefront token is
  // public and read-only by design (Fourthwall: Settings → For Developers →
  // Storefront API). Never put the private Open API username/password here.
  shop: {
    url: "https://blue-duck-shop.fourthwall.com",
    storefrontToken: "ptkn_30fc5e85-6e6e-4039-a667-32242e57755a",
    collection: "all", // which Fourthwall collection to show
  },

  // ── Patreon ───────────────────────────────────────────────
  // The "New mods land on Patreon first" panel on Home and Mods.
  //   show:  false removes the whole panel from Home and Mods.
  //   early: the next mod, out early for patrons. Leave `name` empty for a
  //          "next mod" teaser. `date` (YYYY-MM-DD) shows "Drops Dec 8" until
  //          that day, then "Out now for patrons". `post` = its Patreon post.
  //   free:  the latest released mod. `slug` = the end of its CurseForge URL
  //          (e.g. "the-outer-end"): icon, downloads and links then come from
  //          the mod list. Without a slug, `name` + `post` make a simple card
  //          linking to the Patreon post. All empty hides the card.
  patreon: {
    show: true,
    url: "https://www.patreon.com/blueduckmods",
    early: { name: "", blurb: "", image: "", post: "", date: "2026-12-08" },
    free: { slug: "", name: "", note: "", post: "https://www.patreon.com/blueduckmods/posts/176873305" },
  },

  // ── Tips ──────────────────────────────────────────────────
  // `url` is a small link in every page's footer (empty hides it).
  // `floating` adds Ko-fi's floating "Support me" button to every page;
  // delete it (or set it to null) to turn the button off.
  support: {
    label: "Support me on Ko-fi",
    url: "https://ko-fi.com/blueduckmods",
    floating: { kofiName: "blueduckmods", text: "Support me", background: "#00b9fe", color: "#fff" },
  },

  // ── Side projects ─────────────────────────────────────────
  projects: [
    {
      name: "AirToTV",
      status: "Free · v0.1.0", // shown as a badge
      blurb: "Cast your PC screen and sound to Apple TV, Roku, Fire TV, Google TV and Samsung smart TVs. Pick a TV, press Engage.",
      page: "airtotv/", // this site's page about it
      image: "assets/img/airtotv/live-800.webp", // screenshot on the home card
      url: "", // optional extra link, e.g. a GitHub repo page
      // Download pop-up on the AirToTV page. While `download` is empty the
      // button says "Download coming soon". Paste the installer link (e.g. a
      // GitHub Releases asset) to switch it on. `support` is the optional
      // pay-what-you-want page (e.g. https://ko-fi.com/yourname); leave it
      // empty and the button just downloads.
      download: "https://github.com/BlueDuckYT/AirToTV/releases/latest/download/AirToTV-Setup.exe",
      releases: "https://github.com/BlueDuckYT/AirToTV/releases",
      support: "https://ko-fi.com/blueduckmods",
      supportName: "Ko-fi", // shown under the buttons: "Payments are handled by …"
      version: "0.1.0",
      platform: "Windows",
      repo: "",
      featured: true,
    },
  ],

  // ── Socials ───────────────────────────────────────────────
  // `icon` is a Simple Icons slug (simpleicons.org). Unknown slugs fall back to a letter.
  socials: [
    { label: "YouTube", icon: "youtube", url: "https://www.youtube.com/@BlueDuckYT", handle: "@BlueDuckYT" },
    { label: "Discord", icon: "discord", url: "https://discord.gg/XQ3Bs7F", handle: "Join the server" },
    { label: "Twitch", icon: "twitch", url: "https://www.twitch.tv/blueduckyt", handle: "blueduckyt" },
    { label: "TikTok", icon: "tiktok", url: "https://www.tiktok.com/@blueduckmods", handle: "@BlueDuckMods" },
    { label: "Instagram", icon: "instagram", url: "https://www.instagram.com/blueduckmods/", handle: "@BlueDuckMods" },
    { label: "Modrinth", icon: "modrinth", url: "https://modrinth.com/user/BlueDuckYT", handle: "BlueDuckYT" },
    { label: "CurseForge", icon: "curseforge", url: "https://www.curseforge.com/members/blueduck/projects", handle: "blueduck" },
    { label: "Patreon", icon: "patreon", url: "https://www.patreon.com/blueduckmods", handle: "blueduckmods" },
    { label: "GitHub", icon: "github", url: "https://github.com/BlueDuckYT", handle: "BlueDuckYT" },
  ],

  // ── Contact ───────────────────────────────────────────────
  contact: {
    discord: "_blue_duck_",
    discordInvite: "https://discord.gg/XQ3Bs7F", // set the invite to never expire in Discord
    email: "", // optional business email; leave "" to hide
  },

  // ── Media kit ─────────────────────────────────────────────
  mediaKit: {
    // Plain-language pitch for brands.
    pitch:
      "Blue Duck makes Minecraft challenge videos and Shorts, many built around mods made in-house. " +
      "The audience is players who install mods, follow updates and try what creators recommend.",
    // Hand-entered audience facts. Leave the list empty to hide the block.
    audience: [
      // { label: "Top regions", value: "US, UK, DE" },
      // { label: "Age 18–34", value: "62%" },
    ],
    // What you offer. Edit freely.
    offers: [
      "Dedicated or integrated YouTube sponsorships",
      "Mod showcases and first-look videos",
      "Custom mod or in-game integrations",
      "Shorts and community posts",
    ],
  },
};
