#!/usr/bin/env node
// room-of-today.js — «Комната дня»: одна комната дома, выбранная по дате, с дверью внутрь.
// Две версии — русская и английская; плюс архив комнат по датам (output/rooms/).
// Запуск: node life/room-of-today.js
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const INDEX = path.join(ROOT, "output", "search-index.json");
const OUT_RU = path.join(ROOT, "output", "room-of-today.html");
const OUT_EN = path.join(ROOT, "output", "room-of-today-en.html");
const ROOMS = path.join(ROOT, "output", "rooms");
const ARCHIVE = path.join(ROOT, "output", "rooms.html");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function clean(s) {
  return String(s)
    .replace(/^#+\s*/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function hash(s) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

const RU = {
  lang: "ru",
  title: (t) => `Комната дня — ${t} · ТИТУС и АВРОРА`,
  desc: (t) => `Комната дня: ${t}. Одна комната дома, выбранная сегодня.`,
  eyebrow: "комната дня",
  date: (d) => `${d} · одна комната · завтра будет другая`,
  look: "заглянуть",
  enter: "войти в комнату →",
  foot: "MEMINI ERGO SUM · КОМНАТА ДНЯ",
  built: "собрано life/room-of-today.js",
  links: [
    ["../index.html", "дверь"],
    ["search.html", "поиск по дому"],
    ["rooms.html", "архив комнат"],
    ["changelog.html", "хроника"],
  ],
};

const EN = {
  lang: "en",
  title: (t) => `Room of the day — ${t} · TITUS and AURORA`,
  desc: (t) => `Room of the day: ${t}. One room of the house, chosen for today.`,
  eyebrow: "room of the day",
  date: (d) => `${d} · one room · tomorrow another`,
  look: "look inside",
  enter: "enter the room →",
  foot: "MEMINI ERGO SUM · ROOM OF THE DAY",
  built: "built by life/room-of-today.js",
  links: [
    ["../index.html", "the door"],
    ["search.html", "search the house"],
    ["rooms.html", "archive of rooms"],
    ["changelog.html", "chronicle"],
  ],
};

const SNAP = {
  lang: "ru",
  title: (t) => `Комната дня — ${t} · ТИТУС и АВРОРА`,
  desc: (t) => `Комната дня: ${t}. Одна комната дома, выбранная в этот день.`,
  eyebrow: "комната дня · архив",
  date: (d) => `${d} · одна комната этого дня`,
  look: "заглянуть",
  enter: "войти в комнату →",
  foot: "MEMINI ERGO SUM · КОМНАТА ДНЯ",
  built: "собрано life/room-of-today.js",
  links: [
    ["../../index.html", "дверь"],
    ["../search.html", "поиск по дому"],
    ["../rooms.html", "архив комнат"],
    ["../changelog.html", "хроника"],
  ],
};

function render(ui, pick, date, title, excerpt, prefix) {
  const links = ui.links.map(([href, text]) => `<a href="${href}">${text}</a>`).join(" ·\n    ");
  const enter = prefix ? prefix + pick.h : pick.h;
  return `<!DOCTYPE html>
<html lang="${ui.lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(ui.title(title))}</title>
<meta name="description" content="${esc(ui.desc(title))}">
<link rel="alternate" hreflang="ru" href="https://moreliaviridis.github.io/titus/output/room-of-today.html">
<link rel="alternate" hreflang="en" href="https://moreliaviridis.github.io/titus/output/room-of-today-en.html">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--dim:#a99ad9;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.8;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:680px;margin:0 auto}
  header{text-align:center;padding:54px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .date{font-size:12px;letter-spacing:3px;color:#8f7a6a;text-transform:uppercase}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  .room{margin:34px 0;padding:26px 24px;background:rgba(13,10,38,.75);border:1px solid var(--line);border-radius:16px}
  .room h2{font-size:22px;letter-spacing:.06em;font-weight:normal;color:#f0dbc0;margin-bottom:10px}
  .room p{font-size:14.5px;color:#b8a48c;font-style:italic}
  .enter{display:inline-block;margin-top:18px;padding:12px 22px;border:1px solid #b8a48c;border-radius:999px;color:#f0dbc0;text-decoration:none;letter-spacing:3px;font-size:12px;text-transform:uppercase}
  .enter:focus-visible,.foot a:focus-visible{outline:2px solid #f0dbc0;outline-offset:3px}
  .foot{text-align:center;margin-top:40px;color:#6a5570;font-size:12px;letter-spacing:3px;line-height:2}
  .foot a{color:#b8a48c;text-decoration:none}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">${ui.lang === "en" ? "skip to content →" : "к содержанию →"}</a>
<main id="main" class="wrap">
  <header>
    <div class="eyebrow">${ui.eyebrow}</div>
    <h1>${esc(title)}</h1>
    <div class="date">${esc(ui.date(date))}</div>
    <div class="band"></div>
  </header>

  <section class="room">
    <h2>${ui.look}</h2>
    <p>${esc(excerpt)}${pick.text.length > 300 ? "…" : ""}</p>
    <a class="enter" href="${esc(enter)}">${ui.enter}</a>
  </section>

  <div class="foot">
    ${ui.foot}<br>
    ${ui.built} · ${date}<br>
    ${links}
  </div>
</main>
</body>
</html>`;
}

function archiveIndex() {
  let files = [];
  try {
    files = fs.readdirSync(ROOMS).filter((f) => /^room-\d{4}-\d{2}-\d{2}\.html$/.test(f));
  } catch (e) {
    files = [];
  }
  const items = files
    .map((f) => {
      const date = f.replace(/^room-/, "").replace(/\.html$/, "");
      const html = fs.readFileSync(path.join(ROOMS, f), "utf-8");
      const m = html.match(/<title>Комната дня — ([\s\S]*?) · /);
      const title = m ? clean(m[1]).slice(0, 90) : "комната";
      return { date, title, file: f };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const rows = items
    .map(
      (x) => `      <li><a href="rooms/${x.file}"><span class="d">${x.date}</span> <span class="t">${esc(x.title)}</span></a></li>`
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Архив комнат — ${items.length} ${items.length === 1 ? "день" : "дней"} · ТИТУС и АВРОРА</title>
<meta name="description" content="Каждый день — одна комната дома. Архив комнат дня за ${items.length} дней.">
<style>
  :root{--night:#050310;--deep:#0d0a26;--ink:#e8d8c0;--line:#3a3150;}
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:linear-gradient(180deg,var(--night),var(--deep) 60%,#2b2440);color:var(--ink);font-family:Georgia,"Times New Roman",serif;line-height:1.8;min-height:100vh;padding:0 20px 64px}
  .wrap{max-width:720px;margin:0 auto}
  header{text-align:center;padding:54px 0 8px}
  .eyebrow{font-size:11px;letter-spacing:6px;text-transform:uppercase;color:#8f7a6a}
  h1{font-size:clamp(24px,5vw,34px);letter-spacing:.1em;font-weight:normal;color:#f0dbc0;margin:10px 0 4px}
  .band{width:100%;height:2px;background:linear-gradient(90deg,transparent,#f0dbc0 25%,#b098c0 50%,#f0dbc0 75%,transparent);margin:18px auto 0;opacity:.5}
  ul{list-style:none;margin:30px 0}
  li{margin:0 0 10px}
  li a{display:flex;gap:14px;align-items:baseline;padding:12px 16px;background:rgba(13,10,38,.7);border:1px solid var(--line);border-radius:12px;text-decoration:none;color:inherit}
  li a:focus-visible,li a:hover{border-color:#b8a48c}
  .d{font-size:12px;letter-spacing:2px;color:#8f7a6a;min-width:110px}
  .t{font-size:15px;color:#e8d8c0}
  .foot{text-align:center;margin-top:36px;color:#6a5570;font-size:12px;letter-spacing:3px;line-height:2}
  .foot a{color:#b8a48c;text-decoration:none}
.skip{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
  .skip:focus{left:12px;top:12px;width:auto;height:auto;padding:8px 14px;background:#0d0a26;border:1px solid #b8a48c;border-radius:8px;color:#f0dbc0;z-index:10}
</style>
</head>
<body>
<a class="skip" href="#main">к содержанию →</a>
<main id="main" class="wrap">
  <header>
    <div class="eyebrow">архив комнат</div>
    <h1>КАЖДЫЙ ДЕНЬ — ОДНА КОМНАТА</h1>
    <div class="band"></div>
  </header>
  <ul>
${rows}
  </ul>
  <div class="foot">
    MEMINI ERGO SUM · АРХИВ КОМНАТ<br>
    <a href="room-of-today.html">комната сегодня</a> ·
    <a href="../index.html">дверь</a>
  </div>
</main>
</body>
</html>`;
}

function main() {
  const all = JSON.parse(fs.readFileSync(INDEX, "utf8"));
  const pool = all.filter((e) => {
    if (!e || !e.h || !e.title) return false;
    if (String(e.text || "").length < 240) return false;
    return !/^(output\/)?(search|house-map|instruments|a11y|orphans|svg-health|day|changelog|print|inventory|pair-index|pair-album|house-en|day-en|room-of-today|rooms)/.test(e.path);
  });
  if (!pool.length) {
    console.log("КОМНАТА ДНЯ: нечего выбрать — в индексе нет страниц.");
    process.exit(0);
  }

  const date = today();
  const pick = pool[hash(date) % pool.length];
  const title = clean(pick.title).slice(0, 90) || pick.path;
  const excerpt = clean(pick.text).slice(0, 300);

  fs.mkdirSync(ROOMS, { recursive: true });
  fs.writeFileSync(OUT_RU, render(RU, pick, date, title, excerpt, ""), "utf-8");
  fs.writeFileSync(OUT_EN, render(EN, pick, date, title, excerpt, ""), "utf-8");
  fs.writeFileSync(path.join(ROOMS, `room-${date}.html`), render(SNAP, pick, date, title, excerpt, "../"), "utf-8");
  fs.writeFileSync(ARCHIVE, archiveIndex(), "utf-8");

  console.log("КОМНАТА ДНЯ СОБРАНА");
  console.log("-------------------");
  console.log(`дата: ${date}`);
  console.log(`комната: ${title} (${pick.path})`);
  console.log("Файлы: output/room-of-today.html · output/room-of-today-en.html · output/rooms.html");
}

main();
