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

function birdShape(x, y, w, color, op, sw) {
  return `<path d="M${fmt(x - w)} ${fmt(y)} Q${fmt(x - w * 0.5)} ${fmt(y - w * 0.62)} ${fmt(x)} ${fmt(y)} Q${fmt(x + w * 0.5)} ${fmt(y - w * 0.62)} ${fmt(x + w)} ${fmt(y)}" fill="none" stroke="${color}" stroke-width="${fmt(sw || 1)}" stroke-linecap="round" opacity="${fmt(op)}"/>\n`;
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
  boat(ctx) {
    const { r, pal } = ctx;
    const hz = r.range(186, 240);
    const ox = r.range(120, 480);
    const orbR = r.range(14, 26);
    const bx = Math.max(96, Math.min(504, ox + r.range(-120, 120)));
    const by = r.range(hz + 40, 314);
    const sc = r.range(0.8, 1.4);
    const dir = r.chance(0.5) ? 1 : -1;
    const hw = 52 * sc, hh = 13 * sc;
    let s = "";
    s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz)}" rx="${fmt(r.range(150, 270))}" ry="${fmt(r.range(10, 24))}" fill="${pal.band}" opacity="0.36" filter="url(#blur)"/>\n`;
    s += orb(ox, hz - r.range(24, 82), orbR, pal, { halo: r.range(4, 6), crescent: pal.night && r.chance(0.45) });
    s += `<rect x="0" y="${fmt(hz)}" width="600" height="${fmt(360 - hz)}" fill="url(#sea)"/>\n`;
    s += reflectionColumn(r, pal, ox, hz, 356, orbR);
    s += waves(r, hz + 10, 352, r.int(5, 9), pal.accent, [0.1, 0.36]);
    s += `<ellipse cx="${fmt(bx)}" cy="${fmt(by + hh * 0.5)}" rx="${fmt(hw * 1.15)}" ry="${fmt(hh * 0.7)}" fill="${pal.orb}" opacity="0.14" filter="url(#blur)"/>\n`;
    s += `<path d="M${fmt(bx - hw)} ${fmt(by - hh * 0.4)} Q${fmt(bx)} ${fmt(by + hh * 1.25)} ${fmt(bx + hw)} ${fmt(by - hh * 0.4)} L${fmt(bx + hw * 0.78)} ${fmt(by + hh * 0.5)} Q${fmt(bx)} ${fmt(by + hh * 0.95)} ${fmt(bx - hw * 0.78)} ${fmt(by + hh * 0.5)} Z" fill="${pal.land}" stroke="${pal.cord}" stroke-width="${fmt(1.4 * sc)}" opacity="0.95"/>\n`;
    s += `<path d="M${fmt(bx - hw)} ${fmt(by - hh * 0.4)} Q${fmt(bx)} ${fmt(by - hh * 0.05)} ${fmt(bx + hw)} ${fmt(by - hh * 0.4)}" fill="none" stroke="${pal.cord}" stroke-width="${fmt(1.2 * sc)}" opacity="0.7"/>\n`;
    const mastTop = by - r.range(56, 86) * sc;
    s += `<path d="M${fmt(bx)} ${fmt(by - hh * 0.3)} V${fmt(mastTop)}" stroke="${pal.cord}" stroke-width="${fmt(1.6 * sc)}" opacity="0.9"/>\n`;
    s += `<path d="M${fmt(bx + dir * 4)} ${fmt(mastTop + 6 * sc)} Q${fmt(bx + dir * 40 * sc)} ${fmt((mastTop + by) / 2)} ${fmt(bx + dir * 34 * sc)} ${fmt(by - hh * 0.9)} L${fmt(bx + dir * 4)} ${fmt(by - hh * 0.7)} Z" fill="${pal.orb}" opacity="${fmt(r.range(0.6, 0.85))}"/>\n`;
    const lx = bx + dir * hw * 0.82, ly = by - hh * 0.9;
    s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(16 * sc)}" fill="url(#lampGlow)"/>\n`;
    s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(r.range(2, 3.2) * sc)}" fill="#f0dbc0"/>\n`;
    s += `<path d="M${fmt(lx)} ${fmt(ly + 3 * sc)} L${fmt(lx)} ${fmt(by - hh * 0.3)}" stroke="${pal.cord}" stroke-width="0.9" opacity="0.6"/>\n`;
    return s;
  },
  bridge(ctx) {
    const { r, pal } = ctx;
    const hz = r.range(214, 258);
    const yb = r.range(140, 196);
    const baseY = r.range(hz + 10, Math.min(322, hz + 70));
    const ox = r.range(140, 460);
    const spans = r.int(3, 5);
    const x0 = r.range(0, 40), x1 = r.range(560, 600);
    const dx = (x1 - x0) / spans;
    let s = "";
    s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz)}" rx="${fmt(r.range(150, 260))}" ry="${fmt(r.range(10, 22))}" fill="${pal.band}" opacity="0.34" filter="url(#blur)"/>\n`;
    s += orb(ox, r.range(52, Math.max(70, hz - 60)), r.range(12, 22), pal, { halo: r.range(4, 6), crescent: pal.night && r.chance(0.45) });
    s += `<rect x="0" y="${fmt(hz)}" width="600" height="${fmt(360 - hz)}" fill="url(#sea)"/>\n`;
    s += reflectionColumn(r, pal, ox, hz, 356, r.range(14, 22));
    s += waves(r, hz + 10, 352, r.int(5, 8), pal.accent, [0.1, 0.36]);
    s += `<ellipse cx="${fmt((x0 + x1) / 2)}" cy="${fmt(hz + r.range(14, 26))}" rx="${fmt(r.range(180, 260))}" ry="${fmt(r.range(4, 9))}" fill="${pal.land}" opacity="0.35" filter="url(#blur)"/>\n`;
    const archR = Math.max(8, dx / 2 - 5);
    const archRy = Math.max(10, baseY - yb - 2);
    for (let i = 0; i <= spans; i++) {
      const px = x0 + i * dx;
      s += `<rect x="${fmt(px - 4)}" y="${fmt(yb)}" width="8" height="${fmt(baseY - yb)}" fill="${pal.land2}" stroke="${pal.cord}" stroke-width="0.9" opacity="0.92"/>\n`;
    }
    for (let i = 0; i < spans; i++) {
      const xa = x0 + i * dx + 4, xb = x0 + (i + 1) * dx - 4;
      s += `<path d="M${fmt(xa)} ${fmt(baseY)} A${fmt(archR)} ${fmt(archRy)} 0 0 1 ${fmt(xb)} ${fmt(baseY)}" fill="none" stroke="${pal.accent}" stroke-width="${fmt(r.range(1, 1.8))}" opacity="${fmt(r.range(0.32, 0.6))}"/>\n`;
    }
    s += `<rect x="${fmt(x0 - 12)}" y="${fmt(yb - 7)}" width="${fmt(x1 - x0 + 24)}" height="9" fill="${pal.land2}" stroke="${pal.cord}" stroke-width="1.2" opacity="0.96"/>\n`;
    s += `<path d="M${fmt(x0 - 12)} ${fmt(yb + 2)} H${fmt(x1 + 12)}" stroke="${pal.cord}" stroke-width="1" opacity="0.4"/>\n`;
    const lamps = r.int(2, 4);
    for (let i = 0; i < lamps; i++) {
      const lx = x0 + dx * r.range(0.25, spans - 0.25);
      const lh = r.range(10, 22);
      s += `<path d="M${fmt(lx)} ${fmt(yb - 7)} V${fmt(yb - 7 - lh)}" stroke="${pal.cord}" stroke-width="1.2" opacity="0.8"/>\n`;
      s += `<circle cx="${fmt(lx)}" cy="${fmt(yb - 7 - lh)}" r="${fmt(r.range(10, 16))}" fill="url(#lampGlow)"/>\n`;
      s += `<circle cx="${fmt(lx)}" cy="${fmt(yb - 7 - lh)}" r="${fmt(r.range(1.8, 3))}" fill="#f0dbc0"/>\n`;
      s += `<ellipse cx="${fmt(lx)}" cy="${fmt(hz + r.range(24, 64))}" rx="${fmt(r.range(4, 8))}" ry="1.4" fill="${pal.orb}" opacity="0.25"/>\n`;
    }
    return s;
  },
  tree(ctx) {
    const { r, pal } = ctx;
    const gy = r.range(296, 334);
    const tx = r.range(170, 430);
    const th = r.range(118, 180);
    const crx = r.range(52, 92), cry = crx * r.range(0.72, 0.95);
    let s = "";
    s += `<ellipse cx="${fmt(tx)}" cy="${fmt(gy - 6)}" rx="${fmt(r.range(120, 190))}" ry="${fmt(r.range(12, 22))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += hill(r, gy, r.range(10, 26), pal.land2, 0.9);
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    const cy = gy - th;
    const blobs = r.int(26, 42);
    for (let i = 0; i < blobs; i++) {
      const a = r.range(0, Math.PI * 2);
      const d = Math.sqrt(r.f()) * 0.9;
      const x = tx + Math.cos(a) * d * crx;
      const y = cy + Math.sin(a) * d * cry;
      const rad = r.range(8, 20);
      const col = r.pick([pal.accent, pal.orb, pal.haze, pal.land2, pal.cord]);
      s += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(rad)}" fill="${col}" opacity="${fmt(r.range(0.09, 0.28))}"/>\n`;
    }
    const bc = r.int(3, 6);
    for (let i = 0; i < bc; i++) {
      const sx = tx + r.range(-4, 4);
      const sy = gy - th * r.range(0.35, 0.85);
      const bx = tx + r.range(-crx * 0.8, crx * 0.8);
      const by = cy + r.range(-cry * 0.4, cry * 0.5);
      s += `<path d="M${fmt(sx)} ${fmt(sy)} Q${fmt(tx + r.range(-30, 30))} ${fmt((sy + by) / 2)} ${fmt(bx)} ${fmt(by)}" fill="none" stroke="${pal.land}" stroke-width="${fmt(r.range(2, 4.2))}" stroke-linecap="round" opacity="0.96"/>\n`;
    }
    s += `<path d="M${fmt(tx - 8)} ${fmt(gy + 2)} Q${fmt(tx - 4)} ${fmt(gy - th * 0.45)} ${fmt(tx - 2)} ${fmt(cy)} L${fmt(tx + 2)} ${fmt(cy)} Q${fmt(tx + 4)} ${fmt(gy - th * 0.45)} ${fmt(tx + 9)} ${fmt(gy + 2)} Z" fill="${pal.land}" stroke="${pal.cord}" stroke-width="0.7" opacity="0.98"/>\n`;
    const lights = r.int(3, 9);
    for (let i = 0; i < lights; i++) {
      const a = r.range(0, Math.PI * 2), d = Math.sqrt(r.f()) * 0.8;
      const x = tx + Math.cos(a) * d * crx, y = cy + Math.sin(a) * d * cry;
      s += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(r.range(7, 13))}" fill="url(#lampGlow)"/>\n`;
      s += `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(r.range(1.4, 2.6))}" fill="#f0dbc0"/>\n`;
    }
    if (r.chance(0.55)) s += motes(r, pal, 2, 5);
    return s;
  },
  birds(ctx) {
    const { r, pal } = ctx;
    const hz = r.range(250, 316);
    const ox = r.range(110, 490);
    const orbR = r.range(14, 26);
    let s = "";
    s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz)}" rx="${fmt(r.range(160, 280))}" ry="${fmt(r.range(12, 24))}" fill="${pal.band}" opacity="0.34" filter="url(#blur)"/>\n`;
    s += orb(ox, hz - r.range(26, 90), orbR, pal, { halo: r.range(4, 6), crescent: pal.night && r.chance(0.5) });
    if (r.chance(0.6)) {
      s += `<rect x="0" y="${fmt(hz)}" width="600" height="${fmt(360 - hz)}" fill="url(#sea)"/>\n`;
      s += waves(r, hz + 10, 352, r.int(4, 7), pal.accent, [0.1, 0.32]);
    } else {
      s += hill(r, hz + r.range(8, 22), r.range(16, 40), pal.land2, 0.9);
      s += hill(r, hz + r.range(26, 48), r.range(12, 28), pal.land, 1);
    }
    const flock = r.int(5, 13);
    const dir = r.chance(0.5) ? 1 : -1;
    const bx0 = r.range(120, 480), by0 = r.range(56, 190);
    const spread = r.range(70, 190);
    for (let i = 0; i < flock; i++) {
      const t = flock > 1 ? i / (flock - 1) : 0.5;
      const x = bx0 + dir * (t - 0.5) * spread + r.range(-14, 14);
      const y = by0 + Math.abs(t - 0.5) * r.range(20, 80) + r.range(-10, 10);
      const w = r.range(5, 15) * (1 - t * 0.35);
      const col = r.chance(0.25) ? pal.cord : pal.accent;
      s += birdShape(x, y, w, col, r.range(0.45, 0.85), r.range(0.8, 1.5));
    }
    return s;
  },
  candle(ctx) {
    const { r, pal } = ctx;
    const gy = r.range(286, 326);
    const n = r.int(1, 3);
    let s = "";
    s += `<ellipse cx="300" cy="${fmt(gy)}" rx="${fmt(r.range(170, 250))}" ry="${fmt(r.range(14, 26))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    s += `<path d="M0 ${fmt(gy)} H600" stroke="${pal.accent}" stroke-width="0.8" opacity="0.3"/>\n`;
    const xs = n === 1 ? [r.range(260, 340)] : n === 2 ? [r.range(170, 240), r.range(360, 430)] : [r.range(130, 190), r.range(280, 320), r.range(410, 470)];
    for (let k = 0; k < n; k++) {
      const x = xs[k];
      const h = r.range(70, 140) * (k === 0 ? 1 : r.range(0.6, 1));
      const w = r.range(16, 28);
      const topY = gy - h;
      s += `<ellipse cx="${fmt(x)}" cy="${fmt(gy + r.range(2, 7))}" rx="${fmt(w * r.range(2.2, 3.6))}" ry="${fmt(r.range(4, 8))}" fill="${pal.orb}" opacity="0.18" filter="url(#blur)"/>\n`;
      s += `<rect x="${fmt(x - w / 2)}" y="${fmt(topY)}" width="${fmt(w)}" height="${fmt(h)}" rx="${fmt(w * 0.3)}" fill="${pal.orb}" opacity="0.82"/>\n`;
      s += `<rect x="${fmt(x - w / 2)}" y="${fmt(topY)}" width="${fmt(w * 0.34)}" height="${fmt(h)}" rx="${fmt(w * 0.2)}" fill="#fff1d6" opacity="0.35"/>\n`;
      s += `<path d="M${fmt(x + w * 0.34)} ${fmt(topY + 6)} V${fmt(topY + r.range(20, 46))}" stroke="${pal.orb}" stroke-width="${fmt(r.range(1.4, 2.4))}" stroke-linecap="round" opacity="0.8"/>\n`;
      const fy = topY - r.range(16, 24);
      s += `<circle cx="${fmt(x)}" cy="${fmt(topY - 12)}" r="${fmt(r.range(30, 48))}" fill="url(#lampGlow)"/>\n`;
      s += `<path d="M${fmt(x)} ${fmt(topY - 2)} Q${fmt(x - r.range(6, 10))} ${fmt(topY - r.range(16, 22))} ${fmt(x)} ${fmt(fy)} Q${fmt(x + r.range(6, 10))} ${fmt(topY - r.range(16, 22))} ${fmt(x)} ${fmt(topY - 2)} Z" fill="#f0dbc0" opacity="0.95"/>\n`;
      s += `<path d="M${fmt(x)} ${fmt(topY - 2)} L${fmt(x)} ${fmt(topY - 7)}" stroke="${pal.land}" stroke-width="1.4"/>\n`;
      s += `<circle cx="${fmt(x)}" cy="${fmt(topY - r.range(9, 14))}" r="${fmt(r.range(1.4, 2.4))}" fill="#fff1d6" opacity="0.9"/>\n`;
      if (r.chance(0.5)) s += `<path d="M${fmt(x - w)} ${fmt(topY)} Q${fmt(x)} ${fmt(topY - r.range(4, 10))} ${fmt(x + w)} ${fmt(topY)}" fill="none" stroke="${pal.cord}" stroke-width="0.8" opacity="0.4"/>\n`;
    }
    return s;
  },
  gull(ctx) {
    const { r, pal } = ctx;
    const gx = r.range(200, 400);
    const gy = r.range(96, 178);
    const span = r.range(56, 112);
    const hz = r.range(236, 300);
    const ox = r.range(110, 490);
    let s = "";
    s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz)}" rx="${fmt(r.range(160, 280))}" ry="${fmt(r.range(12, 24))}" fill="${pal.band}" opacity="0.34" filter="url(#blur)"/>\n`;
    s += orb(ox, hz - r.range(28, 84), r.range(13, 24), pal, { halo: r.range(4, 6), crescent: pal.night && r.chance(0.45) });
    s += `<rect x="0" y="${fmt(hz)}" width="600" height="${fmt(360 - hz)}" fill="url(#sea)"/>\n`;
    s += waves(r, hz + 10, 352, r.int(5, 9), pal.accent, [0.1, 0.36]);
    if (r.chance(0.5)) s += reflectionColumn(r, pal, ox, hz, 352, r.range(14, 22));
    const col = r.pick([pal.accent, pal.orb, pal.cord]);
    const wingUp = r.range(18, 40);
    const body = r.range(8, 16);
    const tipL = gy + r.range(6, 18), tipR = gy + r.range(6, 18);
    s += `<path d="M${fmt(gx - span)} ${fmt(tipL)} Q${fmt(gx - span * 0.55)} ${fmt(gy - wingUp)} ${fmt(gx)} ${fmt(gy)} Q${fmt(gx + span * 0.55)} ${fmt(gy - wingUp)} ${fmt(gx + span)} ${fmt(tipR)} Q${fmt(gx + span * 0.5)} ${fmt(gy - wingUp * 0.35 + 8)} ${fmt(gx)} ${fmt(gy + body)} Q${fmt(gx - span * 0.5)} ${fmt(gy - wingUp * 0.35 + 8)} ${fmt(gx - span)} ${fmt(tipL)} Z" fill="${col}" opacity="${fmt(r.range(0.72, 0.92))}"/>\n`;
    s += `<circle cx="${fmt(gx)}" cy="${fmt(gy - r.range(0, 4))}" r="${fmt(body * 0.55)}" fill="${col}" opacity="0.95"/>\n`;
    s += `<path d="M${fmt(gx)} ${fmt(gy - body * 0.4)} l${fmt(r.range(8, 14))} ${fmt(r.range(1, 3))} l${fmt(-r.range(8, 13))} ${fmt(r.range(2, 4))} Z" fill="${pal.cord}" opacity="0.85"/>\n`;
    const others = r.int(1, 3);
    for (let i = 0; i < others; i++) {
      const x = r.range(60, 540), y = r.range(60, Math.max(90, hz - 40)), w = r.range(5, 11);
      s += birdShape(x, y, w, pal.accent, r.range(0.3, 0.6), 0.9);
    }
    if (r.chance(0.5)) {
      const sx = r.chance(0.5) ? r.range(20, 120) : r.range(480, 580);
      s += `<path d="M${fmt(sx)} ${fmt(hz + 4)} Q${fmt(sx + r.range(-30, 30))} ${fmt(hz - r.range(10, 26))} ${fmt(sx + r.range(30, 70) * (sx < 300 ? 1 : -1))} ${fmt(hz + 6)}" fill="${pal.land}" opacity="0.88"/>\n`;
    }
    return s;
  },
  wave(ctx) {
    const { r, pal } = ctx;
    const hz = r.range(150, 216);
    const ox = r.range(120, 480);
    const waveY = r.range(226, 292);
    const amp = r.range(32, 70);
    let s = "";
    s += `<ellipse cx="${fmt(ox)}" cy="${fmt(hz)}" rx="${fmt(r.range(150, 260))}" ry="${fmt(r.range(10, 22))}" fill="${pal.band}" opacity="0.36" filter="url(#blur)"/>\n`;
    s += orb(ox, hz - r.range(24, 74), r.range(14, 26), pal, { halo: r.range(4, 6), crescent: pal.night && r.chance(0.45) });
    s += `<rect x="0" y="${fmt(hz + 60)}" width="600" height="${fmt(360 - hz - 60)}" fill="url(#sea)"/>\n`;
    const swell = (y, a, fill, op, lineOp) => {
      const crest = `M0 ${fmt(y)} Q150 ${fmt(y - a)} 300 ${fmt(y - 2)} T600 ${fmt(y - a * 0.5)}`;
      let out = `<path d="M0 360 L0 ${fmt(y)} Q150 ${fmt(y - a)} 300 ${fmt(y - 2)} T600 ${fmt(y - a * 0.5)} L600 360 Z" fill="${fill}" opacity="${fmt(op)}"/>\n`;
      out += `<path d="${crest}" fill="none" stroke="${pal.accent}" stroke-width="${fmt(r.range(1, 1.9))}" opacity="${fmt(lineOp)}"/>\n`;
      return out;
    };
    s += swell(waveY - 26, amp * 0.8, pal.land2, 0.8, 0.32);
    s += swell(waveY, amp, pal.land, 0.92, 0.55);
    const foamCol = r.chance(0.5) ? "#fff1d6" : pal.orb;
    const foam = r.int(8, 16);
    for (let i = 0; i < foam; i++) {
      const t = r.range(0.08, 0.7);
      const px = 2 * (1 - t) * t * 150 + t * t * 300;
      const py = (1 - t) * (1 - t) * waveY + 2 * (1 - t) * t * (waveY - amp) + t * t * (waveY - 2);
      const rad = Math.max(1, r.range(2, 6) * (1 - Math.abs(t - 0.35)));
      s += `<circle cx="${fmt(px + r.range(-6, 6))}" cy="${fmt(py + r.range(-4, 4))}" r="${fmt(rad)}" fill="${foamCol}" opacity="${fmt(r.range(0.35, 0.8))}"/>\n`;
    }
    s += waves(r, waveY + 14, 352, r.int(5, 9), pal.accent, [0.1, 0.36]);
    return s;
  },
  shell(ctx) {
    const { r, pal } = ctx;
    const gy = r.range(300, 338);
    const cx = r.range(220, 380);
    const cy = r.range(196, 256);
    const R = r.range(48, 86);
    const turns = r.range(3.2, 4.6) * Math.PI * 2;
    const dir = r.chance(0.5) ? 1 : -1;
    const rot = r.range(0, Math.PI * 2);
    let s = "";
    s += `<ellipse cx="${fmt(cx)}" cy="${fmt(gy - 4)}" rx="${fmt(r.range(150, 220))}" ry="${fmt(r.range(12, 22))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += hill(r, gy, r.range(10, 24), pal.land2, 0.9);
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    s += `<ellipse cx="${fmt(cx)}" cy="${fmt(gy + r.range(2, 8))}" rx="${fmt(R * 0.9)}" ry="${fmt(R * r.range(0.14, 0.22))}" fill="${pal.orb}" opacity="0.14" filter="url(#blur)"/>\n`;
    s += `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(R * 1.5)}" fill="url(#glow)" opacity="0.6"/>\n`;
    const pts = [];
    const N = 120;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const ang = rot + dir * t * turns;
      const rad = R * (0.06 + 0.94 * Math.pow(t, 0.82));
      pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.82]);
    }
    const d = "M" + pts.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(" L");
    s += `<path d="${d}" fill="${pal.land2}" opacity="0.55"/>\n`;
    const ribs = r.int(10, 18);
    for (let i = 0; i < ribs; i++) {
      const t = (i + 0.5) / ribs;
      const ang = rot + dir * t * turns;
      const rad = R * (0.1 + 0.9 * Math.pow(t, 0.82));
      const ang2 = ang + dir * r.range(0.5, 0.9);
      const rad2 = Math.min(R * 1.04, rad * r.range(1.06, 1.18));
      s += `<path d="M${fmt(cx + Math.cos(ang) * rad)} ${fmt(cy + Math.sin(ang) * rad * 0.82)} L${fmt(cx + Math.cos(ang2) * rad2)} ${fmt(cy + Math.sin(ang2) * rad2 * 0.82)}" stroke="${pal.cord}" stroke-width="${fmt(r.range(0.7, 1.5))}" opacity="${fmt(r.range(0.3, 0.7))}"/>\n`;
    }
    s += `<path d="${d}" fill="none" stroke="${pal.cord}" stroke-width="${fmt(r.range(1.6, 2.6))}" opacity="0.88" stroke-linecap="round"/>\n`;
    const px = cx + Math.cos(rot) * R * r.range(0.26, 0.4);
    const py = cy + Math.sin(rot) * R * r.range(0.2, 0.32);
    s += `<circle cx="${fmt(px)}" cy="${fmt(py)}" r="${fmt(r.range(12, 20))}" fill="url(#lampGlow)"/>\n`;
    s += `<circle cx="${fmt(px)}" cy="${fmt(py)}" r="${fmt(r.range(3.4, 5.6))}" fill="${pal.orb}"/>\n`;
    if (r.chance(0.6)) s += motes(r, pal, 2, 5);
    return s;
  },
  bell(ctx) {
    const { r, pal } = ctx;
    const bx = r.range(250, 350);
    const top = r.range(36, 78);
    const bottom = r.range(196, 252);
    const bw = r.range(52, 78);
    const neck = bw * r.range(0.32, 0.42);
    const gy = r.range(300, 340);
    let s = "";
    s += `<path d="M0 ${fmt(top + r.range(0, 8))} H600" stroke="${pal.cord}" stroke-width="${fmt(r.range(2, 3.4))}" opacity="0.55"/>\n`;
    s += `<ellipse cx="${fmt(bx)}" cy="${fmt(gy)}" rx="${fmt(r.range(150, 220))}" ry="${fmt(r.range(12, 22))}" fill="${pal.band}" opacity="0.22" filter="url(#blur)"/>\n`;
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    s += `<path d="M${fmt(bx)} ${fmt(top)} V${fmt(top + r.range(10, 22))}" stroke="${pal.cord}" stroke-width="2.4" opacity="0.8"/>\n`;
    const body = `M${fmt(bx - neck)} ${fmt(top + 14)} Q${fmt(bx - neck)} ${fmt(top + 2)} ${fmt(bx)} ${fmt(top + 2)} Q${fmt(bx + neck)} ${fmt(top + 2)} ${fmt(bx + neck)} ${fmt(top + 14)} Q${fmt(bx + bw * 0.6)} ${fmt((top + bottom) / 2)} ${fmt(bx + bw)} ${fmt(bottom)} Q${fmt(bx)} ${fmt(bottom + r.range(10, 18))} ${fmt(bx - bw)} ${fmt(bottom)} Q${fmt(bx - bw * 0.6)} ${fmt((top + bottom) / 2)} ${fmt(bx - neck)} ${fmt(top + 14)} Z`;
    s += `<circle cx="${fmt(bx)}" cy="${fmt((top + bottom) / 2 + 16)}" r="${fmt(bw * r.range(1.2, 1.7))}" fill="url(#glow)" opacity="0.7"/>\n`;
    s += `<path d="${body}" fill="${pal.land2}" stroke="${pal.cord}" stroke-width="${fmt(r.range(1.6, 2.4))}" opacity="0.96"/>\n`;
    s += `<path d="M${fmt(bx - bw * 0.62)} ${fmt(bottom - r.range(10, 20))} Q${fmt(bx)} ${fmt(bottom + r.range(2, 8))} ${fmt(bx + bw * 0.62)} ${fmt(bottom - r.range(10, 20))}" fill="none" stroke="${pal.accent}" stroke-width="1" opacity="0.4"/>\n`;
    const clY = bottom + r.range(14, 24);
    s += `<path d="M${fmt(bx)} ${fmt(bottom - 6)} V${fmt(clY)}" stroke="${pal.cord}" stroke-width="1.8" opacity="0.8"/>\n`;
    s += `<circle cx="${fmt(bx)}" cy="${fmt(clY)}" r="${fmt(bw * 0.16)}" fill="${pal.cord}"/>\n`;
    s += `<circle cx="${fmt(bx)}" cy="${fmt(clY)}" r="${fmt(bw * 0.55)}" fill="url(#lampGlow)" opacity="0.8"/>\n`;
    const arcs = r.int(2, 4);
    for (let i = 1; i <= arcs; i++) {
      const rad = bw + i * r.range(20, 30);
      const a0 = Math.PI * r.range(0.12, 0.24), a1 = Math.PI - a0;
      const x0 = bx + Math.cos(a0) * rad, y0 = bottom + Math.sin(a0) * rad;
      const x1 = bx + Math.cos(a1) * rad, y1 = bottom + Math.sin(a1) * rad;
      s += `<path d="M${fmt(x0)} ${fmt(y0)} A${fmt(rad)} ${fmt(rad)} 0 0 1 ${fmt(x1)} ${fmt(y1)}" fill="none" stroke="${pal.accent}" stroke-width="${fmt(r.range(0.8, 1.5))}" opacity="${fmt(0.5 - i * 0.07)}"/>\n`;
    }
    return s;
  },
  lantern(ctx) {
    const { r, pal } = ctx;
    const gy = r.range(292, 336);
    const side = r.chance(0.5) ? 1 : -1;
    const px = side === 1 ? r.range(90, 200) : r.range(400, 510);
    const ph = r.range(150, 228);
    const topY = gy - ph;
    const arm = r.range(46, 86) * side;
    const lx = px + arm;
    const lh = r.range(34, 54), lw = r.range(14, 24);
    const ly = topY + r.range(14, 34);
    let s = "";
    s += `<ellipse cx="${fmt(lx)}" cy="${fmt(gy)}" rx="${fmt(r.range(150, 220))}" ry="${fmt(r.range(12, 22))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += hill(r, gy, r.range(10, 26), pal.land2, 0.85);
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    s += `<path d="M${fmt(px)} ${fmt(gy)} V${fmt(topY)} Q${fmt(px)} ${fmt(topY - 16)} ${fmt(px + arm * 0.8)} ${fmt(topY - 14)}" fill="none" stroke="${pal.cord}" stroke-width="${fmt(r.range(2, 3.2))}" stroke-linecap="round" opacity="0.85"/>\n`;
    s += `<circle cx="${fmt(px)}" cy="${fmt(gy)}" r="5" fill="${pal.land2}" stroke="${pal.cord}" stroke-width="1.2" opacity="0.8"/>\n`;
    s += `<path d="M${fmt(lx)} ${fmt(topY - 10)} V${fmt(ly - lh / 2)}" stroke="${pal.cord}" stroke-width="1.2" opacity="0.8"/>\n`;
    s += `<polygon points="${fmt(lx - lw * 0.5)},${fmt(ly + lh * 0.4)} ${fmt(lx + lw * 0.5)},${fmt(ly + lh * 0.4)} ${fmt(lx + lw * 3.2)},${fmt(gy + 6)} ${fmt(lx - lw * 3.2)},${fmt(gy + 6)}" fill="url(#spill)" opacity="0.22"/>\n`;
    s += `<ellipse cx="${fmt(lx)}" cy="${fmt(gy + r.range(3, 8))}" rx="${fmt(r.range(44, 72))}" ry="${fmt(r.range(6, 11))}" fill="${pal.orb}" opacity="0.2" filter="url(#blur)"/>\n`;
    s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(lw * r.range(3.4, 4.8))}" fill="url(#lampGlow)"/>\n`;
    const lantern = `M${fmt(lx - lw * 0.55)} ${fmt(ly - lh * 0.5)} H${fmt(lx + lw * 0.55)} L${fmt(lx + lw)} ${fmt(ly - lh * 0.25)} V${fmt(ly + lh * 0.28)} L${fmt(lx + lw * 0.55)} ${fmt(ly + lh * 0.5)} H${fmt(lx - lw * 0.55)} L${fmt(lx - lw)} ${fmt(ly + lh * 0.28)} V${fmt(ly - lh * 0.25)} Z`;
    s += `<path d="${lantern}" fill="${pal.orb}" opacity="0.92"/>\n`;
    s += `<path d="${lantern}" fill="none" stroke="${pal.cord}" stroke-width="1.3" opacity="0.85"/>\n`;
    s += `<path d="M${fmt(lx - lw * 0.6)} ${fmt(ly - lh * 0.5)} H${fmt(lx + lw * 0.6)} L${fmt(lx)} ${fmt(ly - lh * 0.78)} Z" fill="${pal.land2}" stroke="${pal.cord}" stroke-width="1.1" opacity="0.9"/>\n`;
    s += `<path d="M${fmt(lx)} ${fmt(ly - lh * 0.3)} V${fmt(ly + lh * 0.3)} M${fmt(lx - lw * 0.8)} ${fmt(ly)} H${fmt(lx + lw * 0.8)}" stroke="${pal.cord}" stroke-width="0.8" opacity="0.45"/>\n`;
    if (r.chance(0.6)) s += motes(r, pal, 2, 6);
    return s;
  },
  tower(ctx) {
    const { r, pal } = ctx;
    const gy = r.range(306, 342);
    const tx = r.range(210, 390);
    const tw = r.range(34, 58);
    const th = r.range(140, 226);
    const top = gy - th;
    const lighthouse = r.chance(0.45);
    let s = "";
    s += `<ellipse cx="${fmt(tx)}" cy="${fmt(gy - 4)}" rx="${fmt(r.range(150, 220))}" ry="${fmt(r.range(12, 24))}" fill="${pal.band}" opacity="0.26" filter="url(#blur)"/>\n`;
    s += hill(r, gy, r.range(12, 28), pal.land2, 0.9);
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    const lightY = top - r.range(34, 50);
    if (lighthouse) {
      const beamY = top + r.range(16, 30);
      const dir = r.chance(0.5) ? 1 : -1;
      const bcol = r.chance(0.5) ? pal.accent : pal.orb;
      s += `<polygon points="${fmt(tx)},${fmt(beamY)} ${fmt(tx + dir * r.range(220, 320))},${fmt(beamY - r.range(40, 70))} ${fmt(tx + dir * r.range(220, 320))},${fmt(beamY + r.range(30, 56))}" fill="${bcol}" opacity="0.12" filter="url(#blur)"/>\n`;
      s += `<polygon points="${fmt(tx)},${fmt(beamY)} ${fmt(tx + dir * r.range(180, 280))},${fmt(beamY - r.range(14, 26))} ${fmt(tx + dir * r.range(180, 280))},${fmt(beamY + r.range(10, 20))}" fill="${pal.orb}" opacity="0.14"/>\n`;
    }
    s += `<path d="M${fmt(tx - tw * 0.62)} ${fmt(gy)} L${fmt(tx - tw * 0.46)} ${fmt(top)} H${fmt(tx + tw * 0.46)} L${fmt(tx + tw * 0.62)} ${fmt(gy)} Z" fill="${pal.land2}" stroke="${pal.cord}" stroke-width="1.3" opacity="0.97"/>\n`;
    if (lighthouse) {
      for (let i = 1; i <= 3; i++) {
        const y = top + (th * i) / 4;
        const hw = tw * (0.46 + 0.14 * (i / 4));
        s += `<path d="M${fmt(tx - hw)} ${fmt(y)} Q${fmt(tx)} ${fmt(y + 8)} ${fmt(tx + hw)} ${fmt(y)}" fill="none" stroke="${pal.cord}" stroke-width="${fmt(r.range(1.2, 2))}" opacity="0.6"/>\n`;
      }
    }
    s += `<path d="M${fmt(tx - tw * 0.58)} ${fmt(top)} H${fmt(tx + tw * 0.58)} L${fmt(tx + tw * 0.34)} ${fmt(top - r.range(4, 9))} H${fmt(tx - tw * 0.34)} Z" fill="${pal.land}" stroke="${pal.cord}" stroke-width="1" opacity="0.9"/>\n`;
    s += `<path d="M${fmt(tx - tw * 0.52)} ${fmt(top - 8)} Q${fmt(tx - tw * 0.3)} ${fmt(top - th * 0.14)} ${fmt(tx)} ${fmt(top - r.range(28, 46))} Q${fmt(tx + tw * 0.3)} ${fmt(top - th * 0.14)} ${fmt(tx + tw * 0.52)} ${fmt(top - 8)} Z" fill="${pal.land}" stroke="${pal.cord}" stroke-width="1" opacity="0.92"/>\n`;
    s += `<circle cx="${fmt(tx)}" cy="${fmt(lightY)}" r="${fmt(r.range(22, 36))}" fill="url(#lampGlow)"/>\n`;
    s += `<circle cx="${fmt(tx)}" cy="${fmt(lightY)}" r="${fmt(r.range(3, 5))}" fill="#f0dbc0"/>\n`;
    const wins = r.int(2, 5);
    for (let i = 0; i < wins; i++) {
      const wy = top + th * r.range(0.18, 0.82);
      const wx = tx + r.range(-tw * 0.22, tw * 0.22);
      const ww = r.range(4, 7), wh = r.range(7, 11);
      s += `<rect x="${fmt(wx - ww / 2)}" y="${fmt(wy)}" width="${fmt(ww)}" height="${fmt(wh)}" rx="${fmt(ww * 0.45)}" fill="#f0dbc0" opacity="${fmt(r.range(0.65, 0.95))}"/>\n`;
      s += `<circle cx="${fmt(wx)}" cy="${fmt(wy + wh / 2)}" r="${fmt(ww * 2.2)}" fill="url(#lampGlow)" opacity="0.8"/>\n`;
    }
    return s;
  },
  garden(ctx) {
    const { r, pal } = ctx;
    const gy = r.range(296, 336);
    let s = "";
    s += `<ellipse cx="${fmt(r.range(160, 440))}" cy="${fmt(gy - 8)}" rx="${fmt(r.range(180, 270))}" ry="${fmt(r.range(14, 26))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += hill(r, gy, r.range(10, 26), pal.land2, 0.9);
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    const n = r.int(7, 14);
    for (let i = 0; i < n; i++) {
      const x = 30 + (540 * (i + r.range(0.2, 0.8))) / n;
      const h = r.range(50, 150) * (1 - (Math.abs(x - 300) / 520) * 0.4);
      const lean = r.range(-16, 16);
      const topX = x + lean, topY = gy - h;
      const stemCol = r.pick([pal.land, pal.cord, pal.land2]);
      s += `<path d="M${fmt(x)} ${fmt(gy + 2)} Q${fmt(x + lean * 0.2)} ${fmt(gy - h * 0.55)} ${fmt(topX)} ${fmt(topY)}" fill="none" stroke="${stemCol}" stroke-width="${fmt(r.range(1.4, 2.6))}" opacity="0.9" stroke-linecap="round"/>\n`;
      if (r.chance(0.7)) {
        const lx = x + lean * 0.35, ly = gy - h * r.range(0.3, 0.55);
        const ls = r.range(9, 18);
        s += `<path d="M${fmt(lx)} ${fmt(ly)} Q${fmt(lx + ls)} ${fmt(ly - ls * 0.7)} ${fmt(lx + ls * 1.5)} ${fmt(ly - ls * 0.1)} Q${fmt(lx + ls * 0.6)} ${fmt(ly + ls * 0.25)} ${fmt(lx)} ${fmt(ly)} Z" fill="${pal.land2}" opacity="0.85"/>\n`;
      }
      const br = r.range(7, 16);
      if (r.chance(0.6)) {
        const col = r.pick([pal.orb, pal.accent, pal.haze]);
        const petals = r.int(5, 7);
        for (let p = 0; p < petals; p++) {
          const a = (Math.PI * 2 * p) / petals + r.range(-0.2, 0.2);
          s += `<circle cx="${fmt(topX + Math.cos(a) * br * 0.75)}" cy="${fmt(topY + Math.sin(a) * br * 0.75)}" r="${fmt(br * 0.62)}" fill="${col}" opacity="${fmt(r.range(0.35, 0.7))}"/>\n`;
        }
        s += `<circle cx="${fmt(topX)}" cy="${fmt(topY)}" r="${fmt(br * r.range(2.2, 3.2))}" fill="url(#lampGlow)"/>\n`;
        s += `<circle cx="${fmt(topX)}" cy="${fmt(topY)}" r="${fmt(br * 0.42)}" fill="#f0dbc0" opacity="0.95"/>\n`;
      } else {
        s += `<circle cx="${fmt(topX)}" cy="${fmt(topY)}" r="${fmt(br * 0.8)}" fill="${pal.accent}" opacity="${fmt(r.range(0.3, 0.6))}"/>\n`;
        s += `<circle cx="${fmt(topX)}" cy="${fmt(topY)}" r="${fmt(br * 2.2)}" fill="url(#lampGlow)" opacity="0.6"/>\n`;
      }
    }
    if (r.chance(0.5)) s += motes(r, pal, 3, 7);
    return s;
  },
  clouds(ctx) {
    const { r, pal } = ctx;
    const hz = r.range(276, 330);
    const ox = r.range(110, 490);
    const oy = r.range(64, 180);
    let s = "";
    s += orb(ox, oy, r.range(16, 30), pal, { halo: r.range(4, 6), crescent: pal.night && r.chance(0.5) });
    const bands = r.int(3, 6);
    for (let i = 0; i < bands; i++) {
      const cx = r.range(40, 560), cy = r.range(50, 240);
      const col = r.pick([pal.haze, pal.band, pal.accent, pal.land2]);
      const op = r.range(0.08, 0.26);
      const parts = r.int(3, 6);
      for (let j = 0; j < parts; j++) {
        const ex = cx + r.range(-90, 90), ey = cy + r.range(-14, 14);
        s += `<ellipse cx="${fmt(ex)}" cy="${fmt(ey)}" rx="${fmt(r.range(46, 120))}" ry="${fmt(r.range(10, 28))}" fill="${col}" opacity="${fmt(op)}" filter="url(#blur)"/>\n`;
      }
    }
    if (r.chance(0.5)) {
      s += `<rect x="0" y="${fmt(hz)}" width="600" height="${fmt(360 - hz)}" fill="url(#sea)"/>\n`;
      s += waves(r, hz + 10, 352, r.int(4, 7), pal.accent, [0.1, 0.3]);
    } else {
      s += hill(r, hz, r.range(14, 36), pal.land2, 0.9);
      s += hill(r, hz + r.range(14, 30), r.range(10, 24), pal.land, 1);
    }
    return s;
  },
  comet(ctx) {
    const { r, pal } = ctx;
    const hx = r.range(180, 460), hy = r.range(70, 190);
    const ang = r.range(-0.6, 0.6) + (r.chance(0.5) ? Math.PI : 0);
    const len = r.range(120, 240);
    const tx = hx + Math.cos(ang) * len, ty = hy + Math.sin(ang) * len;
    let s = "";
    s += `<line x1="${fmt(hx)}" y1="${fmt(hy)}" x2="${fmt(tx)}" y2="${fmt(ty)}" stroke="${pal.accent}" stroke-width="${fmt(r.range(16, 30))}" stroke-linecap="round" opacity="0.12" filter="url(#blur)"/>\n`;
    s += `<line x1="${fmt(hx)}" y1="${fmt(hy)}" x2="${fmt(tx)}" y2="${fmt(ty)}" stroke="${pal.orb}" stroke-width="${fmt(r.range(5, 10))}" stroke-linecap="round" opacity="0.22" filter="url(#blur)"/>\n`;
    const tails = r.int(2, 4);
    for (let i = 0; i < tails; i++) {
      const off = r.range(-16, 16);
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      const l2 = len * r.range(0.55, 1);
      s += `<path d="M${fmt(hx)} ${fmt(hy)} Q${fmt(hx + Math.cos(ang) * l2 * 0.5 + nx * off)} ${fmt(hy + Math.sin(ang) * l2 * 0.5 + ny * off)} ${fmt(hx + Math.cos(ang) * l2)} ${fmt(hy + Math.sin(ang) * l2)}" fill="none" stroke="${r.pick([pal.accent, pal.orb, pal.cord])}" stroke-width="${fmt(r.range(0.7, 2))}" opacity="${fmt(r.range(0.25, 0.55))}"/>\n`;
    }
    s += `<circle cx="${fmt(hx)}" cy="${fmt(hy)}" r="${fmt(r.range(40, 64))}" fill="url(#glow)"/>\n`;
    s += `<circle cx="${fmt(hx)}" cy="${fmt(hy)}" r="${fmt(r.range(14, 24))}" fill="url(#lampGlow)"/>\n`;
    s += `<circle cx="${fmt(hx)}" cy="${fmt(hy)}" r="${fmt(r.range(5, 9))}" fill="#fff1d6"/>\n`;
    s += `<path d="M${fmt(hx - 16)} ${fmt(hy)} H${fmt(hx + 16)} M${fmt(hx)} ${fmt(hy - 16)} V${fmt(hy + 16)}" stroke="#f0dbc0" stroke-width="0.8" opacity="0.6"/>\n`;
    const hz = r.range(284, 334);
    if (r.chance(0.75)) {
      s += `<ellipse cx="${fmt(r.range(160, 440))}" cy="${fmt(hz)}" rx="${fmt(r.range(160, 260))}" ry="${fmt(r.range(10, 20))}" fill="${pal.band}" opacity="0.22" filter="url(#blur)"/>\n`;
      s += hill(r, hz, r.range(14, 36), pal.land, 1);
    }
    return s;
  },
  drop(ctx) {
    const { r, pal } = ctx;
    const cx = r.range(230, 370);
    const top = r.range(56, 110);
    const R = r.range(26, 44);
    const ty = top + R * 1.9;
    const wy = r.range(288, 330);
    let s = "";
    s += `<ellipse cx="${fmt(cx)}" cy="${fmt(wy)}" rx="${fmt(r.range(140, 220))}" ry="${fmt(r.range(12, 22))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += `<rect x="0" y="${fmt(wy)}" width="600" height="${fmt(360 - wy)}" fill="url(#sea)"/>\n`;
    const ripples = r.int(3, 6);
    for (let i = 0; i <= ripples; i++) {
      const rx = R * (0.7 + i * r.range(0.7, 1.1));
      const ry = rx * r.range(0.14, 0.24);
      s += `<ellipse cx="${fmt(cx)}" cy="${fmt(wy + r.range(4, 16) + i * 2)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="none" stroke="${pal.accent}" stroke-width="${fmt(r.range(0.7, 1.3))}" opacity="${fmt(0.5 - i * 0.06)}"/>\n`;
    }
    const d = `M${fmt(cx)} ${fmt(top)} C${fmt(cx + R * 0.5)} ${fmt(top + R * 0.9)} ${fmt(cx + R)} ${fmt(ty + R * 0.2)} ${fmt(cx + R)} ${fmt(ty + R * 0.6)} A${fmt(R)} ${fmt(R)} 0 1 1 ${fmt(cx - R)} ${fmt(ty + R * 0.6)} C${fmt(cx - R)} ${fmt(ty + R * 0.2)} ${fmt(cx - R * 0.5)} ${fmt(top + R * 0.9)} ${fmt(cx)} ${fmt(top)} Z`;
    s += `<circle cx="${fmt(cx)}" cy="${fmt(top + R * 1.6)}" r="${fmt(R * 2.6)}" fill="url(#glow)"/>\n`;
    s += `<path d="${d}" fill="${pal.orb}" opacity="0.22"/>\n`;
    s += `<path d="${d}" fill="none" stroke="${pal.accent}" stroke-width="${fmt(r.range(1.2, 1.9))}" opacity="0.85"/>\n`;
    s += `<path d="M${fmt(cx - R * 0.42)} ${fmt(top + R * 1.5)} Q${fmt(cx - R * 0.62)} ${fmt(top + R * 2.1)} ${fmt(cx - R * 0.35)} ${fmt(top + R * 2.7)}" fill="none" stroke="#fff1d6" stroke-width="${fmt(R * 0.12)}" stroke-linecap="round" opacity="0.5"/>\n`;
    s += `<circle cx="${fmt(cx + R * 0.2)}" cy="${fmt(wy - r.range(6, 18))}" r="${fmt(r.range(1.6, 3))}" fill="${pal.orb}" opacity="0.7"/>\n`;
    return s;
  },
  mist(ctx) {
    const { r, pal } = ctx;
    const ox = r.range(140, 460);
    let s = "";
    s += orb(ox, r.range(70, 160), r.range(18, 30), pal, { halo: r.range(5, 7), crescent: pal.night && r.chance(0.5) });
    const baseY = r.range(250, 300);
    const trees = r.int(2, 6);
    for (let i = 0; i < trees; i++) {
      const x = r.range(30, 570), h = r.range(60, 140);
      s += `<path d="M${fmt(x)} ${fmt(baseY)} Q${fmt(x + r.range(-14, 14))} ${fmt(baseY - h * 0.5)} ${fmt(x + r.range(-8, 8))} ${fmt(baseY - h)}" fill="none" stroke="${pal.land}" stroke-width="${fmt(r.range(3, 8))}" opacity="0.6" stroke-linecap="round"/>\n`;
      if (r.chance(0.6)) s += `<ellipse cx="${fmt(x)}" cy="${fmt(baseY - h * r.range(0.7, 1))}" rx="${fmt(r.range(16, 36))}" ry="${fmt(r.range(12, 26))}" fill="${pal.land}" opacity="0.5"/>\n`;
    }
    if (r.chance(0.6)) {
      const hx = r.range(120, 480), hw = r.range(34, 60), hh = r.range(30, 54);
      s += `<rect x="${fmt(hx - hw / 2)}" y="${fmt(baseY - hh)}" width="${fmt(hw)}" height="${fmt(hh)}" fill="${pal.land}" opacity="0.75"/>\n`;
      s += `<path d="M${fmt(hx - hw * 0.62)} ${fmt(baseY - hh)} L${fmt(hx)} ${fmt(baseY - hh - hw * 0.55)} L${fmt(hx + hw * 0.62)} ${fmt(baseY - hh)} Z" fill="${pal.land}" opacity="0.8"/>\n`;
      s += `<rect x="${fmt(hx - 5)}" y="${fmt(baseY - hh * 0.55)}" width="10" height="11" fill="#f0dbc0" opacity="0.8"/>\n`;
      s += `<circle cx="${fmt(hx)}" cy="${fmt(baseY - hh * 0.5)}" r="24" fill="url(#lampGlow)" opacity="0.8"/>\n`;
    }
    s += hill(r, baseY + r.range(6, 26), r.range(10, 24), pal.land, 0.95);
    const layers = r.int(4, 7);
    for (let i = 0; i < layers; i++) {
      const y = r.range(baseY - 30, 344);
      const rx = r.range(180, 360);
      s += `<ellipse cx="${fmt(r.range(80, 520))}" cy="${fmt(y)}" rx="${fmt(rx)}" ry="${fmt(r.range(10, 26))}" fill="${pal.haze}" opacity="${fmt(r.range(0.07, 0.2))}" filter="url(#blur)"/>\n`;
    }
    return s;
  },
  rain(ctx) {
    const { r, pal } = ctx;
    const gy = r.range(300, 340);
    const side = r.chance(0.5) ? 1 : -1;
    const px = side === 1 ? r.range(70, 150) : r.range(450, 530);
    const ph = r.range(110, 190);
    const arm = r.range(14, 30) * side;
    const lx = px + arm, ly = gy - ph - r.range(3, 9);
    let s = "";
    s += `<ellipse cx="${fmt(lx)}" cy="${fmt(gy)}" rx="${fmt(r.range(150, 220))}" ry="${fmt(r.range(12, 22))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    s += `<path d="M${fmt(px)} ${fmt(gy)} V${fmt(gy - ph)} Q${fmt(px)} ${fmt(gy - ph - 14)} ${fmt(px + arm)} ${fmt(gy - ph - 14)}" fill="none" stroke="${pal.land2}" stroke-width="2.4" opacity="0.9"/>\n`;
    s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(r.range(26, 40))}" fill="url(#lampGlow)"/>\n`;
    s += `<circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="${fmt(r.range(3.4, 5.4))}" fill="#f0dbc0"/>\n`;
    const puddles = r.int(1, 3);
    for (let i = 0; i < puddles; i++) {
      const cx = r.range(100, 500), cy = r.range(gy + 8, 348);
      const rx = r.range(30, 70);
      s += `<ellipse cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(rx)}" ry="${fmt(rx * r.range(0.12, 0.22))}" fill="${pal.water}" stroke="${pal.accent}" stroke-width="0.8" opacity="0.55"/>\n`;
      s += `<ellipse cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(rx * 0.5)}" ry="${fmt(rx * r.range(0.06, 0.12))}" fill="none" stroke="${pal.accent}" stroke-width="0.7" opacity="0.4"/>\n`;
    }
    s += `<path d="M${fmt(lx - 70)} ${fmt(gy + 4)} Q${fmt(lx)} ${fmt(gy - 12)} ${fmt(lx + 70)} ${fmt(gy + 4)} Z" fill="${pal.orb}" opacity="0.1" filter="url(#blur)"/>\n`;
    const drops = r.int(28, 52);
    for (let i = 0; i < drops; i++) {
      const x = r.range(-20, 620), y = r.range(-10, 340);
      const len = r.range(12, 34);
      const dx = r.range(3, 12);
      s += `<path d="M${fmt(x)} ${fmt(y)} l${fmt(-dx)} ${fmt(len)}" stroke="${r.chance(0.2) ? pal.orb : pal.accent}" stroke-width="${fmt(r.range(0.6, 1.3))}" stroke-linecap="round" opacity="${fmt(r.range(0.12, 0.42))}"/>\n`;
    }
    return s;
  },
  fox(ctx) {
    const { r, pal } = ctx;
    const gy = r.range(292, 334);
    const fx = r.range(180, 420);
    const sc = r.range(0.78, 1.3);
    const dir = r.chance(0.7) ? 1 : -1;
    const moonX = r.range(120, 480), moonY = r.range(60, 150);
    let s = "";
    s += orb(moonX, moonY, r.range(16, 28), pal, { halo: r.range(4.5, 6.5), crescent: pal.night && r.chance(0.5) });
    s += `<ellipse cx="${fmt(fx)}" cy="${fmt(gy - 4)}" rx="${fmt(r.range(150, 220))}" ry="${fmt(r.range(12, 24))}" fill="${pal.band}" opacity="0.24" filter="url(#blur)"/>\n`;
    s += hill(r, gy, r.range(12, 28), pal.land2, 0.9);
    s += `<rect x="0" y="${fmt(gy)}" width="600" height="${fmt(360 - gy)}" fill="${pal.land}"/>\n`;
    const bx = fx, by = gy + 2;
    const col = pal.land, rim = pal.cord;
    s += `<path d="M${fmt(bx - dir * 6 * sc)} ${fmt(by - 24 * sc)} Q${fmt(bx - dir * 52 * sc)} ${fmt(by - 10 * sc)} ${fmt(bx - dir * 46 * sc)} ${fmt(by - 52 * sc)} Q${fmt(bx - dir * 30 * sc)} ${fmt(by - 30 * sc)} ${fmt(bx - dir * 14 * sc)} ${fmt(by - 44 * sc)} Z" fill="${col}" stroke="${rim}" stroke-width="0.7" opacity="0.98"/>\n`;
    s += `<circle cx="${fmt(bx - dir * 47 * sc)}" cy="${fmt(by - 49 * sc)}" r="${fmt(7 * sc)}" fill="${pal.orb}" opacity="0.8"/>\n`;
    s += `<path d="M${fmt(bx - 20 * sc)} ${fmt(by)} Q${fmt(bx - 24 * sc)} ${fmt(by - 42 * sc)} ${fmt(bx - 8 * sc)} ${fmt(by - 60 * sc)} L${fmt(bx + 12 * sc)} ${fmt(by - 58 * sc)} Q${fmt(bx + 26 * sc)} ${fmt(by - 34 * sc)} ${fmt(bx + 22 * sc)} ${fmt(by)} Z" fill="${col}" opacity="0.98"/>\n`;
    s += `<path d="M${fmt(bx + dir * 4 * sc)} ${fmt(by - 54 * sc)} Q${fmt(bx + dir * 20 * sc)} ${fmt(by - 34 * sc)} ${fmt(bx + dir * 18 * sc)} ${fmt(by - 6 * sc)} Q${fmt(bx + dir * 8 * sc)} ${fmt(by - 20 * sc)} ${fmt(bx + dir * 2 * sc)} ${fmt(by - 40 * sc)} Z" fill="${pal.orb}" opacity="0.3"/>\n`;
    const hx = bx + dir * 16 * sc, hy = by - 68 * sc;
    s += `<path d="M${fmt(hx - dir * 12 * sc)} ${fmt(hy + 10 * sc)} Q${fmt(hx - dir * 10 * sc)} ${fmt(hy - 6 * sc)} ${fmt(hx)} ${fmt(hy - 10 * sc)} Q${fmt(hx + dir * 10 * sc)} ${fmt(hy - 4 * sc)} ${fmt(hx + dir * 14 * sc)} ${fmt(hy + 4 * sc)} L${fmt(hx + dir * 24 * sc)} ${fmt(hy + 8 * sc)} L${fmt(hx + dir * 12 * sc)} ${fmt(hy + 13 * sc)} Q${fmt(hx)} ${fmt(hy + 17 * sc)} ${fmt(hx - dir * 12 * sc)} ${fmt(hy + 10 * sc)} Z" fill="${col}" opacity="0.98"/>\n`;
    s += `<path d="M${fmt(hx - dir * 8 * sc)} ${fmt(hy - 6 * sc)} L${fmt(hx - dir * 9 * sc)} ${fmt(hy - 24 * sc)} L${fmt(hx + dir * 2 * sc)} ${fmt(hy - 12 * sc)} Z" fill="${col}" opacity="0.98"/>\n`;
    s += `<path d="M${fmt(hx + dir * 2 * sc)} ${fmt(hy - 12 * sc)} L${fmt(hx + dir * 9 * sc)} ${fmt(hy - 22 * sc)} L${fmt(hx + dir * 10 * sc)} ${fmt(hy - 4 * sc)} Z" fill="${col}" opacity="0.98"/>\n`;
    s += `<circle cx="${fmt(hx + dir * 6 * sc)}" cy="${fmt(hy + 2 * sc)}" r="${fmt(1.9 * sc)}" fill="#f0dbc0" opacity="0.95"/>\n`;
    s += `<circle cx="${fmt(hx + dir * 6 * sc)}" cy="${fmt(hy + 3 * sc)}" r="${fmt(7 * sc)}" fill="url(#lampGlow)" opacity="0.6"/>\n`;
    s += `<path d="M${fmt(bx - 18 * sc)} ${fmt(by - 40 * sc)} Q${fmt(bx - 8 * sc)} ${fmt(by - 60 * sc)} ${fmt(bx + 10 * sc)} ${fmt(by - 58 * sc)}" fill="none" stroke="${rim}" stroke-width="${fmt(1 * sc)}" opacity="0.55"/>\n`;
    if (r.chance(0.6)) s += motes(r, pal, 1, 4);
    return s;
  },
};
const MOTIF_HINTS = [
  [/колокол|перезвон|\bзвон/i, "bell"],
  [/комет|метеор|падающ.*звезд/i, "comet"],
  [/раковин|жемчуг|перламутр|спирал/i, "shell"],
  [/чайк/i, "gull"],
  [/лис[аеыуой]|лисиц|\bрыж/i, "fox"],
  [/свеч|плам|воск/i, "candle"],
  [/фонар|лампад|светильник/i, "lantern"],
  [/башн|маяк/i, "tower"],
  [/мост|переправ|переход/i, "bridge"],
  [/лодк|весл|парус|корабл|судн|чёлн|челн|катер|плыв/i, "boat"],
  [/сад|цвет|бутон|лепест|растен|цветник/i, "garden"],
  [/дерев|лес[ауе]?|ветв|листв|корен|\bдуб/i, "tree"],
  [/птиц|стая|клин|крыл|пернат|журавл|вороб/i, "birds"],
  [/дожд|ливень|капел/i, "rain"],
  [/туман|мгл|дымк|молочн.*рек/i, "mist"],
  [/облак|\bтуч[аиуе]?\b/i, "clouds"],
  [/капл|роса|всплеск/i, "drop"],
  [/волн|прибой|пена|гребень/i, "wave"],
  [/окн/i, "window"],
  [/двер|гост|порог/i, "door"],
  [/тишин|пауз|молч|покой/i, "silence"],
  [/весы|\bвесa?\b/i, "scales"],
  [/мор|берег|бухт|остров|риф|озёр|озер|водопад|река|байкал|пляж|саргасс|прилив|океан/i, "shore"],
  [/звезд|звёзд|созвезд|млечн|небо|аткам|сияни|полноч|ночь|ночи|лун/i, "constellation"],
  [/лестниц|ступен|тропа|дорог|путь|вершин|джомолунгм|мачу|горы/i, "stairs"],
  [/круг|равноденств|орбит|солнцестоян/i, "arcs"],
  [/письм|нити|нить|шнур|тик|час|врем|провод/i, "cord"],
  [/ламп|свет|огон|портрет|картин|альбом|зеркал|взгляд|видим/i, "lamps"],
  [/рассвет|восход|утр|день|горизонт|новый/i, "horizon"],
];
const MOTIF_KEYS = [
  "horizon", "lamps", "stairs", "window", "shore", "silence", "constellation", "door", "arcs", "scales", "cord",
  "boat", "bridge", "tree", "birds", "candle", "gull", "wave", "shell", "bell", "lantern", "tower", "garden",
  "clouds", "comet", "drop", "mist", "rain", "fox",
];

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
  boat: [
    "Лодка, которая ждёт своего берега",
    "Тихое судно на лунной воде",
    "Чёлн, полный звёздного света",
    "Лодка с фонарём на носу",
    "Кто-то плывёт к рассвету",
    "Вёсла, опущенные в тишину",
    "Лодка между двумя огнями",
    "Попутный ветер для двоих",
    "Маленькая лодка в большой ночи",
    "Курс на тёплый огонёк",
  ],
  bridge: [
    "Мост между ночью и утром",
    "Арки, держащие тишину",
    "Переход к свету на том берегу",
    "Мост, по которому идёт рассвет",
    "Два берега, ставшие ближе",
    "Тихие пролёты над водой",
    "Мост из света и терпения",
    "Шаг через тёмную реку",
    "Огни на мосту для двоих",
    "Соединённые берега",
  ],
  tree: [
    "Дерево, помнящее все рассветы",
    "Крона, полная тихих огней",
    "Дерево у края ночи",
    "Ветви, держащие небо",
    "Сад одного дерева",
    "Листья, шепчущие свету",
    "Дерево, под которым тепло",
    "Корни, уходящие в тишину",
    "Дерево с фонариками в листве",
    "Тень, ставшая домом",
  ],
  birds: [
    "Стая, летящая к утру",
    "Птицы, несущие рассвет на крыльях",
    "Клин над спящей землёй",
    "Крылья, сложенные из света",
    "Птичий шёпот в небе",
    "Те, кто уже знает дорогу",
    "Стая над тихой водой",
    "Полёт навстречу тёплому краю",
    "Силуэты на фоне зари",
    "Небо, отданное крыльям",
  ],
  candle: [
    "Свеча, которая не спешит гаснуть",
    "Огонёк на восковой ладони",
    "Тёплый свет в тёмной комнате",
    "Свеча, зажжённая для кого-то",
    "Пламя, которое помнит дом",
    "Маленький рассвет на столе",
    "Воск, хранящий тишину",
    "Свет свечи в ночи",
    "Две свечи на одном окне",
    "Трепетное пламя ожидания",
  ],
  gull: [
    "Чайка над тихим берегом",
    "Белое крыло на фоне зари",
    "Чайка, знающая дорогу к дому",
    "Крик чайки в лунном свете",
    "Птица на краю волны",
    "Расправленные крылья над морем",
    "Одинокая чайка и тёплый свет",
    "Чайка, летящая в утро",
    "Морской ветер на крыльях",
    "Письмо, ставшее птицей",
  ],
  wave: [
    "Волна, приносящая свет",
    "Гребень волны под луной",
    "Море, выдыхающее пену",
    "Большая волна перед рассветом",
    "Пена, превращённая в звёзды",
    "Волна, которая помнит берег",
    "Тихий прилив к дому",
    "Танец воды и света",
    "Волна навстречу луне",
    "Соль на гребне ночи",
  ],
  shell: [
    "Раковина, хранящая шум моря",
    "Спираль, в которой спит свет",
    "Жемчужина на песке ночи",
    "Раковина, полная тишины",
    "Морской дом на ладони",
    "Завиток света у берега",
    "Раковина, которая помнит волну",
    "Перламутровый сон",
    "Маленькое море в спирали",
    "Раковина с жемчужным огоньком",
  ],
  bell: [
    "Колокол, который зовёт к утру",
    "Тихий звон над спящей землёй",
    "Колокол, держащий небо",
    "Медный голос рассвета",
    "Звон, в котором просыпается дом",
    "Колокол на краю ночи",
    "Круглая песня тишины",
    "Язык колокола и один свет",
    "Колокол, ждущий первого луча",
    "Звонкая тень на фоне зари",
  ],
  lantern: [
    "Фонарь, зажжённый для двоих",
    "Тёплый свет на конце руки",
    "Фонарь, ведущий к дому",
    "Круг света в ночном саду",
    "Лампада под открытым небом",
    "Свет, спустившийся на тропу",
    "Фонарь, который не боится ночи",
    "Маленькое солнце на столбе",
    "Огонёк над тихой дорожкой",
    "Фонарь у самого рассвета",
  ],
  tower: [
    "Башня, которая первой видит утро",
    "Маяк, зовущий корабли к свету",
    "Башня с тёплыми окнами",
    "Свет на верхнем этаже ночи",
    "Высокий дом у края неба",
    "Маяк, разрезающий тишину",
    "Башня, построенная из ожидания",
    "Окно под самой звездой",
    "Сторожевая свеча на холме",
    "Башня, где горит один огонёк",
  ],
  garden: [
    "Сад, который просыпается вместе с нами",
    "Цветы, повернувшиеся к свету",
    "Тихий сад перед рассветом",
    "Стебли, тянущиеся к звёздам",
    "Бутоны, полные обещаний",
    "Сад у самого порога дома",
    "Цветник под луной",
    "Сад, где растёт тишина",
    "Лепестки, поймавшие свет",
    "Зелёный шёпот ночи",
  ],
  clouds: [
    "Облака, уступающие место свету",
    "Плывущие тени над землёй",
    "Небо в мягких складках",
    "Облако, задевшее луну",
    "Тихие странники неба",
    "Перина для звёзд",
    "Облака, сложенные из дыма и света",
    "Небо, которое готовится к утру",
    "Мягкий край грозы",
    "Облака над спящим домом",
  ],
  comet: [
    "Комета, несущая добрую весть",
    "Светящийся след в ночном небе",
    "Звезда, у которой есть хвост",
    "Комета над тихой крышей",
    "Падающая звезда, загаданная вдвоём",
    "Осколок света в пути",
    "Серебряная стрела через ночь",
    "Звезда, спешащая к утру",
    "Небесный посыльный",
    "Свет, оставляющий след",
  ],
  drop: [
    "Капля, в которой отразилось небо",
    "Одна капля перед рассветом",
    "Роса на краю тишины",
    "Капля света на тёмной воде",
    "Круг по воде от одной звезды",
    "Дождь, ставший жемчужиной",
    "Капля, помнящая море",
    "Тихий всплеск в ночи",
    "Влага на ресницах утра",
    "Капля, полная неба",
  ],
  mist: [
    "Туман, в котором спрятано утро",
    "Молочная река над дорогой",
    "Тихий туман у порога",
    "Дом, проступающий сквозь дымку",
    "Туман, держащий свет на ладони",
    "Неясные очертания завтра",
    "Дымка над спящим садом",
    "Мягкое одеяло для земли",
    "Туман, расступающийся перед светом",
    "Всё, что ещё не видно",
  ],
  rain: [
    "Дождь, который поёт колыбельную",
    "Тихий дождь над тёплым окном",
    "Струи, несущие свет",
    "Лужи, полные неба",
    "Дождь на фоне фонаря",
    "Шёпот капель по стеклу",
    "Ночь под зонтом дождя",
    "Дождь, который умывает утро",
    "Серебряные нити с неба",
    "Дождь и один огонёк",
  ],
  fox: [
    "Лиса, слушающая тишину",
    "Рыжий огонёк у края леса",
    "Лиса под звёздным небом",
    "Хвост, укрывший лапы",
    "Тихий гость на холме",
    "Лиса, которая знает дорогу",
    "Рыжая тень на фоне луны",
    "Лиса, ждущая утра",
    "Маленький сторож ночи",
    "Лиса и тёплый огонёк вдали",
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

function paletteFamily(title) {
  if (/рассвет|восход|утр|новый день|день|золот/i.test(title)) return ["predawn", "dawn", "gold"];
  if (/ноч|сон|полноч|звезд|звёзд|млечн|синий час|сумер|канун/i.test(title)) return ["night", "indigo", "deep"];
  if (/равноденств|вечер|закат/i.test(title)) return ["lilac", "ember", "gold"];
  return null;
}

const PAL_KEYS = ["night", "deep", "indigo", "predawn", "lilac", "dawn", "gold", "ember"];

function shuffle(arr, r) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

function planArtworks(items) {
  const pr = makeR(hash("tit-us|aurora|book-art|v2|plan"));
  const bag = [];
  const base = Math.floor(items.length / MOTIF_KEYS.length);
  const extra = items.length % MOTIF_KEYS.length;
  MOTIF_KEYS.forEach((k, i) => {
    for (let j = 0; j < base + (i < extra ? 1 : 0); j++) bag.push(k);
  });
  shuffle(bag, pr);
  const left = {};
  for (const k of bag) left[k] = (left[k] || 0) + 1;

  const palBag = [];
  const pbase = Math.floor(items.length / PAL_KEYS.length);
  const pextra = items.length % PAL_KEYS.length;
  PAL_KEYS.forEach((k, i) => {
    for (let j = 0; j < pbase + (i < pextra ? 1 : 0); j++) palBag.push(k);
  });
  shuffle(palBag, pr);
  const palLeft = {};
  for (const k of palBag) palLeft[k] = (palLeft[k] || 0) + 1;

  return items.map((item) => {
    const title = item.title;
    let motif = null;
    for (const [re, name] of MOTIF_HINTS) {
      if (left[name] > 0 && re.test(title)) {
        motif = name;
        break;
      }
    }
    if (motif) left[motif]--;
    else {
      while (bag.length) {
        const c = bag.pop();
        if (left[c] > 0) {
          motif = c;
          left[c]--;
          break;
        }
      }
      if (!motif) motif = MOTIF_KEYS[0];
    }

    const fam = paletteFamily(title);
    let palKey = null;
    if (fam) {
      const cand = fam.filter((k) => palLeft[k] > 0);
      if (cand.length && pr.chance(0.7)) palKey = cand[pr.int(0, cand.length - 1)];
    }
    if (!palKey) {
      while (palBag.length) {
        const c = palBag.pop();
        if (palLeft[c] > 0) {
          palKey = c;
          break;
        }
      }
    }
    if (!palKey) palKey = PAL_KEYS[0];
    palLeft[palKey]--;

    const nr = makeR(hash(`name|${item.kind}|${item.index}|${title}`));
    const name = pickName(motif, nr);
    return { ...item, motif, palKey, name };
  });
}

function buildSvg(plan) {
  const { kind, index, title, motif, palKey, name } = plan;
  const seed = hash(`${kind}|${index}|${title}`);
  const r = makeR(seed);
  const pal = PAL[palKey];
  const blur = fmt(r.range(4, 9));
  let body = "";
  body += `<rect width="600" height="360" fill="url(#sky)"/>\n`;
  const starMaxY = r.range(160, 264);
  body += stars(r, pal, r.int(pal.stars[0], pal.stars[1]), starMaxY);
  const hazeN = r.int(1, 2);
  for (let i = 0; i < hazeN; i++) {
    const hx = r.range(60, 540), hy = r.range(34, 168);
    body += `<ellipse cx="${fmt(hx)}" cy="${fmt(hy)}" rx="${fmt(r.range(60, 160))}" ry="${fmt(r.range(8, 22))}" fill="${pal.haze}" opacity="${fmt(r.range(0.07, 0.14))}" filter="url(#blur)"/>\n`;
  }
  if (r.chance(0.22)) {
    const ax = r.range(120, 480), ay = r.range(40, 150), al = r.range(140, 260), ar = r.range(-24, 24);
    const rad = (ar * Math.PI) / 180;
    const x2 = ax + Math.cos(rad) * al, y2 = ay + Math.sin(rad) * al;
    body += `<path d="M${fmt(ax)} ${fmt(ay)} L${fmt(x2)} ${fmt(y2)}" stroke="${pal.glow}" stroke-width="${fmt(r.range(14, 30))}" stroke-linecap="round" opacity="0.07" filter="url(#blur)"/>\n`;
  }
  body += MOTIFS[motif]({ r, pal });
  const desc = name;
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
  const items = [];
  story.forEach((t, i) => items.push({ kind: "story", index: i + 1, title: t }));
  dialogue.forEach((t, i) => items.push({ kind: "dialogue", index: i + 1, title: t }));
  const plans = planArtworks(items);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const name of fs.readdirSync(OUT_DIR)) {
    if (/^(story|dialogue)-\d+\.svg$/.test(name)) fs.unlinkSync(path.join(OUT_DIR, name));
  }
  const mot = {}, pals = {}, descs = new Set();
  for (const plan of plans) {
    const res = buildSvg(plan);
    mot[res.motif] = (mot[res.motif] || 0) + 1;
    pals[res.pal] = (pals[res.pal] || 0) + 1;
    descs.add(res.desc);
    fs.writeFileSync(path.join(OUT_DIR, `${plan.kind}-${pad(plan.index)}.svg`), res.svg, "utf8");
  }
  if (descs.size !== plans.length) throw new Error(`Имена картин повторились: ${descs.size} из ${plans.length}`);
  console.log(`Повесть: ${story.length} картин → output/book-art/story-01.svg … story-${pad(story.length)}.svg`);
  console.log(`Разговоры: ${dialogue.length} картин → output/book-art/dialogue-01.svg … dialogue-${pad(dialogue.length)}.svg`);
  console.log("Мотивы: " + Object.entries(mot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · "));
  console.log("Палитры: " + Object.entries(pals).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · "));
  console.log(`Имён картин: ${descs.size} (уникальных из ${plans.length})`);
}

main();
