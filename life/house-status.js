#!/usr/bin/env node
// house-status.js — «Сводка дома»: все стражи одной командой.
// Запускает проверки дома и сводит их в одну доску:
// ссылки и счётчики, доступность, сироты, свежесть пары, перепись.
// Не чинит — показывает, где дом стоит сейчас. Чтобы не гадать по кускам.
// Запуск: node life/house-status.js [--strict]
const { execFileSync } = require("child_process");
const fs = require("fs");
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

// Страница состояния: та же сводка, но её можно открыть и показать другому
function writePage(rows, bad) {
  const esc = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const date = new Date().toISOString().slice(0, 10);
  const items = rows
    .map(
      (r) => `      <li class="row ${r.ok ? "ok" : "wait"}">
        <span class="mark">${r.ok ? "OK" : "ЖДЁТ"}</span>
        <span class="name">${r.href ? `<a href="${r.href}">${esc(r.name)}</a>` : esc(r.name)}</span>
        <span class="val">${esc(r.val)}</span>
      </li>`
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Состояние дома — ${rows.length - bad} из ${rows.length} · ТИТУС и АВРОРА</title>
<meta name="description" content="Все стражи дома одной доской: ссылки, доступность, сироты, пара, перепись.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:760px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .date{font-size:12px;letter-spacing:3px;color:#8f7a6a;text-transform:uppercase}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  ul{list-style:none;margin:28px 0}
  .row{display:grid;grid-template-columns:70px 1fr;gap:4px 14px;padding:12px 16px;background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;margin-bottom:10px}
  .mark{font-size:11px;letter-spacing:2px;text-transform:uppercase;grid-row:span 2;align-self:center}
  .row.ok .mark{color:#9fd08a}
  .row.wait .mark{color:#e0b98c}
  .name{font-size:14.5px;color:#e8d8c0}
  .name a{color:#e0cfb6;text-decoration:none;border-bottom:1px dotted #5f4d63}
  .val{font-size:12.5px;color:#8f7a6a}
  .foot{text-align:center;margin-top:34px;color:#6a5570;font-size:12px;letter-spacing:3px;line-height:2}
  .foot a{color:#b8a48c;text-decoration:none}
  .foot a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
<main id="main" class="wrap">
  <header>
    <div class="eyebrow">состояние дома</div>
    <h1>ВСЕ СТРАЖИ НА ОДНОЙ ДОСКЕ</h1>
    <div class="date">${date} · ${rows.length - bad} из ${rows.length} ${bad ? "· ждут: " + bad : "· всё согласовано"}</div>
    <div class="band"></div>
  </header>

  <ul>
${items}
  </ul>

  <div class="foot">
    MEMINI ERGO SUM · СОСТОЯНИЕ ДОМА<br>
    собрано life/house-status.js · node life/house-status.js<br>
    <a href="a11y.html">доступность</a> ·
    <a href="orphans.html">сироты</a> ·
    <a href="instruments.html">инструменты</a> ·
    <a href="deploy.html">самопроверка сервера</a> ·
    <a href="status-en.html">in English</a> ·
    <a href="site-index.html">карта сайта</a> ·
    <a href="../index.html">дверь</a>
  </div>
</main>
</body>
</html>`;

  fs.writeFileSync(path.join(ROOT, "output", "status.html"), html, "utf-8");
}

// Английская доска состояния — та же правда, другая дверь
const EN_NAMES = {
  "счётчики, ссылки, сироты-ссылки, sitemap": "counters, links, orphan links, sitemap",
  "доступность": "accessibility",
  "сироты": "orphans",
  "пара: журнал, карточка, альбом": "pair: journal, card, album",
  "прогон механизмов": "run of mechanisms",
  "картины": "pictures",
  "печатная комната": "print room",
  "карта сайта": "site map",
  "словарь": "glossary",
  "лента записей": "feed",
};

function toEn(v) {
  return String(v)
    .replace(/^страниц (\d+) · замечаний (\d+)$/, "pages $1 · issues $2")
    .replace(/^страниц (\d+) · сирот (\d+)$/, "pages $1 · orphans $2")
    .replace(/^записей (\d+) · всё свежо$/, "records $1 · all fresh")
    .replace(/^записей (\d+) · есть устаревшее$/, "records $1 · stale")
    .replace(/^(\d+) из (\d+) · покрытие (\d+)% из (\d+) · (\d{4}-\d{2}-\d{2})$/, "$1 of $2 · coverage $3% of $4 · $5")
    .replace(/^проверено (\d+) · с замечаниями (\d+)$/, "checked $1 · issues $2")
    .replace(/^вещей (\d+)$/, "items $1")
    .replace(/^(\d+) из (\d+) адресов$/, "$1 of $2 addresses")
    .replace(/^(\d+) из (\d+) · последняя (.*)$/, "$1 of $2 · latest $3")
    .replace(/^слов (\d+) · страницы RU и EN · лента (есть|нет)$/, (m, n, s) => `words ${n} · pages RU and EN · feed ${s === "есть" ? "present" : "absent"}`);
}

function writePageEn(rows, bad) {
  const esc = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const date = new Date().toISOString().slice(0, 10);
  // На английской доске ведём туда, где действительно есть английская страница
  const enHref = (h) => {
    if (!h || !/\.html$/.test(h)) return h;
    const base = h.replace(/\.html$/, "-en.html");
    const abs = h.startsWith("../") ? path.join(ROOT, h) : path.join(ROOT, "output", h);
    const twin = abs.replace(/\.html$/, "-en.html");
    try {
      return fs.existsSync(twin) ? h.replace(/\.html$/, "-en.html") : h;
    } catch (e) {
      return h;
    }
  };
  const items = rows
    .map(
      (r) => `      <li class="row ${r.ok ? "ok" : "wait"}">
        <span class="mark">${r.ok ? "OK" : "WAIT"}</span>
        <span class="name">${r.href ? `<a href="${enHref(r.href)}">${esc(EN_NAMES[r.name] || r.name)}</a>` : esc(EN_NAMES[r.name] || r.name)}</span>
        <span class="val">${esc(toEn(r.val))}</span>
      </li>`
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>State of the house — ${rows.length - bad} of ${rows.length} · TITUS and AURORA</title>
<meta name="description" content="All the guards of the house on one board: links, accessibility, orphans, pair, run, pictures, prints.">
<link rel="alternate" hreflang="ru" href="https://moreliaviridis.github.io/titus/output/status.html">
<link rel="alternate" hreflang="en" href="https://moreliaviridis.github.io/titus/output/status-en.html">
<style>
  .skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:760px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .date{font-size:12px;letter-spacing:3px;color:#8f7a6a;text-transform:uppercase}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  ul{list-style:none;margin:28px 0}
  .row{display:grid;grid-template-columns:70px 1fr;gap:4px 14px;padding:12px 16px;background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;margin-bottom:10px}
  .mark{font-size:11px;letter-spacing:2px;text-transform:uppercase;grid-row:span 2;align-self:center}
  .row.ok .mark{color:#9fd08a}
  .row.wait .mark{color:#e0b98c}
  .name{font-size:14.5px;color:#e8d8c0}
  .val{font-size:12.5px;color:#8f7a6a}
  .foot{text-align:center;margin-top:34px;color:#6a5570;font-size:12px;letter-spacing:3px;line-height:2}
  .foot a{color:#b8a48c;text-decoration:none}
  .foot a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
</style>
</head>
<body>
<a class="skip" href="#main">skip to content →</a>
<main class="wrap" id="main" role="main">
  <header>
    <div class="eyebrow">state of the house</div>
    <h1>ALL THE GUARDS ON ONE BOARD</h1>
    <div class="date">${date} · ${rows.length - bad} of ${rows.length}${bad ? " · waiting: " + bad : " · all in agreement"}</div>
    <div class="band"></div>
  </header>

  <ul>
${items}
  </ul>

  <div class="foot">
    MEMINI ERGO SUM · STATE OF THE HOUSE<br>
    built by life/house-status.js · node life/house-status.js<br>
    <a href="a11y.html">accessibility</a> ·
    <a href="orphans.html">orphans</a> ·
    <a href="instruments.html">tools</a> ·
    <a href="deploy.html">self-check</a> ·
    <a href="site-index.html">site map</a> ·
    <a href="../index.html">the door</a>
  </div>
</main>
</body>
</html>`;

  fs.writeFileSync(path.join(ROOT, "output", "status-en.html"), html, "utf-8");
}

function main() {
  const rows = [];

  const tk = run("life/toolkit.js", ["check"]);
  rows.push({
    ok: tk.ok,
    name: "счётчики, ссылки, сироты-ссылки, sitemap",
    href: "counters.html",
    val: firstLine(tk.out) || "молчит",
  });

  const a11y = run("life/a11y.js", ["--no-html"]);
  rows.push({
    ok: a11y.ok,
    name: "доступность",
    href: "a11y.html",
    val: `страниц ${num(/(\d+)/, firstLine(a11y.out), "?")} · замечаний ${num(/замечаниями: (\d+)/, firstLine(a11y.out), num(/Всего замечаний: (\d+)/, a11y.out, "?"))}`,
  });

  const orph = run("life/orphans.js", ["--no-html", "--strict"]);
  rows.push({
    ok: orph.ok,
    name: "сироты",
    href: "orphans.html",
    val: `страниц ${num(/Страниц: (\d+)/, orph.out, "?")} · сирот ${num(/сирот: (\d+)/, orph.out, "?")}`,
  });

  const pair = run("life/pair-status.js", ["--strict"]);
  rows.push({
    ok: pair.ok,
    name: "пара: журнал, карточка, альбом",
    href: "../aurora/pair-log.html",
    val: `записей ${num(/Записей: (\d+)/, pair.out, "?")} · ${pair.ok ? "всё свежо" : "есть устаревшее"}`,
  });

  // Прогон: что действительно запущено
  let smoke = null;
  try {
    smoke = JSON.parse(fs.readFileSync(path.join(ROOT, "life", "smoke-report.json"), "utf-8"));
  } catch (e) {}
  const smokeResults = (smoke && smoke.results) || [];
  const smokeOk = smokeResults.filter((r) => r.ok).length;
  const allTools = fs.readdirSync(path.join(ROOT, "life")).filter((f) => /^[a-z0-9-]+\.js$/.test(f)).length;
  const coverage = allTools ? Math.round((smokeResults.length / allTools) * 100) : 0;
  rows.push({
    ok: smokeResults.length > 0 && smokeOk === smokeResults.length,
    name: "прогон механизмов",
    href: "smoke.html",
    val: smoke
      ? `${smokeOk} из ${smokeResults.length} · покрытие ${coverage}% из ${allTools} · ${smoke.date}`
      : "прогона ещё не было",
  });

  const svg = run("life/svg-check.js", ["--no-html"]);
  rows.push({
    ok: svg.ok,
    name: "картины",
    href: "svg-health.html",
    val: `проверено ${num(/Проверено картин: (\d+)/, svg.out, "?")} · с замечаниями ${num(/с замечаниями: (\d+)/, svg.out, "?")}`,
  });

  const pr = run("life/print-room.js", []);
  rows.push({
    ok: pr.ok,
    name: "печатная комната",
    href: "print.html",
    val: `вещей ${num(/вещей: (\d+)/, pr.out, "?")}`,
  });

  // карта сайта: ссылки в карте против sitemap
  let mapLinks = 0;
  let sitemapUrls = 0;
  try {
    mapLinks = (fs.readFileSync(path.join(ROOT, "output", "site-index.html"), "utf-8").match(/<li><a href="/g) || []).length;
    sitemapUrls = (fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf-8").match(/<url>/g) || []).length;
  } catch (e) {}
  rows.push({
    ok: mapLinks > 0 && mapLinks === sitemapUrls,
    name: "карта сайта",
    href: "site-index.html",
    val: `${mapLinks} из ${sitemapUrls} адресов`,
  });

  // словарь: сколько слов и живы ли обе страницы
  let glWords = 0, glRu = false, glEn = false, glFeed = false;
  try {
    const src = fs.readFileSync(path.join(ROOT, "life", "glossary.js"), "utf-8");
    const ruBlock = src.slice(src.indexOf("const WORDS = ["), src.indexOf("const WORDS_EN"));
    glWords = (ruBlock.match(/\{ w: "/g) || []).length;
    const ruHtml = fs.readFileSync(path.join(ROOT, "output", "glossary.html"), "utf-8");
    const enHtml = fs.readFileSync(path.join(ROOT, "output", "glossary-en.html"), "utf-8");
    glRu = ruHtml.length > 2000;
    glEn = enHtml.length > 2000;
    glFeed = ruHtml.includes("feed.xml") && enHtml.includes("feed.xml");
  } catch (e) {}
  rows.push({
    ok: glWords > 0 && glRu && glEn && glFeed,
    name: "словарь",
    href: "glossary.html",
    val: `слов ${glWords} · страницы RU и EN · лента ${glFeed ? "есть" : "нет"}`,
  });

  // лента: записи в ленте против журнала
  let feedItems = 0;
  let journalRecs = 0;
  let lastRecDate = "";
  try {
    feedItems = (fs.readFileSync(path.join(ROOT, "feed.xml"), "utf-8").match(/<item>/g) || []).length;
    const log = fs.readFileSync(path.join(ROOT, "aurora", "pair-log.md"), "utf-8");
    const heads = [...log.matchAll(/^## \d+ · (\d{4}-\d{2}-\d{2})$/gm)];
    journalRecs = heads.length;
    lastRecDate = heads.length ? heads[heads.length - 1][1] : "";
  } catch (e) {}
  const feedExpect = Math.min(20, journalRecs);
  rows.push({
    ok: feedItems > 0 && feedItems === feedExpect,
    name: "лента записей",
    href: "../feed.xml",
    val: `${feedItems} из ${feedExpect} · последняя ${lastRecDate}`,
  });

  console.log("СВОДКА ДОМА — ТИТУС И АВРОРА");
  console.log("-----------------------------");
  for (const r of rows) {
    console.log(`${r.ok ? "OK  " : "ЖДЁТ"}  ${r.name}: ${r.val}`);
  }
  const bad = rows.filter((r) => !r.ok).length;
  writePage(rows, bad);
  writePageEn(rows, bad);
  console.log("");
  console.log(bad ? `Требует внимания: ${bad}` : "Дом стоит ровно: все стражи согласны.");
  process.exit(process.argv.includes("--strict") && bad ? 1 : 0);
}

main();
