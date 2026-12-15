#!/usr/bin/env node
// smoke.js — «Прогон механизмов»: запускает инструменты дома и проверяет, что они живы.
// Не ссылки и не числа — сами механизмы: упал ли, сколько шёл, что сказал.
// Быстрые генераторы идут все; тяжёлые (сборка, печать) — по флагу --full.
// Запуск: node life/smoke.js [--full]
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const NODE = process.execPath;

const FAST = [
  ["lamplight.js", ["стерлитамак"]],
  ["morning.js", []],
  ["word-of-light.js", ["токио"]],
  ["twilight.js", ["стерлитамак"]],
  ["sun-chase.js", []],
  ["equinox-light.js", ["стерлитамак"]],
  ["day-card.js", ["стерлитамак"]],
  ["poem-of-light.js", ["токио"]],
  ["constellation.js", ["стерлитамак"]],
  ["window-daily.js", []],
  ["pair-card.js", []],
  ["pair-status.js", []],
  ["inventory.js", []],
  ["a11y.js", ["--no-html"]],
  ["orphans.js", ["--no-html"]],
  ["svg-check.js", ["--no-html"]],
  ["site-search.js", []],
  ["find.js", ["аврора"]],
  ["room-of-today.js", []],
  ["house-map.js", []],
  ["house-en.js", []],
  ["print-room.js", []],
  ["pasport.js", []],
  ["day-report.js", []],
  ["instruments.js", []],
  ["smoke-page.js", []],
  ["deploy-page.js", []],
  ["glossary.js", []],
  ["counters.js", []],
  ["book-art.js", []],
  ["book.js", ["--no-pdf"]],
  ["tools-index.js", ["--html"]],
  ["album-index.js", []],
  ["pair-journal.js", []],
  ["pair-album.js", []],
  ["pair-poster.js", []],
  ["changelog.js", []],
  ["contact-sheet.js", []],
  ["day-en.js", []],
  ["memory-sync.js", []],
  ["pair-index.js", []],
  ["house-status.js", []],
  ["light-journal.js", []],
  ["past-light.js", []],
  ["window-letter.js", []],
  ["year-of-light.js", []],
  ["remind.js", []],
  ["aurora-hall.js", []],
  ["house-light.js", []],
  ["start-day.js", []],
  ["i18n.js", []],
  ["life-cycle.js", []],
  ["site-index.js", []],
  ["feed.js", []],
];

const FULL = [
  ["unity.js", []],
  ["print-all.js", []],
];

function run(file, args) {
  const started = Date.now();
  try {
    const out = execFileSync(NODE, [path.join(ROOT, "life", file)].concat(args), {
      cwd: ROOT,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 300000,
    });
    return { ok: true, ms: Date.now() - started, out };
  } catch (e) {
    return { ok: false, ms: Date.now() - started, out: String(e.stdout || "") + String(e.stderr || "") };
  }
}

function main() {
  const full = process.argv.includes("--full");
  const net = process.argv.includes("--net");
  let list = full ? FAST.concat(FULL) : FAST;
  if (net) list = list.concat([["live-check.js", []]]);
  const fails = [];
  const results = [];

  console.log(`ПРОГОН МЕХАНИЗМОВ · ${list.length} инструментов${full ? " (полный)" : ""}${net ? " (сеть)" : ""}`);
  console.log("---------------------------------------------------");
  for (const [file, args] of list) {
    const r = run(file, args);
    results.push({ file, ok: r.ok, ms: r.ms });
    if (r.ok) {
      console.log(`  OK    ${file.padEnd(20)} ${String(r.ms + " мс").padStart(8)}`);
    } else {
      const line = r.out.trim().split("\n").filter(Boolean).pop() || "без вывода";
      console.log(`  ЖДЁТ  ${file.padEnd(20)} ${String(r.ms + " мс").padStart(8)} · ${line.slice(0, 120)}`);
      fails.push([file, line]);
    }
  }

  // Отчёт прогона: витрина показывает не обещание, а факт запуска
  try {
    const date = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(
      path.join(ROOT, "life", "smoke-report.json"),
      JSON.stringify({ date, full, results }, null, 2) + "\n",
      "utf-8"
    );
  } catch (e) {
    console.log("отчёт прогона не записан: " + e.message);
  }

  console.log("");
  if (fails.length) {
    console.log(`Сломаны: ${fails.length}`);
    process.exit(1);
  }
  console.log("Все механизмы дома работают.");
  process.exit(0);
}

main();
