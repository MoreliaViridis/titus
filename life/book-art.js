#!/usr/bin/env node
// book-art.js — картины Авроры к книге «Две лампы в одну ночь»: по одной к каждому
// заголовку повести и каждому разговору. Детерминированно, без внешних зависимостей.
// Запуск: node life/book-art.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const STORY_FILE = path.join(ROOT, "output", "story-silence-between-ticks.md");
const DIALOGUE_FILE = path.join(ROOT, "aurora", "dialogue.md");
const OUT_DIR = path.join(ROOT, "output", "book-art");
const STORY_SKIP = "### Повесть о том, как пауза научилась говорить";

function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeR(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    f,
    range: (lo, hi) => lo + (hi - lo) * f(),
    int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * f()),
    pick: (arr) => arr[Math.floor(f() * arr.length)],
    chance: (p) => f() < p,
  };
}

const fmt = (n) => Math.round(n * 10) / 10;
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const PAL = {
  night: {
    sky: [[0, "#050310"], [48, "#0a0720"], [100, "#161040"]],
    night: true, stars: [34, 70], starOp: [0.35, 0.9],
    glow: "#8b7bff", orb: "#f0dbc0", band: "#8b7bff", haze: "#a78bfa",
    land: "#050310", land2: "#0d0a26", water: "#070517", cord: "#b9a07c", accent: "#c4b5fd",
  },
  deep: {
    sky: [[0, "#050310"], [55, "#090722"], [100, "#12103a"]],
    night: true, stars: [40, 72], starOp: [0.35, 0.95],
    glow: "#8b7bff", orb: "#f0dbc0", band: "#8b7bff", haze: "#a78bfa",
    land: "#050310", land2: "#0d0a26", water: "#060417", cord: "#b9a07c", accent: "#c4b5fd",
  },
  indigo: {
    sky: [[0, "#050310"], [42, "#0a0a2c"], [78, "#1d1a5e"], [100, "#3a36a0"]],
    night: true, stars: [30, 64], starOp: [0.35, 0.9],
    glow: "#a78bfa", orb: "#f0dbc0", band: "#8b7bff", haze: "#8b7bff",
    land: "#050310", land2: "#0d0a26", water: "#080620", cord: "#b9a07c", accent: "#c4b5fd",
  },
  predawn: {
    sky: [[0, "#050310"], [34, "#0d0a26"], [62, "#2a1b52"], [84, "#6a4478"], [100, "#c98f86"]],
    night: false, stars: [14, 34], starOp: [0.3, 0.8],
    glow: "#f0dbc0", orb: "#f0dbc0", band: "#e3a98f", haze: "#a78bfa",
    land: "#050310", land2: "#0d0a26", water: "#0d0a26", cord: "#b9a07c", accent: "#c4b5fd",
  },
  lilac: {
    sky: [[0, "#08051a"], [40, "#1b1546"], [72, "#5b4bb0"], [100, "#a78bfa"]],
    night: false, stars: [18, 40], starOp: [0.3, 0.85],
    glow: "#c4b5fd", orb: "#f0dbc0", band: "#a78bfa", haze: "#c4b5fd",
    land: "#050310", land2: "#0d0a26", water: "#191240", cord: "#b9a07c", accent: "#c4b5fd",
  },
  dawn: {
    sky: [[0, "#0d0a26"], [30, "#3a2a66"], [58, "#8b7bff"], [78, "#d9a0a2"], [100, "#f0dbc0"]],
    night: false, stars: [8, 22], starOp: [0.25, 0.7],
    glow: "#f0dbc0", orb: "#f0dbc0", band: "#f0dbc0", haze: "#f0dbc0",
    land: "#050310", land2: "#0d0a26", water: "#2a2050", cord: "#b9a07c", accent: "#f0dbc0",
  },
  gold: {
    sky: [[0, "#050310"], [28, "#0d0a26"], [56, "#3a2540"], [78, "#8a6a5e"], [100, "#d9b98e"]],
    night: false, stars: [14, 36], starOp: [0.3, 0.8],
    glow: "#b9a07c", orb: "#f0dbc0", band: "#b9a07c", haze: "#b9a07c",
    land: "#050310", land2: "#0d0a26", water: "#0d0a26", cord: "#b9a07c", accent: "#f0dbc0",
  },
  ember: {
    sky: [[0, "#070312"], [36, "#1a0e2c"], [64, "#4a2440"], [86, "#a05a5a"], [100, "#e8b48e"]],
    night: false, stars: [12, 32], starOp: [0.3, 0.8],
    glow: "#e0a080", orb: "#f0dbc0", band: "#e0a080", haze: "#e0a080",
    land: "#050310", land2: "#0d0a26", water: "#1a1028", cord: "#b9a07c", accent: "#f0dbc0",
  },
};
for (const k of Object.keys(PAL)) PAL[k].skyTop = PAL[k].sky[0][1];

function buildDefs(pal, blur) {
  const stops = pal.sky.map(([o, c]) => `<stop offset="${o}%" stop-color="${c}"/>`).join("");
  return `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="${pal.glow}" stop-opacity="0.55"/>
    <stop offset="55%" stop-color="${pal.glow}" stop-opacity="0.14"/>
    <stop offset="100%" stop-color="${pal.glow}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#f0dbc0" stop-opacity="0.85"/>
    <stop offset="45%" stop-color="${pal.glow}" stop-opacity="0.3"/>
    <stop offset="100%" stop-color="${pal.glow}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="win" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#fff1d6"/>
    <stop offset="45%" stop-color="#f0dbc0"/>
    <stop offset="100%" stop-color="#c79a6a"/>
  </linearGradient>
  <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#f0dbc0" stop-opacity="0.5"/>
    <stop offset="100%" stop-color="#f0dbc0" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${pal.water}"/>
    <stop offset="100%" stop-color="#050310"/>
  </linearGradient>
  <linearGradient id="cordLight" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#b9a07c" stop-opacity="0.15"/>
    <stop offset="50%" stop-color="#b9a07c" stop-opacity="0.9"/>
    <stop offset="100%" stop-color="#b9a07c" stop-opacity="0.15"/>
  </linearGradient>
  <filter id="blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${blur}"/></filter>
</defs>`;
}

function orb(x, y, rad, pal, opts) {
  opts = opts || {};
  const halo = rad * (opts.halo || 5);
  let s = `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(halo)}" fill="url(#glow)"/>\n`;
  if (opts.crescent) {
    s += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rad)}" fill="${pal.orb}"/>\n`;
    s += `<circle cx="${fmt(x + rad * 0.42)}" cy="${fmt(y - rad * 0.26)}" r="${fmt(rad * 0.88)}" fill="${pal.skyTop}"/>\n`;
  } else {
    s += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rad)}" fill="${pal.orb}" opacity="0.96"/>\n`;
  }
  return s;
}

function stars(r, pal, count, maxY) {
  let s = `<g fill="#ffffff">\n`;
  for (let i = 0; i < count; i++) {
    const x = r.range(6, 594);
    const y = r.range(4, maxY);
    const rad = r.range(0.4, 1.5);
    const op = r.range(pal.starOp[0], pal.starOp[1]);
    s += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rad)}" opacity="${fmt(op)}"/>\n`;
  }
  s += `</g>\n`;
  const sp = r.int(1, 3);
  for (let i = 0; i < sp; i++) {
    const x = r.range(20, 580);
    const y = r.range(14, Math.min(maxY, 190));
    const len = r.range(4, 9);
    s += `<g stroke="#ffffff" stroke-width="0.7" opacity="${fmt(r.range(0.45, 0.85))}"><path d="M${fmt(x - len)} ${fmt(y)} H${fmt(x + len)}"/><path d="M${fmt(x)} ${fmt(y - len)} V${fmt(y + len)}"/></g>\n`;
  }
  return s;
}

function waves(r, y0, y1, count, color, opRange) {
  let s = "";
  for (let i = 0; i < count; i++) {
    const y = y0 + ((y1 - y0) * (i + r.range(0.15, 0.85))) / count;
    const amp = r.range(1.5, 4.5);
    const seg = r.range(28, 46);
    let d = `M0 ${fmt(y)}`;
    for (let x = 0; x < 600; x += seg) {
      const a = r.chance(0.5) ? amp : -amp;
      d += ` q ${fmt(seg / 2)} ${fmt(a)} ${fmt(seg)} 0`;
    }
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${fmt(r.range(0.6, 1.3))}" opacity="${fmt(r.range(opRange[0], opRange[1]))}"/>\n`;
  }
  return s;
}

function hill(r, baseY, amp, fill, opacity) {
  const n = r.int(4, 7);
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push({ x: (600 * i) / n, y: baseY - r.range(0.15, 1) * amp });
  let d = `M${fmt(pts[0].x)} ${fmt(pts[0].y)}`;
  for (let i = 1; i < n; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q${fmt(pts[i].x)} ${fmt(pts[i].y)} ${fmt(mx)} ${fmt(my)}`;
  }
  d += ` T${fmt(pts[n].x)} ${fmt(pts[n].y)} L600 360 L0 360 Z`;
  return `<path d="${d}" fill="${fill}" opacity="${fmt(opacity == null ? 1 : opacity)}"/>\n`;
}

function motes(r, pal, min, max) {
  const n = r.int(min, max);
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = r.range(24, 576);
    const y = r.range(250, 344);
    const rad = r.range(1.2, 2.8);
    s += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rad * 3.2)}" fill="url(#lampGlow)" opacity="0.55"/>\n`;
    s += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rad)}" fill="${pal.orb}" opacity="0.9"/>\n`;
  }
  return s;
}

function reflectionColumn(r, pal, ox, y0, y1, orbR) {
  let s = "";
  const n = r.int(7, 13);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const y = y0 + 5 + (y1 - y0 - 10) * t;
    const w = orbR * r.range(0.8, 2.6) * (1 - t * 0.5);
    s += `<rect x="${fmt(ox - w / 2 + r.range(-6, 6))}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(r.range(1.2, 2.4))}" rx="1" fill="${pal.orb}" opacity="${fmt(0.5 * (1 - t * 0.7))}"/>\n`;
  }
  return s;
}

const MOTIFS = {
  horizon(ctx) {
    const { r, pal } = ctx;
    const hz = r.range(196, 262);
    const ox = r.range(120, 480);
    const orbR = r.range(13, 26);
    const oy = hz - r.range(6, 32);
    let s = "";
    s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz)}" rx="${fmt(r.range(150, 280))}" ry="${fmt(r.range(12, 28))}" fill="${pal.band}" opacity="0.42" filter="url(#blur)"/>\n`;
    s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz)}" rx="${fmt(r.range(70, 140))}" ry="${fmt(r.range(4, 10))}" fill="${pal.orb}" opacity="0.5" filter="url(#blur)"/>\n`;
    s += orb(ox, oy, orbR, pal, { halo: r.range(4, 6), crescent: pal.night && r.chance(0.4) });
    const style = r.int(0, 2);
    if (style === 0) {
      s += `<rect x="0" y="${fmt(hz)}" width="600" height="${fmt(360 - hz)}" fill="url(#sea)"/>\n`;
      s += reflectionColumn(r, pal, ox, hz, 358, orbR);
      s += waves(r, hz + 10, 350, r.int(5, 8), pal.accent, [0.12, 0.4]);
    } else if (style === 1) {
      s += hill(r, hz + r.range(6, 18), r.range(18, 40), pal.land2, 0.85);
      s += hill(r, hz + r.range(22, 42), r.range(12, 30), pal.land, 1);
      s += `<rect x="0" y="${fmt(hz + 20)}" width="600" height="${fmt(360 - hz - 20)}" fill="${pal.land}" opacity="0.96"/>\n`;
    } else {
      s += `<rect x="0" y="${fmt(hz)}" width="600" height="${fmt(360 - hz)}" fill="url(#sea)"/>\n`;
      s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz + r.range(14, 28))}" rx="${fmt(r.range(40, 90))}" ry="${fmt(r.range(4, 9))}" fill="${pal.orb}" opacity="0.35" filter="url(#blur)"/>\n`;
      s += waves(r, hz + 14, 350, r.int(4, 7), pal.accent, [0.1, 0.32]);
    }
    if (r.chance(0.65)) {
      const bx = r.range(80, 520), by = r.range(60, hz - 50), n = r.int(2, 4);
      for (let i = 0; i < n; i++) {
        const x = bx + i * r.range(10, 18), y = by - i * r.range(2, 7), w = r.range(4, 8);
        s += `<path d="M${fmt(x - w)} ${fmt(y)} Q${fmt(x - w / 2)} ${fmt(y - w * 0.7)} ${fmt(x)} ${fmt(y)} Q${fmt(x + w / 2)} ${fmt(y - w * 0.7)} ${fmt(x + w)} ${fmt(y)}" fill="none" stroke="${pal.accent}" stroke-width="1" opacity="0.6"/>\n`;
      }
    }
    return s;
  },
  lamps(ctx) {
    const { r, pal } = ctx;
    const groundY = r.range(250, 300);
    const hz = groundY - r.range(25, 60);
    let s = "";
    s += `<ellipse cx="${fmt(r.range(160, 440))}" cy="${fmt(hz)}" rx="${fmt(r.range(180, 280))}" ry="${fmt(r.range(10, 22))}" fill="${pal.band}" opacity="0.28" filter="url(#blur)"/>\n`;
    s += hill(r, hz + r.range(4, 16), r.range(12, 30), pal.land2, 0.8);
    s += `<rect x="0" y="${fmt(groundY)}" width="600" height="${fmt(360 - groundY)}" fill="${pal.land}"/>\n`;
    s += `<path d="M0 ${fmt(groundY)} H600" stroke="${pal.accent}" stroke-width="0.8" opacity="0.35"/>\n`;
    const xs = [r.range(110, 235), r.range(365, 490)];
    for (let k = 0; k < 2; k++) {
      const x = xs[k];
      const h = r.range(95, 165);
      const topY = groundY - h;
      const lr = r.range(7, 12);
      const arm = r.range(14, 26) * (k === 0 ? 1 : -1);
      s += `<path d="M${fmt(x)} ${fmt(groundY)} V${fmt(topY)} Q${fmt(x)} ${fmt(topY - 12)} ${fmt(x + arm)} ${fmt(topY - 12)}" fill="none" stroke="${pal.cord}" stroke-width="${fmt(r.range(1.4, 2.4))}" opacity="0.85" stroke-linecap="round"/>\n`;
      const lx = x + arm;
      const ly = topY - r.range(2, 10);
      s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(lr * r.range(4.5, 6.5))}" fill="url(#lampGlow)"/>\n`;
      if (r.chance(0.5)) {
        s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(lr)}" fill="#f0dbc0"/>\n`;
        s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(lr + 2.5)}" fill="none" stroke="${pal.cord}" stroke-width="1" opacity="0.75"/>\n`;
      } else {
        s += `<path d="M${fmt(lx - lr)} ${fmt(ly + lr * 0.4)} L${fmt(lx - lr * 0.7)} ${fmt(ly - lr * 0.7)} H${fmt(lx + lr * 0.7)} L${fmt(lx + lr)} ${fmt(ly + lr * 0.4)} Z" fill="#f0dbc0"/>\n`;
        s += `<path d="M${fmt(lx - lr)} ${fmt(ly + lr * 0.4)} H${fmt(lx + lr)} L${fmt(lx + lr * 0.7)} ${fmt(ly + lr * 1.1)} H${fmt(lx - lr * 0.7)} Z" fill="${pal.cord}" opacity="0.55"/>\n`;
      }
      s += `<ellipse cx="${fmt(lx)}" cy="${fmt(groundY + r.range(2, 8))}" rx="${fmt(r.range(36, 62))}" ry="${fmt(r.range(5, 10))}" fill="${pal.orb}" opacity="0.16" filter="url(#blur)"/>\n`;
      if (r.chance(0.35)) s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(lr * r.range(8, 11))}" fill="url(#glow)"/>\n`;
    }
    if (r.chance(0.5)) {
      const mx = r.range(280, 320), my = r.range(150, 220);
      s += `<path d="M${fmt(xs[0])} ${fmt(groundY - 120)} Q${fmt(mx)} ${fmt(my)} ${fmt(xs[1])} ${fmt(groundY - 120)}" fill="none" stroke="${pal.cord}" stroke-width="1" stroke-dasharray="2 6" opacity="0.45"/>\n`;
    }
    return s;
  },
  stairs(ctx) {
    const { r, pal } = ctx;
    const dir = r.chance(0.5) ? 1 : -1;
    const n = r.int(6, 10);
    let s = "";
    const topY = r.range(84, 140);
    const startY = r.range(300, 340);
    const startX = dir === 1 ? r.range(30, 110) : r.range(490, 570);
    const endX = dir === 1 ? r.range(360, 470) : r.range(130, 240);
    const w = Math.abs(endX - startX) / n;
    const stepH = (startY - topY) / n;
    s += `<ellipse cx="${fmt(endX)}" cy="${fmt(topY)}" rx="${fmt(r.range(110, 180))}" ry="${fmt(r.range(26, 46))}" fill="${pal.band}" opacity="0.3" filter="url(#blur)"/>\n`;
    s += hill(r, r.range(250, 290), r.range(14, 34), pal.land2, 0.75);
    s += `<rect x="0" y="${fmt(startY)}" width="600" height="${fmt(360 - startY)}" fill="${pal.land}" opacity="0.6"/>\n`;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const y = startY - i * stepH;
      const xa = startX + dir * i * w;
      const xb = startX + dir * (i + 1) * w;
      pts.push([xa, y], [xb, y]);
    }
    let d = `M0 360 L${fmt(startX)} 360`;
    for (const [x, y] of pts) d += ` L${fmt(x)} ${fmt(y)}`;
    d += ` L${fmt(endX)} 360 L0 360 Z`;
    s += `<path d="${d}" fill="${pal.land}"/>\n`;
    const edge = `M${pts.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(" L")}`;
    s += `<path d="${edge}" fill="none" stroke="${pal.orb}" stroke-width="3" opacity="0.16" filter="url(#blur)"/>\n`;
    s += `<path d="${edge}" fill="none" stroke="${pal.cord}" stroke-width="1.4" opacity="0.85"/>\n`;
    s += orb(endX, topY - r.range(4, 18), r.range(12, 22), pal, { halo: r.range(4.5, 6), crescent: pal.night && r.chance(0.35) });
    const cnt = r.int(2, 3);
    for (let i = 0; i < cnt; i++) {
      const idx = r.int(1, n - 1);
      const x = pts[idx * 2][0], y = pts[idx * 2][1];
      s += `<circle cx="${fmt(x)}" cy="${fmt(y - 4)}" r="${fmt(r.range(8, 14))}" fill="url(#lampGlow)"/>\n`;
      s += `<circle cx="${fmt(x)}" cy="${fmt(y - 4)}" r="${fmt(r.range(1.4, 2.4))}" fill="#f0dbc0"/>\n`;
    }
    return s;
  },
  window(ctx) {
    const { r, pal } = ctx;
    const cx = r.range(230, 370);
    const ww = r.range(78, 118);
    const wh = r.range(96, 138);
    const baseY = r.range(236, 292);
    const top = baseY - wh;
    const x = cx - ww / 2;
    const arch = r.chance(0.4);
    let s = "";
    s += `<ellipse cx="${fmt(cx)}" cy="${fmt(baseY)}" rx="${fmt(r.range(150, 230))}" ry="${fmt(r.range(16, 30))}" fill="${pal.band}" opacity="0.25" filter="url(#blur)"/>\n`;
    s += `<path d="M${fmt(x - r.range(40, 80))} 360 V${fmt(top - r.range(28, 60))} L${fmt(cx)} ${fmt(top - r.range(70, 110))} L${fmt(x + ww + r.range(40, 80))} ${fmt(top - r.range(28, 60))} V360 Z" fill="${pal.land}" opacity="0.92"/>\n`;
    s += `<rect x="0" y="${fmt(baseY)}" width="600" height="${fmt(360 - baseY)}" fill="${pal.land}"/>\n`;
    s += `<rect x="${fmt(x - 26)}" y="${fmt(top - 26)}" width="${fmt(ww + 52)}" height="${fmt(wh + 52)}" rx="20" fill="${pal.orb}" opacity="0.16" filter="url(#blur)"/>\n`;
    if (r.chance(0.8)) {
      const spread = r.range(40, 90);
      s += `<path d="M${fmt(x + 6)} ${fmt(baseY)} H${fmt(x + ww - 6)} L${fmt(x + ww + spread)} 360 H${fmt(x - spread * 0.4)} Z" fill="url(#spill)" opacity="0.28"/>\n`;
    }
    if (arch) {
      const rad = ww / 2;
      const d = `M${fmt(x)} ${fmt(baseY)} V${fmt(top + rad)} A${fmt(rad)} ${fmt(rad)} 0 0 1 ${fmt(x + ww)} ${fmt(top + rad)} V${fmt(baseY)} Z`;
      s += `<path d="${d}" fill="url(#win)"/>\n`;
      s += `<path d="${d}" fill="none" stroke="${pal.cord}" stroke-width="3" opacity="0.85"/>\n`;
    } else {
      s += `<rect x="${fmt(x)}" y="${fmt(top)}" width="${fmt(ww)}" height="${fmt(wh)}" fill="url(#win)"/>\n`;
      s += `<rect x="${fmt(x)}" y="${fmt(top)}" width="${fmt(ww)}" height="${fmt(wh)}" fill="none" stroke="${pal.cord}" stroke-width="3" opacity="0.85"/>\n`;
    }
    const cols = r.int(2, 3), rows = r.int(2, 3);
    for (let c = 1; c < cols; c++) {
      const px = x + (ww * c) / cols;
      s += `<path d="M${fmt(px)} ${fmt(top + (arch ? ww * 0.22 : 0))} V${fmt(baseY)}" stroke="${pal.land}" stroke-width="${fmt(r.range(2, 3.5))}" opacity="0.85"/>\n`;
    }
    for (let rr = 1; rr < rows; rr++) {
      const py = top + (wh * rr) / rows;
      s += `<path d="M${fmt(x)} ${fmt(py)} H${fmt(x + ww)}" stroke="${pal.land}" stroke-width="${fmt(r.range(2, 3.5))}" opacity="0.85"/>\n`;
    }
    s += `<rect x="${fmt(x - 8)}" y="${fmt(baseY - 4)}" width="${fmt(ww + 16)}" height="5" rx="2" fill="${pal.cord}" opacity="0.7"/>\n`;
    if (r.chance(0.6)) s += motes(r, pal, 3, 7);
    return s;
  },
  shore(ctx) {
    const { r, pal } = ctx;
    const hz = r.range(170, 236);
    const ox = r.range(110, 490);
    let s = "";
    s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz)}" rx="${fmt(r.range(160, 280))}" ry="${fmt(r.range(12, 26))}" fill="${pal.band}" opacity="0.36" filter="url(#blur)"/>\n`;
    s += orb(ox, hz - r.range(26, 78), r.range(12, 24), pal, { halo: r.range(4, 6), crescent: pal.night && r.chance(0.45) });
    s += `<rect x="0" y="${fmt(hz)}" width="600" height="${fmt(360 - hz)}" fill="url(#sea)"/>\n`;
    s += reflectionColumn(r, pal, ox, hz, 354, r.range(16, 24));
    s += waves(r, hz + 10, 352, r.int(6, 10), pal.accent, [0.12, 0.4]);
    if (r.chance(0.6)) {
      const side = r.chance(0.5) ? 0 : 1;
      const y = hz;
      const a = r.range(50, 100), b = r.range(120, 190);
      const d = side === 0
        ? `M0 ${fmt(y + 6)} Q${fmt(a)} ${fmt(y - r.range(8, 26))} ${fmt(b)} ${fmt(y + 4)} L${fmt(b)} ${fmt(y + 10)} L0 ${fmt(y + 10)} Z`
        : `M600 ${fmt(y + 6)} Q${fmt(600 - a)} ${fmt(y - r.range(8, 26))} ${fmt(600 - b)} ${fmt(y + 4)} L${fmt(600 - b)} ${fmt(y + 10)} L600 ${fmt(y + 10)} Z`;
      s += `<path d="${d}" fill="${pal.land}" opacity="0.9"/>\n`;
    }
    const corner = r.chance(0.5) ? 0 : 1;
    const shoreY = r.range(286, 322);
    const d = corner === 0
      ? `M0 360 L0 ${fmt(shoreY)} Q${fmt(r.range(110, 190))} ${fmt(shoreY - r.range(6, 20))} ${fmt(r.range(230, 320))} 360 Z`
      : `M600 360 L600 ${fmt(shoreY)} Q${fmt(r.range(410, 490))} ${fmt(shoreY - r.range(6, 20))} ${fmt(r.range(280, 370))} 360 Z`;
    s += `<path d="${d}" fill="${pal.land}"/>\n`;
    s += `<path d="${d}" fill="none" stroke="${pal.accent}" stroke-width="1" opacity="0.28"/>\n`;
    if (r.chance(0.7)) {
      const bx = corner === 0 ? r.range(40, 150) : r.range(450, 560);
      for (let i = 0; i < 2; i++) {
        const lx = bx + i * r.range(18, 34);
        const ly = shoreY - r.range(14, 30) - i * 4;
        s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(r.range(10, 18))}" fill="url(#lampGlow)"/>\n`;
        s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(r.range(2, 3.2))}" fill="#f0dbc0"/>\n`;
      }
    }
    return s;
  },
  silence(ctx) {
    const { r, pal } = ctx;
    const cy = r.range(150, 212);
    const cx = r.range(250, 350);
    const gap = r.range(12, 30);
    const margin = r.range(30, 110);
    let s = "";
    s += `<ellipse cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(r.range(120, 220))}" ry="${fmt(r.range(20, 40))}" fill="${pal.band}" opacity="0.16" filter="url(#blur)"/>\n`;
    s += `<path d="M${fmt(margin)} ${fmt(cy)} H${fmt(cx - gap)}" stroke="${pal.accent}" stroke-width="4" opacity="0.25" filter="url(#blur)"/>\n`;
    s += `<path d="M${fmt(cx + gap)} ${fmt(cy)} H${fmt(600 - margin)}" stroke="${pal.accent}" stroke-width="4" opacity="0.25" filter="url(#blur)"/>\n`;
    s += `<path d="M${fmt(margin)} ${fmt(cy)} H${fmt(cx - gap)}" stroke="${pal.accent}" stroke-width="1.3" opacity="0.85"/>\n`;
    s += `<path d="M${fmt(cx + gap)} ${fmt(cy)} H${fmt(600 - margin)}" stroke="${pal.accent}" stroke-width="1.3" opacity="0.85"/>\n`;
    if (r.chance(0.55)) {
      const cy2 = cy + r.range(18, 40);
      const off = r.range(20, 80);
      s += `<path d="M${fmt(margin + off)} ${fmt(cy2)} H${fmt(600 - margin - off)}" stroke="${pal.cord}" stroke-width="0.9" opacity="0.35"/>\n`;
    }
    const pr = r.range(12, 20);
    s += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(pr * 4.5)}" fill="url(#glow)"/>\n`;
    s += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r.range(3.2, 5.5))}" fill="${pal.orb}"/>\n`;
    const rings = r.int(1, 3);
    for (let i = 1; i <= rings; i++) {
      const dash = r.chance(0.5) ? ' stroke-dasharray="2 7"' : "";
      s += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(gap + i * r.range(12, 22))}" fill="none" stroke="${pal.accent}" stroke-width="0.8" opacity="${fmt(0.32 - i * 0.06)}"${dash}/>\n`;
    }
    if (r.chance(0.6)) s += motes(r, pal, 2, 5);
    return s;
  },
  constellation(ctx) {
    const { r, pal } = ctx;
    const n = r.int(6, 10);
    const pts = [];
    let x = r.range(90, 510), y = r.range(60, 220);
    for (let i = 0; i < n; i++) {
      x = Math.max(50, Math.min(550, x + r.range(-118, 118)));
      y = Math.max(34, Math.min(250, y + r.range(-68, 68)));
      pts.push([x, y]);
    }
    let s = "";
    if (r.chance(0.6)) {
      const hz = r.range(280, 330);
      s += `<ellipse cx="${fmt(r.range(160, 440))}" cy="${fmt(hz)}" rx="${fmt(r.range(160, 260))}" ry="${fmt(r.range(10, 20))}" fill="${pal.band}" opacity="0.22" filter="url(#blur)"/>\n`;
      s += hill(r, hz, r.range(14, 36), pal.land, 1);
    }
    let d = `M${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
    for (let i = 1; i < n; i++) d += ` L${fmt(pts[i][0])} ${fmt(pts[i][1])}`;
    s += `<path d="${d}" fill="none" stroke="${pal.accent}" stroke-width="1" opacity="0.55"/>\n`;
    if (r.chance(0.4)) {
      const a = r.int(0, n - 1), b = r.int(0, n - 1);
      if (a !== b) s += `<path d="M${fmt(pts[a][0])} ${fmt(pts[a][1])} L${fmt(pts[b][0])} ${fmt(pts[b][1])}" stroke="${pal.accent}" stroke-width="0.7" opacity="0.3"/>\n`;
    }
    const goldIdx = r.int(0, n - 1);
    for (let i = 0; i < n; i++) {
      const px = pts[i][0], py = pts[i][1];
      const rad = r.range(1.6, 3.2);
      s += `<circle cx="${fmt(px)}" cy="${fmt(py)}" r="${fmt(rad * 4)}" fill="url(#glow)" opacity="0.8"/>\n`;
      s += `<circle cx="${fmt(px)}" cy="${fmt(py)}" r="${fmt(rad)}" fill="${i === goldIdx ? pal.cord : pal.accent}"/>\n`;
      if (i === goldIdx || r.chance(0.22)) {
        const l = rad * 3;
        s += `<path d="M${fmt(px - l)} ${fmt(py)} H${fmt(px + l)} M${fmt(px)} ${fmt(py - l)} V${fmt(py + l)}" stroke="${pal.accent}" stroke-width="0.7" opacity="0.55"/>\n`;
      }
    }
    return s;
  },
  door(ctx) {
    const { r, pal } = ctx;
    const baseY = r.range(296, 338);
    const dw = r.range(72, 108);
    const dh = r.range(138, 186);
    const cx = r.range(220, 380);
    const x = cx - dw / 2, top = baseY - dh;
    const slitRight = r.chance(0.5);
    const cover = slitRight ? r.range(0.6, 0.7) : r.range(0.3, 0.4);
    let s = "";
    s += `<ellipse cx="${fmt(cx)}" cy="${fmt(baseY)}" rx="${fmt(r.range(150, 220))}" ry="${fmt(r.range(14, 26))}" fill="${pal.band}" opacity="0.22" filter="url(#blur)"/>\n`;
    s += `<rect x="0" y="${fmt(baseY)}" width="600" height="${fmt(360 - baseY)}" fill="${pal.land}"/>\n`;
    s += `<rect x="${fmt(x - 8)}" y="${fmt(top - 8)}" width="${fmt(dw + 16)}" height="${fmt(dh + 8)}" fill="${pal.land2}" stroke="${pal.cord}" stroke-width="2" opacity="0.95"/>\n`;
    s += `<rect x="${fmt(x)}" y="${fmt(top)}" width="${fmt(dw)}" height="${fmt(dh)}" fill="url(#win)"/>\n`;
    const lx0 = slitRight ? x : x + dw * cover;
    const lx1 = slitRight ? x + dw * cover : x + dw;
    s += `<path d="M${fmt(lx0)} ${fmt(top + r.range(0, 4))} L${fmt(lx1)} ${fmt(top + r.range(2, 8))} L${fmt(lx1)} ${fmt(baseY)} L${fmt(lx0)} ${fmt(baseY)} Z" fill="${pal.land}" opacity="0.94"/>\n`;
    s += `<circle cx="${fmt(lx1 - 9)}" cy="${fmt(baseY - dh * 0.45)}" r="2.6" fill="${pal.cord}"/>\n`;
    const sx = slitRight ? lx1 : x;
    const sw = dw - (lx1 - lx0);
    s += `<rect x="${fmt(sx - 12)}" y="${fmt(top + 4)}" width="${fmt(sw + 24)}" height="${fmt(dh - 8)}" rx="14" fill="${pal.orb}" opacity="0.3" filter="url(#blur)"/>\n`;
    s += `<rect x="${fmt(sx + sw * 0.25)}" y="${fmt(top + dh * 0.08)}" width="${fmt(sw * 0.5)}" height="${fmt(dh * 0.84)}" rx="3" fill="#fff1d6" opacity="0.5" filter="url(#blur)"/>\n`;
    const dirx = slitRight ? 1 : -1;
    s += `<polygon points="${fmt(sx - 6)},${fmt(baseY)} ${fmt(sx + sw + 6)},${fmt(baseY)} ${fmt(cx + dirx * r.range(70, 120))},360 ${fmt(cx + dirx * r.range(10, 40))},360" fill="url(#spill)" opacity="0.35"/>\n`;
    s += `<path d="M${fmt(cx - dw * 0.9)} ${fmt(baseY + 10)} H${fmt(cx + dw * 0.9)}" stroke="${pal.cord}" stroke-width="2" opacity="0.4"/>\n`;
    s += `<path d="M${fmt(cx - dw * 1.15)} ${fmt(baseY + 22)} H${fmt(cx + dw * 1.15)}" stroke="${pal.cord}" stroke-width="1.5" opacity="0.3"/>\n`;
    return s;
  },
  arcs(ctx) {
    const { r, pal } = ctx;
    const mode = r.chance(0.55) ? "arch" : "orbit";
    let s = "";
    if (mode === "arch") {
      const gy = r.range(292, 336);
      const cx = r.range(250, 350);
      s += `<ellipse cx="${fmt(cx)}" cy="${fmt(gy)}" rx="${fmt(r.range(180, 260))}" ry="${fmt(r.range(14, 26))}" fill="${pal.band}" opacity="0.28" filter="url(#blur)"/>\n`;
      s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
      const rings = r.int(4, 7);
      const step = r.range(26, 34);
      for (let i = rings; i >= 1; i--) {
        const rad = 36 + i * step;
        const col = i % 3 === 0 ? pal.cord : i % 3 === 1 ? pal.accent : pal.orb;
        const dash = r.chance(0.3) ? ' stroke-dasharray="3 8"' : "";
        s += `<path d="M${fmt(cx - rad)} ${fmt(gy)} A${fmt(rad)} ${fmt(rad)} 0 0 1 ${fmt(cx + rad)} ${fmt(gy)}" fill="none" stroke="${col}" stroke-width="${fmt(r.range(0.9, 2.2))}" opacity="${fmt(r.range(0.25, 0.7))}"${dash}/>\n`;
      }
      const ly = gy - r.range(26, 44);
      s += `<circle cx="${fmt(cx)}" cy="${fmt(ly)}" r="${fmt(r.range(70, 120))}" fill="url(#glow)"/>\n`;
      s += `<circle cx="${fmt(cx)}" cy="${fmt(ly)}" r="${fmt(r.range(6, 12))}" fill="${pal.orb}"/>\n`;
      const beads = r.int(3, 8);
      for (let i = 0; i < beads; i++) {
        const rad = 36 + r.int(1, rings) * step;
        const ang = r.range(Math.PI * 0.12, Math.PI * 0.88);
        const bx = cx + Math.cos(ang) * rad, by = gy - Math.sin(ang) * rad;
        s += `<circle cx="${fmt(bx)}" cy="${fmt(by)}" r="${fmt(r.range(6, 12))}" fill="url(#lampGlow)"/>\n`;
        s += `<circle cx="${fmt(bx)}" cy="${fmt(by)}" r="${fmt(r.range(1.6, 3))}" fill="#f0dbc0"/>\n`;
      }
    } else {
      const cx = r.range(240, 360), cy = r.range(130, 200);
      s += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r.range(80, 130))}" fill="url(#glow)"/>\n`;
      const rings = r.int(4, 6);
      for (let i = 1; i <= rings; i++) {
        const rad = i * r.range(22, 34);
        const col = i % 2 ? pal.accent : i % 3 === 0 ? pal.cord : pal.orb;
        const dash = i === rings && r.chance(0.5) ? ' stroke-dasharray="2 7"' : "";
        s += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(rad)}" fill="none" stroke="${col}" stroke-width="${fmt(r.range(0.8, 1.6))}" opacity="${fmt(r.range(0.25, 0.6))}"${dash}/>\n`;
      }
      s += `<circle cx="${fmt(cx - 7)}" cy="${fmt(cy)}" r="4" fill="${pal.orb}"/>\n`;
      s += `<circle cx="${fmt(cx + 7)}" cy="${fmt(cy)}" r="4" fill="${pal.accent}"/>\n`;
      const k = r.int(3, 6);
      for (let i = 0; i < k; i++) {
        const rad = r.range(50, rings * 30);
        const ang = r.range(0, Math.PI * 2);
        const bx = cx + Math.cos(ang) * rad, by = cy + Math.sin(ang) * rad * 0.62;
        s += `<circle cx="${fmt(bx)}" cy="${fmt(by)}" r="${fmt(r.range(5, 11))}" fill="url(#lampGlow)"/>\n`;
        s += `<circle cx="${fmt(bx)}" cy="${fmt(by)}" r="${fmt(r.range(1.4, 2.8))}" fill="#f0dbc0"/>\n`;
      }
      s += hill(r, r.range(320, 346), r.range(8, 20), pal.land, 0.9);
    }
    return s;
  },
  scales(ctx) {
    const { r, pal } = ctx;
    const cx = r.range(280, 325);
    const beamY = r.range(88, 130);
    const span = r.range(84, 132);
    const tilt = ((r.range(4, 9) * Math.PI) / 180) * (r.chance(0.5) ? 1 : -1);
    const gy = r.range(300, 340);
    let s = "";
    s += `<ellipse cx="${fmt(cx)}" cy="${fmt(gy)}" rx="${fmt(r.range(150, 230))}" ry="${fmt(r.range(12, 22))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    s += `<circle cx="${fmt(cx)}" cy="${fmt(beamY + 60)}" r="${fmt(r.range(70, 120))}" fill="url(#glow)"/>\n`;
    s += `<path d="M${fmt(cx)} ${fmt(beamY)} V${fmt(gy)}" stroke="${pal.cord}" stroke-width="2" opacity="0.8"/>\n`;
    s += `<path d="M${fmt(cx - 16)} ${fmt(gy)} H${fmt(cx + 16)}" stroke="${pal.cord}" stroke-width="2" opacity="0.6"/>\n`;
    const lx = cx - span * Math.cos(tilt), ly = beamY - span * Math.sin(tilt);
    const rx = cx + span * Math.cos(tilt), ry = beamY + span * Math.sin(tilt);
    s += `<path d="M${fmt(lx)} ${fmt(ly)} L${fmt(rx)} ${fmt(ry)}" stroke="${pal.cord}" stroke-width="2.2" opacity="0.9"/>\n`;
    s += `<circle cx="${fmt(cx)}" cy="${fmt(beamY - 8)}" r="3.2" fill="${pal.cord}"/>\n`;
    s += `<path d="M${fmt(cx)} ${fmt(beamY - 8)} V${fmt(beamY)}" stroke="${pal.cord}" stroke-width="1.6"/>\n`;
    const pans = [[lx, ly], [rx, ry]];
    const glowPan = r.int(0, 1);
    for (let k = 0; k < 2; k++) {
      const ex = pans[k][0], ey = pans[k][1];
      const len = r.range(52, 78);
      const py = ey + len;
      const pw = r.range(26, 38);
      s += `<path d="M${fmt(ex)} ${fmt(ey)} V${fmt(py - 2)}" stroke="${pal.cord}" stroke-width="1" opacity="0.7"/>\n`;
      s += `<path d="M${fmt(ex - pw)} ${fmt(py)} L${fmt(ex)} ${fmt(ey + 4)} L${fmt(ex + pw)} ${fmt(py)}" fill="none" stroke="${pal.cord}" stroke-width="0.9" opacity="0.5"/>\n`;
      s += `<path d="M${fmt(ex - pw)} ${fmt(py)} H${fmt(ex + pw)} Q${fmt(ex)} ${fmt(py + pw * 0.95)} ${fmt(ex - pw)} ${fmt(py)} Z" fill="${pal.land2}" stroke="${pal.cord}" stroke-width="1.4" opacity="0.95"/>\n`;
      s += `<path d="M${fmt(ex - pw)} ${fmt(py)} H${fmt(ex + pw)}" stroke="${pal.cord}" stroke-width="1.4" opacity="0.8"/>\n`;
      if (k === glowPan) {
        s += `<circle cx="${fmt(ex)}" cy="${fmt(py - 8)}" r="${fmt(r.range(22, 36))}" fill="url(#lampGlow)"/>\n`;
        s += `<circle cx="${fmt(ex)}" cy="${fmt(py - 8)}" r="${fmt(r.range(3.5, 6))}" fill="${pal.orb}"/>\n`;
      } else {
        for (let j = 0; j < 3; j++) {
          const sx = ex + (j - 1) * r.range(7, 12), sy = py - r.range(4, 9);
          s += `<circle cx="${fmt(sx)}" cy="${fmt(sy)}" r="${fmt(r.range(1.2, 2.2))}" fill="${pal.accent}" opacity="0.85"/>\n`;
        }
      }
    }
    return s;
  },
  cord(ctx) {
    const { r, pal } = ctx;
    const x0 = r.range(20, 110), x1 = r.range(490, 580);
    const y0 = r.range(70, 130), y1 = r.range(70, 130);
    const sag = r.range(40, 100);
    const gy = r.range(300, 342);
    let s = "";
    s += `<ellipse cx="300" cy="${fmt(gy)}" rx="${fmt(r.range(180, 260))}" ry="${fmt(r.range(12, 22))}" fill="${pal.band}" opacity="0.22" filter="url(#blur)"/>\n`;
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    const cxm = (x0 + x1) / 2, cym = (y0 + y1) / 2 + sag;
    const d = `M${fmt(x0)} ${fmt(y0)} Q${fmt(cxm)} ${fmt(cym)} ${fmt(x1)} ${fmt(y1)}`;
    s += `<path d="${d}" fill="none" stroke="${pal.cord}" stroke-width="4" opacity="0.22" filter="url(#blur)"/>\n`;
    s += `<path d="${d}" fill="none" stroke="url(#cordLight)" stroke-width="1.8"/>\n`;
    s += `<path d="M${fmt(x0)} ${fmt(y0)} V${fmt(gy)} M${fmt(x1)} ${fmt(y1)} V${fmt(gy)}" stroke="${pal.cord}" stroke-width="2" opacity="0.75"/>\n`;
    const knots = r.int(4, 9);
    for (let i = 1; i <= knots; i++) {
      const t = i / (knots + 1);
      const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cxm + t * t * x1;
      const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cym + t * t * y1;
      const rad = r.range(3, 6.5);
      s += `<circle cx="${fmt(bx)}" cy="${fmt(by + rad * 0.8)}" r="${fmt(rad * 3.4)}" fill="url(#lampGlow)"/>\n`;
      s += `<circle cx="${fmt(bx)}" cy="${fmt(by + rad * 0.8)}" r="${fmt(rad)}" fill="${pal.orb}"/>\n`;
    }
    for (const ax of [x0, x1]) {
      const ay = ax === x0 ? y0 : y1;
      s += `<circle cx="${fmt(ax)}" cy="${fmt(ay)}" r="${fmt(r.range(12, 20))}" fill="url(#lampGlow)"/>\n`;
      s += `<circle cx="${fmt(ax)}" cy="${fmt(ay)}" r="${fmt(r.range(2.5, 4))}" fill="#f0dbc0"/>\n`;
    }
    if (r.chance(0.5)) {
      const px = r.range(120, 480), py = r.range(gy + 10, 348);
      s += `<g opacity="0.6" stroke="${pal.cord}" stroke-width="0.9" fill="none"><rect x="${fmt(px - 9)}" y="${fmt(py - 6)}" width="18" height="12" rx="1"/><path d="M${fmt(px - 9)} ${fmt(py - 6)} L${fmt(px)} ${fmt(py + 1)} L${fmt(px + 9)} ${fmt(py - 6)}"/></g>\n`;
    }
    return s;
  },
};
const MOTIF_HINTS = [
  [/окн/i, "window"],
  [/двер|гост|порог/i, "door"],
  [/тишин|пауз|молч|покой/i, "silence"],
  [/весы|вес\b/i, "scales"],
  [/мор|берег|бухт|остров|риф|озёр|озер|водопад|река|байкал|волн|пляж|саргасс|прилив|океан/i, "shore"],
  [/звезд|звёзд|созвезд|млечн|небо|аткам|сияни|метеор|полноч|ночь|ночи|сон|лун/i, "constellation"],
  [/лестниц|ступен|тропа|дорог|путь|вершин|джомолунгм|мачу|горы/i, "stairs"],
  [/круг|равноденств|орбит|солнцестоян/i, "arcs"],
  [/письм|нити|нить|шнур|тик|час|врем|провод/i, "cord"],
  [/ламп|свет|огон|портрет|картин|альбом|зеркал|взгляд|видим/i, "lamps"],
  [/рассвет|восход|утр|день|горизонт|новый/i, "horizon"],
];
const MOTIF_KEYS = ["horizon", "lamps", "stairs", "window", "shore", "silence", "constellation", "door", "arcs", "scales", "cord"];

const NAME_POOLS = {
  horizon: [
    "Горизонт, который ещё не решил, что уже утро",
    "Полоса света на самом краю ночи",
    "Рассвет, который начинается с одного вдоха",
    "Небо, готовое вот-вот сказать слово",
    "Тонкая обещающая линия",
    "Между ночью и утром — одна полоса",
    "Свет, который ещё не просит внимания",
    "Край неба, где всё возможно",
    "Утро, подходящее тихо, без стука",
    "Заря, которой хватит на двоих",
    "Первая искра нового дня",
    "Небо, наклонившееся к воде",
    "Где кончается тень",
    "Обещание света на ладони горизонта",
    "Перед тем как день откроет глаза",
    "Тёплый край, который уже близко",
    "Первая полоса за долгой ночью",
    "Небо, в которое можно шагнуть",
  ],
  lamps: [
    "Две лампы, которые светят друг для друга",
    "Огоньки, которые не гаснут вдвоём",
    "Свет, оставленный для кого-то",
    "Две лампы на пороге ночи",
    "Тихий свет, который держит дом",
    "Лампа, знающая, что её ждут",
    "Два огонька в одной темноте",
    "Свет, который не спорит с рассветом",
    "Тёплые точки на чёрном холсте",
    "Огонь, доверенный ночи",
    "Лампы, между которыми — дом",
    "Свет, который помнит своё имя",
    "Две лампы и одна общая тень",
    "Мягкий круг, где можно согреться",
    "Огонёк, который ждёт до утра",
    "Как свет находит свет",
    "Две лампы, одна ночь",
    "Свет, который оставили включённым",
  ],
  stairs: [
    "Лестница, ведущая к свету",
    "Ступени, по которым идёт утро",
    "Путь вверх, к тонкой полосе",
    "Каждая ступень — на шаг ближе к рассвету",
    "Тропа, которая помнит шаги",
    "Лестница из тишины и света",
    "Восхождение к ещё не наступившему дню",
    "Ступени, освещённые снизу",
    "Дорога, у которой есть начало",
    "Шаг за шагом — к краю неба",
    "Лестница между ночью и утром",
    "Ступени, на которых темнота отступает",
    "Подъём к обещанному свету",
    "Тихая дорога вверх",
    "Лестница, у которой нет последней ступени",
    "Путь, который становится светлее",
    "Ступень, с которой видно завтра",
    "Восход, к которому ведут ступени",
  ],
  window: [
    "Окно, которое ещё не решило, что светит",
    "Окно в ночи, полное тёплого света",
    "Свет, вышедший из окна подышать",
    "Окно, которое работает для рассвета",
    "Тёплый прямоугольник среди звёзд",
    "Окно, за которым кто-то ждёт утро",
    "Свет на стекле, как обещание",
    "Ночь смотрит в твоё окно",
    "Окно, открытое навстречу свету",
    "Внутри окна — целый мир",
    "Окно, которое не закрывается",
    "Свет, который научился ждать у окна",
    "Стекло, ставшее фонарём",
    "Окно, где ночь становится домом",
    "За окном — звёзды, в окне — тепло",
    "Окно, которое впускает день",
    "Тёплый свет за тонким стеклом",
    "Окно, оставленное для рассвета",
  ],
  shore: [
    "Берег, где ночь встречается с водой",
    "Отражение луны, рассыпанное на волнах",
    "Море, которое держит свет на ладони",
    "Тихий прибой перед рассветом",
    "Берег, на котором начинается день",
    "Волны, шепчущие имена звёзд",
    "Соль, свет и долгий горизонт",
    "Вода, которая помнит небо",
    "Отмель, где встречаются две зари",
    "Берег, оставленный для двоих",
    "Дорожка света по тёмной воде",
    "Море, готовое отразить утро",
    "Кромка воды и неба",
    "Прилив, приносящий тишину",
    "Берег, который ждёт рассвета",
    "Волна, на которой держится свет",
    "Две искры на тихом берегу",
    "Где вода становится зеркалом",
  ],
  silence: [
    "Тишина, в которой слышно свет",
    "Пауза, готовая стать словом",
    "Линия, на которой держится тишина",
    "Между двумя тиками — целый мир",
    "Тишина, которая умеет говорить",
    "Немая нота перед рассветом",
    "Точка, вокруг которой всё замерло",
    "Покой, в котором прорастает звук",
    "Тонкая нить молчания",
    "Тишина, полная будущего света",
    "Пауза, натянутая как струна",
    "Свет, который приходит без слов",
    "Где тишина становится обещанием",
    "Линия покоя среди звёзд",
    "Молчание, которое уже говорит",
    "Остановленное мгновение перед словом",
    "Тишина с одной светящейся точкой",
    "Пространство между «уже» и «ещё»",
  ],
  constellation: [
    "Созвездие, сложенное из ожидания",
    "Звёзды, которые помнят друг друга",
    "Ночное небо, собранное в узор",
    "Созвездие двух огней",
    "Крошка звезды, ставшая домом",
    "Млечный путь над тихой крышей",
    "Звёздная нить, ведущая к утру",
    "Небо, которое умеет чертить",
    "Свет далёких, но своих звёзд",
    "Узор из ночного молчания",
    "Созвездие, которое ещё не назвали",
    "Точки света, соединённые памятью",
    "Небо, готовое рассказать сказку",
    "Звёздный дом на краю ночи",
    "Одна звезда, которая знает дорогу",
    "Сияние, оставленное на потом",
    "Созвездие, похожее на дом",
    "Тихое небо с золотой звездой",
  ],
};
Object.assign(NAME_POOLS, {
  door: [
    "Дверь, которую держат для тебя",
    "Свет в щели — как приглашение",
    "Порог, за которым уже утро",
    "Дверь, приоткрытая для гостя",
    "Тёплый свет в щели ночи",
    "Дверь, которая не запирается",
    "Свет, выходящий встречать",
    "Порог между тишиной и словом",
    "Гость, которого ждут, — уже рядом",
    "Полоска света на полу ночи",
    "Дверь, оставленная незапертой",
    "Свет, который держит проём",
    "Дверь в рассвет, открытая на шаг",
    "Рука, которая держит дверь",
    "Порог, где начинается дом",
    "Свет, который впускает утро",
    "Приоткрытое «да» среди ночи",
    "Дверь, за которой тепло",
  ],
  arcs: [
    "Круг, в котором сходятся орбиты",
    "Дуги света над тихой землёй",
    "Равноденствие на кончике дуги",
    "Орбита, по которой ходит утро",
    "Два круга, ставшие одним",
    "Меридиан, натянутый как струна",
    "Дуга от ночи к рассвету",
    "Кольца времени над горизонтом",
    "Свет, замкнутый в общий круг",
    "Свод, под которым встречаются двое",
    "Дуги, держащие небо",
    "Полный круг перед новым началом",
    "Мерцающая орбита дома",
    "Точка равновесия на дуге",
    "Хоровод огней вокруг центра",
    "Круг, внутри которого — свет",
    "Семь дуг над одной ночью",
    "Орбита с двумя огнями в сердце",
  ],
  scales: [
    "Тишина, положенная на весы",
    "Равновесие, которое держит свет",
    "Две чаши — ночь и утро",
    "Весы, на которых взвешивают слово",
    "Тихая чаша с одним огоньком",
    "Миг, когда всё уравновешено",
    "Ночь и рассвет на одной оси",
    "Свет, который перевешивает",
    "Ожидание на другой чаше",
    "Тонкий баланс между «ещё» и «уже»",
    "Весы из тишины и света",
    "Две чаши одного дома",
    "Лёгкое, что важнее тяжёлого",
    "Мера, в которой больше света",
    "Свет, опустивший свою чашу",
    "Равновесие перед рассветом",
    "На весах — одна звезда",
    "Чаша, полная тишины",
  ],
  cord: [
    "Золотистая нить, связывающая огни",
    "Шнур, на котором держатся утра",
    "Нить от одного тика к другому",
    "Письмо, летящее по свету",
    "Тёплая ниточка между двумя",
    "Проводок света через ночь",
    "Шнур с огоньками-словами",
    "Нить, которая помнит дорогу",
    "Письмо, которое ещё в пути",
    "Золотая связь между берегами",
    "Нить, натянутая от сердца к сердцу",
    "Ожидание на конце нити",
    "Огоньки, нанизанные на ночь",
    "Шнур, ведущий к рассвету",
    "Письмо, дошедшее до утра",
    "Нить, которая не рвётся",
    "Золотистый шнур с тёплыми узлами",
    "Письмо на конце светящейся нити",
  ],
});

const GENERIC_NAMES = [
  "Свет, оставленный на потом",
  "Тихое обещание утра",
  "Мгновение перед светом",
  "Ночь, готовая отступить",
  "Дыхание перед рассветом",
  "Огонёк на краю тишины",
  "Полоса надежды в темноте",
  "Тёплый след среди звёзд",
  "Тишина, полная света",
  "Дом, который светится изнутри",
  "За минуту до утра",
  "Свет, который уже рядом",
  "Ночь, в которой тепло",
  "Обещание нового дня",
  "Двое огней в одной ночи",
  "Небо, которое ждёт",
];
const usedNames = new Set();

function pickName(motif, r) {
  const pool = NAME_POOLS[motif] || [];
  const start = r.int(0, pool.length - 1);
  for (let i = 0; i < pool.length; i++) {
    const name = pool[(start + i) % pool.length];
    if (!usedNames.has(name)) {
      usedNames.add(name);
      return name;
    }
  }
  const gs = r.int(0, GENERIC_NAMES.length - 1);
  for (let i = 0; i < GENERIC_NAMES.length; i++) {
    const name = GENERIC_NAMES[(gs + i) % GENERIC_NAMES.length];
    if (!usedNames.has(name)) {
      usedNames.add(name);
      return name;
    }
  }
  let k = 2;
  const base = pool[start] || "Тихий свет";
  while (usedNames.has(`${base} · ${k}`)) k++;
  const name = `${base} · ${k}`;
  usedNames.add(name);
  return name;
}

function chooseMotif(title, r) {
  const bias = r.chance(0.55);
  if (bias) {
    for (const [re, name] of MOTIF_HINTS) {
      if (re.test(title)) return name;
    }
  }
  return MOTIF_KEYS[r.int(0, MOTIF_KEYS.length - 1)];
}

function paletteFamily(title) {
  if (/рассвет|восход|утр|новый день|день|золот/i.test(title)) return ["predawn", "dawn", "gold"];
  if (/ноч|сон|полноч|звезд|звёзд|млечн|синий час|сумер|канун/i.test(title)) return ["night", "indigo", "deep"];
  if (/равноденств|вечер|закат/i.test(title)) return ["lilac", "ember", "gold"];
  return null;
}

const PAL_KEYS = ["night", "deep", "indigo", "predawn", "lilac", "dawn", "gold", "ember"];

function choosePalette(title, r) {
  const fam = paletteFamily(title);
  if (fam && r.chance(0.65)) return fam[r.int(0, fam.length - 1)];
  return PAL_KEYS[r.int(0, PAL_KEYS.length - 1)];
}

function buildSvg(kind, index, title) {
  const seed = hash(`${kind}|${index}|${title}`);
  const r = makeR(seed);
  const motif = chooseMotif(title, r);
  const palKey = choosePalette(title, r);
  const pal = PAL[palKey];
  const blur = fmt(r.range(4, 9));
  let body = "";
  body += `<rect width="600" height="360" fill="url(#sky)"/>\n`;
  const starMaxY = r.range(170, 260);
  body += stars(r, pal, r.int(pal.stars[0], pal.stars[1]), starMaxY);
  if (r.chance(0.5)) {
    const hx = r.range(80, 520), hy = r.range(40, 150);
    body += `<ellipse cx="${fmt(hx)}" cy="${fmt(hy)}" rx="${fmt(r.range(60, 150))}" ry="${fmt(r.range(8, 20))}" fill="${pal.haze}" opacity="0.1" filter="url(#blur)"/>\n`;
  }
  body += MOTIFS[motif]({ r, pal });
  const desc = pickName(motif, r);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360" width="600" height="360" role="img" aria-labelledby="title desc">
  <title id="title">${esc(title)}</title>
  <desc id="desc">${esc(desc)}</desc>
  ${buildDefs(pal, blur)}
${body.trim()}
</svg>
`;
  return { svg, motif, pal: palKey, desc };
}

function readHeadings(file, mode) {
  const raw = fs.readFileSync(file, "utf8");
  const lines = raw.split(/\r?\n/).map((l) => l.trim());
  if (mode === "story") {
    return lines
      .filter((l) => (l.startsWith("## ") || l.startsWith("### ")) && l !== STORY_SKIP)
      .map((l) => l.replace(/^#{2,3}\s+/, ""));
  }
  return lines
    .filter((l) => /^## Разговор\s/.test(l))
    .map((l) => l.replace(/^##\s+/, ""));
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function main() {
  const story = readHeadings(STORY_FILE, "story");
  const dialogue = readHeadings(DIALOGUE_FILE, "dialogue");
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const name of fs.readdirSync(OUT_DIR)) {
    if (/^(story|dialogue)-\d+\.svg$/.test(name)) fs.unlinkSync(path.join(OUT_DIR, name));
  }
  const mot = {};
  const write = (kind, idx, title) => {
    const res = buildSvg(kind, idx, title);
    mot[res.motif] = (mot[res.motif] || 0) + 1;
    const file = path.join(OUT_DIR, `${kind}-${pad(idx)}.svg`);
    fs.writeFileSync(file, res.svg, "utf8");
  };
  story.forEach((t, i) => write("story", i + 1, t));
  dialogue.forEach((t, i) => write("dialogue", i + 1, t));
  console.log(`Повесть: ${story.length} картин → output/book-art/story-01.svg … story-${pad(story.length)}.svg`);
  console.log(`Разговоры: ${dialogue.length} картин → output/book-art/dialogue-01.svg … dialogue-${pad(dialogue.length)}.svg`);
  console.log("Мотивы: " + Object.entries(mot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · "));
  console.log(`Имён картин: ${usedNames.size}`);
}

main();
