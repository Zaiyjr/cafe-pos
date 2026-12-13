// Design guardrails: ห้าม hex ตรง / palette เก่า / ตัวเล็กกว่า 12px / น้ำหนักฟอนต์ที่ไม่ได้โหลด / rounded-3xl / shadow arbitrary ใน src/
// รัน: npm run check:design (exit 1 ถ้าพบการละเมิด) — ข้อยกเว้นเดียวคือไฟล์ token กับ SVG โลโก้ Google อย่างเป็นทางการ
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, 'src');
const EXTENSIONS = new Set(['.ts', '.tsx', '.css']);

// ไฟล์ที่อนุญาตให้มี hex: globals.css คือที่นิยาม tokens เอง, googleButton มีสีโลโก้ G อย่างเป็นทางการ
const HEX_ALLOWED_FILES = new Set(['src/app/globals.css', 'src/components/googleButton.tsx']);

const LEGACY_PALETTE =
  '(?:slate|gray|zinc|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)';

const RULES = [
  {
    id: 'hardcoded-hex',
    description: 'ห้าม hex ตรงในโค้ด (ใช้ semantic tokens ใน globals.css แทน)',
    skipFiles: HEX_ALLOWED_FILES,
    test: (line) => /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/.test(line),
  },
  {
    id: 'legacy-palette',
    description: 'ห้าม palette เก่า (slate/gray/blue/…) — ใช้ semantic tokens (page/surface/ink/brand/…)',
    test: (line) => new RegExp('\\b(?:bg|text|border|ring|divide|placeholder|from|to|via|shadow|fill|stroke|outline|accent|caret)-' + LEGACY_PALETTE + '-\\d+').test(line),
  },
  {
    id: 'tiny-text',
    description: 'ห้ามขนาดตัวอักษรต่ำกว่า 12px (text-[Npx] ที่ N<12) — ใช้ text-caption เป็นขั้นต่ำ',
    test: (line) => {
      for (const match of line.matchAll(/text-\[(\d+(?:\.\d+)?)px\]/g)) {
        if (Number(match[1]) < 12) return true;
      }
      return false;
    },
  },
  {
    id: 'unloaded-font-weight',
    description: 'ห้าม font-black/font-extrabold (Noto Sans Lao โหลดถึง 700 เท่านั้น) — ใช้ font-bold แทน',
    test: (line) => /\bfont-(?:black|extrabold)\b/.test(line),
  },
  {
    id: 'oversized-radius',
    description: 'ห้าม rounded-3xl (radius สูงสุดของระบบคือ rounded-2xl/modals ใช้ rounded-xl)',
    test: (line) => /\brounded-3xl\b/.test(line),
  },
  {
    id: 'arbitrary-shadow',
    description: 'ห้าม shadow arbitrary — ใช้ shadow-card/pop/modal จาก tokens',
    test: (line) => /\bshadow-\[/.test(line),
  },
];

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

const violations = [];
let scanned = 0;
for (const file of walk(SRC_DIR)) {
  const rel = relative(ROOT, file).split('\\').join('/');
  const ext = file.slice(file.lastIndexOf('.'));
  if (!EXTENSIONS.has(ext)) continue;
  scanned++;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, index) => {
    for (const rule of RULES) {
      if (rule.skipFiles && rule.skipFiles.has(rel)) continue;
      if (rule.test(line)) {
        violations.push({ rule: rule.id, file: rel, line: index + 1, text: line.trim().slice(0, 160) });
      }
    }
  });
}

if (violations.length > 0) {
  console.error(`Design guardrails FAILED: ${violations.length} violation(s) in ${scanned} files`);
  for (const rule of RULES) {
    const found = violations.filter((v) => v.rule === rule.id);
    if (found.length === 0) continue;
    console.error(`\n[${rule.id}] ${rule.description}`);
    for (const v of found) console.error(`  ${v.file}:${v.line}  ${v.text}`);
  }
  process.exit(1);
}

console.log(`Design guardrails passed: ${scanned} files scanned, 0 violations.`);
