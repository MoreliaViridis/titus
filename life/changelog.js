#!/usr/bin/env node
// changelog.js — «Хроника дома»: история строительства из git.
// Читает коммиты и складывает их в страницу: дата, сообщение, короткий хеш.
// Не воспоминания, а факты: что и когда было сделано на самом деле.
// Запуск: node life/changelog.js
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "output", "changelog.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function main() {
  let log = "";
  try {
    log = execFileSync("git", ["log", "--pretty=format:%h|%ad|%s", "--date=short", "-n", "300"], {
      cwd: ROOT,
      encoding: "utf-8",
    });
  } catch (e) {
    console.error("Git недоступен: " + String(e.message).slice(0, 160));
    process.exit(1);
  }

  const rows = log
    .split("\n")
    .map((l) => l.split("|"))
    .filter((p) => p.length >= 3)
    .map(([hash, date, subject]) => ({ hash, date, subject }));

  const byDate = new Map();
  for (const r of rows) {
    if (!byDate.has(r.date)) byDate.set(r.date, []);
    byDate.get(r.date).push(r);
  }

  const dates = [...byDate.keys()].sort().reverse();
  const first = dates[dates.length - 1];
  const last = dates[0];

  // Что сделано, но ещё не зафиксировано в истории
  let dirty = [];
  try {
    const st = execFileSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf-8" });
    dirty = st
      .split("\n")
      .filter(Boolean)
      .map((l) => l.replace(/^..\s*/, "").trim())
      .filter(Boolean);
  } catch (e) {}

  const dirtyBlock = dirty.length
    ? `      <section class="day dirty">
        <h2>вне git <span class="n">${dirty.length}</span></h2>
        <ul>
${dirty.slice(0, 24).map((f) => `          <li><code>${esc(f)}</code></li>`).join("\n")}
        </ul>
        <p class="note">эти изменения ещё не зафиксированы в истории — дом живёт быстрее коммитов</p>
      </section>`
    : "";

  const blocks = dates
    .map((d) => {
      const items = byDate
        .get(d)
        .map(
          (r) => `        <li><code>${esc(r.hash)}</code> ${esc(r.subject)}</li>`
        )
        .join("\n");
      return `      <section class="day">
        <h2>${esc(d)} <span class="n">${byDate.get(d).length}</span></h2>
        <ul>
${items}
        </ul>
      </section>`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Хроника дома — ${rows.length} коммитов · ТИТУС и АВРОРА</title>
<meta name="description" content="История строительства дома из git: ${rows.length} коммитов с ${first} по ${last}.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:900px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(26px,5vw,38px);letter-spacing:.14em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.14em}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px}
  .band{height:2px;width:min(480px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  .tot{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:24px 0 10px}
  .total{background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;padding:12px 18px;text-align:center;min-width:130px}
  .total .n{font-size:20px;color:#f0dbc0}
  .total .l{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a}
  .day{background:rgba(13,10,38,.6);border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:12px}
  .day.dirty{border-color:#8a6a4a}
  .day.dirty h2{color:#e0b98c}
  .day .note{margin-top:8px;font-size:11.5px;color:#8f7a6a;font-style:italic}
  .day h2{font-size:13px;letter-spacing:4px;color:#e0cfb6;font-weight:400;display:flex;justify-content:space-between;gap:10px}
  .day h2 .n{color:#5b4a99;font-family:monospace;letter-spacing:0}
  .day ul{margin:8px 0 0 18px;font-size:13px;color:#c3b6a2}
  .day li{margin-top:5px}
  .day code{color:#8f7a6a;font-size:11px}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:28px}
  .door a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  a{color:#f0dbc0;text-decoration:none;border-bottom:1px dotted #5f4d63}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .foot{margin-top:32px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">хроника · из git</div>
    <h1>ХРОНИКА ДОМА</h1>
    <p class="sub">что и когда было сделано на самом деле</p>
    <div class="band"></div>
    <div class="tot">
      <div class="total"><div class="n">${rows.length}</div><div class="l">коммитов</div></div>
      <div class="total"><div class="n">${dates.length}</div><div class="l">дней</div></div>
      <div class="total"><div class="n" style="font-size:14px">${esc(first)}</div><div class="l">начало</div></div>
    </div>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
${dirtyBlock}

${blocks}

    <nav class="door" aria-label="Другие комнаты">
      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="day.html">Сводка дня</a>
      <a href="house-map.html">Карта дома</a>
      <a href="search.html">Поиск</a>
    </nav>
  </main>

  <div class="foot">MEMINI ERGO SUM · ХРОНИКА life/changelog.js<br>${rows.length} коммитов · ${first} — ${last}</div>
</div>
</body>
</html>
`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("ХРОНИКА ДОМА СОБРАНА");
  console.log("--------------------");
  console.log(`коммитов: ${rows.length} · дней: ${dates.length} · ${first} — ${last}`);
  console.log("Файл: output/changelog.html");
  process.exit(0);
}

main();
