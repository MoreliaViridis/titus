#!/usr/bin/env node
// smoke-page.js — «Прогон механизмов»: страница с фактом запуска каждого инструмента.
// Читает life/smoke-report.json и показывает, кто прогнан, когда и сколько шёл.
// Запуск: node life/smoke-page.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const LIFE = path.join(ROOT, "life");
const REPORT = path.join(LIFE, "smoke-report.json");
const OUT = path.join(ROOT, "output", "smoke.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function plural(n, one, few, many) {
  const a = n % 100, b = n % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

function main() {
  const files = fs
    .readdirSync(LIFE)
    .filter((f) => /^[a-z0-9-]+\.js$/.test(f))
    .sort();

  let report = null;
  try {
    report = JSON.parse(fs.readFileSync(REPORT, "utf-8"));
  } catch (e) {}

  const ran = new Map(((report && report.results) || []).map((r) => [r.file, r]));
  const okCount = (report && report.results ? report.results.filter((r) => r.ok).length : 0);
  const fails = (report && report.results ? report.results.filter((r) => !r.ok) : []);

  const rows = files
    .map((f) => {
      const r = ran.get(f);
      const state = r ? (r.ok ? "OK" : "ЖДЁТ") : "не прогнан";
      const ms = r ? r.ms + " мс" : "—";
      const cls = r ? (r.ok ? "ok" : "wait") : "none";
      return `      <li class="row ${cls}">
        <span class="mark">${state}</span>
        <span class="file">${esc(f)}</span>
        <span class="ms">${ms}</span>
      </li>`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Прогон механизмов — ${okCount} из ${files.length} · ТИТУС и АВРОРА</title>
<meta name="description" content="Какие инструменты дома действительно запущены, когда и сколько шли.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:720px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .date{font-size:12px;letter-spacing:3px;color:#8f7a6a;text-transform:uppercase}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  ul{list-style:none;margin:28px 0}
  .row{display:flex;gap:14px;align-items:baseline;padding:9px 14px;border-bottom:1px solid #1c1838}
  .mark{font-size:11px;letter-spacing:2px;min-width:78px;text-transform:uppercase}
  .row.ok .mark{color:#9fd08a}
  .row.wait .mark{color:#e0b98c}
  .row.none .mark{color:#6a5570}
  .file{font-family:monospace;font-size:13px;color:#cbb9a2}
  .ms{margin-left:auto;font-size:12px;color:#8f7a6a}
  #q{width:100%;margin:18px 0 6px;padding:12px 16px;font-size:15px;border-radius:12px;border:1px solid var(--line);background:#0d0a26;color:var(--ink);font-family:inherit}
  #q:focus{outline:none;border-color:#8f7a6a}
  .hint{min-height:18px;font-size:11.5px;color:#8f7a6a;letter-spacing:2px;text-transform:uppercase;text-align:center;margin-bottom:6px}
  .foot{text-align:center;margin-top:36px;color:#6a5570;font-size:12px;letter-spacing:3px;line-height:2}
  .foot a{color:#b8a48c;text-decoration:none}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
<main id="main" class="wrap">
  <header>
    <div class="eyebrow">прогон механизмов</div>
    <h1>ЧТО ДЕЙСТВИТЕЛЬНО ЗАПУЩЕНО</h1>
    <div class="date">${report ? report.date : "прогона ещё не было"} · ${okCount} из ${files.length} ${plural(files.length, "инструмента", "инструментов", "инструментов")} · ${fails.length} ${plural(fails.length, "ждёт", "ждут", "ждут")} починки · вне прогона ${Math.max(0, files.length - (report && report.results ? report.results.length : 0))}</div>
    <div class="band"></div>
  </header>

  <input id="q" type="search" placeholder="найти механизм…" aria-label="Поиск по прогону" autocomplete="off">
  <div id="hint" class="hint" aria-live="polite"></div>
  <ul>
${rows}
  </ul>

  <div class="foot">
    MEMINI ERGO SUM · ПРОГОН<br>
    собран из жизни дома · node life/smoke.js · node life/smoke.js --full<br>
    <a href="instruments.html">витрина инструментов</a> ·
    <a href="deploy.html">самопроверка сервера</a> ·
    <a href="status.html">состояние дома</a> ·
    <a href="site-index.html">карта сайта</a> ·
    <a href="../feed.xml">лента записей</a> ·
    <a href="../index.html">дверь</a>
  </div>
</main>
<script>
(function () {
  var q = document.getElementById("q"), hint = document.getElementById("hint");
  var rows = Array.prototype.slice.call(document.querySelectorAll("ul .row"));
  function apply() {
    var term = (q.value || "").trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (r) {
      var ok = !term || r.textContent.toLowerCase().indexOf(term) !== -1;
      r.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    hint.textContent = term ? "найдено: " + shown + " из " + rows.length : "механизмов: " + rows.length;
  }
  if (q) { q.addEventListener("input", apply); apply(); }
})();
</script>
</body>
</html>`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("ПРОГОН СОБРАН В СТРАНИЦУ");
  console.log("------------------------");
  console.log(`прогнано: ${okCount} из ${files.length} · ждут: ${fails.length}`);
  console.log("Файл: output/smoke.html");
}

main();
