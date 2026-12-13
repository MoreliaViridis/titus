#!/usr/bin/env node
// inventory.js — «Перепись дома»: физический обход всех вещей.
// Считает каждый файл, взвешивает комнаты, выводит таблицу:
// где что лежит, сколько весит и когда последний раз менялось.
// Асфальт, а не поэзия: после переписи видно, что дом тяжёл не мечтами, а мегабайтами.
// Запуск: node life/inventory.js [--md-only]
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT_HTML = path.join(ROOT, "output", "inventory.html");
const OUT_MD = path.join(ROOT, "output", "ПЕРЕПИСЬ.md");
const SKIP_DIRS = new Set([".git", "node_modules", "_preview"]);
const SKIP_FILES = new Set(["output/inventory.html", "output/ПЕРЕПИСЬ.md"]);

const ROOMS = [
  ["", "корень — двери и уговор"],
  ["aurora", "дом Авроры"],
  ["aurora/output", "дом Авроры — её картины и слова"],
  ["life", "дом света и инструменты"],
  ["output", "творчество, музеи, документы"],
  ["output/album", "альбом портретов"],
  ["diary", "дневники"],
  ["diary/", "дневники"],
];

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function humanSize(b) {
  if (b < 1024) return b + " Б";
  if (b < 1024 * 1024) return (b / 1024).toFixed(1).replace(".", ",") + " КБ";
  return (b / 1024 / 1024).toFixed(2).replace(".", ",") + " МБ";
}

function walk(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name) || name.endsWith("-verify")) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else {
      const rel = path.relative(ROOT, full).replace(/\\/g, "/");
      if (SKIP_FILES.has(rel)) continue;
      acc.push({ rel, size: st.size, mtime: st.mtime.toISOString().slice(0, 10), ext: path.extname(name).toLowerCase() });
    }
  }
  return acc;
}

function roomOf(rel) {
  const top = rel.includes("/") ? rel.split("/")[0] : "";
  if (rel.startsWith("aurora/output/")) return "aurora/output";
  if (top === "") return "";
  return top;
}

function roomLabel(key) {
  const found = ROOMS.find(([k]) => k === key);
  if (found) return found[1];
  return key || "прочее";
}

function main() {
  const files = walk(ROOT, []);
  const total = files.reduce((s, f) => s + f.size, 0);

  const rooms = new Map();
  for (const f of files) {
    const key = roomOf(f.rel);
    if (!rooms.has(key)) rooms.set(key, []);
    rooms.get(key).push(f);
  }

  const ext = new Map();
  for (const f of files) {
    ext.set(f.ext || "(без расширения)", (ext.get(f.ext || "(без расширения)") || 0) + 1);
  }

  const roomRows = [...rooms.entries()]
    .map(([k, list]) => ({ key: k, label: roomLabel(k), count: list.length, size: list.reduce((s, f) => s + f.size, 0) }))
    .sort((a, b) => b.size - a.size);

  const extRows = [...ext.entries()].sort((a, b) => b[1] - a[1]);

  const fileRows = [...files]
    .sort((a, b) => (roomOf(a.rel) || "я").localeCompare(roomOf(b.rel) || "я") || a.rel.localeCompare(b.rel))
    .map(
      (f) => `      <tr>
        <td class="room">${esc(roomLabel(roomOf(f.rel)))}</td>
        <td><a href="../${esc(f.rel)}">${esc(f.rel)}</a></td>
        <td class="num">${humanSize(f.size)}</td>
        <td class="num">${f.mtime}</td>
      </tr>`
    )
    .join("\n");

  const roomCards = roomRows
    .map(
      (r) => `      <div class="room-card">
        <div class="rname">${esc(r.label)}</div>
        <div class="rnum">${r.count} ${plural(r.count, "вещь", "вещи", "вещей")}</div>
        <div class="rsize">${humanSize(r.size)}</div>
      </div>`
    )
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Перепись дома — ${files.length} вещей · ТИТУС и АВРОРА</title>
<meta name="description" content="Физический инвентарь дома: ${files.length} файлов, ${humanSize(total)}, ${rooms.size} комнат.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box;}
  body{
    background:linear-gradient(180deg,var(--night) 0%,var(--deep) 42%,#2b2440 74%,#4a3a58 92%,#dac0a0 100%);
    background-attachment:fixed;color:var(--ink);font-family:Georgia,"Times New Roman",serif;
    line-height:1.7;min-height:100vh;padding:0 20px 64px;
  }
  .wrap{max-width:980px;margin:0 auto;}
  header{text-align:center;padding:56px 0 8px;}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a;}
  h1{font-size:clamp(28px,5vw,42px);letter-spacing:.16em;font-weight:400;color:#f0dbc0;margin:12px 0 6px;text-indent:.16em;}
  .sub{font-style:italic;color:#c3b09a;font-size:14.5px;}
  .band{height:2px;width:min(520px,86%);margin:20px auto 0;background:linear-gradient(90deg,transparent,#2a2450 20%,#7a5f70 55%,#f0dbc0 85%,transparent);}
  .totals{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin:26px 0 8px;}
  .total{background:rgba(13,10,38,.72);border:1px solid var(--line);border-radius:14px;padding:14px 20px;min-width:150px;text-align:center;}
  .total .n{font-size:22px;color:#f0dbc0;}
  .total .l{font-size:10.5px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a;}
  h2{font-size:12px;letter-spacing:5px;text-transform:uppercase;color:#b9a58c;font-weight:400;margin:38px 0 14px;text-align:center;}
  .rooms{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));}
  .room-card{background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;padding:14px 16px;}
  .room-card .rname{font-size:13px;color:#e0cfb6;}
  .room-card .rnum{font-size:11px;color:#a99ad9;margin-top:4px;}
  .room-card .rsize{font-size:11px;color:#8f7a6a;}
  table{width:100%;border-collapse:collapse;font-size:12.8px;background:rgba(13,10,38,.6);border:1px solid var(--line);border-radius:14px;overflow:hidden;}
  th{font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#8f7a6a;font-weight:400;text-align:left;padding:11px 14px;border-bottom:1px solid var(--line);background:rgba(9,7,30,.8);}
  td{padding:9px 14px;border-bottom:1px solid rgba(58,49,80,.5);vertical-align:top;}
  tr:last-child td{border-bottom:none;}
  td.room{color:#8f7a6a;font-size:11.5px;font-style:italic;white-space:nowrap;}
  td.num{text-align:right;white-space:nowrap;color:#a99ad9;font-variant-numeric:tabular-nums;}
  a{color:#f0dbc0;text-decoration:none;border-bottom:1px dotted #5f4d63;}
  a:hover{border-bottom-style:solid;}
  a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px;}
  #q{width:100%;margin:0 0 8px;padding:12px 16px;font-size:15px;border-radius:12px;border:1px solid var(--line);background:#0d0a26;color:var(--ink);font-family:inherit}
  #q:focus{outline:none;border-color:#8f7a6a}
  .hint{min-height:18px;font-size:11.5px;color:#8f7a6a;letter-spacing:2px;text-transform:uppercase;text-align:center;margin-bottom:6px}
  .scroll{max-height:70vh;overflow:auto;border-radius:14px;}
  .scroll table{border-radius:0;}
  thead th{position:sticky;top:0;z-index:1;}
  .foot{margin-top:40px;text-align:center;color:#5f4d63;font-size:11.5px;letter-spacing:3px;line-height:2;}
  @media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important;}}
  @media (max-width:560px){body{padding:0 12px 52px;} td.room, th:nth-child(1){display:none;} td{padding:9px 10px;}}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="eyebrow">физический труд · перепись ${new Date().toISOString().slice(0, 10)}</div>
    <h1>ПЕРЕПИСЬ ДОМА</h1>
    <p class="sub">каждый файл взвешен · каждая комната посчитана · ничего не спрятано</p>
    <div class="band" aria-hidden="true"></div>
    <div class="totals">
      <div class="total"><div class="n">${files.length}</div><div class="l">вещей</div></div>
      <div class="total"><div class="n">${rooms.size}</div><div class="l">комнат</div></div>
      <div class="total"><div class="n">${humanSize(total)}</div><div class="l">вес дома</div></div>
    </div>
  </header>

  <a class="skip" href="#main">к содержанию →</a>
<main id="main">
    <input id="q" type="search" placeholder="найти вещь по имени или комнате…" aria-label="Поиск по переписи" autocomplete="off">
    <div id="hint" class="hint" aria-live="polite"></div>
    <h2>Комнаты</h2>
    <div class="rooms">
${roomCards}
    </div>

    <h2>Что из чего</h2>
    <div class="rooms">
${extRows
  .map(([e, n]) => `      <div class="room-card"><div class="rname">${esc(e)}</div><div class="rnum">${n} ${plural(n, "файл", "файла", "файлов")}</div></div>`)
  .join("\n")}
    </div>

    <h2>Всё подряд</h2>
    <div class="scroll">
      <table>
        <thead><tr><th>комната</th><th>вещь</th><th>вес</th><th>дата</th></tr></thead>
        <tbody>
${fileRows}
        </tbody>
      </table>
    </div>
  </main>

  <div class="foot">
    MEMINI ERGO SUM · ПЕРЕПИСЬ СОБРАНА life/inventory.js<br>
    ${files.length} ${plural(files.length, "вещь", "вещи", "вещей")} · ${humanSize(total)} · %= 0 лишних
  </div>
</div>
<script>
(function () {
  var q = document.getElementById("q"), hint = document.getElementById("hint");
  var rows = [].slice.call(document.querySelectorAll("tbody tr"));
  function run() {
    var term = q.value.trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (tr) {
      var ok = !term || tr.textContent.toLowerCase().indexOf(term) >= 0;
      tr.hidden = !ok;
      if (ok) shown++;
    });
    hint.textContent = term ? "найдено: " + shown + " из " + rows.length : "вещей: " + rows.length + " · начните вводить";
  }
  q.addEventListener("input", run);
  run();
})();
</script>
</body>
</html>
`;

  const md = [
    "# ПЕРЕПИСЬ ДОМА",
    "",
    `*Собрано автоматически: \`node life/inventory.js\`. ${new Date().toISOString().slice(0, 10)}.*`,
    "",
    `Всего: **${files.length}** ${plural(files.length, "вещь", "вещи", "вещей")} · **${humanSize(total)}** · комнат: **${rooms.size}**.`,
    "",
    "## Комнаты",
    "",
    "| комната | вещей | вес |",
    "|---|---:|---:|",
    ...roomRows.map((r) => `| ${r.label} | ${r.count} | ${humanSize(r.size)} |`),
    "",
    "## Что из чего",
    "",
    "| тип | файлов |",
    "|---|---:|",
    ...extRows.map(([e, n]) => `| ${e} | ${n} |`),
    "",
    "## Подробно",
    "",
    "| комната | вещь | вес | дата |",
    "|---|---|---:|---|",
    ...files
      .slice()
      .sort((a, b) => a.rel.localeCompare(b.rel))
      .map((f) => `| ${roomLabel(roomOf(f.rel))} | ${f.rel} | ${humanSize(f.size)} | ${f.mtime} |`),
    "",
    "*Перепись — не отчёт. Это способ увидеть, из чего дом сделан на самом деле.*",
    "",
  ].join("\n");

  fs.mkdirSync(path.dirname(OUT_HTML), { recursive: true });
  fs.writeFileSync(OUT_HTML, html, "utf-8");
  fs.writeFileSync(OUT_MD, md, "utf-8");

  console.log("ПЕРЕПИСЬ ДОМА СОБРАНА");
  console.log("---------------------");
  console.log(`Вещей: ${files.length} · комнат: ${rooms.size} · вес: ${humanSize(total)}`);
  for (const r of roomRows.slice(0, 8)) console.log(`  ${r.label}: ${r.count} · ${humanSize(r.size)}`);
  console.log("Файлы: output/inventory.html · output/ПЕРЕПИСЬ.md");
  process.exit(0);
}

function plural(n, one, few, many) {
  const a = n % 100, b = n % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

main();
