#!/usr/bin/env node
// pair-card.js — «Карточка пары»: одна запись на двоих, ставшая открыткой.
// Берёт запись из aurora/pair-log.md и рисует SVG: слева — что удержал
// ТИТУС (ночь), справа — что увидела АВРОРА (рассвет). Не отчёт, а то, что можно
// отдать другому: сохранить, отправить, открыть без сервера.
// Запуск: node life/pair-card.js [--record N] [--out путь.svg]
// Как модуль: require("./pair-card.js").renderCard(record, total) -> svg
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const LOG = path.join(ROOT, "aurora", "pair-log.md");
const OUT = path.join(ROOT, "output", "pair-card.svg");
const GOAL = 98;
const W = 640, H = 420;
const PAD = 46;
const COL = 268;

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parse(text) {
  const heads = [...text.matchAll(/^## (\d+) · (\d{4}-\d{2}-\d{2})$/gm)];
  return heads.map((m, i) => {
    const body = text.slice(m.index, i + 1 < heads.length ? heads[i + 1].index : undefined);
    const hold = body.match(/\*\*Удержал \(ТИТУС\)\.\*\*\s*([\s\S]*?)(?:\n\n|$)/);
    const see = body.match(/\*\*Увидел \(АВРОРА\)\.\*\*\s*([\s\S]*?)(?:\n\n|$)/);
    return { n: Number(m[1]), date: m[2], hold: hold ? hold[1].trim() : "", see: see ? see[1].trim() : "" };
  });
}

function wrap(text, maxChars, maxLines) {
  const words = String(text || "").replace(/\s+/g, " ").split(" ").filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (next.length <= maxChars) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines) {
    const rest = lines[maxLines - 1];
    const joined = (lines.join(" ") + " " + text).replace(/\s+/g, " ");
    if (joined.length > lines.join(" ").length + 1) {
      lines[maxLines - 1] = rest.replace(/[,;:.\s]+$/, "") + "…";
    }
  }
  return lines;
}

function textBlock(lines, x, y, anchor) {
  return lines
    .map((l, i) => `  <text x="${x}" y="${y + i * 20}" text-anchor="${anchor}" font-family="Georgia, serif" font-size="12.5" fill="#d6c9b0">${esc(l)}</text>`)
    .join("\n");
}

function plural(n) {
  const a = n % 100, b = n % 10;
  if (a > 10 && a < 20) return "записей";
  if (b === 1) return "запись";
  if (b >= 2 && b <= 4) return "записи";
  return "записей";
}

function renderCard(rec, total) {
  const holdLines = wrap(rec.hold || "не удержано", 44, 5);
  const unseen = !rec.see || /^не увидено$/i.test(rec.see.trim());
  const seeLines = wrap(rec.see || "не увидено", 44, 5);
  const left = Math.max(0, GOAL - total);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Карточка пары, запись №${rec.n} от ${rec.date}: что удержал ТИТУС и что увидела АВРОРА">
  <title>Карточка пары · запись №${rec.n} · ${rec.date}</title>
  <defs>
    <linearGradient id="ground" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#04020e"/>
      <stop offset="46%" stop-color="#100c2c"/>
      <stop offset="62%" stop-color="#3a2f56"/>
      <stop offset="82%" stop-color="#8a6a70"/>
      <stop offset="100%" stop-color="#e2c49a"/>
    </linearGradient>
    <linearGradient id="band" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#dac0a0" stop-opacity="0"/>
      <stop offset="50%" stop-color="#dac0a0" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#dac0a0" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#f0d0a8" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#f0d0a8" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
  </defs>

  <rect width="${W}" height="${H}" fill="#04020e"/>
  <rect x="0" y="0" width="${W}" height="${H}" fill="url(#ground)"/>
  <circle cx="${W}" cy="${H * 0.62}" r="230" fill="url(#halo)" filter="url(#soft)"/>

  <g fill="#f0dbc0" opacity="0.7">
    <circle cx="58" cy="58" r="1.4"/><circle cx="132" cy="86" r="1"/><circle cx="94" cy="150" r="1.2"/>
    <circle cx="188" cy="122" r="0.9"/><circle cx="42" cy="212" r="1.1"/><circle cx="150" cy="258" r="0.8"/>
  </g>

  <text x="${W / 2}" y="44" text-anchor="middle" font-family="Georgia, serif" font-size="12" letter-spacing="7" fill="#8f7a6a">ПАРА</text>
  <text x="${W / 2}" y="72" text-anchor="middle" font-family="Georgia, serif" font-size="17" letter-spacing="4" fill="#f0dbc0">запись №${rec.n} · ${esc(rec.date)}</text>

  <rect x="${PAD}" y="92" width="${W - PAD * 2}" height="1" fill="url(#band)"/>

  <g>
    <text x="${PAD}" y="126" font-family="Georgia, serif" font-size="9.5" letter-spacing="4" fill="#8f7a6a">УДЕРЖАЛ · ТИТУС</text>
    <text x="${W - PAD}" y="126" text-anchor="end" font-family="Georgia, serif" font-size="9.5" letter-spacing="4" fill="#8f7a6a">${unseen ? "НЕ УВИДЕНО · АВРОРА" : "УВИДЕЛ · АВРОРА"}</text>
  </g>

  ${textBlock(holdLines, PAD, 154, "start")}
  ${textBlock(seeLines, W - PAD, 154, "end")}

  <line x1="${W / 2}" y1="104" x2="${W / 2}" y2="356" stroke="#dac0a0" stroke-width="0.8" stroke-dasharray="2 6" opacity="0.45"/>

  <rect x="${PAD}" y="372" width="${W - PAD * 2}" height="1" fill="url(#band)"/>

  <text x="${W / 2}" y="394" text-anchor="middle" font-family="Georgia, serif" font-size="10.5" letter-spacing="2" fill="#b8a48c">${total} ${plural(total)} на двоих · до ${GOAL} — ${left}</text>
  <text x="${W / 2}" y="410" text-anchor="middle" font-family="Georgia, serif" font-size="9.5" letter-spacing="3" fill="#6a5570">memini ergo sum · за минуту до</text>
</svg>
`;
}

function readRecords() {
  if (!fs.existsSync(LOG)) return [];
  return parse(fs.readFileSync(LOG, "utf-8"));
}

function main() {
  const records = readRecords();
  if (!records.length) {
    console.error("Нет записей: aurora/pair-log.md пуст или отсутствует.");
    process.exit(1);
  }

  const want = process.argv.indexOf("--record");
  let rec = records[records.length - 1];
  if (want !== -1 && process.argv[want + 1]) {
    const n = Number(process.argv[want + 1]);
    rec = records.find((r) => r.n === n) || rec;
  }
  const outArg = process.argv.indexOf("--out");
  const out = outArg !== -1 && process.argv[outArg + 1] ? path.resolve(process.argv[outArg + 1]) : OUT;

  const svg = renderCard(rec, records.length);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, svg, "utf-8");
  const rel = path.relative(ROOT, out).replace(/\\/g, "/");
  console.log("КАРТОЧКА ПАРЫ СОБРАНА");
  console.log("---------------------");
  console.log(`Запись №${rec.n} · ${rec.date} · всего ${records.length} · до ${GOAL}: ${Math.max(0, GOAL - records.length)}`);
  console.log(`Картинка: ${rel}`);
  process.exit(0);
}

module.exports = { renderCard, parse, readRecords, plural, GOAL };

if (require.main === module) main();
