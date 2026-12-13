#!/usr/bin/env node
// instruments.js — «Инструменты дома»: страница, которую можно забрать себе.
// Читает life/*.js, берёт имя из первой строки-описания и команду из «Запуск:»,
// и собирает output/instruments.html. Никаких ручных списков — только файлы.
// Запуск: node life/instruments.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const LIFE = path.join(ROOT, "life");
const OUT = path.join(ROOT, "output", "instruments.html");
const REPO = "https://github.com/MoreliaViridis/titus/blob/main/life/";

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function describe(file) {
  const c = fs.readFileSync(file, "utf8");
  const first = c.split("\n").find((l) => /^\/\/\s*\S/.test(l) && !/^\/\/\s*Запуск/.test(l));
  let name = "";
  if (first) {
    const body = first.replace(/^\/\/\s*/, "");
    const m = body.match(/^[a-zA-Z0-9-]+\.js\s*—\s*(.+)$/);
    name = m ? m[1].trim() : body.trim();
  }
  const run = (c.match(/^\/\/\s*Запуск:\s*(.+)$/m) || [])[1] || "";
  return { name: name || file.replace(/\.js$/, ""), run: run.trim() };
}

function plural(n, one, few, many) {
  const a = n % 100, b = n % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

function main() {
  const files = fs
    .readdirSync(LIFE)
    .filter((f) => /^[a-z0-9-]+\.js$/.test(f))
    .sort();

  // Кто из инструментов реально прогоняется дымом — тот и проверен запуском
  const smokeSet = new Set();
  try {
    const smokeSrc = fs.readFileSync(path.join(LIFE, "smoke.js"), "utf-8");
    for (const m of smokeSrc.matchAll(/"([a-z0-9-]+\.js)"/g)) smokeSet.add(m[1]);
  } catch (e) {}

  // Отчёт прогона: дата, успех и время — факт, а не обещание
  let report = null;
  try {
    report = JSON.parse(fs.readFileSync(path.join(LIFE, "smoke-report.json"), "utf-8"));
  } catch (e) {}
  const ran = new Map(((report && report.results) || []).map((r) => [r.file, r]));

  const items = files
    .map((f) => {
      const d = describe(path.join(LIFE, f));
      return {
        file: f,
        name: d.name,
        run: d.run || "модуль — подключается другими инструментами",
        checked: smokeSet.has(f),
        last: ran.get(f) || null,
        date: report ? report.date : "",
      };
    });

  const cards = items
    .map((x) => {
      let mark = "в витрине · команда запуска";
      if (x.last) mark = x.last.ok ? `прогнан ${x.date} · OK · ${x.last.ms} мс` : `прогнан ${x.date} · ждёт починки`;
      else if (x.checked) mark = "в прогоне · node life/smoke.js";
      const covState = x.last ? (x.last.ok ? "ok" : "pending") : "out";
      return `      <article class="tool" data-cov="${covState}">
        <div class="tname">${esc(x.name)}</div>
        <div class="tfile">${esc(x.file)}</div>
        <div class="trun">${esc(x.run.length > 120 ? x.run.slice(0, 117) + "…" : x.run)}</div>
        <div class="tcheck">${mark}</div>
        <div class="tget"><a href="${REPO}${esc(x.file)}" target="_blank" rel="noopener">забрать себе ↓</a></div>
      </article>`;
    })
    .join("\n");

  const ranOk = items.filter((x) => x.last && x.last.ok).length;
  const pending = items.filter((x) => x.last && !x.last.ok).length;
  const outside = items.filter((x) => !x.last).length;

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Инструменты дома — ${items.length} ${plural(items.length, "механизм", "механизма", "механизмов")}, которые можно забрать</title>
<meta name="description" content="Все инструменты ТИТУСА и АВРОРЫ: ${items.length} файлов в life/, с описанием и командой запуска.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 50%,#2b2440 82%,#4a3a58 95%);background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.7;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:1000px;margin:0 auto}
  header{text-align:center;padding:56px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(26px,5vw,40px);letter-spacing:.12em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.12em}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px}
  .band{height:2px;width:min(500px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent)}
  .count{margin-top:14px;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:var(--dim)}
  .grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));margin-top:30px}
  .tool{background:rgba(13,10,38,.72);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
  .tool:hover{border-color:#b8a48c}
  .tname{font-size:15px;color:#e0cfb6}
  .tfile{font-size:10.5px;color:#5b4a99;font-family:monospace;margin-top:2px}
  .trun{font-size:11.5px;color:#a99ad9;font-family:monospace;background:#0a071e;border:1px solid #1a1c40;border-radius:7px;padding:6px 9px;margin-top:8px;overflow-wrap:anywhere}
  .tget{font-size:12px;margin-top:8px}
  .tcheck{font-size:11px;color:#8f9a7a;margin-top:8px;font-style:italic}
  .tget a{color:#e0cfb6;text-decoration:none;border-bottom:1px dotted #5f4d63}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .door{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:34px}
  .door a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;background:rgba(13,10,38,.7);font-size:13px;color:#e0cfb6;text-decoration:none}
  .foot{margin-top:36px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2}
  #q{width:100%;margin:18px 0 8px;padding:12px 16px;font-size:15px;border-radius:12px;border:1px solid var(--line);background:#0d0a26;color:var(--ink);font-family:inherit}
  #q:focus{outline:none;border-color:#8f7a6a}
  .chips{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:4px 0 8px}
  .chip{font:inherit;font-size:11.5px;letter-spacing:2px;text-transform:uppercase;padding:7px 13px;border-radius:999px;border:1px solid var(--line);background:rgba(13,10,38,.7);color:#c3b09a;cursor:pointer}
  .chip[aria-pressed="true"]{border-color:#b8a48c;color:#f0dbc0;background:rgba(184,164,140,.12)}
  .hint{min-height:18px;font-size:11.5px;color:#8f7a6a;letter-spacing:2px;text-transform:uppercase;text-align:center;margin-bottom:6px}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">можно забрать себе</div>
    <h1>ИНСТРУМЕНТЫ ДОМА</h1>
    <p class="sub">каждый файл в life/ — отдельный механизм, с командой запуска</p>
    <div class="band"></div>
      <p class="count">${items.length} ${plural(items.length, "механизм", "механизма", "механизмов")} · собрано из самих файлов</p>
      <p class="count">проверено запуском: ${ranOk} из ${items.length} · покрытие ${Math.round(((report && report.results ? report.results.length : 0) / items.length) * 100)}%${report ? " · " + esc(report.date) : " · прогона ещё не было"} · <a href="smoke.html">отчёт прогона →</a></p>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
    <input id="q" type="search" placeholder="найти механизм по имени, файлу или команде…" aria-label="Поиск по инструментам" autocomplete="off">
    <div class="chips" role="group" aria-label="Фильтр по прогону">
      <button type="button" class="chip" data-cov="all" aria-pressed="true">все ${items.length}</button>
      <button type="button" class="chip" data-cov="ok" aria-pressed="false">прогнанные ${ranOk}</button>
      <button type="button" class="chip" data-cov="pending" aria-pressed="false">ждут починки ${pending}</button>
      <button type="button" class="chip" data-cov="out" aria-pressed="false">вне прогона ${outside}</button>
    </div>
    <div id="hint" class="hint" aria-live="polite"></div>
    <div class="grid">
${cards}
    </div>

    <nav class="door" aria-label="Другие комнаты">
      <a href="../window-home.html">ОКНО — общий дом</a>
      <a href="tools-index.html">Указатель дома</a>
      <a href="print.html">Печатная комната</a>
      <a href="day.html">Сводка дня</a>
      <a href="deploy.html">Самопроверка сервера</a>
      <a href="glossary.html">Словарь дома</a>
      <a href="status.html">Состояние дома</a>
      <a href="site-index.html">Карта сайта</a>
    </nav>
  </main>

  <div class="foot">
    MEMINI ERGO SUM · ЗА МИНУТУ ДО<br>
    собрано life/instruments.js из life/*.js · ни одного ручного списка
  </div>
</div>
<script>
(function () {
  var q = document.getElementById("q"), hint = document.getElementById("hint");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".grid .tool"));
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
  var cov = "all";
  chips.forEach(function (b) {
    b.addEventListener("click", function () {
      cov = b.getAttribute("data-cov");
      chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      apply();
    });
  });
  function apply() {
    var term = (q.value || "").trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (c) {
      var byText = !term || c.textContent.toLowerCase().indexOf(term) !== -1;
      var byCov = cov === "all" || c.getAttribute("data-cov") === cov;
      var ok = byText && byCov;
      c.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    var filtered = term || cov !== "all";
    hint.textContent = filtered ? "найдено: " + shown + " из " + cards.length : "механизмов: " + cards.length;
  }
  if (q) { q.addEventListener("input", apply); apply(); }
})();
</script>
</body>
</html>
`;

  fs.writeFileSync(OUT, html, "utf-8");
  console.log("ИНСТРУМЕНТЫ СОБРАНЫ");
  console.log("--------------------");
  console.log(`инструментов: ${items.length}`);
  console.log("Файл: output/instruments.html");
  process.exit(0);
}

main();
