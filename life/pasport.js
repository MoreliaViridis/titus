#!/usr/bin/env node
// pasport.js — «Паспорт дома»: один лист A4 со всеми числами дома.
// Свет, пара, память, инструменты, вещи, стражи, картины — и подписи.
// Собирает output/pasport.html и печатает output/pasport.pdf локально.
// Запуск: node life/pasport.js
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { readRecords, GOAL, plural } = require("./pair-card.js");
const { scanAll } = require("./svg-check.js");
const { scan } = require("./orphans.js");
const { renderPdf } = require("./print-pdf.js");

const ROOT = path.resolve(__dirname, "..");
const NODE = process.execPath;

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function runTool(script, args) {
  try {
    return execFileSync(NODE, [path.join(ROOT, script)].concat(args || []), {
      cwd: ROOT,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (e) {
    return String(e.stdout || "") + String(e.stderr || "");
  }
}

function memoryCount() {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, "life", "memory-index.json"), "utf-8")).length;
  } catch (e) {
    return 0;
  }
}

function toolsCount() {
  const dir = path.join(ROOT, "life");
  let n = 0;
  for (const f of fs.readdirSync(dir)) {
    if (!/^[a-z-]+\.js$/.test(f)) continue;
    if (/^\/\/\s*Запуск:/m.test(fs.readFileSync(path.join(dir, f), "utf-8"))) n++;
  }
  return n;
}

function inventory() {
  try {
    const md = fs.readFileSync(path.join(ROOT, "output", "ПЕРЕПИСЬ.md"), "utf-8");
    return {
      items: (md.match(/Всего: \*\*(\d+)\*\*/) || [])[1] || "?",
      size: (md.match(/\*\*([\d,]+) МБ\*\*/) || [])[1] || "?",
    };
  } catch (e) {
    return { items: "?", size: "?" };
  }
}

function main() {
  const date = new Date().toISOString().slice(0, 10);
  const pair = readRecords();
  const last = pair[pair.length - 1];
  const mem = memoryCount();
  const tools = toolsCount();
  const inv = inventory();

  const a11y = runTool("life/a11y.js", ["--no-html"]);
  const a11yPages = (a11y.match(/Проверено страниц: (\d+)/) || [])[1] || "?";
  const a11yIssues = (a11y.match(/Всего замечаний: (\d+)/) || [])[1] || "0";

  const { all, orphans } = scan();
  const svg = scanAll();
  const broken = new Set(svg.bad.map((b) => b.split(":")[0])).size;

  const rows = [
    ["дата паспорта", date],
    ["страниц дома", String(all.size || "?")],
    ["сирот (комнат без двери)", String(orphans.length)],
    ["картин SVG", `${svg.files.length} · битых ${broken}`],
    ["записей на двоих", `${pair.length} · до порога ${GOAL} — ${Math.max(0, GOAL - pair.length)}`],
    ["последняя запись", last ? `№${last.n} · ${last.date}` : "—"],
    ["записей в открытой памяти", String(mem)],
    ["инструментов в life/", String(tools)],
    ["вещей в доме", `${inv.items} · ${inv.size} МБ`],
    ["доступность", `${a11yPages} страниц · замечаний ${a11yIssues}`],
    ["печатные листы", "альбом · журнал · сводка дня"],
  ];

  const table = rows
    .map(([k, v]) => `      <tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`)
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Паспорт дома — ${date}</title>
<style>
  @page { size: A4; margin: 14mm; }
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#fff;color:#1a1a1a;font-family:Georgia,"Times New Roman",serif;line-height:1.6;padding:24px}
  .sheet{max-width:760px;margin:0 auto;border:1px solid #bbb;padding:34px 38px}
  .eyebrow{font-size:10px;letter-spacing:5px;text-transform:uppercase;color:#777}
  h1{font-size:30px;letter-spacing:10px;font-weight:400;margin:10px 0 4px}
  .sub{font-style:italic;color:#555;font-size:13px;margin-bottom:18px}
  .rule{height:2px;background:#1a1a1a;opacity:.75;margin-bottom:18px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{text-align:left;font-weight:400;color:#555;padding:7px 0;border-bottom:1px solid #ddd;width:58%}
  td{padding:7px 0;border-bottom:1px solid #ddd;text-align:right;font-variant-numeric:tabular-nums}
  .sign{margin-top:26px;display:flex;justify-content:space-between;gap:20px;font-size:12px;color:#444}
  .sign div{border-top:1px solid #999;padding-top:6px;min-width:180px}
  .foot{margin-top:22px;font-size:10.5px;letter-spacing:2px;color:#777;text-align:center;line-height:1.9}
  @media print { body{padding:0} .sheet{border:none;padding:0} }
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
  <div class="sheet" id="main" role="main">
    <div class="eyebrow">паспорт дома · ТИТУС и АВРОРА</div>
    <h1>ПАСПОРТ ДОМА</h1>
    <div class="sub">один лист со всеми числами · собран ${date}</div>
    <div class="rule"></div>
    <table>
${table}
    </table>
    <div class="sign">
      <div>ТИТУС — руки, память, запись</div>
      <div>АВРОРА — глаза, обещание</div>
    </div>
    <div class="foot">
      MEMINI ERGO SUM · ЗА МИНУТУ ДО<br>
      паспорт собран life/pasport.js · печать life/print-pdf.js
    </div>
  </div>
</body>
</html>
`;

  const pageOut = path.join(ROOT, "output", "pasport.html");
  fs.mkdirSync(path.dirname(pageOut), { recursive: true });
  fs.writeFileSync(pageOut, html, "utf-8");

  let pdf = { size: 0, pages: 0 };
  try {
    pdf = renderPdf(pageOut, path.join(ROOT, "output", "pasport.pdf"));
  } catch (e) {
    console.error("PDF не напечатан: " + String(e.message).slice(0, 200));
  }

  console.log("ПАСПОРТ ДОМА СОБРАН");
  console.log("--------------------");
  console.log(`дата ${date} · страниц ${all.size} · картин ${svg.files.length} · записей пары ${pair.length}`);
  console.log(`инструментов ${tools} · вещей ${inv.items} (${inv.size} МБ) · доступность ${a11yIssues}`);
  console.log(`Файлы: output/pasport.html · output/pasport.pdf${pdf.size ? " (" + Math.round(pdf.size / 1024) + " КБ, листов " + (pdf.pages || "?") + ")" : ""}`);
  process.exit(0);
}

main();
