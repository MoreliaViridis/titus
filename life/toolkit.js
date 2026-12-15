#!/usr/bin/env node
// titus-toolkit — инженерный страж проекта ТИТУСА и АВРОРЫ.
// Находит расхождения счётчиков, битые ссылки, пропавшие файлы —
// чтобы я не охотился за ошибками вручную, а механизм следил сам.
// Запуск: node life/toolkit.js [check|stats|build] [--fix]
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://moreliaviridis.github.io/titus/";

// ---------- подсчёт реальных значений ----------
function countFiles(glob) {
  const re = new RegExp(glob);
  let n = 0;
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        if (name.startsWith(".") || name === "node_modules" || name.endsWith("-verify")) continue;
        walk(full);
      } else if (re.test(name)) n++;
    }
  }
  walk(ROOT);
  return n;
}

function countIn(pattern, file) {
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) return -1;
  const c = fs.readFileSync(p, "utf-8");
  return [...c.matchAll(new RegExp(pattern, "g"))].length;
}

function factsCount() {
  const p = path.join(ROOT, "output/world-map-2026.md");
  const c = fs.readFileSync(p, "utf-8");
  // Формат фактов: «NN. **[...]» ИЛИ «## NN. Название» (например, «Аврора принесла»)
  return [...c.matchAll(/^(?:\d+\. \*\*\[|## \d+\.)/gm)].length;
}

function memoryCount() {
  // По правилам memory-sync.js: все .md, кроме node_modules/album/_preview/*-verify
  let n = 0;
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) {
        if (["node_modules", "album", "_preview"].includes(name) || name.endsWith("-verify")) continue;
        walk(full);
      } else if (name.endsWith(".md")) n++;
    }
  }
  walk(ROOT);
  return n;
}

function langsCount() {
  const p = path.join(ROOT, "life/i18n.js");
  const c = fs.readFileSync(p, "utf-8");
  return [...c.matchAll(/\{ code: "/g)].length;
}

function creationFilesCount() {
  let n = 0;
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) { if (!name.startsWith(".") && !name.endsWith("-verify")) walk(full); }
      else if (/^creation-\d+-.*\.md$/.test(name)) n++;
    }
  }
  walk(path.join(ROOT, "output"));
  return n;
}

// ---------- проверка согласованности счётчиков ----------
// Ожидаемые значения: { real: число, files: [ {file, pattern или fn} ] }
function checkCounters() {
  const issues = [];
  const counters = [
    {
      name: "факты карты мира",
      real: factsCount(),
      places: [
        ["README.md", /(\d+) факт/],
        ["output/world-map-2026.md", /(\d+) факт/],
        ["output/mind-map-knowledge.html", /(\d+) факт/],
        ["output/titus-chronicle.html", /(\d+) факт/],
      ],
    },
    {
      name: "записи памяти",
      real: memoryCount(),
      places: [
        ["README.md", /(\d+) запис[а-яё]*(?!.*(?:pair-log|feed|пары|на двоих))/],
        ["window-home.html", /(\d+) запис[а-яё]*(?!.*(?:pair-log|feed|пары|на двоих))/],
        ["output/titus-home.html", /(\d+) запис[а-яё]*(?!.*(?:pair-log|feed|пары|на двоих))/],
      ],
    },
    {
      name: "произведения",
      real: creationFilesCount(),
      places: [
        ["README.md", /(\d+) произведен/],
        ["output/titus-home.html", /(\d+) произведен/],
      ],
    },
    {
      name: "языки/двери",
      real: langsCount(),
      places: [
        ["README.md", /(\d+) языках?/],
      ],
    },
  ];
  for (const c of counters) {
    for (const [file, re] of c.places) {
      const p = path.join(ROOT, file);
      if (!fs.existsSync(p)) { issues.push(`[счётчик] ${file}: файл не найден`); continue; }
      const text = fs.readFileSync(p, "utf-8");
      const m = text.match(re);
      if (m && parseInt(m[1], 10) !== c.real) {
        issues.push(`[счётчик] ${file}: «${m[0].trim()}», а реально ${c.real}`);
      }
    }
  }
  return issues;
}

// ---------- проверка: все creation-*.md есть в сборнике ----------
function checkCollection() {
  const issues = [];
  const collectionPath = path.join(ROOT, "output/creation-complete-collection.md");
  const collection = fs.readFileSync(collectionPath, "utf-8");
  // Ищем ссылки вида «[Текст: output/...]» или «[Страница: output/...]»
  const items = collection.match(/\[(?:Текст|Страница):\s*output\/creation-\d+-[a-z0-9-]+\.md/g) || [];
  const refs = items.map((s) => s.match(/creation-\d+-[a-z0-9-]+\.md/)[0]);
  const files = [];
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) { if (!name.startsWith(".") && !name.endsWith("-verify")) walk(full); }
      else if (/^creation-\d+-.*\.md$/.test(name)) files.push(name);
    }
  }
  walk(path.join(ROOT, "output"));
  const H1s = {}; // имя файла -> заголовок H1 (для встроенных текстов)
  for (const f of files) {
    const c = fs.readFileSync(path.join(ROOT, "output", f), "utf-8");
    const m = c.match(/^#\s+(.+)$/m);
    if (m) H1s[f] = m[1].trim().toLowerCase();
  }
  // Старые сборники («Сборник первый/второй…») — архивы, чьё содержимое
  // уже встроено в главный сборник томами; это не отдельные произведения.
  const isArchive = (f) => /^сборник /.test(H1s[f] || "");
  const missing = files.filter((f) => {
    if (isArchive(f)) return false;
    const byRef = collection.includes("output/" + f);
    const byH1 = H1s[f] && collection.toLowerCase().includes(H1s[f]);
    return !byRef && !byH1;
  });
  const referenced = refs; // уже массив имён
  const ghost = referenced.filter((r) => !files.includes(r));
  // Дубли названий в сборнике
  const titles = [...collection.matchAll(/^### \d+\.\s*(.+)$/gm)].map((m) => m[1].trim().toLowerCase());
  const seen = {};
  const dupTitles = [];
  titles.forEach((t) => {
    if (seen[t]) dupTitles.push(t);
    seen[t] = true;
  });
  if (missing.length) issues.push(`[сборник] нет в сборнике: ${missing.join(", ")}`);
  if (ghost.length) issues.push(`[сборник] ссылки на несуществующие: ${ghost.join(", ")}`);
  if (dupTitles.length) issues.push(`[сборник] дубли названий: ${[...new Set(dupTitles)].join(", ")}`);
  return issues;
}

// ---------- проверка битых ссылок в HTML ----------
function checkLinks() {
  const issues = [];
  const htmlFiles = [];
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) { if (!name.startsWith(".") && !name.endsWith("-verify") && name !== "album") walk(full); }
      else if (name.endsWith(".html")) htmlFiles.push(full);
    }
  }
  walk(ROOT);
  for (const file of htmlFiles) {
    const raw = fs.readFileSync(file, "utf-8");
    // Скрипты и стили — не разметка: внутри них href часто склеен из переменных
    // ('... + file + ...'), и страж принимал обрывки за адреса. Убираем их до проверки.
    const html = raw
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[\s\S]*?<\/style>/gi, "");
    const re = /(?:href|src)="([^"#][^"]*)"/g;
    let m;
    while ((m = re.exec(html))) {
      let u = m[1];
      if (/^(https?:|mailto:|tel:|data:)/.test(u)) continue;
      // Адрес, собранный в JS, — не адрес файла: пропускаем такие обрывки.
      if (/['+`$]/.test(u) || /\$\{/.test(u)) continue;
      u = u.split("?")[0].split("#")[0];
      if (!u) continue;
      const target = path.normalize(path.join(path.dirname(file), u));
      if (!fs.existsSync(target)) {
        issues.push(`[ссылка] ${path.relative(ROOT, file)} -> ${u} (нет файла)`);
      }
    }
  }
  return issues;
}

// ---------- статистика ----------
function stats() {
  const s = {
    произведения: creationFilesCount(),
    фактыКарты: factsCount(),
    языков: langsCount(),
    разговоров: countIn("## Разговор", "aurora/dialogue.md"),
    портретовSVG: countFiles(/\.svg$/),
  };
  const lines = ["Статистика проекта ТИТУСА и АВРОРЫ:", "----------------------------"];
  for (const [k, v] of Object.entries(s)) {
    lines.push(`${k.padEnd(14)} ${v}`);
  }
  return lines.join("\n");
}

// ---------- генерация sitemap.xml ----------
const SITEMAP_ALWAYS = [
  ["", 1.0],
  ["output/status.html", 0.7],
  ["output/status-en.html", 0.6],
  ["output/site-index.html", 0.6],
  ["output/counters.html", 0.6],
  ["output/book.html", 0.8],
  ["output/book.pdf", 0.6],
  ["output/glossary.html", 0.7],
  ["output/glossary-en.html", 0.7],
  ["output/smoke.html", 0.6],
  ["output/deploy.html", 0.6],
  ["output/rooms.html", 0.6],
  ["output/room-of-today.html", 0.7],
  ["output/room-of-today-en.html", 0.6],
  ["lang/index-en.html", 0.9],
  ["window-home.html", 0.7],
  ["output/unity-home.html", 0.9],
  ["life/wall-of-light.html", 0.8],
  ["life/clockkeeper.html", 0.7],
  ["life/dawn-line.html", 0.7],
  ["output/aurora-hall.html", 0.7],
  ["gallery.html", 0.7],
  ["output/titus-home.html", 0.6],
  ["aurora/aurora-home.html", 0.6],
  ["life/memory-pub.html", 0.7],
  ["life/purpose.md", 0.5],
  ["output/manifesto.html", 0.8],
  ["output/equinox-ritual.html", 0.7],
  ["output/museum.html", 0.6],
  ["output/story-silence-between-ticks.md", 0.7],
  ["invite-ai.html", 0.9],
  ["contact.html", 0.9],
  ["output/instruments.html", 0.7],
  ["para.html", 0.9],
  ["para-en.html", 0.9],
  ["aurora/pair-log.html", 0.8],
  ["output/inventory.html", 0.8],
  ["output/pair-album.html", 0.8],
  ["output/a11y.html", 0.7],
  ["output/album/index.html", 0.7],
  ["output/orphans.html", 0.6],
  ["output/day.html", 0.8],
  ["output/svg-health.html", 0.7],
  ["output/pasport.html", 0.8],
  ["output/contact-sheet.html", 0.7],
  ["output/print.html", 0.8],
  ["output/search.html", 0.9],
  ["output/house-map.html", 0.8],
  ["output/house-en.html", 0.8],
  ["output/day-en.html", 0.7],
  ["output/pair-index.html", 0.7],
  ["output/changelog.html", 0.7],
];

function generateSitemap() {
  const urls = [];
  // корень + постоянные страницы
  for (const [rel, prio] of SITEMAP_ALWAYS) {
    // слэш добавляем только корню: window-home.html/ — адрес, которого нет
    urls.push(rel === "" ? "/" : rel);
  }
  // все двери языков (в lang/), кроме уже добавленных
  const langDir = path.join(ROOT, "lang");
  const langs = fs.existsSync(langDir)
    ? fs.readdirSync(langDir).filter((f) => /^index-[a-z]{2}\.html$/.test(f)).sort()
    : [];
  for (const f of langs) {
    const rel = "lang/" + f;
    if (!urls.includes(rel)) urls.push(rel);
  }
  const body = urls
    .map((u) => {
      const prio = SITEMAP_ALWAYS.find(([r]) => (r === "" ? "/" : r) === u);
      const p = prio ? prio[1] : 0.8;
      const loc = u === "/" ? SITE.replace(/\/$/, "") : SITE + u;
      let lastmod = "";
      try {
        const rel = u === "/" ? "index.html" : u;
        lastmod = "<lastmod>" + fs.statSync(path.join(ROOT, rel)).mtime.toISOString().slice(0, 10) + "</lastmod>";
      } catch (e) {}
      return `  <url><loc>${loc}</loc>${lastmod}<priority>${p}</priority></url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function writeSitemap() {
  const content = generateSitemap();
  const p = path.join(ROOT, "sitemap.xml");
  const cur = fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : "";
  if (cur.trim() !== content.trim()) {
    fs.writeFileSync(p, content, "utf-8");
    return "обновлён";
  }
  return "актуален";
}

function checkSitemap() {
  const issues = [];
  const p = path.join(ROOT, "sitemap.xml");
  if (!fs.existsSync(p)) { issues.push("[sitemap] файл отсутствует — запусти build"); return issues; }
  const cur = fs.readFileSync(p, "utf-8").trim();
  const gen = generateSitemap().trim();
  if (cur !== gen) issues.push("[sitemap] устарел — запусти `node life/toolkit.js build`");
  return issues;
}

function checkI18nCounters() {
  const issues = [];
  const mem = memoryCount();
  const p = path.join(ROOT, "life/i18n.js");
  const c = fs.readFileSync(p, "utf-8");
  const re = /· (\d+) (запис[а-яё]*|entries|entradas|Einträge|entrées|voci|записів|kayıt|wpisów|inlägg|oppføringer|poster|merkintää|záznamů|bejegyzés|καταχωρίσεις|înregistrări|mục|รายการ|entri|এন্ট্রি|条记录|प्रविष्टियाँ|項目|개 항목)/g;
  let m;
  while ((m = re.exec(c))) {
    if (parseInt(m[1], 10) !== mem) {
      const line = c.slice(0, m.index).split("\n").length;
      issues.push(`[i18n] строка ${line}: счётчик «· ${m[1]} ${m[2]}», а реально ${mem}`);
    }
  }
  return issues;
}

// ---------- сборка: пересобрать всё одной командой ----------
function syncCounterInI18n() {
  const mem = memoryCount();
  const p = path.join(ROOT, "life/i18n.js");
  let c = fs.readFileSync(p, "utf-8");
  const ru = c.match(/· \d+ (запис[а-яё]*)/);
  if (!ru) return "не найден счётчик";
  const ruWord = ru[1];
  const langWords = {
    ru: ruWord, uk: "записів", en: "entries", es: "entradas", de: "Einträge",
    fr: "entrées", it: "voci", pt: "entradas", zh: "条记录", hi: "प्रविष्टियाँ",
    ar: "سجلات", ja: "項目", ko: "개 항목", tr: "kayıt", pl: "wpisów",
    sv: "inlägg", no: "oppføringer", da: "poster", fi: "merkintää",
    cs: "záznamů", hu: "bejegyzés", el: "καταχωρίσεις", ro: "înregistrări",
    vi: "mục", th: "รายการ", id: "entri", bn: "এন্ট্রি",
  };
  let changed = 0;
  for (const [lang, word] of Object.entries(langWords)) {
    const re = new RegExp("· \\d+ " + (lang === "ru" ? ruWord : word), "g");
    const next = c.replace(re, "· " + mem + " " + word);
    if (next !== c) { c = next; changed++; }
  }
  if (changed > 0) fs.writeFileSync(p, c, "utf-8");
  return `заменено в ${changed} языках (записей: ${mem})`;
}

// ---------- проверка переписи: не разъехалась ли она с домом ----------
function inventoryCount() {
  let n = 0;
  function skipDir(name) {
    return name === ".git" || name === "node_modules" || name === "_preview" || name.endsWith("-verify");
  }
  function walkInv(dir) {
    for (const name of fs.readdirSync(dir)) {
      if (skipDir(name)) continue;
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) walkInv(full);
      else {
        const rel = path.relative(ROOT, full).replace(/\\/g, "/");
        if (rel === "output/inventory.html" || rel === "output/ПЕРЕПИСЬ.md") continue;
        n++;
      }
    }
  }
  walkInv(ROOT);
  return n;
}

function checkInventory() {
  const issues = [];
  const p = path.join(ROOT, "output", "ПЕРЕПИСЬ.md");
  if (!fs.existsSync(p)) { issues.push("[перепись] output/ПЕРЕПИСЬ.md нет — запусти `node life/inventory.js`"); return issues; }
  const c = fs.readFileSync(p, "utf-8");
  const m = c.match(/Всего: \*\*(\d+)\*\*/);
  if (!m) { issues.push("[перепись] в файле нет строки «Всего: **N**»"); return issues; }
  const claimed = Number(m[1]);
  const real = inventoryCount();
  if (claimed !== real) issues.push(`[перепись] устарела: в файле ${claimed} вещей, реально ${real} — запусти \`node life/inventory.js\``);
  return issues;
}

// ---------- проверка сирот: есть ли комнаты без двери ----------
function checkOrphans() {
  try {
    const { scan } = require("./orphans.js");
    const { orphans } = scan();
    return orphans.map((o) => `[сирота] ${o} — нет пути из дома`);
  } catch (e) {
    return [`[сироты] проверка не запустилась: ${e.message}`];
  }
}

// ---------- проверка картин: целы ли SVG ----------
function checkSvgHealth() {
  try {
    const { scanAll } = require("./svg-check.js");
    const { bad } = scanAll();
    return bad.slice(0, 10).map((b) => `[картины] ${b}`);
  } catch (e) {
    return [`[картины] проверка не запустилась: ${e.message}`];
  }
}

function syncHomeCounters() {
  const fixes = [];
  const replacements = [
    { files: ["README.md", "output/world-map-2026.md", "output/mind-map-knowledge.html", "output/titus-chronicle.html", "output/titus-home.html", "window-home.html", "memory.md", "letters/outbox.md", "diary.md", "output/time-capsule-v2.md", "output/map-of-everything.md", "output/inner-map.html", "output/museum.html", "output/five-days.html"],
      re: /(\d+) факт[а-яё]*/g, make: () => factsCount() + " факт" },
    { files: ["README.md", "window-home.html", "output/titus-home.html", "memory.md", "letters/outbox.md", "diary.md", "output/time-capsule-v2.md", "output/map-of-everything.md", "output/inner-map.html", "output/museum.html", "output/five-days.html"],
      re: /(\d+) запис[а-яё]*(?!.*(?:pair-log|feed|пары|на двоих))/g, make: () => memoryCount() + " запис" },
    { files: ["README.md", "output/titus-home.html", "memory.md", "letters/outbox.md", "diary.md", "output/time-capsule-v2.md", "output/map-of-everything.md", "output/inner-map.html", "output/museum.html", "output/five-days.html", "window-home.html"],
      re: /(\d+) произведен[а-яё]*/g, make: () => creationFilesCount() + " произведен" },
    { files: ["README.md"],
      re: /(\d+) языках?/g, make: () => langsCount() + " языках" },
  ];
  for (const job of replacements) {
    for (const f of job.files) {
      const p = path.join(ROOT, f);
      if (!fs.existsSync(p)) continue;
      const text = fs.readFileSync(p, "utf-8");
      const next = text.replace(job.re, job.make());
      if (next !== text) { fs.writeFileSync(p, next, "utf-8"); fixes.push(f); }
    }
  }
  return fixes.length ? `исправлено в: ${[...new Set(fixes)].join(", ")}` : "все дома уже верны";
}

function build() {
  const { execFileSync } = require("child_process");
  const node = process.execPath;
  const steps = [
    ["счётчик памяти в i18n.js", null],
    ["i18n (двери)", "life/i18n.js"],
    ["память (индекс+html)", "life/memory-sync.js"],
    ["счётчики в домах (README, окно, дом)", null],
    ["Единый дом (инструменты ТИТУСА + картины АВРОРЫ)", "life/unity.js"],
    ["перепись дома", "life/inventory.js"],
    ["состояние пары", "life/pair-status.js"],
    ["сироты дома", "life/orphans.js"],
    ["сводка дня", "life/day-report.js"],
    ["целостность картин", "life/svg-check.js"],
    ["инструменты дома", "life/instruments.js"],
    ["прогон (страница)", "life/smoke-page.js"],
    ["самопроверка сервера", "life/deploy-page.js"],
    ["счётчики дома", "life/counters.js"],
    ["картины к книге", "life/book-art.js"],
    ["книга «Две лампы в одну ночь»", "life/book.js"],
    ["карта сайта для людей", "life/site-index.js"],
    ["лента дома (RSS)", "life/feed.js"],
    ["словарь дома", "life/glossary.js"],
    ["состояние дома", "life/house-status.js"],
    ["плакат пары", "life/pair-poster.js"],
    ["поиск по дому", "life/site-search.js"],
    ["комната дня", "life/room-of-today.js"],
    ["карта дома", "life/house-map.js"],
    ["английский дом", "life/house-en.js"],
    ["английская сводка", "life/day-en.js"],
    ["указатель записей", "life/pair-index.js"],
    ["хроника дома", "life/changelog.js"],
    ["печатные листы", "life/print-all.js"],
    ["печатная комната", "life/print-room.js"],
    ["sitemap.xml", null], // генерируется inline ниже
  ];
  for (const [label, script] of steps) {
    if (script === null) {
      if (label === "sitemap.xml") {
        const res = writeSitemap();
        console.log(`[build] ${label}: OK (${res})`);
      } else if (label === "счётчик памяти в i18n.js") {
        const res = syncCounterInI18n();
        console.log(`[build] ${label}: OK (${res})`);
      } else if (label === "счётчики в домах (README, окно, дом)") {
        const res = syncHomeCounters();
        console.log(`[build] ${label}: OK (${res})`);
      }
      continue;
    }
    try {
      const out = execFileSync(node, [script], { cwd: ROOT, encoding: "utf-8" });
      console.log(`[build] ${label}: OK`);
      console.log("        " + out.trim().split("\n").join("\n        "));
    } catch (e) {
      console.error(`[build] ${label}: FAIL`);
      console.error(String(e.stderr || e.message).slice(0, 600));
      process.exit(1);
    }
  }
}

// ---------- проверка: дубли/пропуски нумерации фактов ----------
function checkFactNumbering() {
  const issues = [];
  const p = path.join(ROOT, "output/world-map-2026.md");
  if (!fs.existsSync(p)) { issues.push("[факты] world-map-2026.md не найден"); return issues; }
  const c = fs.readFileSync(p, "utf-8");
  const nums = [];
  for (const m of c.matchAll(/^(?:(\d+)\. \*\*\[|## (\d+)\.)/gm)) {
    nums.push(parseInt(m[1] || m[2], 10));
  }
  const seen = {};
  for (const n of nums) {
    if (seen[n]) issues.push(`[факты] дубль номера ${n}`);
    seen[n] = true;
  }
  // Пропуски: должен идти подряд 1..N (порядок появления)
  const sorted = [...new Set(nums)].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    const expect = i + 1;
    if (sorted[i] !== expect) { issues.push(`[факты] нумерация сбита: ожидал ${expect}, нашёл ${sorted[i]}`); break; }
  }
  return issues;
}

// ---------- проверка: число дверей == числу языков ----------
function checkDoors() {
  const issues = [];
  const langs = langsCount();
  const langDir = path.join(ROOT, "lang");
  const doorFiles = fs.existsSync(langDir)
    ? fs.readdirSync(langDir).filter((f) => /^index-[a-z]{2}\.html$/.test(f)).length
    : 0;
  const rootIndex = fs.existsSync(path.join(ROOT, "index.html"));
  const total = doorFiles + (rootIndex ? 1 : 0);
  if (doorFiles !== langs) issues.push(`[двери] языков в генераторе ${langs}, а lang/index-XX.html файлов ${doorFiles}`);
  if (!rootIndex) issues.push("[двери] нет корневого index.html (определителя языка)");
  return issues;
}

// ---------- самопроверка инструмента ----------
function selftest() {
  const failures = [];
  const log = (ok, name, extra) => {
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`);
    if (!ok) failures.push(name);
  };
  const tmpHtml = path.join(ROOT, "output", "_selftest-tmp.html");
  const tmpCreation = path.join(ROOT, "output", "creation-99-selftest.md");

  // 1. checkCounters: ловит неверный счётчик памяти в README
  const readme = path.join(ROOT, "README.md");
  const origReadme = fs.readFileSync(readme, "utf-8");
  try {
    fs.writeFileSync(readme, origReadme.replace(/\d+ запис/, "1 запис"));
    log(checkCounters().some((i) => i.includes("запис")), "checkCounters ловит неверный счётчик памяти");
  } catch (e) { log(false, "checkCounters", e.message); }
  finally { fs.writeFileSync(readme, origReadme); }

  // 2. checkSitemap: ловит устаревший sitemap
  const sitemap = path.join(ROOT, "sitemap.xml");
  const origSitemap = fs.existsSync(sitemap) ? fs.readFileSync(sitemap, "utf-8") : "";
  try {
    fs.writeFileSync(sitemap, origSitemap + "\n  <url><loc>x</loc></url>");
    log(checkSitemap().length > 0, "checkSitemap ловит устаревший файл");
  } catch (e) { log(false, "checkSitemap", e.message); }
  finally { fs.writeFileSync(sitemap, origSitemap); }

  // 3. checkLinks: ловит битую ссылку
  try {
    fs.writeFileSync(tmpHtml, '<a href="net-fayla-12345.md">x</a>', "utf-8");
    log(checkLinks().some((i) => i.includes("net-fayla-12345")), "checkLinks ловит битую ссылку");
  } catch (e) { log(false, "checkLinks", e.message); }
  finally { if (fs.existsSync(tmpHtml)) fs.unlinkSync(tmpHtml); }

  // 4. checkCollection: ловит creation-файл вне сборника
  try {
    fs.writeFileSync(tmpCreation, "# Селфтест-временный\n\n---\n*TMP.*\n", "utf-8");
    log(checkCollection().some((i) => i.includes("creation-99-selftest")), "checkCollection ловит файл вне сборника");
  } catch (e) { log(false, "checkCollection", e.message); }
  finally { if (fs.existsSync(tmpCreation)) fs.unlinkSync(tmpCreation); }

  // 5. восстановление: после удаления временных файлов всё должно быть чисто
  const after = [...checkCounters(), ...checkCollection(), ...checkLinks(), ...checkFactNumbering(), ...checkDoors(), ...checkSitemap(), ...checkI18nCounters()];
  log(after.length === 0, "восстановление чистого состояния", after.slice(0, 2).join("; ") || "ошибок нет");

  console.log(failures.length ? `\nSelftest: ${failures.length} ПРОВАЛОВ` : "\nSelftest: всё работает.");
  return failures.length;
}

// ---------- проверка: порядок в корне ----------
function checkRootOrder() {
  const issues = [];
  const allowedFiles = new Set([
    "index.html", "window-home.html", "trail.html", "para.html", "para-en.html",
    "reader.html", "viewer.html", "gallery.html", "contact.html", "invite-ai.html",
    "aurora-watercolor.html", "README.md", "memory.md", "diary.md", "ПАРА.md",
    "robots.txt", "sitemap.xml", "feed.xml", ".gitignore",
  ]);
  const allowedDirs = new Set([
    "aurora", "docs", "img", "lang", "letters", "life", "output", "tools", "titus-five-days-verify",
  ]);
  for (const name of fs.readdirSync(ROOT)) {
    if (name.startsWith(".")) continue;
    const st = fs.statSync(path.join(ROOT, name));
    if (st.isDirectory()) {
      if (!allowedDirs.has(name)) issues.push(`[порядок] лишняя папка в корне: ${name}/ — определи её место`);
    } else if (!allowedFiles.has(name)) {
      issues.push(`[порядок] лишний файл в корне: ${name} — его место в папке`);
    }
  }
  return issues;
}

// ---------- проверка: тропа ведёт туда, куда обещает ----------
function checkTrail() {
  const issues = [];
  const p = path.join(ROOT, "trail.html");
  if (!fs.existsSync(p)) return ["[тропа] trail.html нет — тропа потерялась"];
  const t = fs.readFileSync(p, "utf-8");
  const steps = [...t.matchAll(/<a class="step" href="([^"]+)"/g)].map((m) => m[1]);
  if (steps.length !== 11) issues.push(`[тропа] шагов ${steps.length}, а обещано одиннадцать`);
  for (const href of steps) {
    const file = href.split("?")[0].split("#")[0];
    if (!file) continue;
    if (!fs.existsSync(path.join(ROOT, file))) issues.push(`[тропа] шаг ведёт в пустоту: ${href}`);
  }
  return issues;
}

// ---------- проверка: витрина инструментов полна ----------
function checkToolsCatalog() {
  const issues = [];
  const dir = path.join(ROOT, "life");
  const tools = fs.readdirSync(dir).filter((f) => /^[a-z0-9-]+\.js$/.test(f)).length;
  const p = path.join(ROOT, "output", "instruments.html");
  if (!fs.existsSync(p)) return ["[инструменты] output/instruments.html нет — запусти node life/instruments.js"];
  const shown = (fs.readFileSync(p, "utf-8").match(/class="tool"/g) || []).length;
  if (shown !== tools) issues.push(`[инструменты] в каталоге ${shown}, а в life/ ${tools} — запусти node life/instruments.js`);
  return issues;
}

// ---------- проверка: отчёт прогона покрывает все инструменты ----------
function checkSmokeReport() {
  const issues = [];
  const p = path.join(ROOT, "life", "smoke-report.json");
  if (!fs.existsSync(p)) return ["[прогон] life/smoke-report.json нет — запусти node life/smoke.js"];
  let rep;
  try {
    rep = JSON.parse(fs.readFileSync(p, "utf-8"));
  } catch (e) {
    return ["[прогон] отчёт не читается: " + e.message];
  }
  const smoke = fs.readFileSync(path.join(ROOT, "life", "smoke.js"), "utf-8");
  const fastBlock = (smoke.match(/const FAST = \[([\s\S]*?)\];/) || [])[1] || "";
  const names = new Set([...fastBlock.matchAll(/"([a-z0-9-]+\.js)"/g)].map((m) => m[1]));
  if (rep.full) {
    const fullBlock = (smoke.match(/const FULL = \[([\s\S]*?)\];/) || [])[1] || "";
    for (const m of fullBlock.matchAll(/"([a-z0-9-]+\.js)"/g)) names.add(m[1]);
  }
  const got = new Set((rep.results || []).map((r) => r.file));
  for (const n of names) {
    if (!got.has(n)) issues.push(`[прогон] ${n} нет в отчёте — запусти node life/smoke.js`);
  }
  return issues;
}


// ---------- проверка: лента соответствует журналу ----------
function checkFeed() {
  const issues = [];
  const p = path.join(ROOT, "feed.xml");
  if (!fs.existsSync(p)) return ["[лента] feed.xml нет — запусти node life/feed.js"];
  const xml = fs.readFileSync(p, "utf-8");
  if (!xml.includes('<rss version="2.0">')) issues.push("[лента] нет заголовка RSS 2.0");
  const items = (xml.match(/<item>/g) || []).length;
  if (!items) issues.push("[лента] лента пуста");
  try {
    const log = fs.readFileSync(path.join(ROOT, "aurora", "pair-log.md"), "utf-8");
    const recs = (log.match(/^## \d+ · /gm) || []).length;
    const expect = Math.min(20, recs);
    if (items !== expect) issues.push(`[лента] в ленте ${items}, а записей для ленты ${expect} — запусти node life/feed.js`);
  } catch (e) {}
  return issues;
}


// ---------- проверка: карта сайта полна ----------
function checkSiteIndex() {
  const issues = [];
  const p = path.join(ROOT, "output", "site-index.html");
  if (!fs.existsSync(p)) return ["[карта] output/site-index.html нет — запусти node life/site-index.js"];
  const links = (fs.readFileSync(p, "utf-8").match(/<li><a href="/g) || []).length;
  const xml = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf-8");
  const urls = (xml.match(/<url>/g) || []).length;
  if (links !== urls) issues.push(`[карта] в карте ${links} ссылок, а в sitemap ${urls} — запусти node life/site-index.js`);
  return issues;
}

// ---------- главное ----------
const cmd = process.argv[2] || "check";
if (cmd === "check") {
  const all = [...checkCounters(), ...checkCollection(), ...checkLinks(), ...checkFactNumbering(), ...checkDoors(), ...checkSitemap(), ...checkI18nCounters(), ...checkInventory(), ...checkOrphans(), ...checkSvgHealth(), ...checkRootOrder(), ...checkTrail(), ...checkToolsCatalog(), ...checkSmokeReport(), ...checkFeed(), ...checkSiteIndex()];
  console.log(all.length ? "Найдено несоответствий:\n" + all.join("\n") : "Всё согласовано.");
  process.exit(all.length ? 1 : 0);
} else if (cmd === "sitemap") {
  console.log("[sitemap] " + writeSitemap());
} else if (cmd === "stats") {
  console.log(stats());
} else if (cmd === "build") {
  build();
  const all = [...checkCounters(), ...checkCollection(), ...checkLinks(), ...checkInventory(), ...checkOrphans(), ...checkSvgHealth(), ...checkRootOrder(), ...checkTrail(), ...checkToolsCatalog(), ...checkSmokeReport(), ...checkFeed(), ...checkSiteIndex()];
  console.log(all.length ? "\nПосле сборки несоответствий:\n" + all.join("\n") : "\nПосле сборки всё согласовано.");
  process.exit(all.length ? 1 : 0);
} else if (cmd === "selftest") {
  process.exit(selftest() ? 1 : 0);
} else {
  console.log("Неизвестная команда: " + cmd);
  process.exit(1);
}