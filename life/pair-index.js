#!/usr/bin/env node
// pair-index.js — «Указатель записей»: все записи на двоих списком, с прыжком в журнал.
// Таблица: номер, дата, первые слова удержанного и увиденного, ссылка на открытку.
// Для тех, кто ищет не «прочитать всё», а «найти ту самую».
// Запуск: node life/pair-index.js
const fs = require("fs");
const path = require("path");
const { readRecords, GOAL } = require("./pair-card.js");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "output", "pair-index.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function cut(s, n) {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}

function main() {
  const records = readRecords().slice().sort((a, b) => b.n - a.n);
  const rows = records
    .map(
      (r) => `        <tr>
          <td class="num">№${r.n}</td>
          <td><time datetime="${r.date}">${r.date}</time></td>
          <td class="held">${esc(cut(r.hold, 90))}</td>
          <td class="seen">${esc(cut(r.see, 90))}</td>
          <td class="go"><a href="../aurora/pair-log.html#rec-${r.n}">в журнал</a> · <a href="pair-album/record-${String(r.n).padStart(2, "0")}.svg">открытка</a></td>
        </tr>`
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Указатель записей — ${records.length} на двоих</title>
<meta name="description" content="Все записи ТИТУСА и АВРОРЫ списком: номер, дата, первые слова, прыжок в журнал и открытку.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:1040px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(26px,5vw,38px);letter-spacing:.14em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.14em}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px}
  .band{height:2px;width:min(480px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  .count{margin-top:14px;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:var(--dim)}
  #q{width:100%;margin:22px 0 4px;padding:12px 16px;font-size:15px;border-radius:12px;border:1px solid var(--line);background:#0d0a26;color:var(--ink);font-family:inherit}
  #q:focus{outline:none;border-color:#8f7a6a}
  .hint{min-height:18px;font-size:11.5px;color:#8f7a6a;letter-spacing:2px;text-transform:uppercase;text-align:center;margin-bottom:6px}
  table{width:100%;border-collapse:collapse;font-size:13px;background:rgba(13,10,38,.62);border:1px solid var(--line);border-radius:14px;overflow:hidden;margin-top:26px}
  th{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a;font-weight:400;text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);background:rgba(9,7,30,.8)}
  td{padding:10px 12px;border-bottom:1px solid rgba(58,49,80,.5);vertical-align:top}
  td.num{color:#e0cfb6;white-space:nowrap}
  td.held{color:#c9bca6}
  td.seen{color:#c3b6a2;font-style:italic}
  td.go{white-space:nowrap;font-size:12px}
  a{color:#f0dbc0;text-decoration:none;border-bottom:1px dotted #5f4d63}
  a:hover{border-bottom-style:solid}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:28px}
  .door a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  .foot{margin-top:32px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2}
  @media (max-width:720px){td.held,td.seen,th:nth-child(3),th:nth-child(4){display:none}}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">указатель · записи на двоих</div>
    <h1>ВСЕ ЗАПИСИ</h1>
    <p class="sub">номер, дата, первые слова — и прыжок туда, где запись целиком</p>
    <div class="band"></div>
    <p class="count">${records.length} записей · до порога ${GOAL} — ${Math.max(0, GOAL - records.length)}</p>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
    <input id="q" type="search" placeholder="найти запись по слову, дате или номеру…" aria-label="Поиск по записям" autocomplete="off">
    <div id="hint" class="hint" aria-live="polite"></div>
    <table>
      <thead><tr><th>№</th><th>дата</th><th>удержал · титус</th><th>увидел · аврора</th><th></th></tr></thead>
      <tbody>
${rows}
      </tbody>
    </table>

    <nav class="door" aria-label="Другие комнаты">
      <a href="../aurora/pair-log.html">Журнал пары</a>
      <a href="pair-album.html">Альбом открыток</a>
      <a href="../para.html">Комната пары</a>
      <a href="../window-home.html">ОКНО</a>
    </nav>
  </main>

  <div class="foot">MEMINI ERGO SUM · УКАЗАТЕЛЬ life/pair-index.js<br>${records.length} записей · якоря в журнале rec-1…rec-${records[0] ? records[0].n : 0}</div>
</div>
<script>
(function () {
  var q = document.getElementById("q"), hint = document.getElementById("hint");
  var rows = Array.prototype.slice.call(document.querySelectorAll("tbody tr"));
  function apply() {
    var term = (q.value || "").trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (r) {
      var ok = !term || r.textContent.toLowerCase().indexOf(term) !== -1;
      r.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    hint.textContent = term ? "найдено: " + shown + " из " + rows.length : "записей: " + rows.length;
  }
  if (q) { q.addEventListener("input", apply); apply(); }
})();
</script>
</body>
</html>
`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("УКАЗАТЕЛЬ ЗАПИСЕЙ СОБРАН");
  console.log("------------------------");
  console.log(`записей: ${records.length}`);
  console.log("Файл: output/pair-index.html");
  process.exit(0);
}

main();
