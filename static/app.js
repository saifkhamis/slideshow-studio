/* Slideshow Studio: local slideshow editor. Vanilla JS, canvas renderer (same code for stage, thumbs and export). */
"use strict";
const W = 1080, H = 1920;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = (p) => p + "_" + Math.random().toString(36).slice(2, 10);
const clone = (o) => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- icons ---------- */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  square: '<rect x="4" y="4" width="16" height="16" rx="2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 15h10l1-15"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="m3 3 18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.5 2.5 4.5 5 4.6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  upload: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 21h14"/>',
  finder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M12 11v5m-2.5-2.5L12 16l2.5-2.5"/>',
  wand: '<path d="m15 4 5 5L9 20H4v-5L15 4Z"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24">${ICONS[n] || ""}</svg>`;
function paintIcons(root = document) { $$("i[data-i]", root).forEach((el) => { el.outerHTML = ic(el.dataset.i); }); }

/* ---------- api ---------- */
const api = {
  async req(method, url, body, headers) {
    const opt = { method, headers: headers || {} };
    if (body !== undefined) {
      if (body instanceof Blob || body instanceof ArrayBuffer) opt.body = body;
      else { opt.body = JSON.stringify(body); opt.headers["Content-Type"] = "application/json"; }
    }
    const r = await fetch(url, opt);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || r.statusText);
    return j;
  },
  get: (u) => api.req("GET", u),
  post: (u, b) => api.req("POST", u, b),
  put: (u, b) => api.req("PUT", u, b),
  del: (u) => api.req("DELETE", u),
};

function toast(msg, ms = 2200) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("on");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("on"), ms);
}

/* ---------- model helpers ---------- */
const FONTS = {
  system: '-apple-system, "SF Pro Display", system-ui, sans-serif',
  rounded: 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, Menlo, monospace',
  impact: 'Impact, "Arial Black", sans-serif',
};
function blankSlide() { return { id: uid("sld"), background: { type: "color", color: "#000000" }, layers: [], note: "" }; }
function imageLayer(src, name, opts = {}) {
  return Object.assign({ id: uid("img"), type: "image", name: name || "image", src, x: 0, y: 0, w: W, h: H,
    fit: "cover", focus_x: 50, focus_y: 50, zoom: 1, radius: 0, opacity: 1, visible: true }, opts);
}
function textLayer(opts = {}) {
  return Object.assign({ id: uid("txt"), type: "text", name: "text", text: "Your text here", x: 140, y: 560, w: 800, h: 220,
    size: 64, weight: 700, color: "#FFFFFF", accent: "#22C55E", align: "center", valign: "middle", font: "system",
    lineHeight: 1.2, box: false, boxColor: "#FFFFFF", boxPad: 24, boxRadius: 18, shadow: false, opacity: 1, visible: true }, opts);
}
function shapeLayer(opts = {}) {
  return Object.assign({ id: uid("shp"), type: "shape", name: "shape", x: 340, y: 760, w: 400, h: 400,
    fill: "#22C55E", radius: 24, opacity: 1, visible: true }, opts);
}
const isScreen = (url) => url.includes("/files/screens/");

/* ---------- renderer ---------- */
const imgCache = new Map();
function loadImg(src) {
  if (!imgCache.has(src)) {
    imgCache.set(src, new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    }));
  }
  return imgCache.get(src);
}
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function paintBackground(ctx, bg) {
  bg = bg || { type: "color", color: "#000" };
  if (bg.type === "gradient" && bg.stops?.length) {
    const a = ((bg.angle ?? 180) - 90) * Math.PI / 180;
    const len = Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a));
    const cx = W / 2, cy = H / 2, dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
    const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    bg.stops.forEach((s) => g.addColorStop(clamp(s.p, 0, 1), s.c));
    ctx.fillStyle = g;
  } else ctx.fillStyle = bg.color || "#000";
  ctx.fillRect(0, 0, W, H);
}
function textRuns(text) {
  // "[[word]]" marks accent-coloured words. Returns lines of words: [{t, acc}]
  const lines = []; let acc = false;
  for (const para of String(text || "").split("\n")) {
    const words = [];
    for (const raw of para.split(/(\s+)/)) {
      if (!raw || /^\s+$/.test(raw)) continue;
      let w = raw, pieces = [];
      // split around markers within a word, e.g. "[[comeback]]."
      const parts = w.split(/(\[\[|\]\])/);
      for (const p of parts) {
        if (p === "[[") acc = true; else if (p === "]]") acc = false; else if (p) pieces.push({ t: p, acc });
      }
      if (pieces.length) words.push(pieces);
    }
    lines.push(words);
  }
  return lines;
}
function layoutText(ctx, L) {
  const font = `${L.weight || 400} ${L.size}px ${FONTS[L.font] || FONTS.system}`;
  ctx.font = font;
  const space = ctx.measureText(" ").width;
  const out = [];
  for (const words of textRuns(L.text)) {
    let line = [], lw = 0;
    for (const word of words) {
      const ww = word.reduce((s, p) => s + ctx.measureText(p.t).width, 0);
      if (line.length && lw + space + ww > L.w) { out.push({ words: line, w: lw }); line = []; lw = 0; }
      lw += (line.length ? space : 0) + ww; line.push({ pieces: word, w: ww });
    }
    out.push({ words: line, w: lw });
  }
  return { lines: out, font, space };
}
function drawText(ctx, L) {
  const { lines, font, space } = layoutText(ctx, L);
  const lh = L.size * (L.lineHeight || 1.2);
  const total = lines.length * lh;
  let y0 = L.y;
  if (L.valign === "middle") y0 = L.y + (L.h - total) / 2;
  else if (L.valign === "bottom") y0 = L.y + L.h - total;
  ctx.font = font; ctx.textBaseline = "middle";
  const xFor = (w) => L.align === "left" ? L.x : L.align === "right" ? L.x + L.w - w : L.x + (L.w - w) / 2;
  if (L.box) {
    const pad = L.boxPad ?? 24;
    ctx.fillStyle = L.boxColor || "#fff";
    lines.forEach((ln, i) => {
      if (!ln.words.length) return;
      const x = xFor(ln.w);
      rr(ctx, x - pad, y0 + i * lh - pad * 0.35, ln.w + pad * 2, lh + pad * 0.7, L.boxRadius ?? 16); ctx.fill();
    });
  }
  if (L.shadow) { ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = L.size * 0.25; ctx.shadowOffsetY = L.size * 0.04; }
  lines.forEach((ln, i) => {
    let x = xFor(ln.w); const y = y0 + i * lh + lh / 2;
    ln.words.forEach((wd, wi) => {
      if (wi) x += space;
      for (const p of wd.pieces) {
        ctx.fillStyle = p.acc ? (L.accent || "#22C55E") : (L.color || "#fff");
        ctx.fillText(p.t, x, y); x += ctx.measureText(p.t).width;
      }
    });
  });
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
}
function drawImageLayer(ctx, L, im) {
  if (!im) { ctx.fillStyle = "#333"; ctx.fillRect(L.x, L.y, L.w, L.h); return; }
  const iw = im.naturalWidth, ih = im.naturalHeight, z = L.zoom || 1;
  const s = (L.fit === "contain" ? Math.min(L.w / iw, L.h / ih) : Math.max(L.w / iw, L.h / ih)) * z;
  const dw = iw * s, dh = ih * s;
  const dx = L.x + (L.w - dw) * ((L.focus_x ?? 50) / 100);
  const dy = L.y + (L.h - dh) * ((L.focus_y ?? 50) / 100);
  ctx.save();
  rr(ctx, L.x, L.y, L.w, L.h, L.radius || 0); ctx.clip();
  ctx.drawImage(im, dx, dy, dw, dh);
  ctx.restore();
}
async function renderSlide(slide, canvas, scale) {
  const ims = await Promise.all(slide.layers.map((l) => l.type === "image" && l.src ? loadImg(l.src) : null));
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingQuality = "high";
  paintBackground(ctx, slide.background);
  slide.layers.forEach((L, i) => {
    if (L.visible === false) return;
    ctx.globalAlpha = L.opacity ?? 1;
    if (L.type === "image") drawImageLayer(ctx, L, ims[i]);
    else if (L.type === "shape") { ctx.fillStyle = L.fill || "#fff"; rr(ctx, L.x, L.y, L.w, L.h, L.radius); ctx.fill(); }
    else if (L.type === "text") drawText(ctx, L);
    ctx.globalAlpha = 1;
  });
  return canvas;
}
async function slideJPEG(slide) {
  const c = document.createElement("canvas");
  await renderSlide(slide, c, 1);
  return c.toDataURL("image/jpeg", 0.95);
}

/* ---------- state ---------- */
const S = {
  show: null, cur: 0, sel: null, picked: new Set(), hist: [], fut: [], saveT: null, saving: false,
  media: null, templates: null, scale: 0.4, zoomMode: "fit", safe: false,
};
const slide = () => S.show?.slides[S.cur];
const layer = () => slide()?.layers.find((l) => l.id === S.sel);

/* ---------- router ---------- */
window.addEventListener("hashchange", route);
async function route() {
  const h = location.hash.replace(/^#\/?/, "");
  const [view, id] = h.split("/");
  $$("#nav a").forEach((a) => a.classList.toggle("on", a.dataset.nav === (view || "home")));
  if (view !== "edit") { await flushSave(); S.show = null; }
  if (view === "edit") {
    const target = id || localStorage.getItem("lastShow");
    if (!target) return (location.hash = "#/");
    return openEditor(target);
  }
  if (view === "media") return mediaPage();
  if (view === "templates") return templatesPage();
  if (view === "settings") return settingsPage();
  return homePage();
}

/* ---------- home ---------- */
async function homePage() {
  const shows = await api.get("/api/slideshows");
  const m = $("#main");
  m.innerHTML = `<div class="page">
    <div class="row"><div><h1>Slideshows</h1><p class="sub">${shows.length} slideshow${shows.length === 1 ? "" : "s"}. Everything is saved on this computer.</p></div>
    <div class="spacer"></div>
    <button class="btn" id="from-photos">${ic("image")}New from photos</button>
    <button class="btn primary" id="new-show">${ic("plus")}New slideshow</button></div>
    <div class="grid" id="cards">
      <div class="card new" id="new-card"><div class="thumb">${ic("plus")}</div><div class="meta"><b>Blank slideshow</b><small>5 empty slides</small></div></div>
    </div></div>`;
  const grid = $("#cards");
  for (const s of shows) {
    const el = document.createElement("div"); el.className = "card";
    const when = new Date((s.updated || 0) * 1000);
    el.innerHTML = `<div class="thumb"><canvas></canvas><div class="acts">
        <button title="Duplicate" data-a="dup">${ic("dup")}</button><button title="Delete" data-a="del">${ic("trash")}</button></div></div>
      <div class="meta"><b>${esc(s.title)}</b><small>${s.slides.length} slides · ${when.toLocaleDateString(undefined, { month: "short", day: "numeric" })} ${when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small></div>`;
    el.onclick = (e) => {
      const a = e.target.closest("[data-a]")?.dataset.a;
      if (a === "dup") return duplicateShow(s);
      if (a === "del") return confirmBox(`Delete "${s.title}"?`, "It moves to data/trash, so you can get it back.", "Delete", async () => { await api.del(`/api/slideshows/${s.id}`); homePage(); });
      location.hash = `#/edit/${s.id}`;
    };
    grid.appendChild(el);
    if (s.slides[0]) renderSlide(s.slides[0], $("canvas", el), 0.2);
  }
  const create = async (slides) => {
    const s = await api.post("/api/slideshows", { title: "Untitled slideshow", caption: "", hashtags: "", slides });
    location.hash = `#/edit/${s.id}`;
  };
  $("#new-show").onclick = $("#new-card").onclick = () => create(Array.from({ length: 5 }, blankSlide));
  $("#from-photos").onclick = () => assetPicker({ multi: true, title: "Pick photos, one per slide (in click order)", onPick: (items) => create(items.map(slideFromAsset)) });
}
async function duplicateShow(s) {
  const copy = clone(s); delete copy.id; delete copy.set_folder; copy.title = s.title + " (copy)";
  copy.slides.forEach((sl) => { sl.id = uid("sld"); sl.layers.forEach((l) => (l.id = uid(l.type.slice(0, 3)))); });
  await api.post("/api/slideshows", copy); homePage();
}
function slideFromAsset(a) {
  const sl = blankSlide();
  if (isScreen(a.url)) { sl.background.color = "#0E0E12"; sl.layers.push(imageLayer(a.url, a.name, { fit: "contain" })); }
  else sl.layers.push(imageLayer(a.url, a.name));
  return sl;
}

/* ---------- editor ---------- */
async function openEditor(id) {
  if (S.show?.id === id) return;
  await flushSave();
  try { S.show = await api.get(`/api/slideshows/${id}`); } catch { toast("Slideshow not found"); location.hash = "#/"; return; }
  localStorage.setItem("lastShow", id);
  S.show.slides.forEach((sl) => { sl.layers ||= []; sl.background ||= { type: "color", color: "#000000" }; });
  S.cur = 0; S.sel = null; S.picked.clear(); S.hist = [JSON.stringify(S.show)]; S.fut = [];
  const m = $("#main");
  m.innerHTML = `
  <div class="topbar">
    <button class="btn ghost icon" onclick="location.hash='#/'">${ic("back")}</button>
    <input class="title" id="title" value="${esc(S.show.title)}" spellcheck="false">
    <div class="spacer"></div>
    <span class="chip">${ic("tiktok")}TikTok 9:16</span>
    <div class="spacer"></div>
    <span class="saved" id="saved">Saved</span>
    <button class="btn" id="post-btn">${ic("info")}Post text</button>
    <div class="dd"><button class="btn" id="dl-btn">${ic("download")}Download ${ic("down")}</button></div>
  </div>
  <div class="toolbar">
    <button class="btn" data-t="text">${ic("text")}Text</button>
    <button class="btn" data-t="image">${ic("upload")}Upload</button>
    <button class="btn" data-t="assets">${ic("folder")}Assets</button>
    <button class="btn" data-t="stock">${ic("search")}Stock</button>
    <button class="btn" data-t="shape">${ic("square")}Shape</button>
    <button class="btn" data-t="template">${ic("copy")}Templates</button>
    <div class="sep"></div>
    <button class="btn icon" data-t="undo" title="Undo (⌘Z)">${ic("undo")}</button>
    <button class="btn icon" data-t="redo" title="Redo (⇧⌘Z)">${ic("redo")}</button>
    <div class="spacer"></div>
    <button class="btn" data-t="safe" title="Show where TikTok's buttons and caption sit">${ic("grid")}Safe zones</button>
  </div>
  <div class="work">
    <div class="rail" id="rail"><div class="list" id="rail-list"></div>
      <div class="foot"><button class="btn" id="sl-add" title="New slide">${ic("plus")}</button>
      <button class="btn" id="sl-dup" title="Duplicate slide">${ic("dup")}</button>
      <button class="btn" id="sl-del" title="Delete slide">${ic("trash")}</button></div></div>
    <div class="stage-wrap" id="stage-wrap">
      <div class="stage" id="stage"><canvas id="cv"></canvas><div class="overlay" id="ov"></div>
        <div class="safe" style="left:0;right:0;top:0;height:10%"></div>
        <div class="safe" style="left:0;right:0;bottom:0;height:20%"></div>
        <div class="safe" style="right:0;top:45%;bottom:20%;width:13%"></div></div>
      <div class="zoomctl"><button class="btn sm ghost" data-z="fit">Fit</button><button class="btn sm ghost" data-z="0.5">50%</button><button class="btn sm ghost" data-z="0.75">75%</button></div>
    </div>
    <aside class="side" id="side"></aside>
  </div>`;
  $("#title").oninput = (e) => { S.show.title = e.target.value; changed(true); };
  $("#title").onchange = () => commit();
  $$(".toolbar [data-t]").forEach((b) => (b.onclick = () => tool(b.dataset.t)));
  $("#sl-add").onclick = () => addSlide(blankSlide());
  $("#sl-dup").onclick = dupSlide;
  $("#sl-del").onclick = delSlide;
  $("#dl-btn").onclick = (e) => { e.stopPropagation(); downloadMenu(); };
  $("#post-btn").onclick = postTextModal;
  $$(".zoomctl [data-z]").forEach((b) => (b.onclick = () => { S.zoomMode = b.dataset.z; fitStage(); }));
  setupStage();
  new ResizeObserver(fitStage).observe($("#stage-wrap"));
  fitStage(); renderRail(); renderSide(); drawStage();
}
function tool(t) {
  if (t === "text") addLayer(textLayer());
  else if (t === "shape") addLayer(shapeLayer());
  else if (t === "image") pickFiles(async (items) => items.forEach((a) => addImage(a)));
  else if (t === "assets") assetPicker({ multi: true, onPick: (items) => insertAssets(items) });
  else if (t === "stock") assetPicker({ multi: true, tab: "Stock", onPick: (items) => insertAssets(items) });
  else if (t === "template") templateMenu();
  else if (t === "undo") undo();
  else if (t === "redo") redo();
  else if (t === "safe") { S.safe = !S.safe; $("#stage").classList.toggle("show-safe", S.safe); }
}
function insertAssets(items) {
  if (items.length === 1) return addImage(items[0]);
  // several: one new slide each, after the current one
  items.forEach((a, i) => S.show.slides.splice(S.cur + 1 + i, 0, slideFromAsset(a)));
  S.cur += 1; S.sel = null; commit(); renderRail(); renderSide(); drawStage();
  toast(`Added ${items.length} slides`);
}
function addImage(a) {
  const L = layer();
  if (L?.type === "image") { L.src = a.url; L.name = a.name; commit(); return refresh(); }
  const sl = slide();
  const screen = isScreen(a.url);
  if (screen && !sl.layers.length) sl.background = { type: "color", color: "#0E0E12" };
  addLayer(imageLayer(a.url, a.name, screen ? { fit: "contain" } : {}));
}
function addLayer(L) { slide().layers.push(L); S.sel = L.id; commit(); refresh(); }
function addSlide(sl, at = S.cur + 1) { S.show.slides.splice(at, 0, sl); S.cur = at; S.sel = null; commit(); renderRail(); renderSide(); drawStage(); }
function dupSlide() {
  const c = clone(slide()); c.id = uid("sld"); c.layers.forEach((l) => (l.id = uid(l.type.slice(0, 3))));
  addSlide(c);
}
function delSlide() {
  if (S.show.slides.length <= 1) return toast("A slideshow needs at least one slide");
  S.show.slides.splice(S.cur, 1); S.cur = Math.min(S.cur, S.show.slides.length - 1); S.sel = null;
  S.picked.clear(); commit(); renderRail(); renderSide(); drawStage();
}
function refresh() { renderSide(); drawStage(); thumbSoon(); }

/* history + save */
function commit() {
  const snap = JSON.stringify(S.show);
  if (S.hist[S.hist.length - 1] !== snap) { S.hist.push(snap); if (S.hist.length > 150) S.hist.shift(); S.fut = []; }
  changed();
}
function undo() { if (S.hist.length < 2) return; S.fut.push(S.hist.pop()); restore(S.hist[S.hist.length - 1]); }
function redo() { if (!S.fut.length) return; const s = S.fut.pop(); S.hist.push(s); restore(s); }
function restore(snap) {
  S.show = JSON.parse(snap); S.cur = Math.min(S.cur, S.show.slides.length - 1);
  if (!layer()) S.sel = null;
  $("#title").value = S.show.title; changed(); renderRail(); renderSide(); drawStage();
}
function changed() {
  $("#saved") && ($("#saved").textContent = "Saving…");
  clearTimeout(S.saveT); S.saveT = setTimeout(save, 500);
}
async function save() {
  clearTimeout(S.saveT); S.saveT = null;
  if (!S.show) return;
  try { await api.put(`/api/slideshows/${S.show.id}`, S.show); $("#saved") && ($("#saved").textContent = "Saved"); }
  catch (e) { $("#saved") && ($("#saved").textContent = "Not saved: " + e.message); }
}
async function flushSave() { if (S.saveT) await save(); }
window.addEventListener("beforeunload", () => { if (S.saveT && S.show) fetch(`/api/slideshows/${S.show.id}`, { method: "PUT", body: JSON.stringify(S.show), keepalive: true }); });

/* rail */
function renderRail() {
  const list = $("#rail-list"); if (!list) return;
  list.innerHTML = "";
  $("#rail").classList.toggle("selecting", S.picked.size > 0);
  S.show.slides.forEach((sl, i) => {
    const el = document.createElement("div");
    el.className = "sl" + (i === S.cur ? " on" : "") + (S.picked.has(sl.id) ? " picked" : "");
    el.draggable = true; el.dataset.i = i;
    el.innerHTML = `<canvas></canvas><span class="n">${i + 1}</span><span class="ck" title="Select for download">${ic("check")}</span>`;
    el.onclick = (e) => {
      if (e.target.closest(".ck") || e.metaKey || e.shiftKey) {
        S.picked.has(sl.id) ? S.picked.delete(sl.id) : S.picked.add(sl.id);
        return renderRail();
      }
      S.cur = i; S.sel = null; renderRail(); renderSide(); drawStage();
    };
    el.ondragstart = (e) => { e.dataTransfer.setData("text/slide", String(i)); e.dataTransfer.effectAllowed = "move"; };
    el.ondragover = (e) => { if (e.dataTransfer.types.includes("text/slide")) { e.preventDefault(); el.classList.add("drop-before"); } };
    el.ondragleave = () => el.classList.remove("drop-before");
    el.ondrop = (e) => {
      el.classList.remove("drop-before");
      const from = +e.dataTransfer.getData("text/slide"); if (isNaN(from)) return;
      e.preventDefault(); e.stopPropagation();
      let to = i; const [m] = S.show.slides.splice(from, 1); if (from < to) to--;
      S.show.slides.splice(to, 0, m); S.cur = to; commit(); renderRail(); drawStage();
    };
    list.appendChild(el);
    renderSlide(sl, $("canvas", el), 0.1 * (devicePixelRatio || 1));
  });
}
function thumbSoon() {
  clearTimeout(thumbSoon.t);
  thumbSoon.t = setTimeout(() => {
    const c = $(`#rail-list .sl[data-i="${S.cur}"] canvas`);
    if (c && slide()) renderSlide(slide(), c, 0.1 * (devicePixelRatio || 1));
  }, 250);
}

/* stage */
function fitStage() {
  const wrap = $("#stage-wrap"); if (!wrap) return;
  const fit = Math.min((wrap.clientWidth - 60) / W, (wrap.clientHeight - 70) / H);
  S.scale = S.zoomMode === "fit" ? Math.max(fit, 0.1) : +S.zoomMode;
  const st = $("#stage"); st.style.width = W * S.scale + "px"; st.style.height = H * S.scale + "px";
  drawStage();
}
let drawing = false, drawAgain = false;
async function drawStage() {
  const cv = $("#cv"); if (!cv || !slide()) return;
  if (drawing) { drawAgain = true; return; }
  drawing = true;
  const off = document.createElement("canvas");
  await renderSlide(slide(), off, S.scale * (devicePixelRatio || 1));
  cv.width = off.width; cv.height = off.height; cv.getContext("2d").drawImage(off, 0, 0);
  drawing = false;
  drawOverlay();
  if (drawAgain) { drawAgain = false; drawStage(); }
}
function drawOverlay(guides = []) {
  const ov = $("#ov"); if (!ov) return;
  const k = S.scale; ov.innerHTML = "";
  const L = layer();
  if (L) {
    const b = document.createElement("div"); b.className = "sel";
    Object.assign(b.style, { left: L.x * k + "px", top: L.y * k + "px", width: L.w * k + "px", height: L.h * k + "px" });
    for (const h of ["nw", "n", "ne", "e", "se", "s", "sw", "w"]) {
      const d = document.createElement("div"); d.className = "h"; d.dataset.h = h;
      const px = h.includes("w") ? 0 : h.includes("e") ? 100 : 50, py = h.includes("n") ? 0 : h.includes("s") ? 100 : 50;
      Object.assign(d.style, { left: `calc(${px}% - 5px)`, top: `calc(${py}% - 5px)`, cursor: h + "-resize" });
      b.appendChild(d);
    }
    ov.appendChild(b);
  }
  for (const g of guides) {
    const d = document.createElement("div"); d.className = "guide";
    Object.assign(d.style, g.v ? { left: g.v * k + "px", top: 0, bottom: 0, width: "1px" } : { top: g.h * k + "px", left: 0, right: 0, height: "1px" });
    ov.appendChild(d);
  }
}
function hit(x, y) {
  const ls = slide().layers;
  for (let i = ls.length - 1; i >= 0; i--) {
    const L = ls[i];
    if (L.visible !== false && !L.locked && x >= L.x && x <= L.x + L.w && y >= L.y && y <= L.y + L.h) return L;
  }
  return null;
}
function snap(L, mode) {
  const T = 10 / S.scale * 0.4, guides = [];
  const xs = [[0, 0], [W / 2, 0.5], [W, 1]], ys = [[0, 0], [H / 2, 0.5], [H, 1]];
  if (mode === "move") {
    for (const [t] of xs) for (const f of [0, 0.5, 1]) { const e = L.x + L.w * f; if (Math.abs(e - t) < T) { L.x += t - e; guides.push({ v: t }); break; } }
    for (const [t] of ys) for (const f of [0, 0.5, 1]) { const e = L.y + L.h * f; if (Math.abs(e - t) < T) { L.y += t - e; guides.push({ h: t }); break; } }
  }
  return guides;
}
function setupStage() {
  const ov = $("#ov");
  ov.onpointerdown = (e) => {
    const r = ov.getBoundingClientRect(), k = S.scale;
    const px = (e.clientX - r.left) / k, py = (e.clientY - r.top) / k;
    const handle = e.target.dataset?.h;
    let L = handle ? layer() : hit(px, py);
    if (!L) { S.sel = null; renderSide(); drawOverlay(); return; }
    if (L.id !== S.sel) { S.sel = L.id; renderSide(); drawOverlay(); }
    const start = { x: L.x, y: L.y, w: L.w, h: L.h, px, py }; let moved = false;
    ov.setPointerCapture(e.pointerId);
    ov.onpointermove = (ev) => {
      const qx = (ev.clientX - r.left) / k, qy = (ev.clientY - r.top) / k, dx = qx - start.px, dy = qy - start.py;
      if (!moved && Math.hypot(dx, dy) < 3) return; moved = true;
      let guides = [];
      if (!handle) { L.x = Math.round(start.x + dx); L.y = Math.round(start.y + dy); if (!ev.altKey) guides = snap(L, "move"); }
      else {
        let { x, y, w, h } = start;
        if (handle.includes("e")) w = start.w + dx;
        if (handle.includes("s")) h = start.h + dy;
        if (handle.includes("w")) { w = start.w - dx; x = start.x + dx; }
        if (handle.includes("n")) { h = start.h - dy; y = start.y + dy; }
        if (ev.shiftKey && handle.length === 2) { const ar = start.w / start.h; if (w / h > ar) w = h * ar; else h = w / ar; if (handle.includes("w")) x = start.x + start.w - w; if (handle.includes("n")) y = start.y + start.h - h; }
        L.x = Math.round(x); L.y = Math.round(y); L.w = Math.max(20, Math.round(w)); L.h = Math.max(20, Math.round(h));
      }
      drawStage().then(() => drawOverlay(guides));
      syncGeom();
    };
    ov.onpointerup = () => { ov.onpointermove = ov.onpointerup = null; if (moved) { commit(); thumbSoon(); drawOverlay(); } };
  };
  ov.ondblclick = () => { const L = layer(); if (L?.type === "text") { const t = $("#f-text"); t?.focus(); t?.select(); } };
}
function syncGeom() {
  const L = layer(); if (!L) return;
  for (const k of ["x", "y", "w", "h"]) { const el = $(`#g-${k}`); if (el && document.activeElement !== el) el.value = L[k]; }
}

/* keyboard */
document.addEventListener("keydown", (e) => {
  if (!S.show) return;
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (typing) return;
  const L = layer();
  if ((e.key === "Backspace" || e.key === "Delete") && L) { e.preventDefault(); removeLayer(L.id); return; }
  if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); if (L) duplicateLayer(L); else dupSlide(); return; }
  if (e.key === "Escape") { S.sel = null; renderSide(); drawOverlay(); return; }
  if (L && e.key.startsWith("Arrow")) {
    e.preventDefault(); const d = e.shiftKey ? 10 : 1;
    if (e.key === "ArrowLeft") L.x -= d; if (e.key === "ArrowRight") L.x += d;
    if (e.key === "ArrowUp") L.y -= d; if (e.key === "ArrowDown") L.y += d;
    drawStage(); syncGeom(); clearTimeout(S.nudgeT); S.nudgeT = setTimeout(() => { commit(); thumbSoon(); }, 300); return;
  }
  if (!L && (e.key === "ArrowDown" || e.key === "ArrowRight") && S.cur < S.show.slides.length - 1) { S.cur++; S.sel = null; renderRail(); renderSide(); drawStage(); }
  if (!L && (e.key === "ArrowUp" || e.key === "ArrowLeft") && S.cur > 0) { S.cur--; S.sel = null; renderRail(); renderSide(); drawStage(); }
});
function removeLayer(id) { const sl = slide(); sl.layers = sl.layers.filter((l) => l.id !== id); if (S.sel === id) S.sel = null; commit(); refresh(); }
function duplicateLayer(L) { const c = clone(L); c.id = uid(L.type.slice(0, 3)); c.x += 30; c.y += 30; slide().layers.push(c); S.sel = c.id; commit(); refresh(); }

/* side panel */
function bind(root) {
  // inputs with data-k edit the selected layer (or slide when data-scope="slide")
  $$("[data-k]", root).forEach((el) => {
    const scope = el.dataset.scope === "slide" ? slide() : el.dataset.scope === "bg" ? slide().background : layer();
    const k = el.dataset.k, num = el.type === "number" || el.type === "range";
    const set = () => {
      let v = el.type === "checkbox" ? el.checked : num ? parseFloat(el.value) : el.value;
      if (num && isNaN(v)) return;
      if (el.dataset.div) v = v / +el.dataset.div;
      scope[k] = v;
      const out = el.parentElement.querySelector(".val"); if (out) out.textContent = el.value;
      if (el.dataset.pair) { const p = $(`[data-k="${k}"][data-pair]:not([type="${el.type}"])`, root); if (p) p.value = el.value; }
      drawStage(); thumbSoon(); changed();
      if (k === "name") renderLayers();
    };
    el.addEventListener("input", set);
    el.addEventListener("change", () => { set(); commit(); });
  });
  $$(".seg", root).forEach((seg) => {
    const scope = seg.dataset.scope === "bg" ? slide().background : layer();
    $$("button", seg).forEach((b) => b.onclick = () => {
      scope[seg.dataset.seg] = isNaN(+b.dataset.v) || b.dataset.v === "" ? b.dataset.v : +b.dataset.v;
      commit(); refresh();
    });
  });
}
const colorField = (label, k, val, scope = "") =>
  `<div class="field"><label>${label}</label><span class="swatch"><input type="color" data-k="${k}" data-pair="1" ${scope} value="${esc(toHex(val))}"></span>
   <input type="text" data-k="${k}" data-pair="1" ${scope} value="${esc(val)}" spellcheck="false"></div>`;
const rangeField = (label, k, val, min, max, step = 1, extra = "") =>
  `<div class="field"><label>${label}</label><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${val}" ${extra}><span class="val">${val}</span></div>`;
const seg = (key, cur, opts, scope = "") =>
  `<div class="seg" data-seg="${key}" ${scope}>${opts.map(([v, l]) => `<button data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
function toHex(c) { if (/^#[0-9a-f]{6}$/i.test(c || "")) return c; if (/^#[0-9a-f]{3}$/i.test(c || "")) return "#" + [...c.slice(1)].map((x) => x + x).join(""); return "#000000"; }

function renderSide() {
  const side = $("#side"); if (!side || !slide()) return;
  const sl = slide(), bg = sl.background, L = layer();
  let html = `<section><h3>Design<span class="spacer"></span><small style="color:var(--muted)">Slide ${S.cur + 1} of ${S.show.slides.length}</small></h3>
    <h4>Background</h4>
    <div class="field">${seg("type", bg.type, [["color", "Color"], ["gradient", "Gradient"]], 'data-scope="bg"')}</div>`;
  if (bg.type === "gradient") {
    bg.stops ||= [{ c: "#1B5E3B", p: 0 }, { c: "#0F4D47", p: 0.45 }, { c: "#0E0E12", p: 1 }];
    html += bg.stops.map((s, i) => `<div class="field"><label>Stop ${i + 1}</label><span class="swatch"><input type="color" data-stop="${i}" value="${toHex(s.c)}"></span>
      <input type="text" data-stop="${i}" value="${esc(s.c)}"><input type="number" data-stopp="${i}" min="0" max="100" value="${Math.round(s.p * 100)}"></div>`).join("") +
      rangeField("Angle", "angle", bg.angle ?? 180, 0, 360, 1, 'data-scope="bg"');
  } else html += colorField("Color", "color", bg.color || "#000000", 'data-scope="bg"');
  html += `<h4 style="margin-top:14px">On-screen text (add in TikTok)</h4>
    <textarea class="ta" data-k="note" data-scope="slide" placeholder="The line you'll type in TikTok for this slide">${esc(sl.note || "")}</textarea></section>`;

  if (L) html += layerPanel(L);
  else html += `<section><p class="hint" style="margin:0">Select a layer to edit it. Drag photos in from your files, or use Assets / Stock.</p></section>`;
  html += `<section><h3>Layers</h3><div class="layers" id="layers"></div></section>`;
  side.innerHTML = html;
  bind(side);
  $$("[data-stop]", side).forEach((el) => el.addEventListener("input", () => { bg.stops[+el.dataset.stop].c = el.value; drawStage(); thumbSoon(); changed(); }));
  $$("[data-stop]", side).forEach((el) => el.addEventListener("change", () => { commit(); renderSide(); }));
  $$("[data-stopp]", side).forEach((el) => el.addEventListener("change", () => { bg.stops[+el.dataset.stopp].p = clamp(+el.value / 100, 0, 1); commit(); drawStage(); thumbSoon(); }));
  $$("[data-act]", side).forEach((b) => (b.onclick = () => layerAction(b.dataset.act)));
  renderLayers();
}
function layerPanel(L) {
  const geo = `<div class="grid2">${["x", "y", "w", "h"].map((k) => `<div class="mini">${k.toUpperCase()}<input id="g-${k}" type="number" data-k="${k}" value="${L[k]}"></div>`).join("")}</div>`;
  let h = `<section><h3>${L.type === "image" ? "Image" : L.type === "text" ? "Text" : "Shape"}<span class="spacer"></span>
    <button class="btn sm ghost icon" data-act="dup" title="Duplicate (⌘D)">${ic("dup")}</button>
    <button class="btn sm ghost icon danger" data-act="del" title="Delete (⌫)">${ic("trash")}</button></h3>
    <div class="field"><label>Name</label><input type="text" data-k="name" value="${esc(L.name || "")}"></div>`;
  if (L.type === "text") {
    h += `<textarea class="ta" id="f-text" data-k="text" style="margin-bottom:10px">${esc(L.text)}</textarea>
      <p class="hint" style="margin:-4px 0 10px">Wrap words in [[double brackets]] for the accent colour.</p>
      <div class="field"><label>Font</label><select data-k="font">${Object.keys(FONTS).map((f) => `<option ${L.font === f ? "selected" : ""}>${f}</option>`).join("")}</select></div>
      <div class="field"><label>Size</label><input type="number" data-k="size" value="${L.size}"><label style="width:auto">Weight</label>
        <select data-k="weight">${[300, 400, 500, 600, 700, 800, 900].map((w) => `<option ${+L.weight === w ? "selected" : ""}>${w}</option>`).join("")}</select></div>
      ${colorField("Color", "color", L.color)}${colorField("Accent", "accent", L.accent || "#22C55E")}
      <div class="field"><label>Align</label>${seg("align", L.align, [["left", "Left"], ["center", "Center"], ["right", "Right"]])}</div>
      <div class="field"><label>Vertical</label>${seg("valign", L.valign, [["top", "Top"], ["middle", "Mid"], ["bottom", "Bottom"]])}</div>
      ${rangeField("Line ht", "lineHeight", L.lineHeight, 0.8, 2, 0.05)}
      <div class="field"><label>Box</label><input type="checkbox" data-k="box" ${L.box ? "checked" : ""}><label style="width:auto">Shadow</label><input type="checkbox" data-k="shadow" ${L.shadow ? "checked" : ""}></div>
      ${L.box ? colorField("Box color", "boxColor", L.boxColor || "#FFFFFF") + rangeField("Box pad", "boxPad", L.boxPad ?? 24, 0, 80) + rangeField("Box radius", "boxRadius", L.boxRadius ?? 16, 0, 60) : ""}`;
  } else if (L.type === "image") {
    h += `<div class="field"><label>Fit</label>${seg("fit", L.fit, [["cover", "Fill"], ["contain", "Fit"]])}</div>
      ${rangeField("Zoom", "zoom", L.zoom ?? 1, 0.3, 3, 0.01)}
      ${rangeField("Focus X", "focus_x", L.focus_x ?? 50, 0, 100)}
      ${rangeField("Focus Y", "focus_y", L.focus_y ?? 50, 0, 100)}
      ${rangeField("Radius", "radius", L.radius || 0, 0, 120)}
      <div class="row" style="gap:6px;margin:4px 0 10px">
        <button class="btn sm" data-act="replace">${ic("image")}Replace</button>
        <button class="btn sm" data-act="fill">Full-bleed</button>
        <button class="btn sm" data-act="reset">Reset crop</button></div>`;
  } else {
    h += colorField("Fill", "fill", L.fill) + rangeField("Radius", "radius", L.radius || 0, 0, 400);
  }
  h += rangeField("Opacity", "opacity", L.opacity ?? 1, 0, 1, 0.01) + `<h4 style="margin-top:6px">Position</h4>${geo}
    <div class="row" style="gap:6px"><button class="btn sm" data-act="cx">Center H</button><button class="btn sm" data-act="cy">Center V</button></div></section>`;
  return h;
}
function layerAction(a) {
  const L = layer(); if (!L) return;
  if (a === "del") return removeLayer(L.id);
  if (a === "dup") return duplicateLayer(L);
  if (a === "replace") return assetPicker({ multi: false, onPick: ([it]) => { L.src = it.url; L.name = it.name; commit(); refresh(); } });
  if (a === "fill") Object.assign(L, { x: 0, y: 0, w: W, h: H, radius: 0 });
  if (a === "reset") Object.assign(L, { zoom: 1, focus_x: 50, focus_y: 50 });
  if (a === "cx") L.x = Math.round((W - L.w) / 2);
  if (a === "cy") L.y = Math.round((H - L.h) / 2);
  commit(); refresh();
}
function renderLayers() {
  const box = $("#layers"); if (!box) return;
  const ls = slide().layers;
  box.innerHTML = ls.length ? "" : `<p class="hint" style="margin:0">No layers yet.</p>`;
  [...ls].reverse().forEach((L) => {
    const el = document.createElement("div");
    el.className = "ly" + (L.id === S.sel ? " on" : "") + (L.visible === false ? " off" : "");
    el.draggable = true;
    const thumb = L.type === "image" ? `<img src="${esc(L.src)}">` : L.type === "text" ? "T" : `<span style="width:18px;height:18px;border-radius:4px;background:${esc(L.fill)}"></span>`;
    el.innerHTML = `<span class="lt">${thumb}</span><span class="nm">${esc(L.name || L.type)}</span>
      <button data-a="vis" title="Show/hide">${ic(L.visible === false ? "eyeoff" : "eye")}</button>`;
    el.onclick = (e) => {
      if (e.target.closest('[data-a="vis"]')) { L.visible = L.visible === false; commit(); return refresh(); }
      S.sel = L.id; renderSide(); drawOverlay();
    };
    el.ondragstart = (e) => e.dataTransfer.setData("text/layer", L.id);
    el.ondragover = (e) => { if (e.dataTransfer.types.includes("text/layer")) { e.preventDefault(); el.classList.add("drop-before"); } };
    el.ondragleave = () => el.classList.remove("drop-before");
    el.ondrop = (e) => {
      e.preventDefault(); e.stopPropagation(); el.classList.remove("drop-before");
      const id = e.dataTransfer.getData("text/layer"); if (!id || id === L.id) return;
      const arr = slide().layers, from = arr.findIndex((l) => l.id === id), [m] = arr.splice(from, 1);
      const to = arr.findIndex((l) => l.id === L.id) + 1; // dropping "before" in the reversed list = above
      arr.splice(to, 0, m); commit(); refresh();
    };
    box.appendChild(el);
  });
}

/* ---------- download / export ---------- */
function downloadMenu() {
  closeMenus();
  const dd = $("#dl-btn").parentElement, n = S.picked.size;
  const m = document.createElement("div"); m.className = "menu";
  m.innerHTML = `
    <button data-d="all">${ic("download")}All slides (.zip)<small>${S.show.slides.length}</small></button>
    <button data-d="picked" ${n ? "" : "disabled style='opacity:.45'"}>${ic("check")}Selected slides (.zip)<small>${n || "⌘-click slides"}</small></button>
    <button data-d="one">${ic("image")}This slide (.jpg)<small>#${S.cur + 1}</small></button>
    <button data-d="each">${ic("download")}All slides as separate .jpgs</button>
    <hr>
    <button data-d="set">${ic("finder")}Save to folder (AirDrop)…</button>`;
  dd.appendChild(m);
  m.onclick = (e) => {
    const d = e.target.closest("[data-d]")?.dataset.d; if (!d) return;
    closeMenus();
    if (d === "all") exportZip(S.show.slides.map((s, i) => i));
    if (d === "picked" && n) exportZip(S.show.slides.map((s, i) => (S.picked.has(s.id) ? i : -1)).filter((i) => i >= 0));
    if (d === "one") downloadSingles([S.cur]);
    if (d === "each") downloadSingles(S.show.slides.map((s, i) => i));
    if (d === "set") setFolderModal();
  };
}
function closeMenus() { $$(".menu").forEach((m) => m.remove()); }
document.addEventListener("click", (e) => { if (!e.target.closest(".menu")) closeMenus(); });
function busy(msg) { const b = document.createElement("div"); b.className = "busy"; b.textContent = msg; document.body.appendChild(b); return () => b.remove(); }
async function renderIdx(idx) {
  const out = [];
  for (const i of idx) out.push({ n: i + 1, data: await slideJPEG(S.show.slides[i]) });
  return out;
}
function fileBase() { return (S.show.title || "slideshow").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "slideshow"; }
async function downloadSingles(idx) {
  await flushSave();
  const done = busy("Rendering…");
  try {
    for (const s of await renderIdx(idx)) {
      const a = document.createElement("a"); a.href = s.data; a.download = `${fileBase()}-${String(s.n).padStart(2, "0")}.jpg`; a.click();
      await new Promise((r) => setTimeout(r, 250));
    }
  } finally { done(); }
}
async function exportZip(idx, setFolder) {
  await flushSave();
  const done = busy(`Rendering ${idx.length} slide${idx.length === 1 ? "" : "s"}…`);
  try {
    const slides = await renderIdx(idx);
    const r = await api.post(`/api/slideshows/${S.show.id}/export`, { slides, set_folder: setFolder?.name, replace_folder: setFolder?.replace });
    if (setFolder) {
      S.show.set_folder = r && setFolder.name;
      toast(`Saved ${slides.length} slides to data/sets/${setFolder.name}/final`);
      await api.post("/api/reveal", { set_folder: setFolder.name });
    } else {
      const a = document.createElement("a"); a.href = r.zip + "?dl=1"; a.download = r.zip_name; a.click();
      toast(`Downloaded ${slides.length} slides`);
    }
  } catch (e) { toast("Export failed: " + e.message, 4000); }
  finally { done(); }
}
async function setFolderModal() {
  const sets = await api.get("/api/sets");
  const today = new Date().toISOString().slice(0, 10);
  const def = S.show.set_folder || `${today}-${fileBase()}`;
  modal({
    title: "Save to folder", small: true,
    body: `<p class="hint" style="margin:0 0 10px">Writes 01.jpg, 02.jpg… into <b>data/sets/&lt;folder&gt;/final/</b> and opens the folder, ready to AirDrop or upload. Also writes post.md if the folder has none.</p>
      <input class="in" id="sf" list="sf-list" value="${esc(def)}"><datalist id="sf-list">${sets.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>
      <label class="check"><input type="checkbox" id="sf-all" checked> All slides ${S.picked.size ? `(uncheck for the ${S.picked.size} selected)` : ""}</label>
      <label class="check"><input type="checkbox" id="sf-rep" checked> Clear old .jpgs in final/ first</label>`,
    ok: "Save & open folder",
    onOk: () => {
      const name = $("#sf").value.trim(); if (!name) return false;
      const all = $("#sf-all").checked || !S.picked.size;
      const idx = S.show.slides.map((s, i) => (all || S.picked.has(s.id) ? i : -1)).filter((i) => i >= 0);
      exportZip(idx, { name, replace: $("#sf-rep").checked });
    },
  });
}
function postTextModal() {
  const sl = S.show.slides;
  modal({
    title: "Post text", small: false,
    body: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
      <div><h4>Caption</h4><textarea class="ta" id="pt-cap" rows="3">${esc(S.show.caption || "")}</textarea>
        <h4 style="margin-top:12px">Hashtags</h4><input class="in" id="pt-tags" value="${esc(S.show.hashtags || "")}">
        <h4 style="margin-top:12px">Slide text (type these in TikTok)</h4>
        ${sl.map((s, i) => `<div class="field"><label>Slide ${i + 1}</label><input type="text" data-note="${i}" value="${esc(s.note || "")}"></div>`).join("")}</div>
      <div><h4>Copy-ready</h4><div class="copybox" id="pt-out"></div>
        <div class="row" style="margin-top:10px"><button class="btn" id="pt-copy-cap">${ic("copy")}Copy caption + tags</button><button class="btn" id="pt-copy-all">${ic("copy")}Copy all</button></div></div></div>`,
    ok: "Done",
    onOpen: (root) => {
      const upd = () => {
        S.show.caption = $("#pt-cap", root).value; S.show.hashtags = $("#pt-tags", root).value;
        $$("[data-note]", root).forEach((el) => (sl[+el.dataset.note].note = el.value));
        $("#pt-out", root).textContent = allText(); changed();
      };
      root.addEventListener("input", upd); upd();
      $("#pt-copy-cap", root).onclick = () => { navigator.clipboard.writeText(`${S.show.caption} ${S.show.hashtags}`.trim()); toast("Copied caption"); };
      $("#pt-copy-all", root).onclick = () => { navigator.clipboard.writeText(allText()); toast("Copied"); };
    },
    onOk: () => { commit(); renderSide(); },
  });
}
function allText() {
  return [`Title: ${S.show.title}`, ...S.show.slides.map((s, i) => `Slide ${i + 1}: ${s.note || ""}`), `Caption: ${S.show.caption || ""}`, `Hashtags: ${S.show.hashtags || ""}`].join("\n");
}

/* ---------- templates ---------- */
// A starter end card. Select the grey box and press Replace to drop in your own screenshot.
// Content sits in x 140-940, y 200-1400 so it clears TikTok's caption bar and side buttons.
const CTA_PAGE = () => ({
  id: uid("sld"), note: "",
  background: { type: "gradient", angle: 180, stops: [{ c: "#1B5E3B", p: 0 }, { c: "#0F4D47", p: 0.45 }, { c: "#0E0E12", p: 1 }] },
  layers: [
    textLayer({ name: "headline", text: "Start your [[journey]] today.", x: 140, y: 200, w: 800, h: 180, size: 88, weight: 800, lineHeight: 1.05 }),
    imageLayer("", "screenshot (press Replace)", { x: 140, y: 405, w: 800, h: 678, radius: 40, focus_y: 0 }),
    textLayer({ name: "paragraph", text: "One or two sentences about what your app or product does and who it is for.", x: 140, y: 1110, w: 800, h: 190, size: 34, weight: 500, color: "#E4E4E7", lineHeight: 1.35 }),
    shapeLayer({ name: "pill", x: 140, y: 1310, w: 800, h: 92, radius: 46, fill: "#22C55E" }),
    textLayer({ name: "cta", text: "Download on the App Store", x: 140, y: 1310, w: 800, h: 92, size: 38, weight: 700, lineHeight: 1 }),
  ],
});
async function getTemplates() {
  if (!S.templates) {
    S.templates = await api.get("/api/templates");
    if (!S.templates.length) { S.templates = [{ id: uid("tpl"), name: "CTA page", slide: CTA_PAGE() }]; await api.put("/api/templates", S.templates); }
  }
  return S.templates;
}
function freshCopy(sl) { const c = clone(sl); c.id = uid("sld"); c.layers.forEach((l) => (l.id = uid(l.type.slice(0, 3)))); return c; }
async function templateMenu() {
  const tpls = await getTemplates();
  modal({
    title: "Slide templates",
    body: `<div class="grid" id="tpl-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))"></div>`,
    ok: "Save current slide as template", cancel: "Close",
    onOpen: (root) => {
      const g = $("#tpl-grid", root);
      tpls.forEach((t) => {
        const el = document.createElement("div"); el.className = "card";
        el.innerHTML = `<div class="thumb"><canvas></canvas></div><div class="meta"><b>${esc(t.name)}</b><small>Click to insert after slide ${S.cur + 1}</small></div>`;
        el.onclick = () => { closeModal(); addSlide(freshCopy(t.slide)); };
        g.appendChild(el); renderSlide(t.slide, $("canvas", el), 0.15);
      });
    },
    onOk: () => {
      setTimeout(() => modal({ title: "Template name", small: true, body: `<input class="in" id="tn" value="My template">`, ok: "Save",
        onOk: async () => { tpls.push({ id: uid("tpl"), name: $("#tn").value || "Template", slide: clone(slide()) }); await api.put("/api/templates", tpls); toast("Template saved"); } }), 0);
    },
  });
}
async function templatesPage() {
  const tpls = await getTemplates();
  $("#main").innerHTML = `<div class="page"><h1>Templates</h1><p class="sub">Reusable slides. Insert them from the editor's Templates button; save new ones from there too.</p><div class="grid" id="tg"></div></div>`;
  tpls.forEach((t, i) => {
    const el = document.createElement("div"); el.className = "card";
    el.innerHTML = `<div class="thumb"><canvas></canvas><div class="acts"><button data-a="del" title="Delete">${ic("trash")}</button></div></div><div class="meta"><b>${esc(t.name)}</b></div>`;
    el.onclick = (e) => { if (e.target.closest("[data-a]")) confirmBox(`Delete template "${t.name}"?`, "", "Delete", async () => { tpls.splice(i, 1); await api.put("/api/templates", tpls); templatesPage(); }); };
    $("#tg").appendChild(el); renderSlide(t.slide, $("canvas", el), 0.2);
  });
}

/* ---------- assets ---------- */
async function loadMedia(force) { if (!S.media || force) S.media = await api.get("/api/media"); return S.media; }
function pickFiles(cb) {
  const inp = $("#file-input"); inp.value = "";
  inp.onchange = async () => cb(await uploadFiles([...inp.files]));
  inp.click();
}
async function uploadFiles(files) {
  const done = busy(`Uploading ${files.length} file${files.length === 1 ? "" : "s"}…`), out = [];
  try {
    for (const f of files) {
      if (!/^image\//.test(f.type) && !/\.(heic|heif)$/i.test(f.name)) continue;
      out.push(await api.req("POST", "/api/upload", f, { "x-file-name": encodeURIComponent(f.name) }));
    }
  } catch (e) { toast("Upload failed: " + e.message, 4000); }
  finally { done(); }
  S.media = null; return out;
}
function mediaGrid(items, picked, onToggle) {
  if (!items.length) return `<div class="empty">Nothing here yet.</div>`;
  return `<div class="mgrid">${items.map((it, i) => {
    const order = picked.findIndex((p) => p.url === it.url);
    return `<div class="mi ${order >= 0 ? "picked" : ""}" data-i="${i}" title="${esc(it.name)}${it.used?.length ? "\nUsed in: " + esc(it.used.join(", ")) : ""}">
      <img loading="lazy" src="${esc(it.thumb)}"><span class="ck">${order >= 0 ? order + 1 : ""}</span>
      ${it.used?.length ? `<span class="used">used · ${esc(it.used[0])}</span>` : it.by ? `<span class="cap">${esc(it.by)}</span>` : ""}</div>`;
  }).join("")}</div>`;
}
async function assetPicker({ multi = true, title = "Assets", tab, onPick }) {
  const groups = await loadMedia();
  const picked = [];
  let cur = tab || groups[0]?.name || "Stock", stock = { q: "", page: 1, items: [], more: false };
  modal({
    title, body: `<div class="row" style="margin-bottom:14px"><div class="tabs" id="ap-tabs"></div><div class="spacer"></div>
        <button class="btn sm" id="ap-up">${ic("upload")}Upload</button></div><div id="ap-body"></div>`,
    ok: multi ? "Add" : "Use", okDisabled: true,
    onOpen: (root) => {
      const okBtn = $(".modal footer .btn.primary");
      const tabs = () => {
        $("#ap-tabs", root).innerHTML = [...S.media.map((g) => g.name), "Stock"].map((n) => `<button class="${n === cur ? "on" : ""}" data-tab="${esc(n)}">${esc(n)}${n !== "Stock" ? ` <small>${S.media.find((g) => g.name === n).items.length}</small>` : ""}</button>`).join("");
        $$("[data-tab]", root).forEach((b) => (b.onclick = () => { cur = b.dataset.tab; tabs(); body(); }));
      };
      const updOk = () => { okBtn.disabled = !picked.length; okBtn.textContent = multi ? (picked.length > 1 ? `Add ${picked.length} (one slide each)` : "Add") : "Use"; };
      const toggle = async (it) => {
        if (it.pexels) {
          const d = busy("Saving to your Pexels library…");
          try { const r = await api.post("/api/pexels/save", { id: it.pexels, alt: it.name }); it.url = r.url; it.saved = r; S.media = null; }
          catch (e) { toast("Could not save: " + e.message); return; } finally { d(); }
        }
        const k = picked.findIndex((p) => p.url === it.url);
        if (k >= 0) picked.splice(k, 1); else { if (!multi) picked.length = 0; picked.push({ url: it.url, name: it.saved?.name || it.name }); }
        updOk(); body(false);
        if (!multi) { closeModal(); onPick(picked); }
      };
      const body = (refetch = true) => {
        const b = $("#ap-body", root);
        if (cur === "Stock") {
          if (refetch || !b.querySelector(".search")) b.innerHTML = `<form class="search" id="ps"><input id="pq" placeholder="Search Pexels, e.g. coffee shop, gym at night, city rain" value="${esc(stock.q)}"><button class="btn primary">${ic("search")}Search</button></form><div id="pr"></div>`;
          $("#ps", root).onsubmit = async (e) => { e.preventDefault(); stock = { q: $("#pq", root).value, page: 1, items: [], more: false }; await stockLoad(); };
          drawStock();
          if (refetch) $("#pq", root).focus();
          return;
        }
        const items = S.media.find((g) => g.name === cur)?.items || [];
        b.innerHTML = mediaGrid(items, picked);
        $$(".mi", b).forEach((el) => (el.onclick = () => toggle(items[+el.dataset.i])));
      };
      const stockLoad = async () => {
        const r = await api.get(`/api/pexels?q=${encodeURIComponent(stock.q)}&page=${stock.page}`);
        if (r.error === "no_key") { $("#pr", root).innerHTML = `<div class="empty">Add a free Pexels API key in <a href="#/settings" onclick="closeModal()">Settings</a> to search stock photos.<br><small>pexels.com/api → Get started (takes a minute).</small></div>`; return; }
        stock.items.push(...r.photos.map((p) => ({ pexels: p.id, name: p.alt || `pexels ${p.id}`, url: `pexels:${p.id}`, thumb: p.thumb, by: p.by })));
        stock.more = r.next; drawStock();
      };
      const drawStock = () => {
        const pr = $("#pr", root); if (!pr) return;
        if (!stock.q) { pr.innerHTML = `<div class="empty">Search Pexels. Picked photos are saved into library/pexels so they stay in your library.</div>`; return; }
        pr.innerHTML = mediaGrid(stock.items, picked) + (stock.more ? `<div style="text-align:center;margin-top:14px"><button class="btn" id="pm">Load more</button></div>` : "");
        $$(".mi", pr).forEach((el) => (el.onclick = () => toggle(stock.items[+el.dataset.i])));
        $("#pm", pr) && ($("#pm", pr).onclick = () => { stock.page++; stockLoad(); });
      };
      $("#ap-up", root).onclick = () => pickFiles(async (ups) => { await loadMedia(true); cur = "Uploads"; tabs(); ups.forEach((u) => picked.push(u)); updOk(); body(); });
      tabs(); body(); updOk();
    },
    onOk: () => { if (picked.length) onPick(picked); },
  });
}
async function mediaPage() {
  const groups = await loadMedia(true);
  $("#main").innerHTML = `<div class="page"><div class="row"><div><h1>Media</h1><p class="sub">Your uploads, own photos, saved Pexels photos and screenshots. "used" shows which slideshows already use a photo.</p></div>
    <div class="spacer"></div><button class="btn primary" id="mp-up">${ic("upload")}Upload</button></div><div id="mp"></div></div>`;
  $("#mp").innerHTML = groups.map((g, gi) => `<h3 style="margin:22px 0 10px;font-size:15px">${esc(g.name)} <small style="color:var(--muted);font-weight:400">${g.items.length}</small></h3><div data-g="${gi}">${mediaGrid(g.items, [])}</div>`).join("");
  $$("[data-g] .mi").forEach((el) => (el.onclick = () => window.open(groups[+el.closest("[data-g]").dataset.g].items[+el.dataset.i].url)));
  $("#mp-up").onclick = () => pickFiles(() => mediaPage());
}

/* ---------- settings ---------- */
async function settingsPage() {
  const cfg = await api.get("/api/config");
  $("#main").innerHTML = `<div class="page" style="max-width:620px"><h1>Settings</h1><p class="sub">Stored in data/config.json on this computer. You can also set the PEXELS_API_KEY environment variable.</p>
    <h3 style="font-size:15px">Pexels API key</h3>
    <p class="hint">Needed for the Stock tab. Get one at pexels.com/api (no card). ${cfg.has_pexels_key ? "<b style='color:var(--accent)'>A key is set.</b>" : ""}</p>
    <div class="row" style="margin-top:10px"><input class="in" id="pk" placeholder="${cfg.has_pexels_key ? "•••••••• (set)" : "Paste key"}" type="password"><button class="btn primary" id="pk-save">Save</button></div>
    <h3 style="font-size:15px;margin-top:30px">Where things live</h3>
    <div class="copybox">data/slideshows/          one JSON per slideshow
data/media/               uploads (EXIF stripped)
library/photos/           your own photos: drop images in
library/pexels/           Pexels photos you picked
library/screens/          app screenshots (fit, not cropped)
data/sets/&lt;folder&gt;/final/  "Save to folder" exports</div></div>`;
  $("#pk-save").onclick = async () => { await api.put("/api/config", { pexels_key: $("#pk").value.trim() }); toast("Saved"); settingsPage(); };
}

/* ---------- modal ---------- */
function modal({ title, body, ok = "OK", cancel = "Cancel", small, onOpen, onOk, okDisabled }) {
  closeModal();
  const bg = document.createElement("div"); bg.className = "modal-bg";
  bg.innerHTML = `<div class="modal ${small ? "small" : ""}"><header><h2>${esc(title)}</h2><div class="spacer"></div><button class="btn ghost icon" data-x>${ic("x")}</button></header>
    <div class="body">${body}</div><footer><button class="btn" data-x>${esc(cancel)}</button><button class="btn primary" ${okDisabled ? "disabled" : ""}>${esc(ok)}</button></footer></div>`;
  $("#modal-root").appendChild(bg);
  bg.onclick = (e) => { if (e.target === bg || e.target.closest("[data-x]")) closeModal(); };
  $(".btn.primary", bg).onclick = async () => { if ((await onOk?.()) !== false) closeModal(); };
  bg.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT" && !e.target.closest("form")) $(".btn.primary", bg).click(); if (e.key === "Escape") closeModal(); });
  onOpen?.($(".modal", bg));
  const first = $("input.in, input[type=text]", bg); first && !onOpen && first.focus();
}
function closeModal() { $("#modal-root").innerHTML = ""; }
function confirmBox(title, text, ok, fn) { modal({ title, small: true, body: `<p class="hint" style="margin:0">${esc(text)}</p>`, ok, onOk: fn }); }

/* ---------- drag files from Finder ---------- */
const hint = document.createElement("div"); hint.className = "drop-hint"; hint.textContent = "Drop photos to add them"; document.body.appendChild(hint);
let dragDepth = 0;
window.addEventListener("dragenter", (e) => { if (e.dataTransfer.types.includes("Files")) { dragDepth++; hint.classList.add("on"); } });
window.addEventListener("dragleave", (e) => { if (e.dataTransfer.types.includes("Files") && --dragDepth <= 0) { dragDepth = 0; hint.classList.remove("on"); } });
window.addEventListener("dragover", (e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); });
window.addEventListener("drop", async (e) => {
  if (!e.dataTransfer.files.length) return;
  e.preventDefault(); dragDepth = 0; hint.classList.remove("on");
  const ups = await uploadFiles([...e.dataTransfer.files]);
  if (!ups.length) return;
  if (S.show) insertAssets(ups); else if (location.hash.startsWith("#/media")) mediaPage(); else toast(`Uploaded ${ups.length} photo${ups.length === 1 ? "" : "s"}`);
});

paintIcons();
route();
