import type { StrokeVariant } from './stroke';
import { applyMenKeyboardVariants } from './men-gate';
import { loadMenChars } from './men-chars';

const CHUNK_SIZE = 0x800;
const BASE = import.meta.env.BASE_URL;

export interface Manifest {
  version: number;
  chunkSize: number;
  source: string;
  sourceUrl: string;
  licence: string;
  chunks: Record<string, string>;
}

type ChunkData = Record<string, number[][]>;

const chunkCache = new Map<string, ChunkData>();
let manifestPromise: Promise<Manifest> | null = null;

function chunkKeyForCodePoint(cp: number): string {
  const base = Math.floor(cp / CHUNK_SIZE) * CHUNK_SIZE;
  return base.toString(16).padStart(4, '0');
}

export function isCjkChar(char: string): boolean {
  if ([...char].length !== 1) return false;
  const cp = char.codePointAt(0)!;
  return (
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x20000 && cp <= 0x2a6df) ||
    (cp >= 0x2a700 && cp <= 0x2ebef) ||
    (cp >= 0x30000 && cp <= 0x323af) ||
    (cp >= 0xf900 && cp <= 0xfaff)
  );
}

export async function loadManifest(): Promise<Manifest> {
  if (!manifestPromise) {
    manifestPromise = fetch(`${BASE}data/manifest.json`).then((r) => {
      if (!r.ok) throw new Error('manifest load failed');
      return r.json() as Promise<Manifest>;
    });
  }
  return manifestPromise;
}

async function loadChunk(key: string): Promise<ChunkData> {
  if (chunkCache.has(key)) return chunkCache.get(key)!;
  const manifest = await loadManifest();
  const file = manifest.chunks[key];
  if (!file) {
    chunkCache.set(key, {});
    return {};
  }
  const data = (await fetch(`${BASE}data/${file}`).then((r) =>
    r.json(),
  )) as ChunkData;
  chunkCache.set(key, data);
  return data;
}

/** Variant labels when multiple sequences exist (heuristic). */
function labelVariants(
  _char: string,
  variants: number[][],
  opts?: { preserveOrder?: boolean },
): StrokeVariant[] {
  if (variants.length === 1) {
    return [{ nums: variants[0] }];
  }
  const sorted = opts?.preserveOrder
    ? variants
    : [...variants].sort(
        (a, b) => a.length - b.length || a.join().localeCompare(b.join()),
      );
  return sorted.map((nums, i) => ({
    nums,
    label:
      variants.length === 2
        ? i === 0
          ? '序列 A'
          : '序列 B'
        : `序列 ${String.fromCharCode(65 + i)}`,
  }));
}

async function variantsForChar(
  char: string,
  raw: number[][],
): Promise<StrokeVariant[]> {
  const menChars = await loadMenChars();
  const variants = applyMenKeyboardVariants(char, raw, menChars);
  return labelVariants(char, variants, {
    preserveOrder: menChars.has(char),
  });
}

export async function lookupCharacter(char: string): Promise<StrokeVariant[] | null> {
  const cp = char.codePointAt(0);
  if (cp === undefined) return null;
  const key = chunkKeyForCodePoint(cp);
  const chunk = await loadChunk(key);
  const variants = chunk[char];
  if (!variants?.length) return null;
  return variantsForChar(char, variants);
}

export async function lookupText(text: string): Promise<
  { char: string; kind: 'ok' | 'skip' | 'missing'; variants?: StrokeVariant[] }[]
> {
  const out: {
    char: string;
    kind: 'ok' | 'skip' | 'missing';
    variants?: StrokeVariant[];
  }[] = [];
  const keysNeeded = new Set<string>();
  for (const char of [...text]) {
    if (!isCjkChar(char)) {
      if (!/\s/.test(char)) out.push({ char, kind: 'skip' });
      continue;
    }
    const cp = char.codePointAt(0)!;
    keysNeeded.add(chunkKeyForCodePoint(cp));
  }
  await Promise.all([...keysNeeded].map((k) => loadChunk(k)));
  for (const char of [...text]) {
    if (!isCjkChar(char)) {
      if (!/\s/.test(char)) out.push({ char, kind: 'skip' });
      continue;
    }
    const variants = await lookupCharacter(char);
    if (variants) out.push({ char, kind: 'ok', variants });
    else out.push({ char, kind: 'missing' });
  }
  return out;
}

/** Test / Node helper: load all chunks (slow). */
export async function lookupFromMaps(
  char: string,
  chunks: Map<string, ChunkData>,
): Promise<StrokeVariant[] | null> {
  const cp = char.codePointAt(0)!;
  const key = chunkKeyForCodePoint(cp);
  const chunk = chunks.get(key);
  const variants = chunk?.[char];
  if (!variants?.length) return null;
  const menChars = await loadMenChars();
  const adjusted = applyMenKeyboardVariants(char, variants, menChars);
  return labelVariants(char, adjusted, { preserveOrder: menChars.has(char) });
}