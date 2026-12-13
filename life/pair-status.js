#!/usr/bin/env node
// pair-status.js — «Состояние пары»: свежи ли вещи после последней записи.
// Проверяет: журнал новее журнала-источника? карточка новее? альбом новее и
// столько ли в нём открыток, сколько записей? И сколько ещё до порога 98.
// Не строит — смотрит. Чтобы дом не показывал вчерашний день как сегодняшний.
// Запуск: node life/pair-status.js [--strict]
const fs = require("fs");
const path = require("path");
const { readRecords, GOAL, plural } = require("./pair-card.js");

const ROOT = path.resolve(__dirname, "..");
const LOG = path.join(ROOT, "aurora", "pair-log.md");
const JOURNAL = path.join(ROOT, "aurora", "pair-log.html");
const CARD = path.join(ROOT, "output", "pair-card.svg");
const ALBUM = path.join(ROOT, "output", "pair-album.html");
const ALBUM_DIR = path.join(ROOT, "output", "pair-album");

function mtime(p) {
  return fs.existsSync(p) ? fs.statSync(p).mtimeMs : 0;
}

function state(name, file, base, extra) {
  if (!fs.existsSync(file)) return { name, ok: false, note: "нет файла" };
  const fresh = mtime(file) >= mtime(base);
  return { name, ok: fresh, note: fresh ? "свежо" : "устарело" };
}

function main() {
  const records = readRecords();
  const total = records.length;
  const last = records[records.length - 1];

  const rows = [
    state("журнал", JOURNAL, LOG),
    state("карточка", CARD, LOG),
    state("альбом", ALBUM, LOG),
  ];

  const albumCount = fs.existsSync(ALBUM_DIR)
    ? fs.readdirSync(ALBUM_DIR).filter((f) => /^record-\d+\.svg$/.test(f)).length
    : 0;
  const albumOk = albumCount === total;
  rows.push({ name: "открыток в альбоме", ok: albumOk, note: `${albumCount} из ${total}` });

  // Печатные листы: PDF должен быть не старше своей страницы
  const PRINTS = [
    ["output/pair-album.pdf", "output/pair-album.html"],
    ["aurora/pair-log.pdf", "aurora/pair-log.html"],
    ["output/contact-sheet.pdf", "output/contact-sheet.html"],
    ["output/instruments.pdf", "output/instruments.html"],
    ["output/pasport.pdf", "output/pasport.html"],
    ["output/day-2026-12-12.pdf", "output/day.html"],
  ];
  let stalePrints = 0;
  for (const [pdfRel, pageRel] of PRINTS) {
    const pdf = path.join(ROOT, pdfRel);
    const page = path.join(ROOT, pageRel);
    if (!fs.existsSync(pdf)) { rows.push({ name: "печать " + path.basename(pdfRel), ok: false, note: "нет файла" }); stalePrints++; continue; }
    if (!fs.existsSync(page)) continue;
    const fresh = mtime(pdf) >= mtime(page);
    if (!fresh) stalePrints++;
    rows.push({ name: "печать " + path.basename(pdfRel), ok: fresh, note: fresh ? "свежо" : "страница новее PDF" });
  }

  const goals = total >= GOAL;

  console.log("СОСТОЯНИЕ ПАРЫ");
  console.log("--------------");
  console.log(`Записей: ${total} · до ${GOAL}: ${Math.max(0, GOAL - total)}${goals ? " · порог пройден" : ""}`);
  if (last) console.log(`Последняя: №${last.n} · ${last.date}`);
  console.log("");
  for (const r of rows) {
    console.log(`  ${r.ok ? "OK  " : "ЖДЁТ"}  ${r.name}: ${r.note}`);
  }

  const stale = rows.filter((r) => !r.ok);
  console.log("");
  if (!stale.length) {
    console.log("Всё свежо: журнал, карточка, альбом и печатные листы собраны после последней записи.");
  } else {
    const core = stale.filter((r) => !r.name.startsWith("печать "));
    const prints = stale.filter((r) => r.name.startsWith("печать "));
    if (core.length) console.log("Пересобрать: node life/pair-journal.js && node life/pair-card.js && node life/pair-album.js");
    if (prints.length) console.log(`Перепечатать листы (${prints.length}): команды — в output/print.html · node life/print-room.js покажет, что отстало`);
  }
  process.exit(process.argv.includes("--strict") && stale.length ? 1 : 0);
}

main();
