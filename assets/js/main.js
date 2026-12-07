/* Blue Duck — site script. No framework, no build step. */
(() => {
  "use strict";

  const S = window.SITE || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const get = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

  /** Tiny element builder: el("a.btn", { href }, "text", child) */
  function el(tag, attrs = {}, ...kids) {
    const [name, ...classes] = tag.split(".");
    const node = document.createElement(name || "div");
    if (classes.length) node.className = classes.join(" ");
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "html") node.innerHTML = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) node.append(kid);
    return node;
  }

  const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
  const fmtNum = (n) => (n == null || isNaN(n) ? "—" : compact.format(n));
  const fmtDate = (iso) =>
    iso ? new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" }) : "";
  const fmtDur = (s) => (s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
  const thumb = (id, q = "hqdefault") => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
  const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    ext: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z"/></svg>',
  };

  function toast(msg) {
    const t = $("[data-toast]");
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("is-on"), 2200);
  }
  async function copy(text, label = text) {
    try { await navigator.clipboard.writeText(text); toast(`Copied ${label}`); }
    catch { toast(text); }
  }
  // YouTube refuses embeds on pages opened straight from disk, so link out there instead.
  const fromDisk = location.protocol === "file:";

  /* ───────────────────────── data ───────────────────────── */
  const state = { videos: [], summary: null, live: null, modDownloads: null };

  // Multi-page helpers. Each page's <body> has data-page and data-root ("./" or "../").
  const PAGE = document.body.dataset.page || "home";
  const ROOT = document.body.dataset.root || "./";
  /** URL of another page, e.g. pageUrl("shop/"). Opened from disk, folders need index.html. */
  const pageUrl = (path = "") => {
    const [p, hash = ""] = path.split("#");
    const file = fromDisk && (p === "" || p.endsWith("/")) ? p + "index.html" : p;
    return ROOT + file + (hash ? "#" + hash : "");
  };
  const limitOf = (node, fallback = Infinity) => Number(node?.dataset.limit) || fallback;

  function mergeVideos(exported = [], synced = []) {
    const byId = new Map(exported.map((v) => [v.id, v]));
    for (const v of synced) byId.set(v.id, { ...byId.get(v.id), ...v });
    return [...byId.values()].sort((a, b) => (b.published || "").localeCompare(a.published || ""));
  }

  /* ───────────────────────── static bits ───────────────────────── */
  function bindText() {
    $$("[data-bind]").forEach((n) => { const v = get(S, n.dataset.bind); if (v) n.textContent = v; });
    $$("[data-href]").forEach((n) => {
      const v = get(S, n.dataset.href);
      if (v) { n.href = v; n.target = "_blank"; n.rel = "noopener"; } else n.classList.add("is-disabled");
    });
    $$("[data-goto]").forEach((a) => (a.href = pageUrl(a.dataset.goto)));
    const year = $("[data-year]");
    if (year) year.textContent = new Date().getFullYear();
    const greet = $("[data-greeting]");
    const h = new Date().getHours();
    if (greet) greet.textContent = h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  }

  function buildTicks() {
    const g = $(".reactor__rings .ticks");
    if (!g) return;
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2, long = i % 6 === 0;
      const r1 = 124, r2 = long ? 136 : 130;
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", 200 + Math.cos(a) * r1); line.setAttribute("y1", 200 + Math.sin(a) * r1);
      line.setAttribute("x2", 200 + Math.cos(a) * r2); line.setAttribute("y2", 200 + Math.sin(a) * r2);
      line.setAttribute("stroke-width", long ? 2 : 1);
      g.append(line);
    }
  }

  const NAV = [
    ["videos/", "Videos", "videos"],
    ["mods/", "Mods", "mods"],
    ["shop/", "Shop", "shop"],
    ["airtotv/", "AirToTV", "airtotv"],
    ["media-kit/", "Media kit", "media-kit"],
  ];

  /** Shared header and footer, injected into every page. */
  function chrome() {
    const bar = $("[data-nav]");
    if (bar) {
      const toggle = el("button.nav__toggle", { "aria-label": "Open menu", "aria-expanded": "false" }, el("span"), el("span"));
      const links = el("nav.nav__links", { "aria-label": "Pages" },
        NAV.map(([path, label, key]) => el(`a${key === PAGE ? ".is-active" : ""}`, { href: pageUrl(path), "aria-current": key === PAGE ? "page" : null }, label)),
        el("a.nav__cta", { href: PAGE === "home" ? "#contact" : pageUrl("#contact") }, "Contact"));
      bar.replaceChildren(
        el("a.nav__brand", { href: pageUrl(""), "aria-label": "Blue Duck home" },
          el("img", { src: ROOT + "assets/img/favicon.png", alt: "", width: 32, height: 32 }),
          el("span", { html: "BLUE<b>DUCK</b>" })),
        links, toggle);
      const close = () => { bar.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); };
      toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", bar.classList.toggle("is-open")));
      $$("a", links).forEach((a) => a.addEventListener("click", close));
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    }
    const foot = $("[data-footer]");
    if (foot) foot.replaceChildren(
      el("p", {}, `© ${new Date().getFullYear()} Blue Duck. Not affiliated with Mojang or Microsoft.`),
      el("nav.footer__links", { "aria-label": "Footer" }, el("a", { href: pageUrl("") }, "Home"), NAV.map(([path, label]) => el("a", { href: pageUrl(path) }, label)),
        S.support?.url ? el("a.footer__support", { href: S.support.url, target: "_blank", rel: "noopener" }, "♥ " + (S.support.label || "Support me")) : null),
      el("p.mono.muted", {}, el("span", { "data-updated": "" }, "")));
  }

  function reveal() {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    state.revealed = true;
    $$(".section__head, .panel, .vcard, .social, .stat, .product").forEach((n) => {
      if (n.classList.contains("reveal")) return;
      n.classList.add("reveal");
      io.observe(n);
    });
  }

  /* ───────────────────────── videos ───────────────────────── */
  /** Lightweight player: shows the thumbnail until clicked, then loads the real embed. */
  function facade(id, title) {
    const img = el("img", { src: thumb(id, "maxresdefault"), alt: "", loading: "lazy", style: { width: "100%", height: "100%", objectFit: "cover" } });
    img.addEventListener("load", () => { if (img.naturalWidth <= 120) img.src = thumb(id); }); // maxres missing → 120px placeholder
    img.addEventListener("error", () => (img.src = thumb(id)), { once: true });
    const btn = el("button.facade", { "aria-label": `Play: ${title || "video"}` }, img, el("span.facade__play", { html: ICON.play.replace('aria-hidden="true"', "") }));
    btn.addEventListener("click", () => {
      if (fromDisk) return window.open(watchUrl(id), "_blank", "noopener");
      btn.replaceWith(el("iframe", {
        src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
        title: title || "YouTube video",
        allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
        allowfullscreen: true,
      }));
    });
    return btn;
  }

  function noSignal(msg) {
    return el("div.no-signal", {}, el("strong", {}, "NO SIGNAL"), el("span", { html: msg }));
  }

  function renderLatest() {
    const box = $("[data-latest-player]");
    if (!box) return;
    const latestLong = state.videos.find((v) => !v.short);
    const latestShort = state.videos.find((v) => v.short);
    if (!latestLong && !latestShort) {
      box.append(noSignal("No videos loaded yet. Run <code>scripts/import-youtube-export.mjs</code> on a YouTube Studio export."));
      return;
    }

    const show = (v) => {
      box.replaceChildren(facade(v.id, v.title));
      $("[data-latest-title]").replaceChildren(
        el("a", { href: watchUrl(v.id), target: "_blank", rel: "noopener", style: { textDecoration: "none" } }, v.title)
      );
      $("[data-latest-date]").textContent = [fmtDate(v.published), v.views != null && `${fmtNum(v.views)} views`].filter(Boolean).join(" · ");
    };

    if (latestLong && latestShort) {
      const tabs = el("div.tabs", { role: "tablist" });
      [["Video", latestLong], ["Short", latestShort]].forEach(([label, v], i) => {
        const t = el("button.tab", { role: "tab", "aria-selected": i === 0 }, label);
        t.addEventListener("click", () => {
          $$(".tab", tabs).forEach((x) => x.setAttribute("aria-selected", x === t));
          show(v);
        });
        tabs.append(t);
      });
      $(".latest .panel__bar").insertBefore(tabs, $("[data-latest-date]"));
    }
    show(latestLong || latestShort);
  }

  function videoCard(v) {
    return el("a.vcard", { href: watchUrl(v.id), target: "_blank", rel: "noopener" },
      el("div.vcard__thumb", { style: { backgroundImage: `url(${thumb(v.id, "mqdefault")})` } },
        v.duration ? el("span.vcard__dur.mono", {}, fmtDur(v.duration)) : null),
      el("div.vcard__body", {},
        el("h4", {}, v.title || "Watch on YouTube"),
        el("p", {}, v.blurb || [v.views != null && `${fmtNum(v.views)} views`, fmtDate(v.published)].filter(Boolean).join(" · "))
      )
    );
  }

  function renderRecommended() {
    const rail = $("[data-recommended]");
    if (!rail) return;
    const byId = new Map(state.videos.map((v) => [v.id, v]));
    let picks = (S.youtube?.recommended || []).map((r) => ({ ...byId.get(r.id), ...r }));
    if (!picks.length) picks = [...state.videos].filter((v) => !v.short).sort((a, b) => b.views - a.views).slice(0, 4);
    if (!picks.length) {
      rail.append(el("p.empty", { html: "Add video IDs to <code>youtube.recommended</code> in <code>data/config.js</code>." }));
      return;
    }
    picks.slice(0, limitOf(rail)).forEach((v) => rail.append(videoCard(v)));
  }

  function renderRoulette() {
    const reel = $("[data-roulette-reel]");
    if (!reel) return;
    const spinBtn = $("[data-roulette-spin]");
    const result = $("[data-roulette-result]");
    // Long-form videos only; Shorts stay out of the roulette.
    const poolVideos = () => state.videos.filter((v) => !v.short);
    const updateCount = () => ($("[data-roulette-count]").textContent = `${poolVideos().length} videos`);

    const CHIP_W = 196, GAP = 10;
    function idle() {
      const vids = shuffle(poolVideos()).slice(0, 8);
      reel.style.transition = "none";
      reel.style.transform = "translateX(0)";
      reel.replaceChildren(...(vids.length
        ? vids.map((v) => el("div.chip", { style: { backgroundImage: `url(${thumb(v.id, "mqdefault")})` } }))
        : [el("div.chip.chip--empty", {}, "NO VIDEOS")]));
    }

    spinBtn.addEventListener("click", () => {
      const vids = poolVideos();
      if (!vids.length) return toast("Nothing to spin yet");
      const winner = vids[(Math.random() * vids.length) | 0];
      const WIN_AT = 34;
      const strip = Array.from({ length: WIN_AT + 4 }, (_, i) => (i === WIN_AT ? winner : vids[(Math.random() * vids.length) | 0]));
      reel.style.transition = "none";
      reel.style.transform = "translateX(0)";
      reel.replaceChildren(...strip.map((v) => el("div.chip", { style: { backgroundImage: `url(${thumb(v.id, "mqdefault")})` } })));

      const windowW = $("[data-roulette-window]").clientWidth;
      const jitter = (Math.random() - 0.5) * CHIP_W * 0.6;
      const target = GAP + WIN_AT * (CHIP_W + GAP) + CHIP_W / 2 - windowW / 2 + jitter;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

      spinBtn.disabled = true;
      result.hidden = true;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        reel.style.transition = reduce ? "none" : "transform 4.2s cubic-bezier(.12,.72,.12,1)";
        reel.style.transform = `translateX(${-target}px)`;
      }));
      setTimeout(() => {
        spinBtn.disabled = false;
        spinBtn.lastChild.textContent = " Spin again";
        result.replaceChildren(
          el("div.player", {}, facade(winner.id, winner.title)),
          el("h4", {}, winner.title),
          el("p.mono.muted", {}, [fmtDate(winner.published), winner.views != null && `${fmtNum(winner.views)} views`, winner.short ? "Short" : fmtDur(winner.duration)].filter(Boolean).join(" · ")),
          el("a.link-arrow", { href: watchUrl(winner.id), target: "_blank", rel: "noopener" }, "Open on YouTube")
        );
        result.hidden = false;
      }, reduce ? 50 : 4300);
    });

    updateCount();
    idle();
  }

  /* ───────────────────────── mods ───────────────────────── */
  // Every mod on the CurseForge profile (via ModPackIndex), merged with the extras in config.
  const modCfg = () => S.mods || {};
  const cmpVer = (a, b) => {
    const x = a.split(".").map(Number), y = b.split(".").map(Number);
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0);
    return 0;
  };
  const latestMc = (versions = []) => versions.filter((v) => /^\d+\.\d+(\.\d+)?$/.test(v)).sort(cmpVer)[0];

  function modIcon(p) {
    const letter = () => el("div.mod__icon", {}, p.title[0]);
    if (!p.icon) return letter();
    const img = el("img.mod__icon", { src: p.icon, alt: "", loading: "lazy", width: 76, height: 76 });
    img.addEventListener("error", () => img.replaceWith(letter()), { once: true });
    return img;
  }

  function modCard(p, featured) {
    const x = modCfg().extras?.[p.slug] || {};
    const mc = latestMc(p.gameVersions);
    const meta = [mc && `Minecraft ${mc}`, p.coAuthors?.length && `with ${p.coAuthors.join(", ")}`].filter(Boolean).join(" · ");
    return el(`article.panel.mod${featured ? ".mod--featured.panel--hud" : ""}`, {},
      el("div.mod__top", {},
        modIcon(p),
        el("div", {}, el("h3", {}, p.title), el("p.mod__dl", {}, `${fmtNum(p.downloads)} downloads`))),
      el("p.mod__blurb", {}, x.blurb || p.description),
      p.categories?.length ? el("div.tags", {}, p.categories.slice(0, 3).map((t) => el("span.tag", {}, t))) : null,
      meta ? el("p.mod__meta.muted", {}, meta) : null,
      el("div.mod__links", {},
        el("a.btn.btn--ghost", { href: p.curseforge || `https://www.curseforge.com/minecraft/mc-mods/${p.slug}`, target: "_blank", rel: "noopener" }, "CurseForge"),
        p.modrinth && el("a.btn.btn--ghost", { href: p.modrinth, target: "_blank", rel: "noopener" }, "Modrinth"),
        x.video && el("a.btn.btn--ghost", { href: watchUrl(x.video), target: "_blank", rel: "noopener" }, "Watch the video"))
    );
  }

  function drawMods(projects) {
    const wrap = $("[data-mods]");
    if (!wrap) {
      const { totalDownloads } = modCfg();
      setModTotal(totalDownloads || projects.reduce((n, p) => n + (p.downloads || 0), 0), 0);
      return;
    }
    const { featured = [], hide = [], minDownloads = 0, totalDownloads } = modCfg();
    const total = totalDownloads || projects.reduce((n, p) => n + (p.downloads || 0), 0);
    const shown = projects
      .filter((p) => !hide.includes(p.slug) && (p.downloads || 0) >= minDownloads)
      .sort((a, b) => b.downloads - a.downloads);
    if (!shown.length) {
      wrap.replaceChildren(el("p.empty", { html: "No mods loaded. Check <code>modpackIndexAuthor</code> in <code>data/config.js</code>." }));
      return;
    }
    const top = featured.map((slug) => shown.find((p) => p.slug === slug)).filter(Boolean);
    const others = shown.filter((p) => !top.includes(p)).slice(0, limitOf(wrap));
    wrap.replaceChildren(
      top.length ? el("div.mods__featured", {}, top.map((p) => modCard(p, true))) : "",
      el("div.mods__grid", {}, others.map((p) => modCard(p, false)))
    );
    // Headline total covers every mod, including the ones too small to show.
    setModTotal(total, shown.length);
    $$("[data-mod-count]").forEach((x) => (x.textContent = shown.length));
    if (state.revealed) reveal();
  }

  function renderMods() {
    const author = window.MODS?.author;
    const link = $("[data-mods-profile]") || el("a");
    const profile = author?.curseforge ? `${author.curseforge}/projects` : (S.socials || []).find((x) => x.icon === "curseforge")?.url;
    if (profile) link.href = profile; else link.classList.add("is-disabled");

    // Snapshot first (instant, works offline), then live CurseForge counts.
    const snapshot = window.MODS?.projects || [];
    if (snapshot.length) drawMods(snapshot);
    const id = S.modpackIndexAuthor;
    if (!id) return;
    fetch(`https://www.modpackindex.com/api/v1/author/${id}/mods?per_page=100`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(({ data = [] }) => {
        if (!data.length) return;
        const bySlug = new Map(snapshot.map((p) => [p.slug, p]));
        drawMods(data.map((m) => ({
          ...(bySlug.get(m.slug) || { slug: m.slug, title: m.name, description: m.summary, icon: m.thumbnail_url, categories: (m.categories || []).map((c) => c.name) }),
          downloads: m.downloads,
        })));
      })
      .catch(() => { /* keep the snapshot */ });
  }

  function setModTotal(n, count) {
    state.modDownloads = n;
    const txt = n ? fmtNum(n) : "—";
    $$('[data-stat="modDownloads"], [data-mod-total]').forEach((x) => (x.textContent = txt));
    $$('[data-stat="modCount"]').forEach((x) => (x.textContent = count));
    renderKitStats();
  }

  /* ───────────────────────── shop ───────────────────────── */
  const money = (p) => p && new Intl.NumberFormat("en", { style: "currency", currency: p.currency || "USD" }).format(p.value);
  // Product descriptions arrive as HTML; keep only their text.
  const plainText = (html = "") => new DOMParser().parseFromString(html, "text/html").body.textContent.trim();

  function productCard(p, shopUrl) {
    const prices = p.variants.map((v) => v.unitPrice?.value).filter((n) => n != null);
    const v = p.variants[0] || {};
    const from = prices.length > 1 && Math.min(...prices) !== Math.max(...prices);
    const price = money({ value: Math.min(...prices), currency: v.unitPrice?.currency });
    const soldOut = p.state?.type === "SOLD_OUT" || p.variants.every((x) => x.stock?.type === "SOLD_OUT" || x.stock?.inStock === 0);
    const url = `${shopUrl}/products/${p.slug}`;
    const [img1, img2] = p.images || [];
    return el("article.panel.product", {},
      el("a.product__media", { href: url, target: "_blank", rel: "noopener", "aria-label": p.name },
        img1 ? el("img.product__img", { src: img1.url, alt: "", loading: "lazy", width: img1.width, height: img1.height }) : el("span.product__ph", {}, p.name[0]),
        img2 ? el("img.product__img.product__img--alt", { src: img2.url, alt: "", loading: "lazy", width: img2.width, height: img2.height }) : null,
        soldOut ? el("span.product__badge", {}, "Sold out") : v.compareAtPrice ? el("span.product__badge", {}, "Sale") : null),
      el("div.product__body", {},
        el("h3", {}, p.name),
        el("p.product__price", {}, from ? `From ${price}` : price,
          v.compareAtPrice && !from ? el("s.muted", {}, " " + money(v.compareAtPrice)) : null),
        el("p.product__desc.muted", {}, plainText(p.description)),
        el("a.btn.btn--primary.btn--block", { href: url, target: "_blank", rel: "noopener" }, soldOut ? "View item" : "Buy now"))
    );
  }

  function renderShop() {
    const wrap = $("[data-shop]");
    if (!wrap) return;
    const { url: shopUrl, storefrontToken: token, collection = "all" } = S.shop || {};
    $$("[data-shop-link]").forEach((a) => { if (shopUrl) a.href = shopUrl; });
    const fallback = (msg) => wrap.replaceChildren(el("p.empty", {}, msg, " ",
      shopUrl ? el("a.link-arrow", { href: shopUrl, target: "_blank", rel: "noopener" }, "Visit the store") : null));
    if (!token) return fallback("The shop is opening soon.");
    wrap.replaceChildren(...Array.from({ length: Math.min(limitOf(wrap, 3), 3) }, () => el("div.panel.product.product--loading")));
    fetch(`https://storefront-api.fourthwall.com/v1/collections/${collection}/products?storefront_token=${encodeURIComponent(token)}&size=50`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(({ results = [] }) => {
        const items = results.filter((p) => p.state?.type !== "HIDDEN" && p.access?.type !== "HIDDEN").slice(0, limitOf(wrap));
        if (!items.length) return fallback("New merch is on the way.");
        wrap.replaceChildren(...items.map((p) => productCard(p, shopUrl)));
        $$("[data-shop-count]").forEach((x) => (x.textContent = results.length));
        if (state.revealed) reveal();
      })
      .catch(() => fallback("Couldn't load products right now."));
  }

  /* ───────────────────────── subscriber goal ───────────────────────── */
  /** "Road to 15K" bar: progress toward the first goal above the current subscriber count. */
  function renderGoal() {
    const slots = $$("[data-goal]");
    const subs = subscriberCount();
    const goal = (S.youtube?.goals || []).slice().sort((a, b) => a - b).find((g) => g > subs);
    if (!slots.length || !subs || !goal) return;
    const n = (x) => x.toLocaleString("en");
    const pct = Math.min(100, (subs / goal) * 100);
    const sub = (S.youtube?.url || "").replace(/\/$/, "") + "?sub_confirmation=1";
    slots.forEach((slot) => {
      const fill = el("span.goal__fill");
      slot.replaceChildren(
        el("div.goal__top", {}, el("span.hud-label", {}, `Road to ${fmtNum(goal)}`), el("span.goal__nums.mono", {}, `${n(subs)} / ${n(goal)}`)),
        el("div.goal__track", { role: "progressbar", "aria-label": `Subscribers toward the ${fmtNum(goal)} goal`, "aria-valuemin": 0, "aria-valuemax": goal, "aria-valuenow": subs }, fill),
        el("div.goal__bottom", {}, el("span.muted", {}, `${n(goal - subs)} to go`),
          S.youtube?.url ? el("a.link-arrow", { href: sub, target: "_blank", rel: "noopener" }, "Subscribe") : null));
      slot.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = pct.toFixed(1) + "%")));
    });
  }

  /* ───────────────────────── Patreon: early access → free ───────────────────────── */
  function renderPatreon() {
    const boxes = $$("[data-patreon-cards]");
    if (!boxes.length) return;
    const pat = S.patreon || {};
    if (pat.show === false) { $$("[data-patreon]").forEach((s) => s.remove()); return; }
    const early = pat.early || {};
    const free = pat.free || {};
    const freeMod = free.slug && (window.MODS?.projects || []).find((m) => m.slug === free.slug);
    // "Drops Dec 8" before the drop date, "Out now for patrons" from that day on.
    const drop = /^\d{4}-\d{2}-\d{2}$/.test(early.date || "") ? new Date(early.date + "T00:00:00") : null;
    const upcoming = drop && Date.now() < drop.getTime();
    const status = upcoming ? `Drops ${drop.toLocaleDateString("en", { month: "short", day: "numeric" })}`
      : early.name || drop ? "Out now for patrons" : "In the works";
    const cards = () => {
      const out = [];
      out.push(el("article.patreon__card.patreon__card--early", {},
        el("span.patreon__tag", {}, "Early access · Patreon"),
        el("div.patreon__title", {},
          early.image ? el("img.patreon__img", { src: ROOT + early.image, alt: "", width: 56, height: 56, loading: "lazy" }) : el("span.patreon__img.patreon__img--soon", { "aria-hidden": "true" }, "?"),
          el("div", {}, el("h4", {}, early.name || "Next mod"), el("small.muted", {}, status))),
        el("p.muted", {}, early.blurb || "Patrons get it first. It goes free for everyone later."),
        el("a.btn.btn--primary.btn--sm", { href: early.post || pat.url, target: "_blank", rel: "noopener" }, upcoming ? "Follow on Patreon" : early.name || drop ? "Get it early on Patreon" : "Follow on Patreon")));
      if (freeMod) {
        out.push(el("article.patreon__card.patreon__card--free", {},
          el("span.patreon__tag.patreon__tag--free", {}, "Free now"),
          el("div.patreon__title", {}, modIcon(freeMod),
            el("div", {}, el("h4", {}, freeMod.title), el("small.muted", {}, `${fmtNum(freeMod.downloads)} downloads`))),
          el("p.muted", {}, free.note || freeMod.description),
          el("div.patreon__links", {},
            el("a.btn.btn--ghost.btn--sm", { href: freeMod.curseforge, target: "_blank", rel: "noopener" }, "CurseForge"),
            freeMod.modrinth ? el("a.btn.btn--ghost.btn--sm", { href: freeMod.modrinth, target: "_blank", rel: "noopener" }, "Modrinth") : null,
            free.post ? el("a.btn.btn--ghost.btn--sm", { href: free.post, target: "_blank", rel: "noopener" }, "Patreon post") : null)));
      } else if (free.post) {
        out.push(el("article.patreon__card.patreon__card--free", {},
          el("span.patreon__tag.patreon__tag--free", {}, "Released"),
          el("div.patreon__title", {}, el("span.patreon__img.patreon__img--out", { "aria-hidden": "true" }, "✓"),
            el("div", {}, el("h4", {}, free.name || "Latest release"), el("small.muted", {}, "Out now"))),
          el("p.muted", {}, free.note || "The newest mod is out. Grab it from the Patreon post."),
          el("a.btn.btn--ghost.btn--sm", { href: free.post, target: "_blank", rel: "noopener" }, "See the post")));
      }
      return out;
    };
    boxes.forEach((box) => {
      const list = cards();
      box.classList.toggle("is-single", list.length === 1);
      box.replaceChildren(...list);
    });
  }

  /* ───────────────────────── easter egg ───────────────────────── */
  /** Five quick clicks on the hero duck swap in the rare light-blue duck (and back). */
  function easterEgg() {
    const duck = $(".reactor__duck");
    if (!duck) return;
    let clicks = 0, timer;
    duck.addEventListener("click", () => {
      clicks++;
      clearTimeout(timer);
      timer = setTimeout(() => (clicks = 0), 1200);
      if (clicks < 5) return;
      clicks = 0;
      const rare = duck.dataset.rare !== "1";
      duck.dataset.rare = rare ? "1" : "";
      duck.classList.remove("is-flip"); void duck.offsetWidth; duck.classList.add("is-flip");
      setTimeout(() => (duck.src = ROOT + (rare ? "assets/img/duck.webp" : "assets/img/duck-alt.webp")), 300);
    });
  }

  /* ───────────────────────── Ko-fi floating button ───────────────────────── */
  /** Loads Ko-fi's own floating "Support me" widget. If Ko-fi can't be reached, nothing shows. */
  function kofiButton() {
    const f = S.support?.floating;
    if (!f?.kofiName) return;
    const script = el("script", {
      src: "https://storage.ko-fi.com/cdn/scripts/overlay-widget.js",
      async: true,
      onload: () => window.kofiWidgetOverlay?.draw(f.kofiName, {
        type: "floating-chat",
        "floating-chat.donateButton.text": f.text || "Support me",
        "floating-chat.donateButton.background-color": f.background || "#00b9fe",
        "floating-chat.donateButton.text-color": f.color || "#fff",
      }),
    });
    document.head.append(script);
  }

  /* ───────────────────────── download (pay what you want) ───────────────────────── */
  const DL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v10.2l3.6-3.6 1.4 1.4-6 6-6-6 1.4-1.4 3.6 3.6V3zM4 19h16v2H4z"/></svg>';
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.3 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.7 3.8 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg>';

  /** Download buttons ([data-download]) open a pop-up: download free, or support and download. */
  function renderDownload() {
    const buttons = $$("[data-download]");
    if (!buttons.length) return;
    const app = (S.projects || []).find((p) => p.name === (document.body.dataset.app || "AirToTV")) || {};
    const released = !!app.download;
    $$("[data-when]").forEach((n) => (n.hidden = (n.dataset.when === "released") !== released));
    if (!released) return; // buttons keep their "coming soon" text

    const start = () => {
      const a = el("a", { href: app.download, download: "" });
      document.body.append(a); a.click(); a.remove();
    };
    const close = () => dlg.close();
    const done = el("p.dl__done", { hidden: true }, "Your download should start in a moment. If it doesn't, ",
      el("a", { href: app.download }, "click here"), ".");
    const choose = (support) => {
      if (support) window.open(app.support, "_blank", "noopener");
      start();
      done.hidden = false;
      $$(".dl__actions, .dl__fine", dlg).forEach((n) => (n.hidden = true));
      thanks.textContent = support ? "Thank you for supporting AirToTV!" : "Enjoy AirToTV!";
    };
    const thanks = el("p.dl__text", {}, `${app.name} is free. If it's useful to you, you can chip in whatever you like. Your download starts either way.`);
    const dlg = el("dialog.dl", { "aria-labelledby": "dl-title" },
      el("div.dl__box", {},
        el("button.dl__x", { "aria-label": "Close", type: "button" }, "×"),
        el("div.dl__ring", { html: DL_ICON }),
        el("h2.dl__title", { id: "dl-title" }, `Download ${app.name}`),
        el("p.dl__meta.mono", {}, [app.version && `v${app.version}`, app.platform].filter(Boolean).join(" · ")),
        thanks,
        el("div.dl__actions", {},
          el("button.btn.btn--ghost", { type: "button", "data-choice": "free" }, "Download free"),
          app.support ? el("button.btn.btn--primary", { type: "button", "data-choice": "support", html: HEART + "<span>Support &amp; download</span>" }) : null),
        app.support ? el("p.dl__fine.muted", {}, `Pay what you want. Payments are handled securely by ${app.supportName || "the payment provider"}; this site never sees your card.`) : null,
        done));
    document.body.append(dlg);
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest(".dl__x")) return close();
      const c = e.target.closest("[data-choice]");
      if (c) choose(c.dataset.choice === "support");
    });
    dlg.addEventListener("close", () => { done.hidden = true; $$(".dl__actions, .dl__fine", dlg).forEach((n) => (n.hidden = false)); thanks.textContent = `${app.name} is free. If it's useful to you, you can chip in whatever you like. Your download starts either way.`; });

    buttons.forEach((b) => {
      b.removeAttribute("aria-disabled");
      b.setAttribute("role", "button");
      b.href = app.download;
      b.setAttribute("download", "");
      b.innerHTML = DL_ICON + `<span>Download ${app.name}</span>`;
      b.addEventListener("click", (e) => {
        if (!app.support) return; // nothing to ask: let the link download
        e.preventDefault();
        if (typeof dlg.showModal === "function") dlg.showModal(); else start();
      });
    });
  }

  /* ───────────────────────── projects ───────────────────────── */
  function renderProjects() {
    const wrap = $("[data-projects]");
    if (!wrap) return;
    (S.projects || []).forEach((p) => {
      const text = el("div.project__text", {},
        p.status && el("span.project__badge", {}, p.status),
        el("h3", {}, p.name),
        el("p", {}, p.blurb),
        el("div.project__links", {},
          p.page ? el("a.btn.btn--primary", { href: pageUrl(p.page) }, `About ${p.name}`) : null,
          p.url ? el("a.btn.btn--ghost", { href: p.url, target: "_blank", rel: "noopener" }, "Open project") : p.page ? null : el("span.btn.btn--ghost", { "aria-disabled": "true" }, "Link coming soon"),
          p.repo && el("a.btn.btn--ghost", { href: p.repo, target: "_blank", rel: "noopener" }, "Source")
        )
      );
      const visual = p.image
        ? el("a.project__shot", { href: p.page ? pageUrl(p.page) : p.url || "#", tabindex: "-1", "aria-hidden": "true" },
            el("img", { src: ROOT + p.image, alt: "", loading: "lazy", width: 800, height: 513 }))
        : p.featured
        ? el("div.project__visual", { "aria-hidden": "true" }, el("span.wave"), el("span.wave"), el("span.wave"), el("div.tv"))
        : null;
      wrap.append(el(`article.panel.project${p.featured ? ".project--featured.panel--hud" : ""}`, {}, text, visual));
    });
    wrap.append(el("article.panel.project.project--next", {},
      el("span.hud-label", {}, "Next up"),
      el("p.muted", {}, "More experiments are on the bench. Follow along on Discord or the channel to see them first.")));
  }

  /* ───────────────────────── socials ───────────────────────── */
  function socialIcon(slug, label) {
    const box = el("span.social__icon");
    if (!slug) { box.textContent = label[0]; return box; }
    const img = el("img", { src: `https://cdn.simpleicons.org/${slug}/6fd8ff`, alt: "", width: 22, height: 22, loading: "lazy" });
    img.addEventListener("error", () => { box.textContent = label[0]; }, { once: true });
    box.append(img);
    return box;
  }

  function renderSocials() {
    const wrap = $("[data-socials]");
    if (!wrap) return;
    (S.socials || []).forEach((s) => {
      const sub = s.url ? (s.handle || s.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) : s.handle || "Coming soon";
      const copyable = !s.url && s.handle;
      const inner = [socialIcon(s.icon, s.label), el("span", {},
        el("strong", {}, s.label, copyable ? el("span.social__copy.mono", {}, "Copy") : null),
        el("small", {}, sub))];
      let card;
      if (s.url) card = el("a.social", { href: s.url, target: "_blank", rel: "noopener" }, inner);
      else if (s.handle) card = el("button.social", { onclick: () => copy(s.handle, `${s.label} username`), title: "Copy username", "aria-label": `Copy ${s.label} username ${s.handle}` },
        inner);
      else card = el("div.social.is-soon", {}, inner);
      wrap.append(card);
    });
  }

  /* ───────────────────────── media kit ───────────────────────── */
  function renderKit() {
    if (!$("[data-offers]")) { renderKitStats(); return; }
    $("[data-offers]").append(...(S.mediaKit?.offers || []).map((o) => el("li", {}, o)));

    // Audience: hand-entered facts if given, otherwise a snapshot from the export.
    const aud = $("[data-audience]");
    let facts = S.mediaKit?.audience || [];
    const sm = state.summary;
    if (!facts.length && sm) {
      $("[data-audience-wrap] .hud-label").textContent = "Channel snapshot · 12 mo";
      facts = [
        { label: "Engaged views", value: fmtNum(sm.engagedViews) },
        { label: "Best video", value: `${fmtNum(Math.max(...state.videos.map((v) => v.views || 0)))} views` },
        { label: "Long-form / Shorts", value: `${sm.longUploads} / ${sm.shortUploads}` },
        { label: "Avg. viewed", value: `${sm.avgPercentViewed?.toFixed(1)}%` },
      ];
    }
    if (facts.length) aud.append(...facts.map((f) => el("div", {}, el("dt", {}, f.label), el("dd", {}, f.value))));
    else $("[data-audience-wrap]").hidden = true;

    const stamp = [];
    if (sm) stamp.push(`YouTube figures: ${fmtDate(sm.window.start)} – ${fmtDate(sm.window.end)}, from YouTube Studio.`);
    if (state.live?.fetched) stamp.push(`Channel totals synced ${fmtDate(state.live.fetched.slice(0, 10))}.`);
    stamp.push("Mod downloads from CurseForge.");
    $("[data-kit-stamp]").textContent = stamp.join(" ");

    $("[data-print]").addEventListener("click", () => window.print());
    renderKitStats();
  }

  function renderKitStats() {
    const box = $("[data-kit-stats]");
    if (!box) return;
    const sm = state.summary, live = state.live;
    const tiles = [];
    if (subscriberCount()) tiles.push(["Subscribers", fmtNum(subscriberCount()), "Current"]);
    if (sm) {
      tiles.push(["Views", fmtNum(sm.views), "Last 12 months"]);
      if (!subscriberCount()) tiles.push(["Subscribers gained", "+" + fmtNum(sm.subscribersGained), "Last 12 months"]);
      tiles.push(["Watch time", fmtNum(sm.watchHours) + " hrs", "Last 12 months"]);
    }
    tiles.push(["Mod downloads", state.modDownloads ? fmtNum(state.modDownloads) : "—", "All mods, all time"]);
    if (sm) {
      tiles.push(["Impressions", fmtNum(sm.impressions), "Thumbnail views, 12 mo"]);
      tiles.push(["Click-through", `${sm.ctr}%`, "Thumbnail CTR, 12 mo"]);
      tiles.push(["Avg. view duration", fmtDur(sm.avgViewDuration), "Across all content"]);
      if (subscriberCount()) tiles.push(["Subscribers gained", "+" + fmtNum(sm.subscribersGained), "Last 12 months"]);
      tiles.push(["Uploads", `${sm.uploads}`, `${sm.longUploads} videos · ${sm.shortUploads} Shorts, 12 mo`]);
    }
    box.replaceChildren(...tiles.slice(0, limitOf(box, 8)).map(([label, value, note]) =>
      el("dl.panel.stat", {}, el("dt", {}, label), el("dd", {}, value), el("small", {}, note))));
  }

  /* ───────────────────────── hero readout ───────────────────────── */
  const subscriberCount = () => state.live?.subscribers || S.youtube?.subscribers || null;

  function renderReadout() {
    const sm = state.summary, live = state.live;
    const set = (key, label, value) => {
      const dd = $(`.readout [data-stat="${key}"]`);
      if (!dd) return;
      dd.textContent = value;
      dd.previousElementSibling.textContent = label;
    };
    const subs = subscriberCount();
    if (subs) set("subscribers", "Subscribers", fmtNum(subs));
    else if (sm) set("subscribers", "New subs · 12 mo", "+" + fmtNum(sm.subscribersGained));

    // Hero tag beside the duck
    const tag = $("[data-subs-tag]") || el("b");
    if (subs) tag.textContent = fmtNum(subs);
    else if (sm && $("[data-subs-label]")) { $("[data-subs-label]").textContent = "NEW SUBS"; tag.textContent = "+" + fmtNum(sm.subscribersGained); }
    if (live?.views) set("views", "Channel views", fmtNum(live.views));
    else if (sm) set("views", "Views · 12 mo", fmtNum(sm.views));
  }

  /* ───────────────────────── contact ───────────────────────── */
  function contact() {
    const handle = S.contact?.discord;
    const btn = $("[data-copy-discord]");
    if (!btn) return;
    btn.addEventListener("click", () => {
      copy(handle, "Discord username");
      const label = $("[data-copy-label]");
      label.textContent = "Copied ✓";
      setTimeout(() => (label.textContent = "Copy"), 1800);
    });
    if (S.contact?.email) {
      const a = $("[data-email]");
      a.href = `mailto:${S.contact.email}`;
      a.textContent = S.contact.email;
      a.hidden = false;
    }
  }

  /* ───────────────────────── boot ───────────────────────── */
  function boot() {
    chrome();
    bindText();
    buildTicks();
    contact();
    renderShop();
    renderSocials();
    renderProjects();
    renderDownload();
    kofiButton();
    easterEgg();
    renderMods();
    renderPatreon();

    // Loaded by <script> tags in index.html (not fetch), so the site also works from file://.
    const exported = window.VIDEOS || null;
    const synced = window.STATS || null;
    state.summary = exported?.summary || null;
    state.live = synced?.youtube || null;
    state.videos = mergeVideos(exported?.videos, synced?.videos);
    const updated = synced?.generated || exported?.imported;
    if (updated) $$("[data-updated]").forEach((x) => (x.textContent = `Stats updated ${fmtDate(updated.slice(0, 10))}`));

    renderReadout();
    renderGoal();
    renderLatest();
    renderRecommended();
    renderRoulette();
    renderKit();
    reveal();
  }

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
