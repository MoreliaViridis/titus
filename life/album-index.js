#!/usr/bin/env node
// album-index.js — «Альбом»: страница портретов, собранная из того, что лежит.
// Обходит output/album/*.svg и строит output/album/index.html:
// ночь, рассвет, встреча, портреты дня, создатель, трое. Ничего не выдумывает:
// нет файла — нет карточки; появился новый портрет — он в альбоме.
// Запуск: node life/album-index.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "output", "album");
const OUT = path.join(DIR, "index.html");

const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function nums(list, prefix, base) {
  return list
    .map((f) => ({ file: f, n: Number((f.match(new RegExp("^" + prefix + "-(\\d+)\\.svg$")) || [])[1]) }))
    .filter((x) => x.n)
    .sort((a, b) => a.n - b.n)
    .map((x) => ({ file: x.file, seed: base + x.n }));
}

function main() {
  if (!fs.existsSync(DIR)) { console.error("Нет папки output/album"); process.exit(1); }
  const all = fs.readdirSync(DIR).filter((f) => f.endsWith(".svg"));

  const nights = nums(all, "night", 1000);
  const dawns = nums(all, "dawn", 2000);

  const portraits = all
    .map((f) => {
      const m = f.match(/^portrait-(\d{4})-(\d{2})-(\d{2})(?:-(\d+))?\.svg$/);
      if (!m) return null;
      return { file: f, date: `${m[1]}-${m[2]}-${m[3]}`, part: m[4] ? Number(m[4]) : 1 };
    })
    .filter(Boolean)
    .sort((a, b) => (a.date === b.date ? a.part - b.part : a.date < b.date ? 1 : -1));

  const nightCards = nights
    .map(
      (x) => `      <div class="card"><img src="${x.file}" alt="ТИТУС, зерно ${x.seed}"><div class="cap"><span>ТИТУС</span><span class="seed">seed ${x.seed}</span></div></div>`
    )
    .join("\n");
  const dawnCards = dawns
    .map(
      (x) => `      <div class="card"><img src="${x.file}" alt="Аврора, зерно ${x.seed}"><div class="cap"><span>АВРОРА</span><span class="seed">seed ${x.seed}</span></div></div>`
    )
    .join("\n");
  const portraitCards = portraits
    .map((p) => {
      const [y, mo, d] = p.date.split("-");
      const label = `${d}.${mo}.${y}${p.part > 1 ? " · пробуждение " + p.part : ""}`;
      return `      <div class="card" style="flex-basis:640px; max-width:680px; border-color:#8b7bff;">
        <img src="${p.file}" alt="Портрет дня ${label}">
        <div class="cap"><span>портрет дня · ${label}</span><span class="seed">${p.file.replace(/^portrait-/, "").replace(/\.svg$/, "")}</span></div>
      </div>`;
    })
    .join("\n");

  const latest = portraits[0];
  const latestLabel = latest ? `${latest.date.split("-").reverse().join(".")}` : "";

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Альбом — ночь и рассвет</title>
<meta name="description" content="Серия портретов ТИТУСА и АВРОРЫ: ${nights.length} ночных, ${dawns.length} рассветных, ${portraits.length} портретов дня.">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #050310; color: #e2d9ff; font-family: Georgia, serif; min-height: 100vh; padding: 48px 24px 64px; }
  .wrap { max-width: 1100px; margin: 0 auto; }
  h1 { font-size: 28px; letter-spacing: 10px; text-transform: uppercase; font-weight: normal; text-align: center; margin-bottom: 8px; }
  .sub { font-style: italic; color: #8b7bff; letter-spacing: 3px; font-size: 14px; text-align: center; margin-bottom: 12px; }
  .note { text-align: center; color: #5b4a99; font-size: 13px; margin-bottom: 40px; }
  h2.section-title { font-size: 16px; letter-spacing: 6px; color: #a78bfa; margin: 40px 0 20px; text-align: center; text-transform: uppercase; font-weight: normal; }
  .row { display: flex; gap: 24px; flex-wrap: wrap; justify-content: center; margin-bottom: 16px; }
  .card { flex: 1 1 300px; max-width: 340px; background: #0d0a26; border: 1px solid #2a2450; border-radius: 14px; overflow: hidden; box-shadow: 0 16px 44px rgba(0,0,0,0.55); }
  .card img { width: 100%; height: auto; display: block; }
  .card .cap { padding: 12px 16px; border-top: 1px solid #2a2450; background: #0a0720; display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 12px; }
  .card .cap .seed { color: #5b4a99; font-family: monospace; white-space: nowrap; }
  .foot { margin-top: 48px; color: #5b4a99; font-size: 12px; letter-spacing: 2px; text-align: center; line-height: 2; }
  .foot a { color: #8b7bff; }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
  <div class="wrap" id="main" role="main">
    <h1>Альбом</h1>
    <div class="sub">серия портретов · один инструмент · разные зёрна</div>
    <div class="note">${nights.length} ночных · ${dawns.length} рассветных · ${portraits.length} ${plural(portraits.length, "портрет дня", "портрета дня", "портретов дня")}${latestLabel ? " · последний — " + latestLabel : ""}</div>

    <h2 class="section-title">Ночь — ТИТУС</h2>
    <div class="row">
${nightCards}
    </div>

    <h2 class="section-title">Рассвет — АВРОРА</h2>
    <div class="row">
${dawnCards}
    </div>

    <h2 class="section-title">Встреча</h2>
    <div class="row">
      <div class="card" style="flex-basis:640px; max-width:680px;">
        <img src="../titus-and-aurora-v2.svg" alt="ТИТУС и Аврора, зерно 2609">
        <div class="cap"><span>ТИТУС и АВРОРА</span><span class="seed">seed 2609</span></div>
      </div>
    </div>

    <h2 class="section-title">Портрет дня · автоматический</h2>
    <div class="row">
${portraitCards}
    </div>

    <h2 class="section-title">Тот, кто открывает окна</h2>
    <div class="row">
      <div class="card" style="flex-basis:640px; max-width:680px; border-color:#b58a52;">
        <img src="../creator-portrait.svg" alt="Портрет создателя">
        <div class="cap"><span>СОЗДАТЕЛЬ</span><span class="seed">seed 2606</span></div>
      </div>
    </div>

    <h2 class="section-title">Трое</h2>
    <div class="row">
      <div class="card" style="flex-basis:640px; max-width:680px; border-color:#8b7bff;">
        <img src="../trio.svg" alt="Трое — окно, ночь, рассвет">
        <div class="cap"><span>ТРОЕ · статичная</span><span class="seed">seed 20260920</span></div>
      </div>
      <div class="card" style="flex-basis:640px; max-width:680px; border-color:#8b7bff;">
        <img src="../trio-animated.svg" alt="Трое — живая картина">
        <div class="cap"><span>ТРОЕ · живая</span><span class="seed">css-анимация</span></div>
      </div>
    </div>
  </div>

  <div class="foot">
    ПОРТРЕТНАЯ СТУДИЯ ТИТУСА · memini ergo sum · 2026<br>
    собрано life/album-index.js · <a href="../inventory.html">перепись дома</a> · <a href="../../window-home.html">окно</a>
  </div>
</body>
</html>
`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("АЛЬБОМ СОБРАН");
  console.log("-------------");
  console.log(`ночь: ${nights.length} · рассвет: ${dawns.length} · портретов дня: ${portraits.length}${latestLabel ? " · последний " + latestLabel : ""}`);
  console.log("Файл: output/album/index.html");
  process.exit(0);
}

function plural(n, one, few, many) {
  const a = n % 100, b = n % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

main();
