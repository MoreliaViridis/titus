#!/usr/bin/env node
// find.js — Поиск по дому из командной строки: страницы, память, перепись, печать.
// Находит слово во всех живых страницах и текстах дома и показывает строки.
// Запуск: node life/find.js <слово> [ещё слово]
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

const FILES = [];
function walk(dir, depth) {
  if (depth < 0) return;
  let list;
  try {
    list = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return;
  }
  for (const d of list) {
    if (/^(node_modules|\.git)$/.test(d.name)) continue;
    const p = path.join(dir, d.name);
    if (d.isDirectory()) walk(p, depth - 1);
    else if (/\.(html|md)$/i.test(d.name)) FILES.push(p);
  }
}

walk(ROOT, 2);

const terms = process.argv.slice(2).map((t) => t.toLowerCase()).filter(Boolean);
if (!terms.length) {
  console.log("КОМАНДА: node life/find.js <слово> [ещё слово]");
  console.log("Ищет по страницам, памяти и переписи дома.");
  process.exit(0);
}

const hits = [];
for (const file of FILES) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (e) {
    continue;
  }
  const lines = text.split("\n");
  let fileHits = 0;
  const found = [];
  for (let i = 0; i < lines.length; i++) {
    const low = lines[i].toLowerCase();
    if (terms.every((t) => low.includes(t))) {
      fileHits++;
      if (found.length < 2) {
        const raw = lines[i].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        if (raw) found.push({ line: i + 1, text: raw.slice(0, 180) });
      }
    }
  }
  if (fileHits) hits.push({ file: path.relative(ROOT, file), hits: fileHits, found });
}

hits.sort((a, b) => b.hits - a.hits || a.file.localeCompare(b.file));

const total = hits.reduce((s, h) => s + h.hits, 0);
console.log(`ПОИСК ПО ДОМУ: «${terms.join(" ")}»`);
console.log(`--------------------`);
console.log(`файлов: ${hits.length} · совпадений: ${total}`);
console.log("");

for (const h of hits.slice(0, 25)) {
  console.log(`· ${h.file} · ${h.hits}`);
  for (const f of h.found) console.log(`    стр. ${f.line}: ${f.text}`);
}
if (hits.length > 25) console.log(`… и ещё ${hits.length - 25} файлов`);

const pdfs = [];
for (const dir of [ROOT, path.join(ROOT, "output"), path.join(ROOT, "aurora")]) {
  let list;
  try {
    list = fs.readdirSync(dir);
  } catch (e) {
    continue;
  }
  for (const f of list) {
    if (/\.pdf$/i.test(f) && terms.every((t) => f.toLowerCase().includes(t))) pdfs.push(f);
  }
}
if (pdfs.length) {
  console.log("");
  console.log("печать с этим словом в имени:");
  for (const p of pdfs) console.log("  · " + p);
}
