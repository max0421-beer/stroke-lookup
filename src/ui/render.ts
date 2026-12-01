import type { StrokeVariant } from '../lib/stroke';
import {
  formatNumericCode,
  GBOARD_KEY_GLYPH,
  IPHONE_KEY_GLYPH,
  STROKE_NAMES_ZH,
  TIP_HIGHLIGHT_COUNT,
} from '../lib/stroke';

export type Platform = 'iphone' | 'gboard';

function glyphsFor(nums: number[], platform: Platform): string[] {
  const map = platform === 'iphone' ? IPHONE_KEY_GLYPH : GBOARD_KEY_GLYPH;
  return nums.map((n) => map[n] ?? '?');
}

export function buildCopyText(
  char: string,
  variants: StrokeVariant[],
  platform: Platform,
): string {
  const lines = variants.map((v) => {
    const label = v.label ? `${v.label} ` : '';
    const g = glyphsFor(v.nums, platform).join(' ');
    const num = formatNumericCode(v.nums);
    return `${char} ${label}${g} (${num})`;
  });
  return lines.join('\n');
}

export function renderStrokeRow(
  nums: number[],
  platform: Platform,
  highlightPrefix = TIP_HIGHLIGHT_COUNT,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'stroke-keys';
  nums.forEach((n, idx) => {
    const key = document.createElement('span');
    key.className = 'key-glyph';
    if (idx < highlightPrefix) key.classList.add('key-glyph--tip');
    key.setAttribute('role', 'button');
    key.setAttribute('tabindex', '0');
    const glyph =
      platform === 'iphone' ? IPHONE_KEY_GLYPH[n] : GBOARD_KEY_GLYPH[n];
    key.textContent = glyph ?? '?';
    key.title = `${STROKE_NAMES_ZH[n] ?? ''} (${n})`;
    wrap.appendChild(key);
  });
  return wrap;
}

export function renderVariantBlock(
  char: string,
  variant: StrokeVariant,
  platform: Platform,
): HTMLElement {
  const block = document.createElement('div');
  block.className = 'variant-block';
  if (variant.label) {
    const tag = document.createElement('p');
    tag.className = 'variant-label';
    tag.textContent = variant.label;
    block.appendChild(tag);
  }
  const meta = document.createElement('p');
  meta.className = 'variant-meta';
  meta.innerHTML = `數字碼 <strong>${formatNumericCode(variant.nums)}</strong> · 共 <strong>${variant.nums.length}</strong> 劃 <span class="hint-en">(numeric code · stroke count)</span>`;
  block.appendChild(meta);
  block.appendChild(renderStrokeRow(variant.nums, platform));
  const tip = document.createElement('p');
  tip.className = 'tip-line';
  const hl = Math.min(TIP_HIGHLIGHT_COUNT, variant.nums.length);
  tip.innerHTML = `提示：通常只需前 <strong>${hl}</strong> 劃（高亮鍵）即可在候選字中找到「${char}」。<span class="hint-en">Often only the first few strokes are needed.</span>`;
  block.appendChild(tip);
  return block;
}