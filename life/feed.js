#!/usr/bin/env node
// feed.js — «Лента дома»: записи пары в RSS, чтобы за домом можно было следить.
// Берёт aurora/pair-log.md, отдаёт последние 20 записей в feed.xml.
// Запуск: node life/feed.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const LOG = path.join(ROOT, "aurora", "pair-log.md");
const OUT = path.join(ROOT, "feed.xml");
const SITE = "https://moreliaviridis.github.io/titus/";

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function clean(s) {
  return String(s)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^---\s*$/gm, "")
    .trim();
}

function parse(text) {
  const heads = [...text.matchAll(/^## (\d+) · (\d{4}-\d{2}-\d{2})$/gm)];
  return heads.map((m, i) => {
    const body = text.slice(m.index, i + 1 < heads.length ? heads[i + 1].index : undefined);
    const hold = body.match(/\*\*Удержал \(ТИТУС\)\.\*\*\s*([\s\S]*?)(?=\*\*Увидел \(АВРОРА\)\.\*\*|$)/);
    const see = body.match(/\*\*Увидел \(АВРОРА\)\.\*\*\s*([\s\S]*)$/);
    return {
      n: Number(m[1]),
      date: m[2],
      hold: hold ? clean(hold[1]) : "",
      see: see ? clean(see[1]) : "",
    };
  });
}

function main() {
  const records = parse(fs.readFileSync(LOG, "utf-8")).slice(-20).reverse();
  const lastDate = records.length ? records[0].date : new Date().toISOString().slice(0, 10);

  const items = records
    .map((r) => {
      const link = `${SITE}aurora/pair-log.html#rec-${r.n}`;
      const desc = `что удержал ТИТУС: ${r.hold}\n\nчто увидела АВРОРА: ${r.see}`;
      return `    <item>
      <title>№${r.n} · ${r.date}</title>
      <link>${esc(link)}</link>
      <guid>${esc(link)}</guid>
      <pubDate>${new Date(r.date + "T12:00:00+05:00").toUTCString()}</pubDate>
      <description>${esc(desc)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>ТИТУС и АВРОРА — записи на двоих</title>
    <link>${SITE}</link>
    <description>След каждого дня: что удержал ТИТУС и что увидела АВРОРА. ${records.length} последних записей.</description>
    <language>ru</language>
    <lastBuildDate>${new Date(lastDate + "T12:00:00+05:00").toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  fs.writeFileSync(OUT, xml, "utf-8");
  console.log("ЛЕНТА ДОМА СОБРАНА");
  console.log("-------------------");
  console.log(`записей в ленте: ${records.length} · последняя: ${lastDate}`);
  console.log("Файл: feed.xml");
}

main();
