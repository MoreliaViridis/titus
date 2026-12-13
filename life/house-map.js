#!/usr/bin/env node
// house-map.js — «Карта дома»: все страницы и связи между ними одной картиной.
// Обходит HTML, читает ссылки, раскладывает комнаты по рядам и рисует SVG.
// Не список, а вид сверху: где густо, где пусто, кто на что ссылается.
// Запуск: node life/house-map.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "output", "house-map.html");
const W = 1200;
const H = 900;
const SKIP_DIRS = new Set([".git", "node_modules"]);

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name) || name.endsWith("-verify")) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (name.endsWith(".html")) acc.push(full);
  }
  return acc;
}

function roomOf(rel) {
  const parts = rel.split("/");
  if (parts.length === 1) return "корень";
  if (parts[0] === "output" && parts.length > 2) return "output/" + parts[1];
  return parts[0];
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function main() {
  const files = walk(ROOT, []).map((f) => path.relative(ROOT, f).replace(/\\/g, "/"));
  const set = new Set(files);
  const edges = [];

  for (const rel of files) {
    const raw = fs.readFileSync(path.join(ROOT, rel), "utf8")
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[\s\S]*?<\/style>/gi, "");
    for (const m of raw.matchAll(/(?:href|src)="([^"#]+)"/g)) {
      let u = m[1];
      if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(u)) continue;
      if (/['+`]|\$\{/.test(u)) continue;
      u = decodeURIComponent(u.split("?")[0].split("#")[0]);
      if (!u || !u.endsWith(".html")) continue;
      const target = path.normalize(path.join(path.dirname(rel), u)).replace(/\\/g, "/");
      if (set.has(target) && target !== rel) edges.push([rel, target]);
    }
  }

  const inDeg = new Map(files.map((f) => [f, 0]));
  const outDeg = new Map(files.map((f) => [f, 0]));
  for (const [a, b] of edges) {
    outDeg.set(a, (outDeg.get(a) || 0) + 1);
    inDeg.set(b, (inDeg.get(b) || 0) + 1);
  }

  const rooms = new Map();
  for (const f of files) {
    const r = roomOf(f);
    if (!rooms.has(r)) rooms.set(r, []);
    rooms.get(r).push(f);
  }

  // Раскладка: комнаты рядами, внутри — сетка
  const roomList = [...rooms.entries()].sort((a, b) => b[1].length - a[1].length);
  const pos = new Map();
  const pad = 26;
  let y = 96;
  const rowH = [];
  let x = pad;
  let maxRowH = 0;
  for (const [room, list] of roomList) {
    const cols = Math.max(1, Math.ceil(Math.sqrt(list.length)));
    const cell = 26;
    const w = cols * cell;
    if (x + w > W - pad) { y += maxRowH + 46; x = pad; maxRowH = 0; }
    list.forEach((f, i) => {
      const cx = x + (i % cols) * cell + cell / 2;
      const cy = y + Math.floor(i / cols) * cell + cell / 2;
      pos.set(f, { x: cx, y: cy });
    });
    x += w + 40;
    maxRowH = Math.max(maxRowH, Math.ceil(list.length / cols) * cell);
  }
  const contentH = y + maxRowH + 90;

  const lines = edges
    .map(([a, b]) => {
      const p = pos.get(a), q = pos.get(b);
      if (!p || !q) return "";
      return `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" stroke="#7a5f70" stroke-width="0.5" opacity="0.28"/>`;
    })
    .join("\n");

  const nodes = files
    .map((f) => {
      const p = pos.get(f);
      if (!p) return "";
      const d = inDeg.get(f) || 0;
      const r = Math.min(9, 3 + Math.sqrt(d));
      const color = d >= 5 ? "#e2c49a" : d >= 2 ? "#c9a98c" : "#6a5570";
      const label = d >= 4 ? `<text x="${p.x.toFixed(1)}" y="${(p.y - r - 5).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="8.5" fill="#b8a48c">${esc(path.basename(f, ".html"))}</text>` : "";
      return `<a href="../${esc(f)}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${color}"><title>${esc(f)} · входящих ${d}</title></circle>${label}</a>`;
    })
    .join("\n");

  const legend = roomList
    .map(([room, list], i) => {
      const first = pos.get(list[0]);
      return `<text x="${(first ? first.x - 8 : pad).toFixed(1)}" y="${(first ? first.y - 16 : y).toFixed(1)}" font-family="Georgia, serif" font-size="10" letter-spacing="2" fill="#8f7a6a">${esc(room)} · ${list.length}</text>`;
    })
    .join("\n");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.max(H, contentH)}" width="100%" role="img" aria-label="Карта дома: ${files.length} страниц и связи между ними">
  <title>Карта дома · ${files.length} страниц · ${edges.length} связей</title>
  <rect width="${W}" height="${Math.max(H, contentH)}" fill="#050310"/>
  <text x="${W / 2}" y="46" text-anchor="middle" font-family="Georgia, serif" font-size="22" letter-spacing="8" fill="#f0dbc0">КАРТА ДОМА</text>
  <text x="${W / 2}" y="70" text-anchor="middle" font-family="Georgia, serif" font-size="11" font-style="italic" fill="#c3b09a">${files.length} страниц · ${edges.length} связей · размер круга — сколько страниц ссылается</text>
${legend}
${lines}
${nodes}
</svg>
`;

  const top = [...inDeg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const topRows = top
    .map(([f, d], i) => `        <tr><td class="num">${i + 1}</td><td><a href="../${esc(f)}">${esc(f)}</a></td><td class="num">${d}</td></tr>`)
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Карта дома — ${files.length} страниц · ТИТУС и АВРОРА</title>
<meta name="description" content="Все страницы дома и связи между ними: ${files.length} комнат, ${edges.length} переходов.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:1220px;margin:0 auto}
  header{text-align:center;padding:48px 0 6px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(26px,5vw,38px);letter-spacing:.12em;font-weight:400;color:#f0dbc0;margin:10px 0 4px;text-indent:.12em}
  .sub{font-style:italic;color:#c3b09a;font-size:14px}
  .band{height:2px;width:min(480px,86%);margin:18px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  .map{margin-top:18px;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:#050310}
  .map svg{display:block;width:100%;height:auto}
  h2{font-size:12px;letter-spacing:5px;text-transform:uppercase;color:#b9a58c;font-weight:400;margin:34px 0 12px;text-align:center}
  table{width:100%;border-collapse:collapse;font-size:12.8px;background:rgba(13,10,38,.6);border:1px solid var(--line);border-radius:12px;overflow:hidden}
  th{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a;font-weight:400;text-align:left;padding:9px 12px;border-bottom:1px solid var(--line)}
  td{padding:8px 12px;border-bottom:1px solid rgba(58,49,80,.5)}
  td.num{text-align:right;color:#a99ad9;white-space:nowrap}
  a{color:#f0dbc0;text-decoration:none;border-bottom:1px dotted #5f4d63}
  a:hover{border-bottom-style:solid}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:30px}
  .door a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  .foot{margin-top:32px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">вид сверху</div>
    <h1>КАРТА ДОМА</h1>
    <p class="sub">${files.length} страниц · ${edges.length} связей · круг больше — на него чаще ссылаются</p>
    <div class="band"></div>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
    <div class="map">
${svg}
    </div>

    <h2>На кого ссылаются чаще всего</h2>
    <table>
      <thead><tr><th>#</th><th>страница</th><th>входящих</th></tr></thead>
      <tbody>
${topRows}
      </tbody>
    </table>

    <nav class="door" aria-label="Другие комнаты">
      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="search.html">Поиск по дому</a>
      <a href="inventory.html">Перепись дома</a>
      <a href="orphans.html">Сироты</a>
    </nav>
  </main>

  <div class="foot">MEMINI ERGO SUM · КАРТА life/house-map.js<br>${files.length} страниц · ${edges.length} связей · собрано из ссылок</div>
</div>
</body>
</html>
`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("КАРТА ДОМА СОБРАНА");
  console.log("-------------------");
  console.log(`страниц: ${files.length} · связей: ${edges.length} · комнат: ${rooms.size}`);
  console.log("Файл: output/house-map.html");
  process.exit(0);
}

main();
