#!/usr/bin/env node
/**
 * Characters whose leading strokes are the 門 component in rime (25112511) and should
 * use keyboard order 51122511 first. Filters false positives via Unihan kRSUnicode.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = resolve(__dirname, '.cache');
const UNIHAN_ZIP = resolve(CACHE_DIR, 'Unihan.zip');
const OUT_PATH = resolve(__dirname, '../public/data/men-keyboard-chars.json');
const RIME_MEN = [2, 5, 1, 1, 2, 5, 1, 1];
const EXTRA_CHARS = new Set(['問']);

function ensureUnihanZip() {
  mkdirSync(CACHE_DIR, { recursive: true });
  if (!existsSync(UNIHAN_ZIP)) {
    execFileSync(
      'curl',
      ['-fsSL', 'https://www.unicode.org/Public/UNIDATA/Unihan.zip', '-o', UNIHAN_ZIP],
      { stdio: 'inherit' },
    );
  }
}

async function loadRsUnicode() {
  ensureUnihanZip();
  const proc = execFileSync(
    'unzip',
    ['-p', UNIHAN_ZIP, 'Unihan_IRGSources.txt'],
    { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 },
  );
  const map = new Map();
  const lines = proc.toString('utf8').split('\n');
  for (const line of lines) {
    if (!line.includes('\tkRSUnicode\t')) continue;
    const [u, field, value] = line.split('\t');
    if (field !== 'kRSUnicode') continue;
    const cp = parseInt(u.slice(2), 16);
    map.set(String.fromCodePoint(cp), value.trim());
  }
  return map;
}

function isMenFamilyChar(char, rs) {
  if (char === '門' || EXTRA_CHARS.has(char)) return true;
  const r = rs.get(char);
  if (!r) return false;
  return (
    r.startsWith('169.') || r.startsWith('128.') || r.startsWith('61.')
  );
}

export async function buildMenCharList(strokeMap) {
  const rs = await loadRsUnicode();
  const chars = [];
  for (const [char, variants] of strokeMap) {
    const hasMen = variants.some(
      (v) =>
        v.length >= RIME_MEN.length &&
        RIME_MEN.every((n, i) => v[i] === n),
    );
    if (!hasMen) continue;
    if (isMenFamilyChar(char, rs)) chars.push(char);
  }
  chars.sort();
  return chars;
}

export async function writeMenCharList(strokeMap) {
  const chars = await buildMenCharList(strokeMap);
  writeFileSync(
    OUT_PATH,
    JSON.stringify({ count: chars.length, chars, version: 1 }, null, 0),
  );
  console.log(`Wrote men-keyboard-chars.json (${chars.length} characters)`);
  return chars;
}