#!/usr/bin/env node
// site-index.js — «Карта сайта для людей»: все адреса дома списком, по разделам.
// Берёт sitemap.xml и подписывает каждый адрес его настоящим заголовком.
// Запуск: node life/site-index.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "output", "site-index.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function plural(n, one, few, many) {
  const a = n % 100, b = n % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

function localPath(url) {
  const m = url.match(/^https:\/\/moreliaviridis\.github\.io\/titus\/?(.*)$/);
  return m ? m[1] : null;
}

function title(p) {
  const file = p === "" ? "index.html" : p;
  const full = path.join(ROOT, file);
  try {
    const t = fs.readFileSync(full, "utf-8");
    const m = t.match(/<title>([^<]*)<\/title>/);
    return m ? m[1].trim() : file;
  } catch (e) {
    return file;
  }
}

function group(p) {
  if (p === "") return "вход";
  if (p.startsWith("lang/")) return "двери языков";
  if (p.endsWith(".pdf")) return "печать";
  if (p.startsWith("output/") && p.endsWith(".html")) return "комнаты";
  if (p.startsWith("life/") || p.startsWith("aurora/")) return "глубокие комнаты";
  if (p.endsWith(".html")) return "вход и дом";
  return "служебное";
}

function main() {
  const xml = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf-8");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  const sections = new Map();
  for (const u of urls) {
    const p = localPath(u);
    if (p === null) continue;
    const g = group(p);
    if (!sections.has(g)) sections.set(g, []);
    sections.get(g).push({ path: p, title: title(p) });
  }

  const order = ["вход", "вход и дом", "двери языков", "комнаты", "глубокие комнаты", "печать", "служебное"];
  const blocks = order
    .filter((g) => sections.has(g))
    .map((g) => {
      const items = sections.get(g).sort((a, b) => a.path.localeCompare(b.path));
      const rows = items
        .map(
          (x) => `      <li><a href="../${esc(x.path)}"><span class="t">${esc(x.title)}</span> <span class="p">/${esc(x.path)}</span></a></li>`
        )
        .join("\n");
      return `    <section>
      <h2>${esc(g)} <span class="n">${items.length}</span></h2>
      <ul>
${rows}
      </ul>
    </section>`;
    })
    .join("\n");

  const total = urls.length;

  // Масштаб дома: чтобы карта была не только списком, но и мерой
  const tools = fs.readdirSync(path.join(ROOT, "life")).filter((f) => /^[a-z0-9-]+\.js$/.test(f)).length;
  let prints = 0;
  try {
    prints = (fs.readFileSync(path.join(ROOT, "output", "print.html"), "utf-8").match(/class="print"/g) || []).length;
  } catch (e) {}
  let records = 0;
  try {
    records = [...fs.readFileSync(path.join(ROOT, "aurora", "pair-log.md"), "utf-8").matchAll(/^## \d+ · /gm)].length;
  } catch (e) {}

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Карта сайта — ${total} адресов · ТИТУС и АВРОРА</title>
<meta name="description" content="Все адреса дома списком по разделам: вход, двери, комнаты, печать, служебное.">
<style>
  .skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:820px;margin:0 auto}
  header{text-align:center;padding:52px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  section{margin:30px 0}
  h2{font-size:13px;letter-spacing:4px;text-transform:uppercase;color:#8f7a6a;font-weight:normal;border-bottom:1px solid #1c1838;padding-bottom:6px;margin-bottom:10px}
  h2 .n{color:#5f4d63}
  ul{list-style:none}
  li{margin:0 0 6px}
  li a{display:flex;gap:14px;align-items:baseline;padding:7px 12px;border-radius:10px;text-decoration:none;color:inherit}
  li a:hover{background:rgba(13,10,38,.7)}
  .t{font-size:14px;color:#e8d8c0}
  .p{margin-left:auto;font-family:monospace;font-size:11px;color:#6a5570}
  .count{margin-top:12px;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a}
  .foot{text-align:center;margin-top:36px;color:#6a5570;font-size:12px;letter-spacing:3px;line-height:2}
  #q{width:100%;margin:18px 0 6px;padding:12px 16px;font-size:15px;border-radius:12px;border:1px solid var(--line);background:#0d0a26;color:var(--ink);font-family:inherit}
  #q:focus{outline:none;border-color:#8f7a6a}
  .hint{min-height:18px;font-size:11.5px;color:#8f7a6a;letter-spacing:2px;text-transform:uppercase;text-align:center;margin-bottom:6px}
  .foot a{color:#b8a48c;text-decoration:none}
  .foot a:focus-visible,li a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
<main class="wrap" id="main" role="main">
  <header>
    <div class="eyebrow">карта сайта</div>
    <h1>ВСЕ АДРЕСА ДОМА</h1>
    <div class="band"></div>
    <p class="count">${total} ${plural(total, "адрес", "адреса", "адресов")} · ${tools} ${plural(tools, "инструмент", "инструмента", "инструментов")} · ${prints} ${plural(prints, "печатная вещь", "печатные вещи", "печатных вещей")} · ${records} ${plural(records, "запись", "записи", "записей")} на двоих</p>
    <p class="count"><a href="../feed.xml">лента записей — RSS</a></p>
  </header>
  <input id="q" type="search" placeholder="найти адрес или заголовок…" aria-label="Поиск по карте сайта" autocomplete="off">
  <div id="hint" class="hint" aria-live="polite"></div>
${blocks}
  <div class="foot">
    MEMINI ERGO SUM · КАРТА САЙТА<br>
    собрано life/site-index.js из sitemap.xml · ${total} адресов<br>
    <a href="status.html">состояние дома</a> ·
    <a href="deploy.html">самопроверка</a> ·
    <a href="../index.html">дверь</a>
  </div>
</main>
<script>
(function () {
  var q = document.getElementById("q"), hint = document.getElementById("hint");
  var sections = Array.prototype.slice.call(document.querySelectorAll("section"));
  var links = Array.prototype.slice.call(document.querySelectorAll("section li"));
  function apply() {
    var term = (q.value || "").trim().toLowerCase();
    var shown = 0;
    links.forEach(function (li) {
      var ok = !term || li.textContent.toLowerCase().indexOf(term) !== -1;
      li.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    sections.forEach(function (s) {
      var visible = Array.prototype.some.call(s.querySelectorAll("li"), function (li) {
        return li.style.display !== "none";
      });
      s.style.display = visible ? "" : "none";
    });
    hint.textContent = term ? "найдено: " + shown + " из " + links.length : "адресов: " + links.length;
  }
  if (q) { q.addEventListener("input", apply); apply(); }
})();
</script>
</body>
</html>`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("КАРТА САЙТА СОБРАНА");
  console.log("-------------------");
  console.log(`разделов: ${order.filter((g) => sections.has(g)).length} · адресов: ${total}`);
  console.log("Файл: output/site-index.html");
}

main();
