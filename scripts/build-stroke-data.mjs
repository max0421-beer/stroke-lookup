#!/usr/bin/env node
/**
 * Download rime-stroke stroke.dict.yaml and emit chunked JSON for offline lookup.
 * Codes: h=1 橫, s=2 豎, p=3 撇, n=4 點/捺, z=5 折
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { writeMenCharList } from './build-men-radical-set.mjs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '../public/data');
const CHUNK_SIZE = 0x800; // 2048 code points per chunk
const DICT_URL =
  'https://raw.githubusercontent.com/rime/rime-stroke/master/stroke.dict.yaml';

const LETTER_TO_NUM = { h: 1, s: 2, p: 3, n: 4, z: 5 };

function codeToNums(code) {
  const nums = [];
  for (const ch of code) {
    const n = LETTER_TO_NUM[ch];
    if (n === undefined) return null;
    nums.push(n);
  }
  return nums;
}

function chunkKey(cp) {
  const base = Math.floor(cp / CHUNK_SIZE) * CHUNK_SIZE;
  return base.toString(16).padStart(4, '0');
}

async function fetchDict() {
  const res = await fetch(DICT_URL);
  if (!res.ok) throw new Error(`Failed to fetch dict: ${res.status}`);
  return res.text();
}

function parseDict(yaml) {
  const map = new Map(); // char -> array of num arrays
  let inBody = false;
  for (const line of yaml.split('\n')) {
  if (line.trim() === '...') {
    inBody = true;
    continue;
  }
    if (!inBody) continue;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const tab = trimmed.indexOf('\t');
    if (tab <= 0) continue;
    const char = trimmed.slice(0, tab);
    if ([...char].length !== 1) continue;
    const raw = trimmed.slice(tab + 1).trim().split(/\s+/)[0];
    const nums = codeToNums(raw);
    if (!nums?.length) continue;
    let list = map.get(char);
    if (!list) {
      list = [];
      map.set(char, list);
    }
    const key = nums.join(',');
    if (!list.some((a) => a.join(',') === key)) list.push(nums);
  }
  return map;
}

function buildChunks(map) {
  const chunks = new Map();
  for (const [char, variants] of map) {
    const cp = char.codePointAt(0);
    if (cp === undefined) continue;
    const key = chunkKey(cp);
    if (!chunks.has(key)) chunks.set(key, {});
    chunks.get(key)[char] = variants;
  }
  return chunks;
}

function main() {
  return (async () => {
    mkdirSync(OUT_DIR, { recursive: true });
    console.log('Fetching rime-stroke stroke.dict.yaml…');
    const yaml = await fetchDict();
    const map = parseDict(yaml);
    console.log(`Parsed ${map.size} characters`);
    const chunks = buildChunks(map);
    const manifest = {
      version: 2,
      chunkSize: CHUNK_SIZE,
      source: 'rime-stroke',
      sourceUrl: 'https://github.com/rime/rime-stroke',
      licence: 'LGPL-3.0 (Rime schema); stroke data from CNS11643 / community extensions per rime-stroke README',
      chunks: {},
    };
    let totalBytes = 0;
    for (const [key, data] of [...chunks.entries()].sort()) {
      const json = JSON.stringify(data);
      totalBytes += json.length;
      const path = resolve(OUT_DIR, `chunk-${key}.json`);
      writeFileSync(path, json);
      manifest.chunks[key] = `chunk-${key}.json`;
    }
    writeFileSync(
      resolve(OUT_DIR, 'manifest.json'),
      JSON.stringify(manifest, null, 0),
    );
    writeFileSync(
      resolve(OUT_DIR, 'meta.json'),
      JSON.stringify(
        {
          charCount: map.size,
          chunkCount: chunks.size,
          approxBytes: totalBytes,
        },
        null,
        2,
      ),
    );
    console.log(`Wrote ${chunks.size} chunks (~${(totalBytes / 1e6).toFixed(1)} MB raw JSON)`);
    await writeMenCharList(map);
  })();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});