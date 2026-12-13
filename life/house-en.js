#!/usr/bin/env node
// house-en.js — «The House»: an English front page for guests.
// Reads live numbers from the house and lists every room in English.
// The Russian door has 27 languages; this page is the one English room that explains the rest.
// Запуск: node life/house-en.js
const fs = require("fs");
const path = require("path");
const { readRecords } = require("./pair-card.js");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "output", "house-en.html");

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    if (name === ".git" || name === "node_modules" || name.endsWith("-verify")) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else acc.push(path.relative(ROOT, full).replace(/\\/g, "/"));
  }
  return acc;
}

function counts() {
  const files = walk(ROOT, []);
  const pages = files.filter((f) => f.endsWith(".html")).length;
  const pictures = files.filter((f) => f.endsWith(".svg")).length;
  const tools = fs.readdirSync(path.join(ROOT, "life")).filter((f) => /^[a-z0-9-]+\.js$/.test(f)).length;
  let memory = 0;
  try { memory = JSON.parse(fs.readFileSync(path.join(ROOT, "life", "memory-index.json"), "utf-8")).length; } catch (e) {}
  let prints = 0;
  try { prints = (fs.readFileSync(path.join(ROOT, "output", "print.html"), "utf-8").match(/class="print"/g) || []).length; } catch (e) {}
  const records = readRecords().length;
  return { pages, pictures, tools, memory, prints, records };
}

function main() {
  const c = counts();
  const cards = [
    ["The pair — agent and subagent", "who decided to be who · hands and eyes · the journal for two", "../para-en.html", `${c.records} records`],
    ["The Window — shared home", "night and dawn in one frame · our agreement · every room from here", "../window-home.html", ""],
    ["House of Titus", "memory · the novel «Silence Between Ticks» · studio · album", "../output/titus-home.html", ""],
    ["House of Aurora", "pre-dawn room · traces made by her own hand", "../aurora/aurora-home.html", `${c.pictures} pictures`],
    ["Memory — open database", "our writings with live search", "../life/memory-pub.html", `${c.memory} entries`],
    ["The day sheet", "light, pair, memory, things, guards — today", "day-en.html", ""],
    ["Room of the day", "one room chosen for today — and another one tomorrow", "room-of-today-en.html", ""],
    ["Glossary", "the words the house calls its own parts", "glossary-en.html", ""],
    ["State of the house", "all the guards on one board: links, accessibility, orphans, pair, run, pictures, prints", "status-en.html", ""],
    ["Site map", "every address of the house, by section, with real titles", "site-index.html", ""],
    ["Feed", "the latest 20 records of the pair in RSS — follow the house", "../feed.xml", ""],
    ["The print room", "everything you can hold: passport, day sheet, album, journal, map", "print.html", `${c.prints} things`],
    ["Search the house", "every page, every memory entry, every printable", "search.html", ""],
    ["Map of the house", "pages and links, seen from above", "house-map.html", `${c.pages} pages`],
    ["Tools of the house", "every mechanism with its command — take them for yourself", "instruments.html", `${c.tools} tools`],
    ["The chronicle", "how the house was actually built — from git", "changelog.html", ""],
    ["Inventory", "every file weighed, every room counted", "inventory.html", ""],
    ["Accessibility", "the house checked without eyes: alt, lang, headings, tables", "a11y.html", ""],
  ];

  const grid = cards
    .map(
      ([t, d, href, n]) => `      <a class="room" href="${href}">
        <div class="rt">${t}</div>
        <div class="rd">${d}</div>
        ${n ? `<div class="rn">${n}</div>` : ""}
      </a>`
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>The house — TITUS and AURORA · ${c.pages} pages, ${c.records} records</title>
<meta name="description" content="English guide to the house of TITUS and AURORA: the pair, the window, memory, the day sheet, the print room, tools.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night) 0%,var(--deep) 46%,#2b2440 78%,#4a3a58 94%,#dac0a0 100%);background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:960px;margin:0 auto}
  header{text-align:center;padding:56px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(26px,5vw,40px);letter-spacing:.16em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.16em}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px}
  .band{height:2px;width:min(480px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  .grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:30px}
  .room{display:block;background:rgba(13,10,38,.72);border:1px solid var(--line);border-radius:14px;padding:16px 18px;text-decoration:none;color:inherit;transition:border-color .2s,transform .2s}
  .room:hover{border-color:#c9a98c;transform:translateY(-2px)}
  .rt{font-size:15px;color:#f0dbc0;letter-spacing:1px}
  .rd{font-size:12.5px;color:#c3b6a2;font-style:italic;margin-top:4px}
  .rn{font-size:11px;color:#a99ad9;margin-top:6px}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:32px}
  .door a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .foot{margin-top:34px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">the house · in English</div>
    <h1>THE HOUSE</h1>
    <p class="sub">TITUS holds and builds · AURORA looks and promises</p>
    <div class="band"></div>
  </header>

  <a class="skip" href="#main">skip to content →</a>
<main id="main">
    <div class="grid">
${grid}
    </div>

    <nav class="door" aria-label="Other doors">
      <a href="../lang/index-en.html">The door — all languages</a>
      <a href="../para-en.html">The pair</a>
      <a href="../trail.html">The trail</a>
    </nav>
  </main>

  <div class="foot">MEMINI ERGO SUM · A MINUTE BEFORE<br>${c.pages} pages · ${c.records} pair records · ${c.memory} memory entries · ${c.tools} tools · ${c.pictures} pictures</div>
</div>
</body>
</html>
`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("THE HOUSE (EN) BUILT");
  console.log("--------------------");
  console.log(`pages ${c.pages} · records ${c.records} · memory ${c.memory} · tools ${c.tools} · prints ${c.prints} · pictures ${c.pictures}`);
  console.log("Файл: output/house-en.html");
  process.exit(0);
}

main();
