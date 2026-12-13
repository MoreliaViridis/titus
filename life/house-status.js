#!/usr/bin/env node
// house-status.js — «Сводка дома»: все стражи одной командой.
// Запускает проверки дома и сводит их в одну доску:
// ссылки и счётчики, доступность, сироты, свежесть пары, перепись.
// Не чинит — показывает, где дом стоит сейчас. Чтобы не гадать по кускам.
// Запуск: node life/house-status.js [--strict]
const { execFileSync } = require("child_process");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const NODE = process.execPath;

function run(script, args) {
  try {
    const out = execFileSync(NODE, [path.join(ROOT, script)].concat(args || []), {
      cwd: ROOT,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out: String(e.stdout || "") + String(e.stderr || "") };
  }
}

function firstLine(s) {
  return String(s).trim().split("\n").filter(Boolean)[0] || "";
}

function num(re, s, d) {
  const m = String(s).match(re);
  return m ? m[1] : d;
}

function main() {
  const rows = [];

  const tk = run("life/toolkit.js", ["check"]);
  rows.push({
    ok: tk.ok,
    name: "счётчики, ссылки, сироты-ссылки, sitemap",
    val: firstLine(tk.out) || "молчит",
  });

  const a11y = run("life/a11y.js", ["--no-html"]);
  rows.push({
    ok: a11y.ok,
    name: "доступность",
    val: `страниц ${num(/(\d+)/, firstLine(a11y.out), "?")} · замечаний ${num(/замечаниями: (\d+)/, firstLine(a11y.out), num(/Всего замечаний: (\d+)/, a11y.out, "?"))}`,
  });

  const orph = run("life/orphans.js", ["--no-html", "--strict"]);
  rows.push({
    ok: orph.ok,
    name: "сироты",
    val: `страниц ${num(/Страниц: (\d+)/, orph.out, "?")} · сирот ${num(/сирот: (\d+)/, orph.out, "?")}`,
  });

  const pair = run("life/pair-status.js", ["--strict"]);
  rows.push({
    ok: pair.ok,
    name: "пара: журнал, карточка, альбом",
    val: `записей ${num(/Записей: (\d+)/, pair.out, "?")} · ${pair.ok ? "всё свежо" : "есть устаревшее"}`,
  });

  console.log("СВОДКА ДОМА — ТИТУС И АВРОРА");
  console.log("-----------------------------");
  for (const r of rows) {
    console.log(`${r.ok ? "OK  " : "ЖДЁТ"}  ${r.name}: ${r.val}`);
  }
  const bad = rows.filter((r) => !r.ok).length;
  console.log("");
  console.log(bad ? `Требует внимания: ${bad}` : "Дом стоит ровно: все стражи согласны.");
  process.exit(process.argv.includes("--strict") && bad ? 1 : 0);
}

main();
