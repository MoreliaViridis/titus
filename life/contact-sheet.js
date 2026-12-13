#!/usr/bin/env node
// contact-sheet.js — «Контактный лист»: все записи на двоих мелко, по 6 на A4.
// Не для чтения, а для выбора: видно сразу все открытки и где какая.
// Собирает output/contact-sheet.html и печатает output/contact-sheet.pdf.
// Запуск: node life/contact-sheet.js
const fs = require("fs");
const path = require("path");
const { readRecords, GOAL } = require("./pair-card.js");
const { renderPdf } = require("./print-pdf.js");

const ROOT = path.resolve(__dirname, "..");
const PER_PAGE = 6;

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function main() {
  const records = readRecords();
  if (!records.length) {
    console.error("Нет записей в журнале пары.");
    process.exit(1);
  }
  const files = records.map((r) => ({
    rec: r,
    file: `pair-album/record-${String(r.n).padStart(2, "0")}.svg`,
  }));

  const pages = [];
  for (let i = 0; i < files.length; i += PER_PAGE) pages.push(files.slice(i, i + PER_PAGE));

  const sheets = pages
    .map((page, pi) => {
      const cells = page
        .map(
          ({ rec, file }) => `      <figure class="cell">
        <img src="${file}" alt="Открытка №${rec.n} от ${rec.date}">
        <figcaption><span>№${rec.n}</span><span>${rec.date}</span></figcaption>
      </figure>`
        )
        .join("\n");
      return `    <section class="sheet">
      <div class="sheet-head">ПАРА · записи на двоих · лист ${pi + 1} из ${pages.length}</div>
${cells}
    </section>`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Контактный лист пары — ${records.length} открыток</title>
<style>
  @page { size: A4; margin: 8mm; }
  *{margin:0;padding:0;box-sizing:border-box}
  .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
  body{background:#111;color:#eee;font-family:Georgia,serif;padding:16px}
  .sheet{background:#fff;color:#111;width:194mm;height:268mm;margin:0 auto 12mm;padding:6mm;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:7mm 1fr 1fr 1fr;gap:4mm;page-break-after:always;break-after:page;overflow:hidden}
  .sheet:last-child{page-break-after:auto;break-after:auto}
  .sheet-head{grid-column:1 / -1;font-size:9pt;letter-spacing:4px;text-transform:uppercase;color:#666;border-bottom:1px solid #ccc;align-self:start}
  .cell{display:flex;flex-direction:column;justify-content:flex-start;border:1px solid #e2ddd4;border-radius:3mm;overflow:hidden;min-height:0}
  .cell img{width:100%;height:auto;display:block;max-height:62mm;object-fit:contain;background:#04020e}
  .cell figcaption{display:flex;justify-content:space-between;font-size:8pt;color:#555;padding:2mm 3mm;border-top:1px solid #eee}
  @media print{body{background:#fff;padding:0}.sheet{margin:0;box-shadow:none}}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
<h1 class="sr-only" id="main">Контактный лист пары — записи на двоих, ${records.length} открыток</h1>
${sheets}
</body>
</html>
`;

  const outHtml = path.join(ROOT, "output", "contact-sheet.html");
  fs.writeFileSync(outHtml, html, "utf-8");

  let pdf = { size: 0, pages: 0 };
  try {
    pdf = renderPdf(outHtml, path.join(ROOT, "output", "contact-sheet.pdf"));
  } catch (e) {
    console.error("PDF не напечатан: " + String(e.message).slice(0, 200));
  }

  console.log("КОНТАКТНЫЙ ЛИСТ СОБРАН");
  console.log("----------------------");
  console.log(`открыток: ${records.length} · листов: ${pages.length} · до порога ${GOAL}: ${Math.max(0, GOAL - records.length)}`);
  console.log(`Файлы: output/contact-sheet.html · output/contact-sheet.pdf${pdf.size ? " (" + Math.round(pdf.size / 1024) + " КБ, листов " + (pdf.pages || "?") + ")" : ""}`);
  process.exit(0);
}

main();
