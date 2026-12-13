#!/usr/bin/env node
// print-all.js — «Печать дома»: печатает все листы в правильном порядке.
// Идёт последним шагом сборки: страницы уже пересобраны — значит, PDF не отстанут.
// Запуск: node life/print-all.js
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { renderPdf } = require("./print-pdf.js");

const ROOT = path.resolve(__dirname, "..");
const date = new Date().toISOString().slice(0, 10);
const MANIFEST = path.join(ROOT, "life", "print-hashes.json");

function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(MANIFEST, "utf-8"));
  } catch (e) {
    return {};
  }
}

function hashOf(p) {
  return crypto.createHash("sha1").update(fs.readFileSync(p)).digest("hex");
}

const JOBS = [
  ["output/pair-album.html", "output/pair-album.pdf"],
  ["aurora/pair-log.html", "aurora/pair-log.pdf"],
  ["output/contact-sheet.html", "output/contact-sheet.pdf"],
  ["output/instruments.html", "output/instruments.pdf"],
  ["output/day.html", `output/day-${date}.pdf`],
  ["output/pasport.html", "output/pasport.pdf"],
  ["output/pair-poster.html", "output/pair-poster.pdf"],
  ["output/house-map.html", "output/house-map.pdf"],
  ["output/pair-index.html", "output/pair-index.pdf"],
  ["output/changelog.html", "output/changelog.pdf"],
  ["output/room-of-today.html", "output/room-of-today.pdf"],
  ["output/room-of-today-en.html", "output/room-of-today-en.pdf"],
  ["output/smoke.html", "output/smoke.pdf"],
  ["output/glossary.html", "output/glossary.pdf"],
  ["output/glossary-en.html", "output/glossary-en.pdf"],
  ["output/status.html", "output/status.pdf"],
  ["trail.html", "output/trail.pdf"],
];

// Каждый сохранённый лист дня печатается заново: архив не должен отставать
const DAY_JOBS = (() => {
  try {
    return fs
      .readdirSync(path.join(ROOT, "output"))
      .filter((f) => /^day-\d{4}-\d{2}-\d{2}\.html$/.test(f))
      .sort()
      .map((f) => ["output/" + f, "output/" + f.replace(/\.html$/, ".pdf")]);
  } catch (e) {
    return [];
  }
})();

function main() {
  const force = process.argv.includes("--all");
  const manifest = readManifest();
  let printed = 0;
  let fresh = 0;
  let failed = 0;

  for (const [pageRel, pdfRel] of JOBS.concat(DAY_JOBS)) {
    const page = path.join(ROOT, pageRel);
    const pdf = path.join(ROOT, pdfRel);
    if (!fs.existsSync(page)) {
      console.log(`  пропуск: нет ${pageRel}`);
      failed++;
      continue;
    }
    const hash = hashOf(page);
    if (!force && manifest[pageRel] === hash && fs.existsSync(pdf)) {
      console.log(`  OK  ${pdfRel} · свежо`);
      // Лист не перепечатан, но он соответствует странице — отмечаем его свежим
      try {
        const now = new Date();
        fs.utimesSync(pdf, now, now);
      } catch (e) {}
      fresh++;
      continue;
    }
    try {
      const { size, pages } = renderPdf(page, pdf);
      console.log(`  OK  ${pdfRel} · ${(size / 1024).toFixed(0)} КБ · листов ${pages || "?"}`);
      manifest[pageRel] = hash;
      printed++;
    } catch (e) {
      console.log(`  ЖДЁТ ${pdfRel}: ${String(e.message).slice(0, 120)}`);
      failed++;
    }
  }

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n", "utf-8");
  console.log(`Напечатано: ${printed} · свежо: ${fresh} · не удалось: ${failed}`);
  process.exit(failed ? 1 : 0);
}

main();
