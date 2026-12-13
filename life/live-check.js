#!/usr/bin/env node
// live-check.js — «Проверка сервера»: дом сам смотрит, что опубликовано.
// Идёт по ключевым адресам GitHub Pages и говорит, кто отвечает, а кто молчит.
// Запуск: node life/live-check.js [--all]
const https = require("https");

const SITE = "https://moreliaviridis.github.io/titus/";

const CORE = [
  ["", "дверь"],
  ["window-home.html", "окно"],
  ["trail.html", "тропа"],
  ["para.html", "пара"],
  ["lang/index-ru.html", "дверь по-русски"],
  ["lang/index-en.html", "door in English"],
  ["output/day.html", "сводка дня"],
  ["output/day-en.html", "day sheet"],
  ["output/room-of-today.html", "комната дня"],
  ["output/room-of-today-en.html", "room of the day"],
  ["output/rooms.html", "архив комнат"],
  ["output/instruments.html", "витрина инструментов"],
  ["output/smoke.html", "прогон механизмов"],
  ["output/deploy.html", "самопроверка"],
  ["output/glossary.html", "словарь"],
  ["output/glossary-en.html", "glossary"],
  ["output/status.html", "состояние дома"],
  ["output/search.html", "поиск"],
  ["output/house-map.html", "карта дома"],
  ["output/print.html", "печатная комната"],
  ["output/pair-index.html", "указатель записей"],
  ["aurora/pair-log.html", "журнал пары"],
  ["output/pasport.pdf", "паспорт"],
  ["output/trail.pdf", "тропа в PDF"],
  ["output/smoke.pdf", "лист прогона"],
  ["output/glossary.pdf", "словарь в PDF"],
  ["output/status.pdf", "состояние в PDF"],
  ["sitemap.xml", "карта сайта"],
  ["robots.txt", "robots"],
];

function head(url, timeout) {
  return new Promise((resolve) => {
    const req = https.request(url, { method: "HEAD", headers: { "User-Agent": "titus-live-check" } }, (res) => {
      resolve({ status: res.statusCode, type: res.headers["content-type"] || "" });
    });
    req.on("error", (e) => resolve({ status: 0, error: e.message }));
    req.setTimeout(timeout, () => {
      req.destroy();
      resolve({ status: 0, error: "timeout" });
    });
    req.end();
  });
}

async function main() {
  console.log("ПРОВЕРКА СЕРВЕРА — ТИТУС И АВРОРА");
  console.log("---------------------------------");
  let ok = 0;
  let bad = 0;
  for (const [p, name] of CORE) {
    const r = await head(SITE + p, 10000);
    if (r.status === 200) {
      ok++;
    } else {
      bad++;
      console.log(`  ЖДЁТ  ${name.padEnd(24)} ${r.status || r.error} · /${p}`);
    }
  }
  console.log("");
  console.log(`проверено: ${CORE.length} · отвечают: ${ok} · молчат: ${bad}`);
  process.exit(bad ? 1 : 0);
}

main();
