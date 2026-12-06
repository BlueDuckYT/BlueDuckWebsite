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
    url: "", // TODO e.g. "https://www.youtube.com/@YourHandle"
    // Hand-picked videos for the "Recommended" row. Use the ID from the video URL
    // (youtube.com/watch?v=THIS_PART). Title/blurb are optional overrides.
    // Leave empty to show your 4 most-viewed long-form videos.
    recommended: [
      // { id: "dQw4w9WgXcQ", title: "My favourite video", blurb: "Why it's worth a watch." },
    ],
  },

  // ── Mods ──────────────────────────────────────────────────
  // Download counts load live from Modrinth when the slug is right.
  // `fallbackDownloads` is shown if the live request fails.
  mods: [
    {
      name: "Compound V",
      blurb: "Superpowers in Minecraft. It started as a video and grew into a full mod with 15+ powers and regular updates.", // TODO check wording
      modrinth: "compound-v", // TODO verify slug
      curseforge: "", // TODO
      tags: ["Superpowers", "Combat"],
      featured: true,
      video: "BwBdjFgIwLg", // "I Added Compound V to Minecraft"
    },
    {
      name: "The Outer End",
      blurb: "An End expansion that adds new biomes, structures and mobs to a dimension that needed them.",
      modrinth: "the-outer-end", // TODO verify slug
      curseforge: "https://www.curseforge.com/minecraft/mc-mods/the-outer-end", // TODO verify
      tags: ["Worldgen", "Mobs", "End"],
      fallbackDownloads: 21800000,
    },
    {
      name: "Jellyfishing",
      blurb: "A small vanilla+ mod about catching jellyfish. Made with StevePlayzz_ and JustoPlayzz_.",
      modrinth: "jellyfishing",
      curseforge: "https://www.curseforge.com/minecraft/mc-mods/jellyfishing",
      tags: ["Vanilla+", "Creatures"],
    },
    {
      name: "More Jellyfish",
      blurb: "An add-on for Jellyfishing with a whole new set of jellyfish to catch.",
      modrinth: "more-jellyfish", // TODO verify slug
      curseforge: "",
      tags: ["Add-on"],
    },
  ],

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
    { label: "YouTube", icon: "youtube", url: "" }, // TODO
    { label: "Discord", icon: "discord", url: "", handle: "_blue_duck_" },
    { label: "Twitch", icon: "twitch", url: "" },
    { label: "X / Twitter", icon: "x", url: "" },
    { label: "TikTok", icon: "tiktok", url: "" },
    { label: "Instagram", icon: "instagram", url: "" },
    { label: "Bluesky", icon: "bluesky", url: "" },
    { label: "Modrinth", icon: "modrinth", url: "https://modrinth.com/user/BlueDuck" }, // TODO verify
    { label: "CurseForge", icon: "curseforge", url: "" },
    { label: "GitHub", icon: "github", url: "https://github.com/BlueDuckYT" },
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
