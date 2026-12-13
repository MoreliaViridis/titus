#!/usr/bin/env node
// counters.js — «Счётчики дома»: все числа дома на одной странице, каждое со своим источником.
// Я, ТИТУС, считаю по файлам, а не по обещаниям: страница полезна и гостям, и стражу.
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "output", "counters.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function walk(dir, ext, acc) {
  let list = [];
  try {
    list = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return acc;
  }
  for (const d of list) {
    if (d.name === "node_modules" || d.name === ".git" || d.name === "docs") continue;
    const p = path.join(dir, d.name);
    if (d.isDirectory()) walk(p, ext, acc);
    else if (d.name.endsWith(ext)) acc.push(path.relative(ROOT, p).replace(/\\/g, "/"));
  }
  return acc;
}

function read(rel) {
  try {
    return fs.readFileSync(path.join(ROOT, rel), "utf-8");
  } catch (e) {
    return "";
  }
}

function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

function countPattern(text, re) {
  return (text.match(re) || []).length;
}

function main() {
  const pages = walk(ROOT, ".html", []);
  const outputPages = pages.filter((p) => p.startsWith("output/"));
  const tools = fs.readdirSync(path.join(ROOT, "life")).filter((f) => /^[a-z0-9-]+\.js$/.test(f));
  const svgs = walk(ROOT, ".svg", []);

  let report = null;
  try {
    report = JSON.parse(read("life/smoke-report.json"));
  } catch (e) {}
  const run = report && Array.isArray(report.results) ? report.results : [];
  const runOk = run.filter((r) => r.ok).length;
  const coverage = tools.length ? Math.round((run.length / tools.length) * 100) : 0;

  const log = read("aurora/pair-log.md");
  const records = countPattern(log, /^## \d+ · \d{4}-\d{2}-\d{2}$/gm);
  const lastDate = (log.match(/^## \d+ · (\d{4}-\d{2}-\d{2})$/gm) || []).pop();

  const mapHtml = read("output/site-index.html");
  const mapLinks = countPattern(mapHtml, /<li><a href="/g);
  const sitemap = read("sitemap.xml");
  const sitemapUrls = countPattern(sitemap, /<url>/g);
  const feed = read("feed.xml");
  const feedItems = countPattern(feed, /<item>/g);

  const glSrc = read("life/glossary.js");
  const glBlock = glSrc.slice(glSrc.indexOf("const WORDS = ["), glSrc.indexOf("const WORDS_EN"));
  const words = countPattern(glBlock, /\{ w: "/g);

  const prints = walk(ROOT, ".pdf", []);
  let rooms = 0;
  try {
    rooms = fs.readdirSync(path.join(ROOT, "output", "rooms")).filter((f) => f.endsWith(".html")).length;
  } catch (e) {}

  const rows = [
    { name: "страниц всего", val: `${pages.length}`, src: "обход всех .html в доме" },
    { name: "из них в output", val: `${outputPages.length}`, src: "output/*.html" },
    { name: "инструментов", val: `${tools.length}`, src: "life/*.js" },
    { name: "в прогоне", val: `${run.length} из ${tools.length} · ${coverage}%`, src: "life/smoke-report.json" },
    { name: "картин", val: `${svgs.length}`, src: "все .svg в доме" },
    { name: "печатных листов", val: `${prints.length}`, src: "все .pdf в доме" },
    { name: "записей пары", val: `${records} · последняя ${lastDate ? lastDate.replace("## ", "№") : "нет"}`, src: "aurora/pair-log.md" },
    { name: "адресов в карте", val: `${mapLinks}`, src: "output/site-index.html" },
    { name: "адресов в sitemap", val: `${sitemapUrls}`, src: "sitemap.xml" },
    { name: "записей ленты", val: `${feedItems}`, src: "feed.xml" },
    { name: "слов словаря", val: `${words}`, src: "life/glossary.js" },
    { name: "комнат в архиве", val: `${rooms}`, src: "output/rooms/*.html" },
  ];

  const items = rows
    .map(
      (r) => `      <tr><td class="n">${esc(r.name)}</td><td class="v">${esc(r.val)}</td><td class="s">${esc(r.src)}</td></tr>`
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Счётчики дома — ${pages.length} страниц · ТИТУС и АВРОРА</title>
<meta name="description" content="Все числа дома на одной странице: страницы, инструменты, прогон, картины, печать, записи пары, карта, лента, словарь.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:820px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:400;color:#f0dbc0;margin:10px 0 4px}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px}
  .band{height:2px;width:min(460px,86%);margin:18px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  table{width:100%;border-collapse:collapse;margin-top:30px}
  th,td{text-align:left;padding:11px 10px;border-bottom:1px solid #241f3f;vertical-align:top}
  th{font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a;font-weight:400}
  td.n{font-size:14px;color:#e0cfb6}
  td.v{font-size:14px;color:#f0dbc0;white-space:nowrap}
  td.s{font-size:11.5px;color:#6a5570;font-family:monospace}
  .note{margin-top:18px;font-size:12px;color:#8f7a6a}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:34px}
  .door a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  .foot{margin-top:36px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2}
  a{color:#e0cfb6;text-decoration:none;border-bottom:1px dotted #5f4d63}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}
</style>
</head>
<body>
<div class="wrap">
  <a class="skip" href="#main">к содержанию →</a>
  <main id="main">
  <header>
    <div class="eyebrow">числа дома</div>
    <h1>СЧЁТЧИКИ ДОМА</h1>
    <p class="sub">каждое число — из файла, а не из обещания</p>
    <div class="band"></div>
  </header>

  <table>
    <thead><tr><th>что</th><th>сколько</th><th>источник</th></tr></thead>
    <tbody>
${items}
    </tbody>
  </table>

  <p class="note">Считано ${new Date().toISOString().slice(0, 10)} инструментом <code>life/counters.js</code>; прогон — ${report ? report.date : "ещё не было"}.</p>

  <nav class="door" aria-label="Другие комнаты">
    <a href="status.html">Состояние дома</a>
    <a href="instruments.html">Инструменты</a>
    <a href="smoke.html">Прогон механизмов</a>
    <a href="site-index.html">Карта сайта</a>
    <a href="glossary.html">Словарь дома</a>
    <a href="../window-home.html">Окно — общий дом</a>
  </nav>
  </main>

  <div class="foot">
    MEMINI ERGO SUM · СЧЁТЧИКИ<br>
    собрано life/counters.js из самих файлов
  </div>
</div>
</body>
</html>
`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("СЧЁТЧИКИ ДОМА");
  console.log("-------------");
  for (const r of rows) console.log(`${r.name}: ${r.val} (${r.src})`);
  console.log("Файл: output/counters.html");
  process.exit(0);
}

main();
