#!/usr/bin/env node
// pair-pdf.js — «Печатный альбом»: все записи на двоих в одном PDF.
// Собирает страницу альбома (life/pair-album.js), затем печатает её
// в output/pair-album.pdf через headless-браузер: 16 открыток, по одной на лист A4.
// Печать идёт локально, без интернета и без сервера.
// Запуск: node life/pair-pdf.js
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const PAGE = path.join(ROOT, "output", "pair-album.html");
const OUT = path.join(ROOT, "output", "pair-album.pdf");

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

function main() {
  if (!fs.existsSync(PAGE)) {
    console.error("Нет страницы альбома: output/pair-album.html — сначала node life/pair-album.js");
    process.exit(1);
  }
  const browser = findBrowser();
  if (!browser) {
    console.error("Не найден браузер для печати (Edge или Chrome).");
    process.exit(1);
  }

  const url = "file:///" + PAGE.replace(/\\/g, "/").replace(/ /g, "%20");
  const args = [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--no-pdf-header-footer",
    "--virtual-time-budget=4000",
    `--print-to-pdf=${OUT}`,
    url,
  ];

  try {
    execFileSync(browser, args, { stdio: ["ignore", "pipe", "pipe"], timeout: 120000 });
  } catch (e) {
    console.error("Печать не удалась: " + String(e.stderr || e.message).slice(0, 400));
    process.exit(1);
  }

  if (!fs.existsSync(OUT)) {
    console.error("PDF не появился: " + OUT);
    process.exit(1);
  }
  const size = fs.statSync(OUT).size;
  const buf = fs.readFileSync(OUT);
  const pages = (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log("ПЕЧАТНЫЙ АЛЬБОМ СОБРАН");
  console.log("-----------------------");
  console.log(`Файл: output/pair-album.pdf · ${(size / 1024).toFixed(0)} КБ · страниц: ${pages || "?"}`);
  process.exit(0);
}

main();
