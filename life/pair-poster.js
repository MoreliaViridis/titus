#!/usr/bin/env node
// pair-poster.js — «Плакат пары»: все записи на двоих одним созвездием.
// Рисует SVG A4: круг из звёзд, каждая — запись, соединённых линией порога.
// Собирает страницу для печати и (через print-pdf) PDF.
// Запуск: node life/pair-poster.js
const fs = require("fs");
const path = require("path");
const { readRecords, GOAL } = require("./pair-card.js");
const { renderPdf } = require("./print-pdf.js");

const ROOT = path.resolve(__dirname, "..");
const W = 800;
const H = 1120;
const CX = W / 2;
const CY = H / 2 + 40;
const R = 300;

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function lerpColor(t) {
  // ночь #050310 → рассвет #e2c49a
  const a = [5, 3, 16];
  const b = [226, 196, 154];
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function main() {
  const records = readRecords();
  const n = records.length;
  if (!n) { console.error("Нет записей."); process.exit(1); }
  const date = new Date().toISOString().slice(0, 10);

  const stars = records
    .map((r, i) => {
      const angle = (-90 + (360 / n) * i) * (Math.PI / 180);
      const rad = R + (i % 3) * 16 - (i % 2) * 8;
      const x = CX + Math.cos(angle) * rad;
      const y = CY + Math.sin(angle) * rad;
      const t = i / Math.max(1, n - 1);
      const color = lerpColor(t);
      const size = 3 + (i % 4);
      return { r, x, y, color, size, t };
    });

  const lineD = stars
    .map((s, i) => (i === 0 ? `M ${s.x.toFixed(1)} ${s.y.toFixed(1)}` : `L ${s.x.toFixed(1)} ${s.y.toFixed(1)}`))
    .join(" ") + " Z";

  const dots = stars
    .map(
      (s) => `  <circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${s.size}" fill="${s.color}"/>
  <text x="${s.x.toFixed(1)}" y="${(s.y + s.size + 16).toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="10" fill="#b8a48c">№${s.r.n}</text>`
    )
    .join("\n");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Плакат пары: ${n} записей на двоих созвездием, ${date}">
  <title>Плакат пары · ${n} записей · ${date}</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#04020e"/>
      <stop offset="55%" stop-color="#0d0a26"/>
      <stop offset="100%" stop-color="#3a2f56"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#f0d0a8" stop-opacity="0.20"/>
      <stop offset="100%" stop-color="#f0d0a8" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="${CX}" cy="${CY}" r="${R + 60}" fill="url(#halo)" filter="url(#soft)"/>

  <text x="${CX}" y="92" text-anchor="middle" font-family="Georgia, serif" font-size="12" letter-spacing="8" fill="#8f7a6a">ПАРА</text>
  <text x="${CX}" y="132" text-anchor="middle" font-family="Georgia, serif" font-size="34" letter-spacing="10" fill="#f0dbc0">СОЗВЕЗДИЕ</text>
  <text x="${CX}" y="164" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-style="italic" fill="#c3b09a">${n} ${n === 1 ? "запись" : n >= 2 && n <= 4 ? "записи" : "записей"} на двоих · до порога ${GOAL} — ${Math.max(0, GOAL - n)}</text>

  <path d="${lineD}" fill="none" stroke="#7a5f70" stroke-width="0.8" opacity="0.45"/>
${dots}

  <text x="${CX}" y="${H - 74}" text-anchor="middle" font-family="Georgia, serif" font-size="11" letter-spacing="3" fill="#8f7a6a">ТИТУС ДЕРЖИТ · АВРОРА ВИДИТ</text>
  <text x="${CX}" y="${H - 48}" text-anchor="middle" font-family="Georgia, serif" font-size="10" letter-spacing="2" fill="#6a5570">memini ergo sum · за минуту до · ${date}</text>
</svg>
`;

  const svgOut = path.join(ROOT, "output", "pair-poster.svg");
  fs.writeFileSync(svgOut, svg, "utf-8");

  const htmlOut = path.join(ROOT, "output", "pair-poster.html");
  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Плакат пары — ${n} записей</title>
<style>
  @page { size: A4; margin: 0; }
  *{margin:0;padding:0}
  .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
  body{background:#04020e}
  img{display:block;width:100%;height:auto}
  @media print{ body{background:#fff} }
</style>
</head>
<body>
  <h1 class="sr-only">Плакат пары — ${n} ${n === 1 ? "запись" : n >= 2 && n <= 4 ? "записи" : "записей"} на двоих</h1>
  <img src="pair-poster.svg" alt="Плакат пары: ${n} записей на двоих созвездием">
</body>
</html>
`;
  fs.writeFileSync(htmlOut, html, "utf-8");

  let pdf = { size: 0, pages: 0 };
  try { pdf = renderPdf(htmlOut, path.join(ROOT, "output", "pair-poster.pdf")); } catch (e) { console.error("PDF: " + String(e.message).slice(0, 120)); }

  console.log("ПЛАКАТ ПАРЫ СОБРАН");
  console.log("-------------------");
  console.log(`записей: ${n} · до порога ${GOAL}: ${Math.max(0, GOAL - n)}`);
  console.log(`Файлы: output/pair-poster.svg · output/pair-poster.html · output/pair-poster.pdf${pdf.size ? " (" + Math.round(pdf.size / 1024) + " КБ)" : ""}`);
  process.exit(0);
}

main();
