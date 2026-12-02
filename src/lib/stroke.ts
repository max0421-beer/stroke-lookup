/** Rime stroke codes → standard 1–5 numeric stroke types. */
export const STROKE_LETTER_TO_NUM: Record<string, number> = {
  h: 1,
  s: 2,
  p: 3,
  n: 4,
  z: 5,
};

export const STROKE_NAMES_ZH: Record<number, string> = {
  1: '橫',
  2: '豎',
  3: '撇',
  4: '點',
  5: '折',
};

export const STROKE_NAMES_EN: Record<number, string> = {
  1: 'H',
  2: 'V',
  3: 'P',
  4: 'D',
  5: 'Z',
};

/** iPhone 筆畫鍵盤 glyphs (current iOS Traditional stroke keyboard). */
export const IPHONE_KEY_GLYPH: Record<number, string> = {
  1: '一',
  2: '丨',
  3: '丿',
  4: '丶',
  5: '乛',
};

/** Gboard 筆畫鍵盤 glyphs (documented layout). */
export const GBOARD_KEY_GLYPH: Record<number, string> = {
  1: '一',
  2: '丨',
  3: '丿',
  4: '丶',
  5: '乛',
};

export const WILDCARD_GLYPH = '*';
export const TIP_HIGHLIGHT_COUNT = 6;

export function parseRimeStrokeCode(code: string): number[] | null {
  const nums: number[] = [];
  for (const ch of code) {
    const n = STROKE_LETTER_TO_NUM[ch];
    if (n === undefined) return null;
    nums.push(n);
  }
  return nums.length ? nums : null;
}

export function numsToRimeLetters(nums: number[]): string {
  const inv: Record<number, string> = { 1: 'h', 2: 's', 3: 'p', 4: 'n', 5: 'z' };
  return nums.map((n) => inv[n] ?? '?').join('');
}

export function formatNumericCode(nums: number[]): string {
  return nums.join('');
}

export interface StrokeVariant {
  nums: number[];
  label?: string;
}