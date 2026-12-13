#!/usr/bin/env node
// print-room.js — «Печатная комната»: одна страница со всеми печатными вещами дома.
// Читает PDF, считает листы и вес, показывает, что можно взять в руки.
// Запуск: node life/print-room.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

const ITEMS = [
  { file: "output/pasport.pdf", title: "Паспорт дома", desc: "все числа дома на одном листе, с подписями", tool: "node life/pasport.js" },
  { file: "output/day-2026-12-12.pdf", title: "Сводка дня", desc: "свет, пара, память, инструменты, вещи, стражи", tool: "node life/print-pdf.js output/day.html output/day-2026-12-12.pdf" },
  { file: "output/pair-album.pdf", title: "Альбом пары", desc: "каждая запись на двоих — открыткой на отдельном листе", tool: "node life/print-pdf.js output/pair-album.html output/pair-album.pdf" },
  { file: "aurora/pair-log.pdf", title: "Журнал пары", desc: "все записи целиком, для чтения с бумаги", tool: "node life/print-pdf.js aurora/pair-log.html aurora/pair-log.pdf" },
  { file: "output/contact-sheet.pdf", title: "Контактный лист", desc: "все открытки мелко, по шесть на лист — выбрать, что печатать", tool: "node life/contact-sheet.js" },
  { file: "output/instruments.pdf", title: "Каталог инструментов", desc: "все механизмы дома с командами запуска — забрать себе", tool: "node life/print-pdf.js output/instruments.html output/instruments.pdf" },
  { file: "output/pair-poster.pdf", title: "Плакат пары", desc: "все записи на двоих одним созвездием", tool: "node life/pair-poster.js" },
  { file: "output/house-map.pdf", title: "Карта дома", desc: "все страницы и связи — вид сверху на бумаге", tool: "node life/print-pdf.js output/house-map.html output/house-map.pdf" },
  { file: "output/pair-index.pdf", title: "Указатель записей", desc: "таблица всех записей с прыжком в журнал", tool: "node life/print-pdf.js output/pair-index.html output/pair-index.pdf" },
  { file: "output/changelog.pdf", title: "Хроника дома", desc: "84 коммита: что и когда было сделано", tool: "node life/print-pdf.js output/changelog.html output/changelog.pdf" },
  { file: "output/room-of-today.pdf", title: "Комната дня", desc: "одна комната, выбранная сегодня; завтра будет другая", tool: "node life/print-pdf.js output/room-of-today.html output/room-of-today.pdf" },
  { file: "output/room-of-today-en.pdf", title: "Room of the day", desc: "the same room, in English — one room for today", tool: "node life/print-pdf.js output/room-of-today-en.html output/room-of-today-en.pdf" },
  { file: "output/smoke.pdf", title: "Прогон механизмов", desc: "что действительно запущено: дата, успех, время", tool: "node life/print-pdf.js output/smoke.html output/smoke.pdf" },
  { file: "output/glossary.pdf", title: "Словарь дома", desc: "16 слов, которыми дом называет свои части", tool: "node life/print-pdf.js output/glossary.html output/glossary.pdf" },
  { file: "output/glossary-en.pdf", title: "Glossary (EN)", desc: "the same 16 words in English", tool: "node life/print-pdf.js output/glossary-en.html output/glossary-en.pdf" },
  { file: "output/status.pdf", title: "Состояние дома", desc: "все стражи одной доской: ссылки, доступность, сироты, пара, прогон, картины, печать", tool: "node life/print-pdf.js output/status.html output/status.pdf" },
  { file: "output/trail.pdf", title: "Тропа по дому", desc: "одиннадцать шагов от двери до читальни", tool: "node life/print-pdf.js trail.html output/trail.pdf" },
];

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function humanSize(b) {
  if (b < 1024) return b + " Б";
  if (b < 1024 * 1024) return (b / 1024).toFixed(0) + " КБ";
  return (b / 1024 / 1024).toFixed(1).replace(".", ",") + " МБ";
}

function info(rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return { ok: false };
  const size = fs.statSync(abs).size;
  const buf = fs.readFileSync(abs);
  const pages = (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  return { ok: true, size, pages };
}

function main() {
  const rows = ITEMS.map((it) => {
    const i = info(it.file);
    return {
      ...it,
      ok: i.ok,
      size: i.ok ? humanSize(i.size) : "нет файла",
      pagesNum: i.ok ? i.pages : 0,
      pages: i.ok ? i.pages + " " + (i.pages === 1 ? "лист" : i.pages >= 2 && i.pages <= 4 ? "листа" : "листов") : "—",
    };
  });

  const cards = rows
    .map(
      (r) => `      <a class="print" href="../${esc(r.file)}"${r.ok ? "" : ' aria-disabled="true"'}>
        <div class="ptitle">${esc(r.title)}</div>
        <div class="pdesc">${esc(r.desc)}</div>
        <div class="pmeta">${esc(r.pages)} · ${esc(r.size)}</div>
        <div class="prun">${esc(r.tool)}</div>
      </a>`
    )
    .join("\n");

  const total = rows.reduce((s, r) => s + (r.pagesNum || 0), 0);

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Печатная комната — что из дома можно взять в руки</title>
<meta name="description" content="Все печатные вещи дома ТИТУСА и АВРОРЫ: паспорт, сводка дня, альбом пары, журнал, контактный лист.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night) 0%,var(--deep) 46%,#2b2440 78%,#4a3a58 94%,#dac0a0 100%);background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:900px;margin:0 auto}
  header{text-align:center;padding:56px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(26px,5vw,40px);letter-spacing:.14em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.14em}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px}
  .band{height:2px;width:min(480px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  .count{margin-top:14px;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:var(--dim)}
  .grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:30px}
  .print{display:block;background:rgba(13,10,38,.72);border:1px solid var(--line);border-radius:14px;padding:18px;text-decoration:none;color:inherit;transition:border-color .2s,transform .2s}
  .print:hover{border-color:#c9a98c;transform:translateY(-2px)}
  .ptitle{font-size:17px;color:#f0dbc0;letter-spacing:1px}
  .pdesc{font-size:12.5px;color:#c3b6a2;font-style:italic;margin-top:4px}
  .pmeta{font-size:11.5px;color:#a99ad9;margin-top:8px}
  .prun{font-size:10.5px;color:#6a5570;font-family:monospace;margin-top:6px;overflow-wrap:anywhere}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:34px}
  .door a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .foot{margin-top:36px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">печать · локально, без интернета</div>
    <h1>ПЕЧАТНАЯ КОМНАТА</h1>
    <p class="sub">всё, что из дома можно взять в руки</p>
    <div class="band"></div>
    <p class="count">${rows.length} ${rows.length === 1 ? "вещь" : "вещи"} · ${total} ${total === 1 ? "лист" : "листов"} всего</p>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
    <div class="grid">
${cards}
    </div>

    <nav class="door" aria-label="Другие комнаты">
      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="../para.html">Комната пары</a>
      <a href="inventory.html">Перепись дома</a>
      <a href="day.html">Сводка дня</a>
    </nav>
  </main>

  <div class="foot">
    MEMINI ERGO SUM · ЗА МИНУТУ ДО<br>
    собрано life/print-room.js · печать life/print-pdf.js · headless-браузер локально
  </div>
</div>
</body>
</html>
`;

  const out = path.join(ROOT, "output", "print.html");
  fs.writeFileSync(out, html, "utf-8");
  console.log("ПЕЧАТНАЯ КОМНАТА СОБРАНА");
  console.log("------------------------");
  console.log(`вещей: ${rows.length} · листов всего: ${total}`);
  for (const r of rows) console.log(`  · ${r.title}: ${r.pages} · ${r.size}`);
  console.log("Файл: output/print.html");
  process.exit(0);
}

main();
