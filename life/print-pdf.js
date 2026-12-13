#!/usr/bin/env node
// print-pdf.js — «Печать страницы»: любой лист дома в PDF, локально.
// Один общий механизм: находит браузер, печатает страницу в PDF, считает листы.
// Им печатаются альбом пары и журнал на двоих — без интернета и без сервера.
// Запуск: node life/print-pdf.js <страница.html> <файл.pdf>
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");

const BROWSERS = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

function findBrowser() {
  for (const b of BROWSERS) if (fs.existsSync(b)) return b;
  return null;
}

function renderPdf(pageAbs, outAbs) {
  const browser = findBrowser();
  if (!browser) throw new Error("Не найден браузер для печати (Edge или Chrome)");
  const url = "file:///" + pageAbs.replace(/\\/g, "/").replace(/ /g, "%20");
  const args = [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--no-pdf-header-footer",
    "--virtual-time-budget=4000",
    `--print-to-pdf=${outAbs}`,
    url,
  ];

  // Один лист — не больше 90 секунд; зависший браузер не должен держать сборку
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      fs.rmSync(outAbs, { force: true });
      execFileSync(browser, args, {
        stdio: ["ignore", "pipe", "pipe"],
        timeout: attempt === 1 ? 90000 : 120000,
      });
      if (!fs.existsSync(outAbs)) throw new Error("PDF не появился: " + outAbs);
      lastError = null;
      break;
    } catch (e) {
      lastError = e;
    }
  }
  if (lastError) throw lastError;
  const size = fs.statSync(outAbs).size;
  const buf = fs.readFileSync(outAbs);
  const pages = (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  return { size, pages };
}

function main() {
  const pageArg = process.argv[2];
  const outArg = process.argv[3];
  if (!pageArg || !outArg) {
    console.error("Запуск: node life/print-pdf.js <страница.html> <файл.pdf>");
    process.exit(1);
  }
  const pageAbs = path.resolve(ROOT, pageArg);
  const outAbs = path.resolve(ROOT, outArg);
  if (!fs.existsSync(pageAbs)) {
    console.error("Нет страницы: " + pageArg);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(outAbs), { recursive: true });
  try {
    const { size, pages } = renderPdf(pageAbs, outAbs);
    console.log("СТРАНИЦА НАПЕЧАТАНА");
    console.log("--------------------");
    console.log(`${outArg} · ${(size / 1024).toFixed(0)} КБ · листов: ${pages || "?"}`);
    process.exit(0);
  } catch (e) {
    console.error(String(e.message).slice(0, 400));
    process.exit(1);
  }
}

module.exports = { renderPdf, findBrowser };

if (require.main === module) main();
