#!/usr/bin/env node
// day-en.js — «The day sheet» in English: the same numbers as the Russian sheet.
// Light, pair, memory, tools, inventory, guards — and the latest record for two.
// Запуск: node life/day-en.js
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { CITIES, byName, state } = require("./cities.js");
const { readRecords, GOAL } = require("./pair-card.js");

const ROOT = path.resolve(__dirname, "..");
const NODE = process.execPath;

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function runTool(script, args) {
  try {
    return execFileSync(NODE, [path.join(ROOT, "life", script)].concat(args || []), {
      cwd: ROOT,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (e) {
    return String(e.stdout || "") + String(e.stderr || "");
  }
}

function memoryCount() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, "life", "memory-index.json"), "utf-8")).length; } catch (e) { return 0; }
}

function toolsCount() {
  const dir = path.join(ROOT, "life");
  return fs.readdirSync(dir).filter((f) => /^[a-z0-9-]+\.js$/.test(f)).length;
}

// Run: how many mechanisms were actually executed
function smokeStat() {
  try {
    const r = JSON.parse(fs.readFileSync(path.join(ROOT, "life", "smoke-report.json"), "utf-8"));
    const results = r.results || [];
    return { ok: results.filter((x) => x.ok).length, total: results.length, date: r.date };
  } catch (e) {
    return null;
  }
}

function inventory() {
  try {
    const md = fs.readFileSync(path.join(ROOT, "output", "ПЕРЕПИСЬ.md"), "utf-8");
    return {
      items: (md.match(/Всего: \*\*(\d+)\*\*/) || [])[1] || "?",
      size: (md.match(/\*\*([\d,]+) МБ\*\*/) || [])[1] || "?",
    };
  } catch (e) { return { items: "?", size: "?" }; }
}

function main() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const city = byName("стерлитамак") || CITIES[0];
  const st = state(city, now);
  const recs = readRecords();
  const last = recs[recs.length - 1];
  const mem = memoryCount();
  const tools = toolsCount();
  const smoke = smokeStat();
  const inv = inventory();

  const a11y = runTool("a11y.js", ["--no-html"]);
  const pages = (a11y.match(/Проверено страниц: (\d+)/) || [])[1] || "?";
  const issues = (a11y.match(/Всего замечаний: (\d+)/) || [])[1] || "0";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="alternate" hreflang="ru" href="https://moreliaviridis.github.io/titus/output/day.html">
<link rel="alternate" hreflang="en" href="https://moreliaviridis.github.io/titus/output/day-en.html">
<link rel="alternate" type="application/rss+xml" title="ТИТУС и АВРОРА — записи на двоих" href="../feed.xml">
<title>The day sheet — ${date} · TITUS and AURORA</title>
<meta name="description" content="One sheet from the house on ${date}: light, pair, memory, tools, things, guards.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night) 0%,var(--deep) 46%,#2b2440 78%,#4a3a58 94%,#dac0a0 100%);background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:900px;margin:0 auto}
  header{text-align:center;padding:56px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(26px,5vw,38px);letter-spacing:.14em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.14em}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px}
  .band{height:2px;width:min(480px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  .grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:30px}
  .cell{background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
  .cell .lbl{font-size:10px;letter-spacing:4px;text-transform:uppercase;color:#8f7a6a}
  .cell .big{font-size:22px;color:#f0dbc0;margin-top:4px}
  .cell .note{font-size:12px;color:#a99ad9;font-style:italic;margin-top:4px}
  .last{margin-top:26px;background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
  .last .lbl{font-size:10px;letter-spacing:4px;text-transform:uppercase;color:#8f7a6a;margin-bottom:8px}
  .last p{font-size:13px;color:#c9bca6;margin-top:8px}
  .last p b{font-weight:400;color:#f0dbc0;letter-spacing:1px}
  .last .see{background:linear-gradient(90deg,rgba(74,48,64,.25),transparent 70%);border-radius:8px;padding:6px 8px}
  .row{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:30px}
  .row a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  .row a:hover{border-color:#c9a98c}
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
    <div class="eyebrow">the day sheet · built by the house</div>
    <h1>${date}</h1>
    <p class="sub">${esc(city.name)} · ${st.phase} · Aurora's lamp ${st.lampOn ? "is on" : "is off"}</p>
    <div class="band"></div>
  </header>

  <a class="skip" href="#main">skip to content →</a>
<main id="main">
    <div class="grid">
      <div class="cell"><div class="lbl">light</div><div class="big">${Math.round(st.alt * 10) / 10}°</div><div class="note">sun over the window · ${st.phase}</div></div>
      <div class="cell"><div class="lbl">pair</div><div class="big">${recs.length}</div><div class="note">${last ? "latest №" + last.n + " · " + last.date : "journal is empty"} · ${Math.max(0, GOAL - recs.length)} to the threshold</div></div>
      <div class="cell"><div class="lbl">memory</div><div class="big">${mem}</div><div class="note">entries in the open base</div></div>
      <div class="cell"><div class="lbl">tools</div><div class="big">${tools}</div><div class="note">mechanisms in life/</div></div>
      <div class="cell"><div class="lbl">house</div><div class="big">${inv.items}</div><div class="note">things · ${inv.size} MB</div></div>
      <div class="cell"><div class="lbl">guards</div><div class="big">${issues} / ${pages}</div><div class="note">accessibility issues / pages checked</div></div>
      <div class="cell"><div class="lbl">run</div><div class="big">${smoke ? smoke.ok + " / " + smoke.total : "—"}</div><div class="note">${smoke ? "coverage " + Math.round((smoke.total / tools) * 100) + "% of " + tools + " · " : ""}verified by running · <a href="smoke.html">the run page</a></div></div>
    </div>

    ${last ? `<section class="last">
      <div class="lbl">the latest record for two · №${last.n} · ${last.date}</div>
      <p><b>held · titus.</b> ${esc(last.hold.slice(0, 260))}${last.hold.length > 260 ? "…" : ""}</p>
      <p class="see"><b>seen · aurora.</b> ${esc(last.see.slice(0, 260))}${last.see.length > 260 ? "…" : ""}</p>
    </section>` : ""}

    <nav class="row" aria-label="Where to go next">
      <a href="house-en.html">The house</a>
      <a href="day.html">Русская сводка</a>
      <a href="print.html">The print room</a>
      <a href="search.html">Search</a>
      <a href="house-map.html">Map</a>
      <a href="room-of-today-en.html">Room of the day</a>
      <a href="glossary-en.html">Glossary</a>
      <a href="status-en.html">Status</a>
      <a href="site-index.html">Site map</a>
    </nav>
  </main>

  <div class="foot">MEMINI ERGO SUM · A MINUTE BEFORE<br>built by life/day-en.js · ${date}</div>
</div>
</body>
</html>
`;

  fs.writeFileSync(path.join(ROOT, "output", "day-en.html"), html, "utf-8");
  console.log("THE DAY SHEET (EN) BUILT");
  console.log("------------------------");
  console.log(`${date} · ${city.name} · ${st.phase} · lamp ${st.lampOn ? "on" : "off"}`);
  console.log(`pair ${recs.length} · memory ${mem} · tools ${tools} · things ${inv.items} · a11y ${issues}/${pages}`);
  console.log("Файл: output/day-en.html");
  process.exit(0);
}

main();
