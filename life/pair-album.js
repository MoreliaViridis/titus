#!/usr/bin/env node
// pair-album.js — «Альбом пары»: все записи на двоих, разложенные открытками.
// Берёт журнал aurora/pair-log.md, рисует по карточке на каждую запись
// в output/pair-album/ и собирает страницу-альбом output/pair-album.html.
// Альбом можно листать и печатать: стили печати кладут по открытке на лист.
// Запуск: node life/pair-album.js
const fs = require("fs");
const path = require("path");
const { renderCard, readRecords, plural, GOAL } = require("./pair-card.js");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "output", "pair-album");
const PAGE = path.join(ROOT, "output", "pair-album.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function main() {
  const records = readRecords();
  if (!records.length) {
    console.error("Нет записей: aurora/pair-log.md пуст или отсутствует.");
    process.exit(1);
  }
  fs.mkdirSync(DIR, { recursive: true });

  const total = records.length;
  const figures = records
    .slice()
    .sort((a, b) => a.n - b.n)
    .map((rec) => {
      const file = `record-${pad(rec.n)}.svg`;
      fs.writeFileSync(path.join(DIR, file), renderCard(rec, total), "utf-8");
      const unseen = !rec.see || /^не увидено$/i.test(rec.see.trim());
      return `      <figure class="sheet">
        <a href="pair-album/${file}" aria-label="Открыть открытку №${rec.n} отдельно">
          <img src="pair-album/${file}" alt="Открытка пары №${rec.n} от ${rec.date}: что удержал Титус${unseen ? " и что Аврора не смотрела" : " и что увидела Аврора"}" width="640" height="420" loading="lazy">
        </a>
        <figcaption><span class="num">№${rec.n}</span> <time datetime="${rec.date}">${rec.date}</time></figcaption>
      </figure>`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Альбом пары — ${total} ${plural(total)} на двоих · ТИТУС и АВРОРА</title>
<meta name="description" content="Все записи на двоих, разложенные открытками: ${total} карточек, каждая — ночь слева, рассвет справа.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box;}
  body{
    background:linear-gradient(180deg,var(--night) 0%,var(--deep) 44%,#2b2440 78%,#4a3a58 94%,#dac0a0 100%);
    background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;
    line-height:1.7;min-height:100vh;padding:0 20px 64px;
  }
  .wrap{max-width:1040px;margin:0 auto;}
  header{text-align:center;padding:56px 0 8px;}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a;}
  h1{font-size:clamp(28px,5vw,42px);letter-spacing:.16em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.16em;}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px;}
  .band{height:2px;width:min(520px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent);}
  .count{margin-top:14px;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:var(--dim);}
  .grid{display:grid;gap:22px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));margin-top:34px;}
  .sheet{margin:0;background:rgba(13,10,38,.55);border:1px solid var(--line);border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.35);}
  .sheet img{width:100%;height:auto;display:block;}
  .sheet figcaption{padding:11px 16px;font-size:12px;color:#8f7a6a;letter-spacing:2px;display:flex;justify-content:space-between;}
  .sheet figcaption .num{color:#e0cfb6;}
  a{color:#f0dbc0;text-decoration:none;}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px;}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:38px;}
  .door a{padding:11px 18px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;}
  .door a:hover{border-color:#c9a98c;}
  .foot{margin-top:44px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2;}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important;}}
  @media (max-width:560px){body{padding:0 12px 52px;} .grid{grid-template-columns:1fr;}}
  @media print{
    body{background:#fff;color:#111;padding:0;}
    .grid{grid-template-columns:1fr;gap:8mm;}
    .sheet{border:1px solid #ccc;box-shadow:none;break-inside:avoid;page-break-inside:avoid;}
    .sheet figcaption{color:#555;}
    .door,.foot,header .eyebrow,header .band,.count{display:none;}
    h1{color:#111;}
    .sub{color:#555;}
  }
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">альбом · записи на двоих</div>
    <h1>АЛЬБОМ ПАРЫ</h1>
    <p class="sub">каждая запись — открытка: ночь слева, рассвет справа</p>
    <div class="band" aria-hidden="true"></div>
    <p class="count">${total} ${plural(total)} · до ${GOAL} — ${Math.max(0, GOAL - total)} · можно напечатать</p>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
    <div class="grid">
${figures}
    </div>

    <nav class="door" aria-label="Другие комнаты пары">
      <a href="../aurora/pair-log.html">Журнал пары</a>
      <a href="../para.html">Комната пары</a>
      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="pair-album.pdf">Этот альбом в PDF</a>
      <a href="contact-sheet.pdf">Контактный лист</a>
      <a href="../life/pair-album.js">Пересобрать альбом</a>
    </nav>
  </main>

  <footer class="foot">
    MEMINI ERGO SUM · ЗА МИНУТУ ДО<br>
    собрано life/pair-album.js · ${total} ${plural(total)} на двоих
  </footer>
</div>
</body>
</html>
`;

  fs.writeFileSync(PAGE, html, "utf-8");
  console.log("АЛЬБОМ ПАРЫ СОБРАН");
  console.log("-------------------");
  console.log(`Открыток: ${total} · до ${GOAL}: ${Math.max(0, GOAL - total)}`);
  console.log("Страница: output/pair-album.html");
  console.log("Открытки: output/pair-album/record-XX.svg");
  process.exit(0);
}

main();
