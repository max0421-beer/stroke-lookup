/** Rime encodes 門 with 丨乛一一丨乛一一 (25112511); stroke keyboards use 乛一一丨丨乛一一 (51122511). */
export const RIME_MEN_PREFIX = [2, 5, 1, 1, 2, 5, 1, 1] as const;
export const KEYBOARD_MEN_PREFIX = [5, 1, 1, 2, 2, 5, 1, 1] as const;

function startsWithMenRime(nums: number[]): boolean {
  if (nums.length < RIME_MEN_PREFIX.length) return false;
  return RIME_MEN_PREFIX.every((n, i) => nums[i] === n);
}

export function reorderMenRimePrefix(nums: number[]): number[] | null {
  if (!startsWithMenRime(nums)) return null;
  return [...KEYBOARD_MEN_PREFIX, ...nums.slice(RIME_MEN_PREFIX.length)];
}

/** Put keyboard 門部 order first; keep original rime order as alternate variants. */
export function applyMenKeyboardVariants(
  char: string,
  variants: number[][],
  menChars: ReadonlySet<string>,
): number[][] {
  if (!menChars.has(char) || variants.length === 0) return variants;
  const seen = new Set<string>();
  const out: number[][] = [];
  const add = (nums: number[]) => {
    const key = nums.join(',');
    if (seen.has(key)) return;
    seen.add(key);
    out.push(nums);
  };
  for (const nums of variants) {
    const keyboard = reorderMenRimePrefix(nums);
    if (keyboard) add(keyboard);
  }
  for (const nums of variants) add(nums);
  return out;
}