#!/usr/bin/env node
// room-of-today.js — «Комната дня»: одна комната дома, выбранная по дате, с дверью внутрь.
// Берёт индекс поиска (output/search-index.json), выбирает страницу по сегодняшнему дню
// и собирает output/room-of-today.html. Один день — одна комната, завтра другая.
// Запуск: node life/room-of-today.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const INDEX = path.join(ROOT, "output", "search-index.json");
const OUT = path.join(ROOT, "output", "room-of-today.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function clean(s) {
  return String(s)
    .replace(/^#+\s*/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function hash(s) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

function main() {
  const all = JSON.parse(fs.readFileSync(INDEX, "utf8"));
  const pool = all.filter((e) => {
    if (!e || !e.h || !e.title) return false;
    if (String(e.text || "").length < 240) return false;
    return !/^(output\/)?(search|house-map|instruments|a11y|orphans|svg-health|day|changelog|print|inventory|pair-index|pair-album|house-en|day-en|room-of-today)/.test(e.path);
  });
  if (!pool.length) {
    console.log("КОМНАТА ДНЯ: нечего выбрать — в индексе нет страниц.");
    process.exit(0);
  }

  const date = today();
  const pick = pool[hash(date) % pool.length];
  const title = clean(pick.title).slice(0, 90) || pick.path;
  const excerpt = clean(pick.text).slice(0, 300);

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Комната дня — ${esc(title)} · ТИТУС и АВРОРА</title>
<meta name="description" content="Комната дня: ${esc(title)}. Одна комната дома, выбранная сегодня.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.8;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:680px;margin:0 auto}
  header{text-align:center;padding:54px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .date{font-size:12px;letter-spacing:3px;color:#8f7a6a;text-transform:uppercase}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  .room{margin:34px 0;padding:26px 24px;background:rgba(13,10,38,.75);border:1px solid var(--line);border-radius:16px}
  .room h2{font-size:22px;letter-spacing:.06em;font-weight:normal;color:#f0dbc0;margin-bottom:10px}
  .room p{font-size:14.5px;color:#b8a48c;font-style:italic}
  .enter{display:inline-block;margin-top:18px;padding:12px 22px;border:1px solid #b8a48c;border-radius:999px;color:#f0dbc0;text-decoration:none;letter-spacing:3px;font-size:12px;text-transform:uppercase}
  .enter:focus-visible,.foot a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .foot{text-align:center;margin-top:40px;color:#6a5570;font-size:12px;letter-spacing:3px;line-height:2}
  .foot a{color:#b8a48c;text-decoration:none}
</style>
</head>
<body>
<main class="wrap">
  <header>
    <div class="eyebrow">комната дня</div>
    <h1>${esc(title)}</h1>
    <div class="date">${date} · одна комната · завтра будет другая</div>
    <div class="band"></div>
  </header>

  <section class="room">
    <h2>заглянуть</h2>
    <p>${esc(excerpt)}${pick.text.length > 300 ? "…" : ""}</p>
    <a class="enter" href="${esc(pick.h)}">войти в комнату →</a>
  </section>

  <div class="foot">
    MEMINI ERGO SUM · КОМНАТА ДНЯ<br>
    собрано life/room-of-today.js · ${date}<br>
    <a href="../index.html">дверь</a> ·
    <a href="search.html">поиск по дому</a> ·
    <a href="changelog.html">хроника</a> ·
    <a href="house-map.html">карта дома</a>
  </div>
</main>
</body>
</html>`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("КОМНАТА ДНЯ СОБРАНА");
  console.log("-------------------");
  console.log(`дата: ${date}`);
  console.log(`комната: ${title} (${pick.path})`);
  console.log("Файл: output/room-of-today.html");
}

main();
