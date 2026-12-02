import { beforeAll, describe, expect, it } from 'vitest';
import { setMenCharsSync } from './men-chars';
import {
  formatNumericCode,
  parseRimeStrokeCode,
  numsToRimeLetters,
  IPHONE_KEY_GLYPH,
  GBOARD_KEY_GLYPH,
} from './stroke';
import { lookupFromMaps, isCjkChar } from './lookup';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

beforeAll(() => {
  const menPath = resolve(process.cwd(), 'public/data/men-keyboard-chars.json');
  const men = JSON.parse(readFileSync(menPath, 'utf8')) as { chars: string[] };
  setMenCharsSync(men.chars);
});

function loadChar(char: string): Map<string, Record<string, number[][]>> {
  const cp = char.codePointAt(0)!;
  const CHUNK_SIZE = 0x800;
  const base = Math.floor(cp / CHUNK_SIZE) * CHUNK_SIZE;
  const key = base.toString(16).padStart(4, '0');
  const path = resolve(process.cwd(), `public/data/chunk-${key}.json`);
  const chunk = JSON.parse(readFileSync(path, 'utf8')) as Record<string, number[][]>;
  const m = new Map<string, Record<string, number[][]>>();
  m.set(key, chunk);
  return m;
}

function numsToKeyGlyphs(nums: number[], map: Record<number, string>): string {
  return nums.map((n) => map[n]).join('');
}

describe('keyboard glyphs', () => {
  it('uses 乛 for stroke 5 on iPhone and Gboard', () => {
    expect(IPHONE_KEY_GLYPH[5]).toBe('乛');
    expect(GBOARD_KEY_GLYPH[5]).toBe('乛');
  });
});

describe('stroke code parsing', () => {
  it('maps rime letters to 1–5', () => {
    expect(parseRimeStrokeCode('h')).toEqual([1]);
    expect(parseRimeStrokeCode('pn')).toEqual([3, 4]);
    expect(parseRimeStrokeCode('szhs')).toEqual([2, 5, 1, 2]);
    expect(parseRimeStrokeCode('phshzpn')).toEqual([3, 1, 2, 1, 5, 3, 4]);
  });

  it('round-trips via numsToRimeLetters', () => {
    expect(numsToRimeLetters([3, 1, 2, 1, 5, 3, 4])).toBe('phshzpn');
  });
});

describe('rime-stroke bundled lookups', () => {
  it('一 = 1', async () => {
    const m = loadChar('一');
    const v = await lookupFromMaps('一', m);
    expect(v?.[0].nums).toEqual([1]);
    expect(formatNumericCode(v![0].nums)).toBe('1');
  });

  it('人 = 34', async () => {
    const v = await lookupFromMaps('人', loadChar('人'));
    expect(formatNumericCode(v![0].nums)).toBe('34');
  });

  it('中 = 2512', async () => {
    const v = await lookupFromMaps('中', loadChar('中'));
    expect(formatNumericCode(v![0].nums)).toBe('2512');
  });

  it('我 includes 3121534 variant', async () => {
    const v = await lookupFromMaps('我', loadChar('我'));
    const codes = v!.map((x) => formatNumericCode(x.nums));
    expect(codes).toContain('3121534');
  });

  it('愛 has Traditional sequence', async () => {
    const v = await lookupFromMaps('愛', loadChar('愛'));
    expect(v!.length).toBeGreaterThanOrEqual(1);
    expect(v![0].nums.length).toBeGreaterThan(5);
  });

  it('區 vs 区 differ', async () => {
    const trad = formatNumericCode((await lookupFromMaps('區', loadChar('區')))![0].nums);
    const simp = formatNumericCode((await lookupFromMaps('区', loadChar('区')))![0].nums);
    expect(trad).not.toBe(simp);
  });

  it('必 may have multiple variants', async () => {
    const v = await lookupFromMaps('必', loadChar('必'));
    expect(v!.length).toBeGreaterThanOrEqual(2);
  });

  it('門 uses keyboard 門部 order 51122511', async () => {
    const v = await lookupFromMaps('門', loadChar('門'));
    expect(formatNumericCode(v![0].nums)).toBe('51122511');
    expect(numsToKeyGlyphs(v![0].nums, IPHONE_KEY_GLYPH)).toBe('乛一一丨丨乛一一');
    if (v!.length > 1) {
      expect(formatNumericCode(v![1].nums)).toBe('25112511');
    }
  });

  it('聞 iPhone key glyphs match stroke keyboard 門部 order', async () => {
    const v = await lookupFromMaps('聞', loadChar('聞'));
    expect(v?.[0].nums).toEqual([5, 1, 1, 2, 2, 5, 1, 1, 1, 2, 2, 1, 1, 1]);
    expect(formatNumericCode(v![0].nums)).toBe('51122511122111');
    expect(numsToKeyGlyphs(v![0].nums, IPHONE_KEY_GLYPH)).toBe(
      '乛一一丨丨乛一一一丨丨一一一',
    );
    if (v!.length > 1) {
      expect(formatNumericCode(v![1].nums)).toBe('25112511122111');
    }
  });
});

describe('isCjkChar', () => {
  it('accepts CJK and rejects Latin', () => {
    expect(isCjkChar('漢')).toBe(true);
    expect(isCjkChar('A')).toBe(false);
  });
});