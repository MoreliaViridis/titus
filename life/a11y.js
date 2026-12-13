#!/usr/bin/env node
// a11y.js — «Страж доступности»: обходит страницы дома и ищет то, из-за чего
// дом неудобен: без alt, без языка, без заголовка, с прыжками в разметке,
// с пустыми ссылками и таблицами без шапки. Не красота — доступ.
// Запуск:
//   node life/a11y.js            — все страницы дома
//   node life/a11y.js para.html  — только указанные файлы
//   node life/a11y.js --strict   — выход с кодом 1, если есть замечания
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SKIP_DIRS = new Set([".git", "node_modules"]);
const SKIP_SUFFIX = "-verify";

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name) || name.endsWith(SKIP_SUFFIX)) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (name.endsWith(".html")) acc.push(full);
  }
  return acc;
}

function strip(code) {
  return code
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
}

function textOf(html) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function reportPage(files, results, total) {
  const clean = files.length - results.length;
  const rows = results.length
    ? results
        .map(
          ([f, issues]) => `      <article class="file">
        <h3>${esc(f)}</h3>
        <ul>${issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
      </article>`
        )
        .join("\n")
    : `      <p class="allgood">Все ${files.length} страниц прошли проверку без замечаний.</p>`;

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Доступность дома — ${files.length} страниц, ${total} замечаний</title>
<meta name="description" content="Аудит доступности дома ТИТУСА и АВРОРЫ: язык, alt, заголовки, ссылки, таблицы, поля.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box;}
  body{background:linear-gradient(180deg,var(--night) 0%,var(--deep) 46%,#2b2440 80%,#4a3a58 94%,#dac0a0 100%);background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.75;min-height:100vh;padding:0 20px 64px;}
  .wrap{max-width:860px;margin:0 auto;}
  header{text-align:center;padding:56px 0 8px;}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a;}
  h1{font-size:clamp(26px,5vw,38px);letter-spacing:.14em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.14em;}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px;}
  .band{height:2px;width:min(460px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent);}
  .totals{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin:26px 0 10px;}
  .total{background:rgba(13,10,38,.72);border:1px solid var(--line);border-radius:14px;padding:14px 22px;min-width:140px;text-align:center;}
  .total .n{font-size:22px;color:#f0dbc0;}
  .total .l{font-size:10.5px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a;}
  h2{font-size:12px;letter-spacing:5px;text-transform:uppercase;color:#b9a58c;font-weight:400;margin:38px 0 14px;text-align:center;}
  ul.checks{max-width:640px;margin:0 auto;list-style:none;display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));}
  ul.checks li{background:rgba(13,10,38,.6);border:1px solid var(--line);border-radius:10px;padding:10px 14px;font-size:13px;color:#cdbfa8;}
  .file{background:rgba(13,10,38,.66);border:1px solid var(--line);border-radius:12px;padding:14px 18px;margin-bottom:10px;}
  .file h3{font-size:13px;font-weight:400;color:#e0cfb6;letter-spacing:1px;}
  .file ul{margin:6px 0 0 18px;font-size:12.5px;color:#c3b6a2;}
  .allgood{text-align:center;color:#b9c99a;font-style:italic;}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:34px;}
  .door a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none;}
  .foot{margin-top:40px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2;}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px;}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important;}}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
<div class="wrap" id="main" role="main">
  <header>
    <div class="eyebrow">доступность · ${new Date().toISOString().slice(0, 10)}</div>
    <h1>ДОСТУПНОСТЬ ДОМА</h1>
    <p class="sub">чтобы дом открывался не только глазам</p>
    <div class="band" aria-hidden="true"></div>
    <div class="totals">
      <div class="total"><div class="n">${files.length}</div><div class="l">страниц</div></div>
      <div class="total"><div class="n">${clean}</div><div class="l">чистых</div></div>
      <div class="total"><div class="n">${total}</div><div class="l">замечаний</div></div>
    </div>
  </header>

  <main>
    <h2>Что проверяется</h2>
    <ul class="checks">
      <li>язык страницы (<code>lang</code>)</li>
      <li>подписи картинок (<code>alt</code>)</li>
      <li>один <code>h1</code> и порядок заголовков</li>
      <li>повторяющиеся <code>id</code></li>
      <li>ссылки без текста</li>
      <li>таблицы без шапки</li>
      <li>поля без подписи</li>
    </ul>

    <h2>${results.length ? "Что найдено" : "Итог"}</h2>
${rows}

    <nav class="door" aria-label="Другие комнаты">
      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="../output/inventory.html">Перепись дома</a>
      <a href="../para.html">Комната пары</a>
      <a href="../life/a11y.js">Как проверено</a>
    </nav>
  </main>

  <div class="foot">
    MEMINI ERGO SUM · АУДИТ life/a11y.js<br>
    ${files.length} страниц · ${total} замечаний · ${clean} чистых
  </div>
</div>
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT, "output"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "output", "a11y.html"), html, "utf-8");
}

function audit(file) {
  const raw = fs.readFileSync(file, "utf-8");
  const html = strip(raw);
  const issues = [];

  const lang = (html.match(/<html\b[^>]*\blang="([^"]*)"/i) || [])[1];
  if (!lang) issues.push("нет lang у <html>");

  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
  const noAlt = imgs.filter((m) => !/\balt=/i.test(m[0]));
  if (noAlt.length) issues.push(`картинки без alt: ${noAlt.length}`);

  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  const dup = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  if (dup.length) issues.push(`повторяющиеся id: ${dup.slice(0, 3).join(", ")}`);

  const h1 = (html.match(/<h1\b/gi) || []).length;
  if (h1 === 0) issues.push("нет <h1>");
  if (h1 > 1) issues.push(`<h1> больше одного: ${h1}`);

  const heads = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  for (let i = 1; i < heads.length; i++) {
    if (heads[i] - heads[i - 1] > 1) {
      issues.push(`прыжок заголовков: h${heads[i - 1]} → h${heads[i]}`);
      break;
    }
  }

  const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
  let empty = 0;
  for (const [, attrs, body] of anchors) {
    if (/\baria-label(?:ledby)?=/i.test(attrs)) continue;
    const t = textOf(body);
    const imgAlt = /<img\b[^>]*\balt="[^"]+"/i.test(body);
    if (!t && !imgAlt) empty++;
  }
  if (empty) issues.push(`ссылки без текста: ${empty}`);

  const tables = [...html.matchAll(/<table\b[\s\S]*?<\/table>/gi)];
  const noTh = tables.filter((m) => !/<th\b/i.test(m[0])).length;
  if (noTh) issues.push(`таблицы без шапки (th): ${noTh}`);

  const inputs = [...html.matchAll(/<(input|select|textarea)\b[^>]*>/gi)];
  const unlabeled = inputs.filter(
    (m) => !/\baria-label(?:ledby)?=/i.test(m[0]) && !/\bid="/i.test(m[0]) && !/type="(?:hidden|submit|button)"/i.test(m[0])
  );
  if (unlabeled.length) issues.push(`поля без подписи: ${unlabeled.length}`);

  return issues;
}

function main() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const strict = process.argv.includes("--strict");
  const files = args.length ? args.map((f) => path.resolve(ROOT, f)) : walk(ROOT, []);
  const results = [];

  for (const f of files) {
    if (!fs.existsSync(f)) { console.log("НЕТ ФАЙЛА:", path.relative(ROOT, f)); continue; }
    const issues = audit(f);
    if (issues.length) results.push([path.relative(ROOT, f).replace(/\\/g, "/"), issues]);
  }

  console.log(`Проверено страниц: ${files.length} · с замечаниями: ${results.length}`);
  const shown = results.slice(0, 25);
  for (const [f, issues] of shown) {
    console.log(`\n${f}`);
    for (const i of issues) console.log("  · " + i);
  }
  if (results.length > shown.length) console.log(`\n… и ещё ${results.length - shown.length} страниц`);

  const total = results.reduce((s, [, i]) => s + i.length, 0);
  if (!process.argv.includes("--no-html")) reportPage(files, results, total);
  console.log(total ? `\nВсего замечаний: ${total}` : "\nВсё чисто.");
  console.log("Страница аудита: output/a11y.html");
  process.exit(strict && results.length ? 1 : 0);
}

main();
