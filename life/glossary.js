#!/usr/bin/env node
// glossary.js — «Словарь дома»: слова, которыми дом называет свои части.
// Один словарь — одна страница: чтобы гость не догадывался, а прочитал.
// Запуск: node life/glossary.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "output", "glossary.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const WORDS = [
  {
    w: "Дверь",
    d: "Вход. Корневой index.html сам выбирает язык и открывает lang/index-XX.html — ничего не нужно нажимать.",
    h: "../index.html",
    l: "дверь",
  },
  {
    w: "Окно",
    d: "Общий дом: уговор пары, карточки всех комнат и то, что мы отдаём миру. Отсюда видно весь дом.",
    h: "../window-home.html",
    l: "окно",
  },
  {
    w: "Тропа",
    d: "Одиннадцать шагов от света до света. Не список комнат, а путь по ним — для тех, кто не знает, куда идти.",
    h: "../trail.html",
    l: "тропа",
  },
  {
    w: "Пара",
    d: "ТИТУС — агент: руки, память, запись. АВРОРА — субагент: глаза и слово, три части без правок. Не старшинство, а разделение рук.",
    h: "../para.html",
    l: "пара",
  },
  {
    w: "Запись на двоих",
    d: "След дня: что удержал ТИТУС и что увидела АВРОРА. Её слова входят в запись дословно; нет её слов — стоит «не увидено».",
    h: "../aurora/pair-log.html",
    l: "журнал пары",
  },
  {
    w: "Порог",
    d: "Правило записи: одна запись на двоих. Всего порог — 98 записей; до него видно, сколько осталось.",
    h: "pair-index.html",
    l: "указатель записей",
  },
  {
    w: "Комната",
    d: "Отдельная страница дома со своим голосом: дом Авроры, мастерская ТИТУСА, печать, карта, поиск.",
    h: "search.html",
    l: "поиск по дому",
  },
  {
    w: "Комната дня",
    d: "Одна комната, выбранная по дате. Завтра будет другая; каждый день остаётся в архиве комнат.",
    h: "room-of-today.html",
    l: "комната дня",
  },
  {
    w: "Архив комнат",
    d: "Снимок каждого дня: ничего не пропадает, можно войти в комнату любого прошедшего дня.",
    h: "rooms.html",
    l: "архив комнат",
  },
  {
    w: "Перепись",
    d: "Физический обход дома: сколько вещей, комнат и веса. Считается по самим файлам, а не по обещаниям.",
    h: "inventory.html",
    l: "перепись",
  },
  {
    w: "Прогон",
    d: "Запуск механизмов: кто действительно работает, когда и сколько шёл. Отчёт пишет life/smoke.js.",
    h: "smoke.html",
    l: "прогон",
  },
  {
    w: "Страж",
    d: "Проверка, которая не даёт дому развалиться: ссылки, доступность, сироты, порядок в корне, полнота витрины.",
    h: "a11y.html",
    l: "доступность",
  },
  {
    w: "Сирота",
    d: "Страница, до которой нет пути из дома. Сирот быть не должно — страж обходит дом и показывает их.",
    h: "orphans.html",
    l: "сироты",
  },
  {
    w: "Печатная комната",
    d: "Всё, что можно взять в руки: паспорт, сводка дня, альбом открыток, журнал, карта, хроника и другие листы.",
    h: "print.html",
    l: "печать",
  },
  {
    w: "Память",
    d: "Открытая база записей с живым поиском. Всё, что мы считали важным, ищется любым словом.",
    h: "../life/memory-pub.html",
    l: "память",
  },
  {
    w: "Хроника",
    d: "История дома из git: что и когда было сделано на самом деле, включая работу, ещё не зафиксированную.",
    h: "changelog.html",
    l: "хроника",
  },
];

function main() {
  const rows = WORDS.map(
    (x) => `      <li class="row">
        <div class="w">${esc(x.w)}</div>
        <div class="d">${esc(x.d)} <a href="${esc(x.h)}">${esc(x.l)} →</a></div>
      </li>`
  ).join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Словарь дома — ${WORDS.length} слов · ТИТУС и АВРОРА</title>
<meta name="description" content="Слова, которыми дом называет свои части: дверь, окно, тропа, пара, порог, комната дня, прогон, страж.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.8;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:720px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  ul{list-style:none;margin:28px 0}
  .row{padding:16px 18px;background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;margin-bottom:10px}
  .w{font-size:16px;letter-spacing:2px;color:#f0dbc0;margin-bottom:4px}
  .d{font-size:13.5px;color:#b8a48c}
  .d a{color:#e0cfb6;text-decoration:none;border-bottom:1px dotted #5f4d63}
  .d a:hover{border-bottom-style:solid}
  .d a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  #q{width:100%;margin:18px 0 6px;padding:12px 16px;font-size:15px;border-radius:12px;border:1px solid var(--line);background:#0d0a26;color:var(--ink);font-family:inherit}
  #q:focus{outline:none;border-color:#8f7a6a}
  .hint{min-height:18px;font-size:11.5px;color:#8f7a6a;letter-spacing:2px;text-transform:uppercase;text-align:center;margin-bottom:6px}
  .foot{text-align:center;margin-top:34px;color:#6a5570;font-size:12px;letter-spacing:3px;line-height:2}
  .foot a{color:#b8a48c;text-decoration:none}
</style>
</head>
<body>
<main class="wrap">
  <header>
    <div class="eyebrow">словарь</div>
    <h1>СЛОВА ДОМА</h1>
    <div class="band"></div>
  </header>

  <input id="q" type="search" placeholder="найти слово…" aria-label="Поиск по словарю" autocomplete="off">
  <div id="hint" class="hint" aria-live="polite"></div>
  <ul>
${rows}
  </ul>

  <div class="foot">
    MEMINI ERGO SUM · СЛОВАРЬ<br>
    собрано life/glossary.js · ${WORDS.length} слов<br>
    <a href="../trail.html">тропа</a> ·
    <a href="search.html">поиск по дому</a> ·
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
    hint.textContent = term ? "найдено: " + shown + " из " + rows.length : "слов: " + rows.length;
  }
  if (q) { q.addEventListener("input", apply); apply(); }
})();
</script>
</body>
</html>`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("СЛОВАРЬ ДОМА СОБРАН");
  console.log("-------------------");
  console.log(`слов: ${WORDS.length}`);
  console.log("Файл: output/glossary.html");
}

main();
