#!/usr/bin/env node
// day-report.js — «Сводка дня»: один лист, на котором видно, чем дом жил сегодня.
// Берёт свет окна (Стерлитамак), счёт пары, память, инструменты, перепись,
// доступность и сирот — и собирает страницу output/day-<дата>.html.
// Не отчёт о работе, а утренний лист дома: что горело, что записано, что проверено.
// Запуск: node life/day-report.js
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { CITIES, byName, state } = require("./cities.js");
const { readRecords } = require("./pair-card.js");

const ROOT = path.resolve(__dirname, "..");
const NODE = process.execPath;

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function runTool(script, args) {
  try {
    return execFileSync(NODE, [path.join(ROOT, script)].concat(args || []), {
      cwd: ROOT,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (e) {
    return String(e.stdout || "") + String(e.stderr || "");
  }
}

function pairInfo() {
  try {
    const t = fs.readFileSync(path.join(ROOT, "aurora", "pair-log.md"), "utf-8");
    const m = [...t.matchAll(/^## (\d+) · (\d{4}-\d{2}-\d{2})$/gm)];
    const last = m[m.length - 1];
    return { total: m.length, last: last ? { n: Number(last[1]), date: last[2] } : null };
  } catch (e) {
    return { total: 0, last: null };
  }
}

function memoryCount() {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, "life", "memory-index.json"), "utf-8")).length;
  } catch (e) {
    return 0;
  }
}

function toolsCount() {
  const dir = path.join(ROOT, "life");
  return fs.readdirSync(dir).filter((f) => /^[a-z0-9-]+\.js$/.test(f)).length;
}

// Прогон: сколько механизмов действительно запущено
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
    const n = (md.match(/Всего: \*\*(\d+)\*\*/) || [])[1];
    const mb = (md.match(/\*\*([\d,]+) МБ\*\*/) || [])[1];
    return { items: n || "?", size: mb ? mb + " МБ" : "?" };
  } catch (e) {
    return { items: "?", size: "?" };
  }
}

function main() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const city = byName("стерлитамак") || CITIES[0];
  const st = state(city, now);
  const pair = pairInfo();
  const recs = readRecords();
  const lastRec = recs[recs.length - 1];
  const mem = memoryCount();
  const tools = toolsCount();
  const smoke = smokeStat();
  const inv = inventory();

  const a11yOut = runTool("life/a11y.js", ["--no-html"]);
  const a11yPages = (a11yOut.match(/Проверено страниц: (\d+)/) || [])[1] || "?";
  const a11yIssues = (a11yOut.match(/Всего замечаний: (\d+)/) || [])[1] || "0";

  const orphOut = runTool("life/orphans.js", ["--no-html"]);
  const pages = (orphOut.match(/Страниц: (\d+)/) || [])[1] || "?";
  const orphans = (orphOut.match(/сирот: (\d+)/) || [])[1] || "?";

  const archive = fs
    .readdirSync(path.join(ROOT, "output"))
    .filter((f) => /^day-\d{4}-\d{2}-\d{2}\.html$/.test(f))
    .sort()
    .reverse();
  const archiveHtml = archive.length
    ? archive
        .map((f) => {
          const d = f.replace(/^day-/, "").replace(/\.html$/, "");
          const label = d.split("-").reverse().join(".");
          return `<a href="${f}"${d === date ? ' aria-current="page"' : ""}>${label}</a>`;
        })
        .join(" · ")
    : "пока один лист";

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="alternate" hreflang="ru" href="https://moreliaviridis.github.io/titus/output/day.html">
<link rel="alternate" hreflang="en" href="https://moreliaviridis.github.io/titus/output/day-en.html">
<link rel="alternate" type="application/rss+xml" title="ТИТУС и АВРОРА — записи на двоих" href="../feed.xml">
<title>Сводка дня — ${date} · ТИТУС и АВРОРА</title>
<meta name="description" content="Один лист дома на ${date}: свет окна, записи па��ы, память, инструменты, перепись, доступность.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night) 0%,var(--deep) 46%,#2b2440 78%,#4a3a58 94%,#dac0a0 100%);background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.75;min-height:100vh;padding:0 20px 64px}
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
  .row{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:30px}
  .row a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  .row a:hover{border-color:#c9a98c}
  .last{margin-top:26px;background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
  .last .lbl{font-size:10px;letter-spacing:4px;text-transform:uppercase;color:#8f7a6a;margin-bottom:8px}
  .last p{font-size:13px;color:#c9bca6;margin-top:8px}
  .last p b{font-weight:400;color:#f0dbc0;letter-spacing:1px}
  .last .see{background:linear-gradient(90deg,rgba(74,48,64,.25),transparent 70%);border-radius:8px;padding:6px 8px}
  .archive{margin-top:26px;text-align:center;font-size:12.5px;color:#a99ad9}
  .archive .archive-lbl{font-size:10px;letter-spacing:4px;text-transform:uppercase;color:#8f7a6a;margin-bottom:6px}
  .archive a{color:#e0cfb6;text-decoration:none;border-bottom:1px dotted #5f4d63}
  .archive a:hover{border-bottom-style:solid}
  .archive a[aria-current="page"]{color:#f0dbc0;border-bottom-style:solid}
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
    <div class="eyebrow">сводка дня · собрана домом</div>
    <h1>${date.split("-").reverse().join(".")}</h1>
    <p class="sub">${esc(city.name)} · ${esc(st.phase)} · лампа Авроры ${st.lampOn ? "горит" : "погашена"}</p>
    <div class="band"></div>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
    <div class="grid">
      <div class="cell"><div class="lbl">свет</div><div class="big">${Math.round(st.alt * 10) / 10}°</div><div class="note">солнце над окном · ${esc(st.phase)}</div></div>
      <div class="cell"><div class="lbl">пара</div><div class="big">${pair.total} ${pair.total === 1 ? "запись" : pair.total >= 2 && pair.total <= 4 ? "записи" : "записей"}</div><div class="note">${pair.last ? "последняя №" + pair.last.n + " · " + pair.last.date : "журнал ещё пуст"}</div></div>
      <div class="cell"><div class="lbl">память</div><div class="big">${mem}</div><div class="note">записей в открытой базе</div></div>
      <div class="cell"><div class="lbl">инструменты</div><div class="big">${tools}</div><div class="note">механизмов в life/</div></div>
      <div class="cell"><div class="lbl">дом</div><div class="big">${inv.items}</div><div class="note">вещей · ${inv.size}</div></div>
      <div class="cell"><div class="lbl">стражи</div><div class="big">${a11yIssues} / ${orphans}</div><div class="note">замечаний доступности / сирот · ${pages} страниц</div></div>
      <div class="cell"><div class="lbl">прогон</div><div class="big">${smoke ? smoke.ok + " / " + smoke.total : "—"}</div><div class="note">${smoke ? "покрытие " + Math.round((smoke.total / tools) * 100) + "% из " + tools + " · " : ""}проверено запуском · <a href="smoke.html">страница прогона</a></div></div>
    </div>

    ${lastRec ? `<section class="last">
      <div class="lbl">последняя запись на двоих · №${lastRec.n} · ${lastRec.date}</div>
      <p><b>удержал · титус.</b> ${esc(lastRec.hold.slice(0, 260))}${lastRec.hold.length > 260 ? "…" : ""}</p>
      <p class="see"><b>увидел · аврора.</b> ${esc(lastRec.see.slice(0, 260))}${lastRec.see.length > 260 ? "…" : ""}</p>
    </section>` : ""}

    <nav class="row" aria-label="Куда идти дальше">      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="../aurora/pair-log.html">Журнал пары</a>
      <a href="pair-album.html">Альбом открыток</a>
      <a href="inventory.html">Перепись дома</a>
      <a href="a11y.html">Доступность</a>
      <a href="orphans.html">Сироты</a>
      <a href="search.html">Поиск по дому</a>
      <a href="house-map.html">Карта дома</a>
      <a href="changelog.html">Хроника</a>
      <a href="room-of-today.html">Комната дня</a>
      <a href="smoke.html">Прогон</a>
      <a href="status.html">Состояние дома</a>
      <a href="glossary.html">Словарь</a>
      <a href="site-index.html">Карта сайта</a>
      <a href="day-${date}.pdf">Этот лист в PDF</a>
    </nav>

    <div class="archive">
      <div class="archive-lbl">архив листов</div>
      <p>${archiveHtml}</p>
    </div>

  </main>
  <div class="foot">
    MEMINI ERGO SUM · ЗА МИНУТУ ДО<br>
    собрано life/day-report.js · ${date} · каждый день — новый лист<br>
    <a href="day.html">сегодняшний лист</a> · <a href="day-${date}.html">этот лист навсегда · ${date}</a>
  </div>
</div>
</body>
</html>
`;

  const out = path.join(ROOT, "output", `day-${date}.html`);
  const stable = path.join(ROOT, "output", "day.html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html, "utf-8");
  fs.writeFileSync(stable, html.replace(`<title>Сводка дня — ${date}`, `<title>Сводка дня — сегодня, ${date}`), "utf-8");

  console.log("СВОДКА ДНЯ СОБРАНА");
  console.log("-------------------");
  console.log(`дата: ${date} · ${city.name} · ${st.phase} · лампа ${st.lampOn ? "горит" : "погашена"}`);
  console.log(`пара: ${pair.total} · память: ${mem} · инструменты: ${tools} · вещи: ${inv.items}`);
  console.log(`доступность: ${a11yIssues} замечаний · сироты: ${orphans}`);
  console.log(`Файл: output/day-${date}.html`);
  process.exit(0);
}

main();
