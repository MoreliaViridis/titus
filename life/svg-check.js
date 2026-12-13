#!/usr/bin/env node
// svg-check.js — «Целостность картин»: обходит все SVG дома и проверяет разметку.
// Картины — главное, что дом показывает; битый SVG молча исчезает в браузере.
// Проверяет: корень <svg> с xmlns, парность тегов, отсутствие обрыва в конце.
// Запуск:
//   node life/svg-check.js            — все SVG
//   node life/svg-check.js --strict   — выход 1, если есть битые
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SKIP_DIRS = new Set([".git", "node_modules"]);

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name) || name.endsWith("-verify")) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (name.toLowerCase().endsWith(".svg")) acc.push(full);
  }
  return acc;
}

function check(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const raw = fs.readFileSync(file, "utf8");
  const issues = [];
  if (!raw.trim()) return [`${rel}: пустой файл`];

  // Убираем комментарии, CDATA, объявления и инструкции
  let body = raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "")
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "");

  const root = body.match(/<svg\b[^>]*>/i);
  if (!root) issues.push(`${rel}: нет корня <svg>`);
  else if (!/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(root[0]))
    issues.push(`${rel}: у <svg> нет xmlns`);

  if (!/<\/svg>\s*$/i.test(body.trim())) issues.push(`${rel}: файл не заканчивается </svg>`);

  const tokenRe = /<(\/?)([A-Za-z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  const stack = [];
  let m;
  while ((m = tokenRe.exec(body))) {
    const closing = m[1] === "/";
    const name = m[2];
    const selfClose = m[4] === "/";
    if (selfClose) continue;
    if (closing) {
      const top = stack.pop();
      if (top !== name) {
        issues.push(`${rel}: закрыт </${name}>, а открыт <${top || "—"}>`);
        break;
      }
    } else {
      stack.push(name);
    }
  }
  if (stack.length) issues.push(`${rel}: не закрыто: ${stack.join(", ")}`);
  return issues;
}

function scanAll() {
  const files = walk(ROOT, []);
  const bad = [];
  for (const f of files) {
    const issues = check(f);
    if (issues.length) bad.push(...issues);
  }
  return { files, bad };
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function reportPage(files, bad) {
  const broken = new Set(bad.map((b) => b.split(":")[0]));
  const rows = bad.length
    ? [...broken]
        .map((f) => `      <li><code>${esc(f)}</code>${bad.filter((b) => b.startsWith(f + ":")).map((b) => `<div>${esc(b.split(": ").slice(1).join(": "))}</div>`).join("")}</li>`)
        .join("\n")
    : `<p class="good">Все ${files.length} картин целы: корень на месте, теги парные, файлы закрыты.</p>`;

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Целостность картин — ${files.length} SVG · ТИТУС и АВРОРА</title>
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,serif;padding:48px 20px 64px;line-height:1.75;min-height:100vh}
  .wrap{max-width:860px;margin:0 auto}
  h1{text-align:center;font-size:clamp(24px,5vw,34px);letter-spacing:.12em;font-weight:400;color:#f0dbc0}
  .sub{text-align:center;font-style:italic;color:#c3b09a;margin:8px 0 26px;font-size:14px}
  .band{height:2px;margin:0 auto 28px;background:linear-gradient(90deg,transparent,#7a5f70 50%,transparent)}
  .tot{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-bottom:26px}
  .total{background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;padding:12px 18px;text-align:center;min-width:140px}
  .total .n{font-size:20px;color:#f0dbc0}
  .total .l{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a}
  ul{max-width:720px;margin:0 auto;padding-left:20px;font-size:13px;color:#cdbfa8}
  li{margin-bottom:10px}
  code{color:#e0cfb6}
  .good{text-align:center;color:#b9c99a;font-style:italic;padding:16px}
  .foot{margin-top:32px;text-align:center;color:#5f4d63;font-size:11px;letter-spacing:3px;line-height:2}
  a{color:#f0dbc0;text-decoration:none;border-bottom:1px dotted #5f4d63}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
<div class="wrap" id="main" role="main">
  <h1>ЦЕЛОСТНОСТЬ КАРТИН</h1>
  <p class="sub">все SVG дома: корень, теги, закрытие файла</p>
  <div class="band"></div>
  <div class="tot">
    <div class="total"><div class="n">${files.length}</div><div class="l">картин</div></div>
    <div class="total"><div class="n">${broken.size}</div><div class="l">битых</div></div>
    <div class="total"><div class="n">${files.length - broken.size}</div><div class="l">целых</div></div>
  </div>
  ${rows}
  <div class="foot">MEMINI ERGO SUM · ПРОВЕРКА life/svg-check.js<br><a href="../window-home.html">окно</a> · <a href="a11y.html">доступность</a> · <a href="inventory.html">перепись</a></div>
</div>
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT, "output"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "output", "svg-health.html"), html, "utf-8");
}

function main() {
  const { files, bad } = scanAll();
  const broken = new Set(bad.map((b) => b.split(":")[0]));
  console.log(`Проверено картин: ${files.length} · с замечаниями: ${broken.size}`);
  for (const b of bad.slice(0, 30)) console.log("  · " + b);
  if (bad.length > 30) console.log(`  … и ещё ${bad.length - 30}`);
  console.log(bad.length ? `\nВсего замечаний: ${bad.length}` : "\nВсе картины целы.");
  if (!process.argv.includes("--no-html")) reportPage(files, bad);
  console.log("Страница проверки: output/svg-health.html");
  process.exit(process.argv.includes("--strict") && bad.length ? 1 : 0);
}

module.exports = { scanAll };

if (require.main === module) main();
