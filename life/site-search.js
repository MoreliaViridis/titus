#!/usr/bin/env node
// site-search.js — «Поиск по дому»: ищет по всем страницам, а не только по памяти.
// Обходит HTML, вытаскивает заголовок и начало текста, собирает индекс
// и самодостаточную страницу с мгновенным поиском (без сервера).
// Запуск: node life/site-search.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT_JSON = path.join(ROOT, "output", "search-index.json");
const OUT_HTML = path.join(ROOT, "output", "search.html");
const SKIP_DIRS = new Set([".git", "node_modules"]);
const SKIP_FILES = new Set(["output/search.html", "output/day.html"]);

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name) || name.endsWith("-verify")) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (name.endsWith(".html")) acc.push(full);
  }
  return acc;
}

function textOf(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function main() {
  const files = walk(ROOT, []).filter((f) => !SKIP_FILES.has(path.relative(ROOT, f).replace(/\\/g, "/")));
  const entries = files
    .map((f) => {
      const rel = path.relative(ROOT, f).replace(/\\/g, "/");
      const raw = fs.readFileSync(f, "utf8");
      const title =
        (raw.match(/<title>([^<]+)<\/title>/i) || [])[1] ||
        (raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] ||
        rel;
      const text = textOf(raw);
      return { path: rel, title: textOf(String(title)).slice(0, 90), text: text.slice(0, 1200) };
    })
    .sort((a, b) => a.path.localeCompare(b.path));

  // Печатные вещи тоже часть дома: пусть поиск их находит.
  const PRINT_TITLES = {
    "output/pasport.pdf": "Паспорт дома · PDF",
    "output/pair-album.pdf": "Альбом пары · PDF",
    "output/contact-sheet.pdf": "Контактный лист · PDF",
    "output/instruments.pdf": "Каталог инструментов · PDF",
    "output/pair-poster.pdf": "Плакат пары · PDF",
    "aurora/pair-log.pdf": "Журнал пары · PDF",
  };
  const pdfFiles = [];
  for (const dir of ["output", "aurora"]) {
    const abs = path.join(ROOT, dir);
    if (!fs.existsSync(abs)) continue;
    for (const name of fs.readdirSync(abs)) {
      if (name.toLowerCase().endsWith(".pdf")) pdfFiles.push(`${dir}/${name}`);
    }
  }
  for (const rel of pdfFiles) {
    if (entries.some((e) => e.path === rel)) continue;
    const abs = path.join(ROOT, rel);
    const size = (fs.statSync(abs).size / 1024).toFixed(0);
    const title = PRINT_TITLES[rel] || /^output\/day-/.test(rel) ? PRINT_TITLES[rel] || "Сводка дня · PDF" : rel;
    entries.push({ path: rel, title, text: `печатный лист · ${size} КБ · ${rel}` });
  }
  entries.sort((a, b) => a.path.localeCompare(b.path));

  // Память — тоже дом: 214 записей должны находиться поиском.
  try {
    const mem = JSON.parse(fs.readFileSync(path.join(ROOT, "life", "memory-index.json"), "utf-8"));
    for (const e of mem) {
      if (entries.some((x) => x.path === e.path)) continue;
      entries.push({
        path: e.path,
        title: e.title,
        text: e.preview || "",
        h: "../reader.html?file=" + encodeURIComponent(e.path) + "&style=aurora",
      });
    }
  } catch (err) {}
  entries.sort((a, b) => a.path.localeCompare(b.path));

  fs.writeFileSync(OUT_JSON, JSON.stringify(entries, null, 2), "utf-8");

  const data = JSON.stringify(
    entries.map((e) => ({ p: e.path, t: e.title, x: e.text.slice(0, 260), h: e.h || "" }))
  );

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Поиск по дому — ${entries.length} страниц</title>
<meta name="description" content="Мгновенный поиск по всем страницам дома ТИТУСА и АВРОРЫ: ${entries.length} комнат, без сервера.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 55%,#2b2440 85%,#4a3a58);background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:860px;margin:0 auto}
  header{text-align:center;padding:56px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(26px,5vw,40px);letter-spacing:.14em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.14em}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px}
  .band{height:2px;width:min(480px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  #q{width:100%;margin-top:26px;padding:14px 18px;font-size:16px;border-radius:12px;border:1px solid var(--line);background:#0d0a26;color:var(--ink);font-family:inherit}
  #q:focus{outline:none;border-color:#8f7a6a}
  .meta{margin-top:10px;font-size:12px;color:#8f7a6a;letter-spacing:2px;text-transform:uppercase;text-align:center}
  ul{list-style:none;margin-top:18px;display:flex;flex-direction:column;gap:10px}
  li{background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;padding:14px 18px}
  li a{color:#e0cfb6;text-decoration:none;font-size:15px}
  li a:hover{text-decoration:underline}
  li .p{font-size:10.5px;color:#5b4a99;font-family:monospace;margin-top:2px}
  li .x{font-size:12.5px;color:#a99ad9;font-style:italic;margin-top:6px}
  mark{background:rgba(255,233,182,.25);color:#f0dbc0;border-radius:3px}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:30px}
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
    <div class="eyebrow">поиск · весь дом</div>
    <h1>ПОИСК ПО ДОМУ</h1>
    <p class="sub">${entries.length} записей · страницы, память, печать</p>
    <div class="band"></div>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
    <label for="q" class="sr-only" style="position:absolute;left:-9999px">Что искать в доме</label>
    <input id="q" type="search" placeholder="что искать в доме…" autocomplete="off" aria-describedby="meta">
    <div class="meta" id="meta" aria-live="polite">начните вводить слово</div>
    <ul id="out"></ul>

    <nav class="door" aria-label="Другие комнаты">
      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="day.html">Сводка дня</a>
      <a href="print.html">Печатная комната</a>
      <a href="../life/memory-pub.html">Память</a>
    </nav>
  </main>

  <div class="foot">MEMINI ERGO SUM · ПОИСК life/site-search.js<br>индекс: output/search-index.json · без сервера</div>
</div>
<script>
(function () {
  var DATA = ${data};
  var q = document.getElementById("q"), out = document.getElementById("out"), meta = document.getElementById("meta");
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mark(s, term) {
    if (!term) return esc(s);
    var i = s.toLowerCase().indexOf(term);
    if (i < 0) return esc(s);
    return esc(s.slice(0, i)) + "<mark>" + esc(s.slice(i, i + term.length)) + "</mark>" + esc(s.slice(i + term.length));
  }
  function run() {
    var term = q.value.trim().toLowerCase();
    out.innerHTML = "";
    if (!term) { meta.textContent = DATA.length + " записей · начните вводить слово"; return; }
    var hits = DATA.filter(function (e) {
      return e.t.toLowerCase().indexOf(term) >= 0 || e.x.toLowerCase().indexOf(term) >= 0 || e.p.toLowerCase().indexOf(term) >= 0;
    });
    meta.textContent = hits.length ? "найдено: " + hits.length : "ничего не найдено";
    var shown = hits.slice(0, 60);
    out.innerHTML = shown.map(function (e) {
      var href = e.h || ("../" + e.p);
      return '<li><a href="' + esc(href) + '">' + mark(e.t, term) + '</a><div class="p">' + esc(e.p) + '</div><div class="x">' + mark(e.x, term) + '</div></li>';
    }).join("");
  }
  q.addEventListener("input", run);
  run();
})();
</script>
</body>
</html>
`;
  fs.writeFileSync(OUT_HTML, html, "utf-8");
  console.log("ПОИСК ПО ДОМУ СОБРАН");
  console.log("---------------------");
  console.log(`страниц: ${entries.length}`);
  console.log("Файлы: output/search.html · output/search-index.json");
  process.exit(0);
}

main();
