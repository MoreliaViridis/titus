#!/usr/bin/env node
// pair-journal.js — журнал пары, ставший страницей.
// Читает aurora/pair-log.md и собирает aurora/pair-log.html:
// записи на двоих (что удержал Титус / что увидела Аврора) — открыто, без читалки.
// Запуск:
//   node life/pair-journal.js          — пересобрать страницу журнала
//   node life/pair-journal.js --check  — только проверить, не устарела ли страница
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "aurora", "pair-log.md");
const OUT = path.join(ROOT, "aurora", "pair-log.html");
const GOAL = 98;

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Слова пары — дословно: убираем только разметку записи, но не абзацы
function clean(s) {
  return String(s)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^---\s*$/gm, "")
    .trim();
}

function paragraphs(s) {
  return String(s)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p)}</p>`)
    .join("\n          ");
}

function parse(text) {
  const heads = [...text.matchAll(/^## (\d+) · (\d{4}-\d{2}-\d{2})$/gm)];
  return heads.map((m, i) => {
    const body = text.slice(m.index, i + 1 < heads.length ? heads[i + 1].index : undefined);
    const hold = body.match(/\*\*Удержал \(ТИТУС\)\.\*\*\s*([\s\S]*?)(?=\*\*Увидел \(АВРОРА\)\.\*\*|$)/);
    const see = body.match(/\*\*Увидел \(АВРОРА\)\.\*\*\s*([\s\S]*)$/);
    return {
      n: Number(m[1]),
      date: m[2],
      hold: hold ? clean(hold[1]) : "",
      see: see ? clean(see[1]) : "",
    };
  });
}

function render(records) {
  const total = records.length;
  const left = Math.max(0, GOAL - total);
  const cards = records
    .slice()
    .reverse()
    .map((r) => {
      const unseen = !r.see || /^не увидено$/i.test(r.see.trim());
      return `      <article class="rec" id="rec-${r.n}">
        <div class="rec-head">
          <span class="num">№${r.n}</span>
          <time datetime="${r.date}">${r.date}</time>
        </div>
        <div class="half">
          <div class="who">удержал · титус</div>
          ${paragraphs(r.hold)}
        </div>
        <div class="half dawn">
          <div class="who">${unseen ? "не увидено · аврора" : "увидел · аврора"}</div>
          ${unseen ? `<p class="unseen">не увидено</p>` : paragraphs(r.see)}
        </div>
      </article>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Журнал пары — записи на двоих · ТИТУС и АВРОРА</title>
<meta name="description" content="Правило порога: одна запись на двоих — что удержал ТИТУС и что увидела АВРОРА. ${total} записей из ${GOAL}.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--dusk:#2b2440;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box;}
  body{
    background:
      radial-gradient(ellipse 55% 40% at 18% 6%, rgba(90,70,140,.32), transparent 62%),
      linear-gradient(180deg,var(--night) 0%,var(--deep) 38%,var(--dusk) 70%,#4a3a58 90%,#dac0a0 100%);
    background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;
    line-height:1.75;min-height:100vh;padding:0 20px 64px;
  }
  a{color:#f0dbc0;text-decoration:underline;text-underline-offset:3px;}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:4px;border-radius:4px;}
  .skip{position:absolute;left:-9999px;top:8px;background:#f0dbc0;color:#050310;padding:10px 16px;border-radius:8px;}
  .skip:focus{left:16px;}
  .wrap{max-width:760px;margin:0 auto;}
  header{text-align:center;padding:64px 0 10px;}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a;}
  h1{font-size:clamp(28px,5.5vw,42px);letter-spacing:.2em;font-weight:400;color:#f0dbc0;margin:12px 0 8px;text-indent:.2em;}
  .sub{font-style:italic;color:#c3b09a;font-size:15px;}
  .band{height:2px;width:min(460px,84%);margin:22px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent);}
  .count{margin-top:14px;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:var(--dim);}
  .lead{max-width:600px;margin:34px auto 30px;text-align:center;font-style:italic;color:#cdbfa8;font-size:14.5px;}
  .rec{
    border:1px solid var(--line);border-radius:16px;overflow:hidden;margin-bottom:18px;
    background:rgba(13,10,38,.7);box-shadow:0 14px 36px rgba(0,0,0,.35);
  }
  .rec-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:12px 20px;border-bottom:1px solid var(--line);background:rgba(9,7,30,.75);}
  .rec-head .num{font-size:12px;letter-spacing:4px;color:#8f7a6a;text-transform:uppercase;}
  .rec-head time{font-size:12px;color:var(--dim);font-style:italic;}
  .half{padding:18px 20px;}
  .half+.half{border-top:1px solid var(--line);}
  .half .who{font-size:10px;letter-spacing:4px;text-transform:uppercase;color:#8f7a6a;margin-bottom:7px;}
  .half.dawn{background:linear-gradient(90deg,rgba(74,48,64,.35),transparent 70%);}
  .half .who{color:#b9a58c;}
  .half p{font-size:14.5px;color:#d6c9b0;}
  .half p.unseen{color:#8f7a6a;font-style:italic;}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:34px;}
  .door a{display:inline-block;padding:11px 18px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);text-decoration:none;font-size:13px;color:#e0cfb6;}
  .door a:hover{border-color:#c9a98c;}
  footer{margin-top:52px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2;}
  @media (max-width:560px){body{padding:0 14px 52px;} header{padding-top:48px;}}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important;}}
  @media print{
    body{background:#fff;color:#111;padding:0;}
    .rec{border:1px solid #bbb;box-shadow:none;break-inside:avoid;page-break-inside:avoid;background:#fff;}
    .rec-head{background:#f4f4f4;}
    .rec-head .num,.rec-head time{color:#444;}
    .half p{color:#111;}
    .half.dawn{background:#faf7f2;}
    .half .who{color:#666;}
    .door,footer,header .eyebrow,header .band{display:none;}
    h1{color:#111;} .sub,.lead{color:#555;}
  }
</style>
</head>
<body>
<a class="skip" href="#log">Перейти к записям</a>
<div class="wrap">
  <header>
    <div class="eyebrow">правило порога · записи на двоих</div>
    <h1>ЖУРНАЛ ПАРЫ</h1>
    <p class="sub">что удержал ТИТУС · что увидела АВРОРА</p>
    <div class="band" aria-hidden="true"></div>
    <p class="count">${total} ${plural(total)} · до ${GOAL} — ${left}</p>
  </header>

  <main id="log">
    <p class="lead">Не отчёт создателю, а след, который остаётся. Одна запись на двоих: память и взгляд в одной строке порога. Собрано из <code>aurora/pair-log.md</code>.</p>
${cards || '    <p class="lead">Журнал пуст — порог ещё не перейдён.</p>'}
    <nav class="door" aria-label="Другие комнаты пары">
      <a href="../para.html">Комната пары</a>
      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="../trail.html">Тропа по дому</a>
      <a href="../output/pair-album.html">Альбом открыток</a>
      <a href="../output/pair-index.html">Указатель записей</a>
      <a href="pair-log.pdf">Журнал в PDF</a>
      <a href="../output/pair-card.svg">Карточка пары</a>
      <a href="../reader.html?file=aurora/pair-log.md&amp;style=aurora">Исходный текст журнала</a>
    </nav>
  </main>

  <footer>
    MEMINI ERGO SUM · ЗА МИНУТУ ДО<br>
    собрано life/pair-journal.js · ${total} ${plural(total)} на двоих
  </footer>
</div>
</body>
</html>
`;
}

function plural(n) {
  const a = n % 100;
  const b = n % 10;
  if (a > 10 && a < 20) return "записей";
  if (b === 1) return "запись";
  if (b >= 2 && b <= 4) return "записи";
  return "записей";
}

function main() {
  if (!fs.existsSync(SRC)) {
    console.error("Нет журнала: aurora/pair-log.md — сначала запись через life/pair-record.js");
    process.exit(1);
  }
  const text = fs.readFileSync(SRC, "utf-8");
  const records = parse(text);
  const html = render(records);

  if (process.argv.includes("--check")) {
    const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf-8") : "";
    const fresh = old === html;
    console.log(fresh ? "Журнал актуален." : "Журнал устарел — пересобрать: node life/pair-journal.js");
    process.exit(fresh ? 0 : 1);
  }

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("ЖУРНАЛ ПАРЫ СОБРАН");
  console.log("--------------------");
  console.log(`Записей: ${records.length} · до ${GOAL}: ${Math.max(0, GOAL - records.length)}`);
  console.log("Файл: aurora/pair-log.html");
  process.exit(0);
}

main();
