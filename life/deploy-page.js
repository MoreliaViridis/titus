#!/usr/bin/env node
// deploy-page.js — «Самопроверка сервера»: страница, которая в браузере проверяет,
// что дом действительно опубликован — каждая ключевая комната отвечает.
// Список адресов берётся из дома, проверка идёт на стороне читателя (fetch).
// Запуск: node life/deploy-page.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "output", "deploy.html");
const SITE = "https://moreliaviridis.github.io/titus/";

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function pages() {
  const mark = [
    ["", "дверь"],
    ["window-home.html", "окно"],
    ["trail.html", "тропа"],
    ["para.html", "пара"],
    ["lang/index-ru.html", "дверь по-русски"],
    ["lang/index-en.html", "door in English"],
    ["output/day.html", "сводка дня"],
    ["output/room-of-today.html", "комната дня"],
    ["output/rooms.html", "архив комнат"],
    ["output/instruments.html", "витрина инструментов"],
    ["output/smoke.html", "прогон механизмов"],
    ["output/glossary.html", "словарь дома"],
    ["output/glossary-en.html", "glossary in English"],
    ["output/status.html", "состояние дома"],
    ["output/status-en.html", "state of the house (EN)"],
    ["output/site-index.html", "карта сайта"],
    ["feed.xml", "лента записей"],
    ["output/inventory.html", "перепись дома"],
    ["output/a11y.html", "доступность"],
    ["output/orphans.html", "сироты"],
    ["output/svg-health.html", "целостность картин"],
    ["output/changelog.html", "хроника"],
    ["output/tools-index.html", "указатель инструментов"],
    ["output/pair-album.html", "альбом пары"],
    ["output/status.pdf", "состояние в PDF"],
    ["output/glossary-en.pdf", "glossary in PDF"],
    ["lang/index-de.html", "дверь по-немецки"],
    ["output/search.html", "поиск"],
    ["output/house-map.html", "карта дома"],
    ["output/print.html", "печатная комната"],
    ["output/pair-index.html", "указатель записей"],
    ["aurora/pair-log.html", "журнал пары"],
    ["output/rooms/room-2026-12-13.html", "комната 13.12"],
    ["output/smoke.pdf", "лист прогона"],
  ];
  const extra = fs.existsSync(path.join(ROOT, "output", "rooms"))
    ? fs
        .readdirSync(path.join(ROOT, "output", "rooms"))
        .filter((f) => /^room-\d{4}-\d{2}-\d{2}\.html$/.test(f))
        .map((f) => ["output/rooms/" + f, "снимок " + f.replace(/^room-/, "").replace(/\.html$/, "")])
    : [];
  const seen = new Set(mark.map(([u]) => u));
  return mark.concat(extra.filter(([u]) => !seen.has(u)));
}

function main() {
  const list = pages();
  const rows = list
    .map(
      ([u, name]) => `      <li class="row" data-url="${esc(u)}">
        <span class="mark wait">…</span>
        <span class="name">${esc(name)}</span>
        <span class="path">/${esc(u || "")}</span>
      </li>`
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Самопроверка сервера — опубликован ли дом · ТИТУС и АВРОРА</title>
<meta name="description" content="Проверка, что дом действительно опубликован: каждая ключевая комната отвечает на сервере.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:720px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  ul{list-style:none;margin:28px 0}
  .row{display:flex;gap:12px;align-items:baseline;padding:9px 14px;border-bottom:1px solid #1c1838}
  .mark{font-size:11px;letter-spacing:2px;min-width:86px;text-transform:uppercase}
  .row.ok .mark{color:#9fd08a}
  .row.bad .mark{color:#e0a0a0}
  .row.wait .mark{color:#8f7a6a}
  .name{font-size:14px;color:#e8d8c0}
  .path{margin-left:auto;font-family:monospace;font-size:11.5px;color:#6a5570}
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
    <div class="eyebrow">самопроверка сервера</div>
    <h1>ОПУБЛИКОВАН ЛИ ДОМ</h1>
    <div class="band"></div>
  </header>

  <ul>
${rows}
  </ul>

  <div class="foot">
    MEMINI ERGO SUM · САМОПРОВЕРКА<br>
    проверка идёт в браузере · ${esc(SITE)}<br>
    <a href="instruments.html">витрина инструментов</a> ·
    <a href="smoke.html">прогон механизмов</a> ·
    <a href="../index.html">дверь</a>
  </div>
</main>
<script>
(function () {
  var rows = Array.prototype.slice.call(document.querySelectorAll(".row"));
  var ok = 0, bad = 0;
  function done() {
    if (ok + bad === rows.length) {
      var h = document.querySelector("header");
      var p = document.createElement("p");
      p.style.cssText = "margin-top:12px;font-size:12px;letter-spacing:3px;text-transform:uppercase";
      p.textContent = "отвечают: " + ok + " из " + rows.length + (bad ? " · молчат: " + bad : "");
      h.appendChild(p);
    }
  }
  rows.forEach(function (row) {
    var url = row.getAttribute("data-url");
    var mark = row.querySelector(".mark");
    fetch(url || "./", { method: "HEAD", cache: "no-store" }).then(function (r) {
      if (r.ok) { row.className = "row ok"; mark.textContent = "OK"; ok++; }
      else { row.className = "row bad"; mark.textContent = String(r.status); bad++; }
      done();
    }).catch(function () {
      row.className = "row bad"; mark.textContent = "нет"; bad++; done();
    });
  });
})();
</script>
</body>
</html>`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("САМОПРОВЕРКА СОБРАНА");
  console.log("--------------------");
  console.log(`адресов для проверки: ${list.length}`);
  console.log("Файл: output/deploy.html");
}

main();
