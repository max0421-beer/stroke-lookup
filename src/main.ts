import './style.css';
import { lookupText } from './lib/lookup';
import {
  buildCopyText,
  renderVariantBlock,
  type Platform,
} from './ui/render';
import { registerSW } from 'virtual:pwa-register';

const RECENT_KEY = 'stroke-lookup-recent-v1';
const THEME_KEY = 'stroke-lookup-theme';
const MAX_RECENT = 12;

registerSW({ immediate: true });

const queryInput = document.getElementById('query-input') as HTMLTextAreaElement;
const resultsEl = document.getElementById('results')!;
const statusMsg = document.getElementById('status-msg')!;
const recentList = document.getElementById('recent-list')!;
const themeToggle = document.getElementById('theme-toggle')!;
const aboutBtn = document.getElementById('about-btn')!;
const aboutDialog = document.getElementById('about-dialog') as HTMLDialogElement;

let platform: Platform = 'iphone';
let debounce: ReturnType<typeof setTimeout> | undefined;

function loadRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
}

function saveRecent(query: string) {
  const trimmed = query.trim();
  if (!trimmed) return;
  const list = loadRecent().filter((q) => q !== trimmed);
  list.unshift(trimmed);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
  renderRecent();
}

function renderRecent() {
  recentList.innerHTML = '';
  for (const q of loadRecent()) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recent-chip';
    btn.textContent = q;
    btn.addEventListener('click', () => {
      queryInput.value = q;
      void runLookup(q);
    });
    li.appendChild(btn);
    recentList.appendChild(li);
  }
}

function applyTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeToggle.textContent = dark ? '🌙' : '☀️';
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
}

function initTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(stored ? stored === 'dark' : prefersDark);
}

document.querySelectorAll<HTMLButtonElement>('.platform-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    platform = btn.dataset.platform as Platform;
    document.querySelectorAll('.platform-btn').forEach((b) => b.classList.remove('platform-btn--active'));
    btn.classList.add('platform-btn--active');
    void runLookup(queryInput.value);
  });
});

themeToggle.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  applyTheme(dark);
});

aboutBtn.addEventListener('click', () => aboutDialog.showModal());

async function runLookup(text: string) {
  const value = text.trim();
  resultsEl.innerHTML = '';
  statusMsg.hidden = true;
  if (!value) return;

  resultsEl.classList.add('results--loading');
  try {
    const rows = await lookupText(value);
    resultsEl.classList.remove('results--loading');

    const skipped = rows.filter((r) => r.kind === 'skip');
    if (skipped.length) {
      statusMsg.hidden = false;
      statusMsg.textContent = `已略過非中文：${skipped.map((s) => s.char).join(' ')}`;
    }

    let anyCjk = false;
    for (const row of rows) {
      if (row.kind === 'skip') continue;
      anyCjk = true;
      const card = document.createElement('article');
      card.className = 'char-card';

      const head = document.createElement('div');
      head.className = 'char-card__head';
      const big = document.createElement('span');
      big.className = 'char-big';
      big.textContent = row.char;
      head.appendChild(big);

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-small';
      copyBtn.textContent = '複製';
      copyBtn.addEventListener('click', async () => {
        if (row.kind !== 'ok' || !row.variants) return;
        const t = buildCopyText(row.char, row.variants, platform);
        await navigator.clipboard.writeText(t);
        copyBtn.textContent = '已複製';
        setTimeout(() => {
          copyBtn.textContent = '複製';
        }, 1200);
      });
      head.appendChild(copyBtn);
      card.appendChild(head);

      if (row.kind === 'missing') {
        const p = document.createElement('p');
        p.className = 'missing';
        p.textContent = '暫無筆畫資料';
        card.appendChild(p);
      } else if (row.variants) {
        for (const v of row.variants) {
          card.appendChild(renderVariantBlock(row.char, v, platform));
        }
      }
      resultsEl.appendChild(card);
    }

    if (anyCjk) saveRecent(value);
  } catch (e) {
    resultsEl.classList.remove('results--loading');
    statusMsg.hidden = false;
    statusMsg.textContent = '載入失敗，請確認網路後重試（首次需下載字庫分片）。';
    console.error(e);
  }
}

queryInput.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => void runLookup(queryInput.value), 280);
});

initTheme();
renderRecent();