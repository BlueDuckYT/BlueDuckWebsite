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
    // Hand-picked videos for the "Recommended" row. Use the ID from the video URL
    // (youtube.com/watch?v=THIS_PART). Title/blurb are optional overrides.
    // Leave empty to show your 4 most-viewed long-form videos.
    // Your current subscriber count, e.g. 52000. Shown at the top of the page and in
    // the media kit. The daily sync replaces it with the live number once it has a
    // YouTube API key. Leave null to show subscribers gained in the last 12 months.
    subscribers: null, // TODO
    recommended: [
      // { id: "dQw4w9WgXcQ", title: "My favourite video", blurb: "Why it's worth a watch." },
    ],
  },

  // ── Mods ──────────────────────────────────────────────────
  // Every project on your Modrinth profile shows up automatically, with its
  // icon, description and live download count. Use the settings below to tweak.
  modrinthUser: "BlueDuckYT",
  mods: {
    // Total downloads across CurseForge + Modrinth, entered by hand. The site
    // shows whichever is higher: this or the live Modrinth-based count.
    totalDownloads: 47900000,
    // Shown as big cards, in this order (Modrinth slugs).
    featured: ["compound-v", "the-outer-end"],
    // Projects to leave off the site.
    hide: [],
    // Per-mod extras, keyed by Modrinth slug. All optional:
    //   curseforge:          link to the CurseForge page
    //   curseforgeDownloads: CurseForge's download count, added to Modrinth's
    //                        (CurseForge has no public API, so enter it by hand)
    //   video:               YouTube video ID for a "Watch the video" button
    //   blurb:               your own description instead of Modrinth's
    extras: {
      "compound-v": { video: "BwBdjFgIwLg", curseforge: "" }, // TODO CurseForge link + downloads
      "the-outer-end": {
        curseforge: "https://www.curseforge.com/minecraft/mc-mods/the-outer-end", // TODO verify
        curseforgeDownloads: 21800000, // TODO from a third-party site; check on CurseForge
      },
      jellyfishing: { curseforge: "https://www.curseforge.com/minecraft/mc-mods/jellyfishing" },
    },
  },

  // ── Side projects ─────────────────────────────────────────
  projects: [
    {
      name: "AirToTV",
      status: "In development", // shown as a badge
      blurb: "TODO: one or two sentences on what AirToTV does and who it's for.",
      url: "",
      repo: "",
      featured: true,
    },
  ],

  // ── Socials ───────────────────────────────────────────────
  // `icon` is a Simple Icons slug (simpleicons.org). Unknown slugs fall back to a letter.
  socials: [
    { label: "YouTube", icon: "youtube", url: "https://www.youtube.com/@BlueDuckYT", handle: "@BlueDuckYT" },
    { label: "Discord", icon: "discord", url: "", handle: "_blue_duck_" },
    { label: "Twitch", icon: "twitch", url: "" },
    { label: "X / Twitter", icon: "x", url: "" },
    { label: "TikTok", icon: "tiktok", url: "https://www.tiktok.com/@blueduckmods", handle: "@BlueDuckMods" },
    { label: "Instagram", icon: "instagram", url: "https://www.instagram.com/blueduckmods/", handle: "@BlueDuckMods" },
    { label: "Bluesky", icon: "bluesky", url: "" },
    { label: "Modrinth", icon: "modrinth", url: "https://modrinth.com/user/BlueDuckYT", handle: "BlueDuckYT" },
    { label: "CurseForge", icon: "curseforge", url: "" },
    { label: "GitHub", icon: "github", url: "https://github.com/BlueDuckYT", handle: "BlueDuckYT" },
  ],

  // ── Contact ───────────────────────────────────────────────
  contact: {
    discord: "_blue_duck_",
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
