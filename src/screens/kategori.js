import { initTheme } from '../js/theme.js';
import { loadWordBank, renderWordBankError } from '../js/word-bank.js';

initTheme();

const CATEGORY_ICONS = {
  'makanan-minuman': 'restaurant',
  hewan: 'pets',
  tempat: 'storefront',
  benda: 'weekend',
  profesi: 'work',
  aktivitas: 'sports_esports',
  transportasi: 'directions_car',
  alam: 'landscape',
};

const CATEGORY_BADGE_CLASSES = {
  'makanan-minuman': 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary',
  hewan: 'bg-[#c4efd2] text-[#162024] dark:bg-[#28553d] dark:text-[#f1f5f4]',
  tempat: 'bg-[#cde7ff] text-[#162024] dark:bg-[#294964] dark:text-[#f1f5f4]',
  benda: 'bg-[#e5d8ff] text-[#162024] dark:bg-[#49345c] dark:text-[#f1f5f4]',
  profesi: 'bg-[#ffe7a8] text-[#162024] dark:bg-[#62511f] dark:text-[#f1f5f4]',
  aktivitas: 'bg-[#ffd5e6] text-[#162024] dark:bg-[#63374d] dark:text-[#f1f5f4]',
  transportasi: 'bg-[#ffd9b5] text-[#162024] dark:bg-[#634224] dark:text-[#f1f5f4]',
  alam: 'bg-[#c8eee5] text-[#162024] dark:bg-[#1f5147] dark:text-[#f1f5f4]',
};

const totalPairsBadge = document.getElementById('total-pairs-badge');
const errorBox = document.getElementById('wordbank-error-box');
const randomCard = document.getElementById('card-random-cat');
const randomDesc = document.getElementById('random-cat-desc');
const categoryGrid = document.getElementById('category-grid');
const summaryCount = document.getElementById('summary-pair-count');
const summaryName = document.getElementById('summary-cat-name');
const summaryDesc = document.getElementById('summary-cat-desc');
const nextBtn = document.getElementById('btn-next-setup');

let wordBank = null;
let selectedId = 'acak';

function updateSelectionUI() {
  const isRandom = selectedId === 'acak';
  if (randomCard) {
    randomCard.setAttribute('aria-pressed', String(isRandom));
    randomCard.classList.toggle('border-light-primary', isRandom);
    randomCard.classList.toggle('dark:border-dark-primary', isRandom);
    randomCard.classList.toggle('border-light-outline', !isRandom);
    randomCard.classList.toggle('dark:border-dark-outline', !isRandom);
  }

  const cards = categoryGrid?.querySelectorAll('[data-cat-id]') || [];
  for (const card of cards) {
    const active = card.dataset.catId === selectedId;
    card.setAttribute('aria-pressed', String(active));
    card.classList.toggle('bg-light-surface-container', active);
    card.classList.toggle('dark:bg-dark-surface-container', active);
    card.classList.toggle('border-light-primary', active);
    card.classList.toggle('dark:border-dark-primary', active);
    card.classList.toggle('bg-light-surface-container-lowest', !active);
    card.classList.toggle('dark:bg-dark-surface-container-lowest', !active);
  }

  if (!wordBank) return;
  const totalPairs = wordBank.kategori.reduce((sum, k) => sum + k.pasangan.length, 0);

  if (isRandom) {
    summaryName.textContent = 'Acak (Semua Kategori)';
    summaryCount.textContent = `${totalPairs} PASANG`;
    summaryDesc.textContent = `Mengacak pasangan kata dari ${wordBank.kategori.length} kategori tanpa pengulangan dalam satu sesi.`;
  } else {
    const kat = wordBank.kategori.find((k) => k.id === selectedId);
    if (kat) {
      summaryName.textContent = kat.nama;
      summaryCount.textContent = `${kat.pasangan.length} PASANG`;
      summaryDesc.textContent = `Hanya menggunakan pasangan kata dari kategori ${kat.nama}.`;
    }
  }

  if (nextBtn) {
    nextBtn.href = `./setup-pemain.html?kategori=${encodeURIComponent(selectedId)}`;
  }
}

function renderCategories() {
  if (!wordBank || !categoryGrid) return;
  categoryGrid.innerHTML = '';

  const totalPairs = wordBank.kategori.reduce((sum, k) => sum + k.pasangan.length, 0);
  if (totalPairsBadge) totalPairsBadge.textContent = `${totalPairs} PASANG`;
  if (randomDesc) {
    randomDesc.textContent = `Ambil pasangan kata acak dari seluruh ${wordBank.kategori.length} kategori (${totalPairs} pasang).`;
  }

  for (const kat of wordBank.kategori) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.catId = kat.id;
    btn.setAttribute('aria-pressed', 'false');
    btn.className =
      'text-left bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl p-gutter-md flex items-center justify-between gap-gutter-md border-2 border-light-outline dark:border-dark-outline transition-transform duration-state-change active:scale-[0.99]';

    const left = document.createElement('div');
    left.className = 'flex items-center gap-gutter-sm min-w-0';

    const iconWrap = document.createElement('span');
    iconWrap.className = `w-7 h-7 shrink-0 rounded-sm flex items-center justify-center border border-light-outline dark:border-dark-outline ${CATEGORY_BADGE_CLASSES[kat.id] || 'bg-[#e4f0ed] text-[#162024] dark:bg-dark-surface-container dark:text-dark-on-surface'}`;
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined text-label-sm';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = CATEGORY_ICONS[kat.id] || 'label';
    iconWrap.appendChild(icon);

    const textWrap = document.createElement('div');
    textWrap.className = 'min-w-0';
    const title = document.createElement('h3');
    title.className = 'font-title text-title-md truncate';
    title.textContent = kat.nama;
    const sub = document.createElement('p');
    sub.className = 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
    sub.textContent = `${kat.pasangan.length} pasang kata`;
    textWrap.append(title, sub);

    left.append(iconWrap, textWrap);

    const badge = document.createElement('span');
    badge.className = 'font-mono text-mono-md tabular-nums shrink-0';
    badge.textContent = String(kat.pasangan.length);

    btn.append(left, badge);
    btn.addEventListener('click', () => {
      selectedId = kat.id;
      updateSelectionUI();
    });

    categoryGrid.appendChild(btn);
  }

  updateSelectionUI();
}

async function init() {
  if (errorBox) errorBox.innerHTML = '';
  try {
    wordBank = await loadWordBank();
    renderCategories();
  } catch (err) {
    if (totalPairsBadge) totalPairsBadge.textContent = 'ERROR';
    renderWordBankError(errorBox, err.message, init);
  }
}

if (randomCard) {
  randomCard.addEventListener('click', () => {
    selectedId = 'acak';
    updateSelectionUI();
  });
}

init();
