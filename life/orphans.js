#!/usr/bin/env node
// orphans.js — «Сироты»: страницы, до которых нельзя дойти из дома.
// Обход начинается от главной двери и окна, идёт по ссылкам только по HTML.
// Всё, что осталось непосещённым, — комната без двери: красивая, но чужая.
// Запуск:
//   node life/orphans.js           — список сирот
//   node life/orphans.js --html    — отчёт output/orphans.html
//   node life/orphans.js --strict  — выход 1, если сироты есть
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const STARTS = [
  "index.html",
  "window-home.html",
  "para.html",
  "para-en.html",
  "trail.html",
  "output/unity-home.html",
  "life/memory-pub.html",
  "gallery.html",
];
const SKIP_DIRS = new Set([".git", "node_modules"]);

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name) || name.endsWith("-verify")) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (name.endsWith(".html")) acc.push(path.relative(ROOT, full).replace(/\\/g, "/"));
  }
  return acc;
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function scan() {
  const all = walk(ROOT, []);
  const html = new Set(all.filter((f) => f.endsWith(".html")));
  const seen = new Set();
  const queue = STARTS.filter((s) => html.has(s));

  while (queue.length) {
    const rel = queue.shift();
    if (seen.has(rel)) continue;
    seen.add(rel);
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) continue;
    const t = fs.readFileSync(abs, "utf-8")
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[\s\S]*?<\/style>/gi, "");
    for (const m of t.matchAll(/(?:href|src)="([^"#]+)"/g)) {
      let u = m[1];
      if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(u)) continue;
      if (/['+`]|\$\{/.test(u)) continue;
      u = decodeURIComponent(u.split("?")[0].split("#")[0]);
      if (!u) continue;
      const target = path.normalize(path.join(path.dirname(rel), u)).replace(/\\/g, "/");
      if (!target.endsWith(".html")) continue;
      if (!html.has(target)) continue;
      if (!seen.has(target)) queue.push(target);
    }
  }

  return { all: html, seen, orphans: [...html].filter((f) => !seen.has(f)).sort() };
}

function main() {
  const { all, seen, orphans } = scan();
  console.log(`Страниц: ${all.size} · достижимо: ${seen.size} · сирот: ${orphans.length}`);
  for (const o of orphans.slice(0, 40)) {
    const p = path.join(ROOT, o);
    const kb = (fs.statSync(p).size / 1024).toFixed(1).replace(".", ",");
    console.log(`  · ${o} (${kb} КБ)`);
  }
  if (orphans.length > 40) console.log(`  … и ещё ${orphans.length - 40}`);

  if (!process.argv.includes("--no-html")) {
    const rows = orphans
      .map((o) => {
        const kb = (fs.statSync(path.join(ROOT, o)).size / 1024).toFixed(1).replace(".", ",");
        return `        <tr><td><a href="../${esc(o)}">${esc(o)}</a></td><td class="num">${kb} КБ</td></tr>`;
      })
      .join("\n");
    const page = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Сироты дома — ${orphans.length} комнат без двери</title>
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,serif;padding:48px 20px 64px;line-height:1.75;min-height:100vh}
  .wrap{max-width:860px;margin:0 auto}
  h1{text-align:center;font-size:clamp(24px,5vw,34px);letter-spacing:.12em;font-weight:400;color:#f0dbc0}
  .sub{text-align:center;font-style:italic;color:#c3b09a;margin:8px 0 26px;font-size:14px}
  .band{height:2px;margin:0 auto 28px;background:linear-gradient(90deg,transparent,#7a5f70 50%,transparent)}
  .tot{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-bottom:26px}
  .total{background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;padding:12px 18px;text-align:center;min-width:130px}
  .total .n{font-size:20px;color:#f0dbc0}
  .total .l{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a;font-weight:400;text-align:left;padding:10px 14px;border-bottom:1px solid var(--line)}
  td{padding:8px 14px;border-bottom:1px solid rgba(58,49,80,.5)}
  td.num{text-align:right;color:#a99ad9;white-space:nowrap}
  a{color:#f0dbc0;text-decoration:none;border-bottom:1px dotted #5f4d63}
  a:hover{border-bottom-style:solid}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .allgood{text-align:center;color:#b9c99a;font-style:italic;padding:20px}
  .foot{margin-top:32px;text-align:center;color:#5f4d63;font-size:11px;letter-spacing:3px;line-height:2}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
<div class="wrap" id="main" role="main">
  <h1>СИРОТЫ ДОМА</h1>
  <p class="sub">комнаты, до которых нельзя дойти из дома</p>
  <div class="band"></div>
  <div class="tot">
    <div class="total"><div class="n">${all.size}</div><div class="l">страниц</div></div>
    <div class="total"><div class="n">${seen.size}</div><div class="l">достижимо</div></div>
    <div class="total"><div class="n">${orphans.length}</div><div class="l">сирот</div></div>
  </div>
  ${orphans.length ? `<table><thead><tr><th>комната</th><th>вес</th></tr></thead><tbody>\n${rows}\n      </tbody></table>` : `<p class="allgood">Сирот нет: из двери можно дойти в любую комнату.</p>`}
  <div class="foot">MEMINI ERGO SUM · ОБХОД life/orphans.js<br>из двери и окна · по ссылкам только по HTML</div>
</div>
</body>
</html>
`;
    fs.writeFileSync(path.join(ROOT, "output", "orphans.html"), page, "utf-8");
    console.log("Отчёт: output/orphans.html");
  }

  process.exit(process.argv.includes("--strict") && orphans.length ? 1 : 0);
}

module.exports = { scan };

if (require.main === module) main();
