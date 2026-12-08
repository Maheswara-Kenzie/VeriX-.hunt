import { initTheme } from '../js/theme.js';
import { storage } from '../js/storage.js';
import { loadWordBank, renderWordBankError } from '../js/word-bank.js';
import {
  MIN_PLAYERS,
  MAX_PLAYERS,
  MAX_PLAYER_NAME_LENGTH,
  validatePlayerName,
  validatePlayerList,
  getRoleBounds,
  normalizeRoleConfig,
  createGameState,
} from '../logic/game-logic.js';

initTheme();

const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
let categoryId = params.get('kategori') || 'acak';

const addPlayerForm = document.getElementById('add-player-form');
const playerInput = document.getElementById('player-name-input');
const playerListEl = document.getElementById('player-list');
const playerErrorEl = document.getElementById('player-error');
const emptyHintEl = document.getElementById('empty-players-hint');
const playerCountBadge = document.getElementById('player-count-badge');

const wordbankErrorBox = document.getElementById('wordbank-error-box');
const setupCategoryOptionsEl = document.getElementById('setup-category-options');

const wizardStepLabelEl = document.getElementById('wizard-step-label');
const wizardStepNumberEl = document.getElementById('wizard-step-number');
const wizardStepTitleEl = document.getElementById('wizard-step-title');
const wizardStepHintEl = document.getElementById('wizard-step-hint');
const wizardProgressEl = document.getElementById('wizard-progress');
const wizardBackBtn = document.getElementById('wizard-back');
const wizardNextBtn = document.getElementById('wizard-next');
const wizardSections = [
  document.getElementById('step-players'),
  document.getElementById('step-category'),
  document.getElementById('step-roles'),
  document.getElementById('step-voting'),
];
const wizardTitles = ['Daftar Pemain', 'Kategori Kata', 'Komposisi Peran', 'Metode Voting'];
const wizardHints = [
  'Tambahkan minimal 3 nama pemain yang valid.',
  'Pilih semua kategori atau satu kategori dari bank kata.',
  'Atur jumlah Undercover dan Mr. White untuk game ini.',
  'Pilih cara pemain memberikan suara sebelum mulai.',
];
const shortCategoryNames = {
  'makanan-minuman': 'Kuliner',
  hewan: 'Hewan',
  tempat: 'Tempat',
  benda: 'Benda',
  profesi: 'Profesi',
  aktivitas: 'Hobi',
  transportasi: 'Transportasi',
  alam: 'Alam',
};

const civilianCountEl = document.getElementById('civilian-count');
const undercoverCountEl = document.getElementById('undercover-count');
const ucSuggestionHintEl = document.getElementById('uc-suggestion-hint');
const ucMinusBtn = document.getElementById('uc-minus');
const ucPlusBtn = document.getElementById('uc-plus');
const mwToggleBtn = document.getElementById('mw-toggle');
const mwHintEl = document.getElementById('mw-hint');

const voteModeBtns = document.querySelectorAll('.vote-mode-btn');
const voteModeDescEl = document.getElementById('vote-mode-desc');
const startBtn = document.getElementById('btn-start-game');

let players = storage.getSavedPlayers();
let undercoverCount = getRoleBounds(players.length).suggestedUndercover;
let mrWhiteEnabled = false;
let votingMode = 'A';
let wordBank = null;
let currentStep = 0;

function showError(msg) {
  if (!playerErrorEl) return;
  if (!msg) {
    playerErrorEl.textContent = '';
    playerErrorEl.classList.add('hidden');
    return;
  }
  playerErrorEl.textContent = msg;
  playerErrorEl.classList.remove('hidden');
}

function canContinueStep() {
  if (currentStep === 0) return validatePlayerList(players).ok;
  if (currentStep === 1) {
    return Boolean(
      wordBank &&
      (categoryId === 'acak' || wordBank.kategori.some((category) => category.id === categoryId)),
    );
  }
  return true;
}

function updateWizard() {
  const stepNumber = currentStep + 1;
  for (const [index, section] of wizardSections.entries()) {
    section?.classList.toggle('hidden', index !== currentStep);
  }
  if (wizardStepLabelEl) wizardStepLabelEl.textContent = `Langkah ${stepNumber} dari 4`;
  if (wizardStepNumberEl) wizardStepNumberEl.textContent = `${stepNumber}/4`;
  if (wizardStepTitleEl) wizardStepTitleEl.textContent = wizardTitles[currentStep];
  if (wizardStepHintEl) wizardStepHintEl.textContent = wizardHints[currentStep];
  wizardProgressEl?.setAttribute('aria-valuenow', String(stepNumber));

  for (const segment of wizardProgressEl?.querySelectorAll('[data-wizard-segment]') || []) {
    const active = Number(segment.dataset.wizardSegment) <= stepNumber;
    segment.classList.toggle('bg-light-primary', active);
    segment.classList.toggle('dark:bg-dark-primary', active);
    segment.classList.toggle('bg-light-surface-container', !active);
    segment.classList.toggle('dark:bg-dark-surface-container', !active);
  }

  wizardBackBtn?.classList.toggle('hidden', currentStep === 0);
  wizardNextBtn?.classList.toggle('hidden', currentStep === 3);
  if (wizardNextBtn) wizardNextBtn.disabled = !canContinueStep();
  if (startBtn) {
    startBtn.classList.toggle('hidden', currentStep !== 3);
    startBtn.disabled = !validatePlayerList(players).ok || !wordBank;
  }
}

function updateSetupCategorySelection() {
  for (const button of setupCategoryOptionsEl?.querySelectorAll('[data-setup-category-id]') || []) {
    const selected = button.dataset.setupCategoryId === categoryId;
    button.setAttribute('aria-pressed', String(selected));
    button.classList.toggle('bg-light-inverse-surface', selected);
    button.classList.toggle('dark:bg-dark-primary', selected);
    button.classList.toggle('text-light-inverse-on-surface', selected);
    button.classList.toggle('dark:text-dark-on-primary', selected);
    button.classList.toggle('bg-[#e4f0ed]', !selected);
    button.classList.toggle('dark:bg-dark-surface-container', !selected);
    button.classList.toggle('text-light-on-surface', !selected);
    button.classList.toggle('dark:text-dark-on-surface', !selected);
  }
}

function renderSetupCategories() {
  if (!wordBank || !setupCategoryOptionsEl) return;
  const options = [
    { id: 'acak', label: 'Semua' },
    ...wordBank.kategori.map((category) => ({
      id: category.id,
      label: shortCategoryNames[category.id] || category.nama,
    })),
  ];
  if (!options.some((option) => option.id === categoryId)) categoryId = 'acak';

  setupCategoryOptionsEl.innerHTML = '';
  for (const option of options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.setupCategoryId = option.id;
    button.setAttribute('aria-pressed', 'false');
    button.className =
      'cursor-pointer px-gutter-md py-gutter-sm rounded-full border-2 border-light-outline dark:border-dark-outline font-label text-label-lg transition-colors';
    button.textContent = option.label;
    button.addEventListener('click', () => {
      categoryId = option.id;
      updateSetupCategorySelection();
      updateWizard();
    });
    setupCategoryOptionsEl.appendChild(button);
  }
  updateSetupCategorySelection();
}

function updateRoleUI() {
  const count = players.length;
  const normalized = normalizeRoleConfig(count, undercoverCount, mrWhiteEnabled);
  undercoverCount = normalized.undercover;
  mrWhiteEnabled = normalized.mrWhite === 1;

  if (civilianCountEl) {
    civilianCountEl.textContent = count >= MIN_PLAYERS ? String(normalized.civilian) : '-';
  }
  if (undercoverCountEl) {
    undercoverCountEl.textContent = String(normalized.undercover);
  }
  if (ucSuggestionHintEl) {
    ucSuggestionHintEl.textContent = `Saran: ${normalized.suggestedUndercover}`;
  }
  if (ucMinusBtn) {
    ucMinusBtn.disabled = count < MIN_PLAYERS || normalized.undercover <= normalized.minUndercover;
  }
  if (ucPlusBtn) {
    ucPlusBtn.disabled = count < MIN_PLAYERS || normalized.undercover >= normalized.maxUndercover;
  }

  if (mwToggleBtn) {
    mwToggleBtn.disabled = !normalized.canUseMrWhite;
    mwToggleBtn.setAttribute('aria-checked', String(mrWhiteEnabled));
    mwToggleBtn.textContent = mrWhiteEnabled ? 'Aktif (1)' : 'Nonaktif';
    mwToggleBtn.classList.toggle('bg-light-primary', mrWhiteEnabled);
    mwToggleBtn.classList.toggle('dark:bg-dark-primary', mrWhiteEnabled);
    mwToggleBtn.classList.toggle('text-light-on-primary', mrWhiteEnabled);
    mwToggleBtn.classList.toggle('dark:text-dark-on-primary', mrWhiteEnabled);
  }
  if (mwHintEl) {
    mwHintEl.textContent = normalized.canUseMrWhite
      ? 'Tanpa kata rahasia (0 atau 1)'
      : 'Minimal 4 pemain untuk mengaktifkan Mr. White';
  }
}

function renderPlayers() {
  if (!playerListEl) return;
  playerListEl.innerHTML = '';

  if (playerCountBadge) {
    playerCountBadge.textContent = `${players.length}/${MAX_PLAYERS}`;
  }
  if (emptyHintEl) {
    emptyHintEl.classList.toggle('hidden', players.length > 0);
  }

  players.forEach((name, idx) => {
    const li = document.createElement('li');
    li.className =
      'flex items-center gap-gutter-sm p-gutter-sm rounded-lg border-2 border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container';

    const num = document.createElement('span');
    num.className = 'w-7 h-7 shrink-0 rounded-full bg-light-surface-container dark:bg-dark-surface-container-low font-mono text-label-sm flex items-center justify-center border border-light-outline-variant dark:border-dark-outline-variant';
    num.textContent = String(idx + 1);

    const input = document.createElement('input');
    input.type = 'text';
    input.value = name;
    input.maxLength = MAX_PLAYER_NAME_LENGTH;
    input.setAttribute('aria-label', `Ubah nama pemain ${idx + 1}`);
    input.className =
      'flex-1 min-w-0 bg-transparent border-b border-transparent focus:border-light-primary dark:focus:border-dark-primary focus:outline-none font-body text-body-lg px-1 py-0.5';

    input.addEventListener('change', () => {
      const check = validatePlayerName(input.value, players, idx);
      if (!check.ok) {
        showError(check.error);
        input.value = players[idx];
        return;
      }
      showError('');
      players[idx] = check.value;
      storage.setSavedPlayers(players);
      updateWizard();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.setAttribute('aria-label', `Hapus ${name}`);
    delBtn.className =
      'w-9 h-9 shrink-0 rounded-full text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container flex items-center justify-center';
    const delIcon = document.createElement('span');
    delIcon.className = 'material-symbols-outlined text-title-md';
    delIcon.setAttribute('aria-hidden', 'true');
    delIcon.textContent = 'close';
    delBtn.appendChild(delIcon);

    delBtn.addEventListener('click', () => {
      players.splice(idx, 1);
      storage.setSavedPlayers(players);
      undercoverCount = getRoleBounds(players.length).suggestedUndercover;
      showError('');
      renderPlayers();
      updateRoleUI();
      updateWizard();
    });

    li.append(num, input, delBtn);
    playerListEl.appendChild(li);
  });
  updateWizard();
}

function updateVoteModeUI() {
  for (const btn of voteModeBtns) {
    const active = btn.dataset.voteMode === votingMode;
    btn.setAttribute('aria-pressed', String(active));
    btn.classList.toggle('bg-light-inverse-surface', active);
    btn.classList.toggle('dark:bg-dark-primary', active);
    btn.classList.toggle('text-light-inverse-on-surface', active);
    btn.classList.toggle('dark:text-dark-on-primary', active);
    btn.classList.toggle('text-light-on-surface', !active);
    btn.classList.toggle('dark:text-dark-on-surface', !active);
  }
  if (voteModeDescEl) {
    voteModeDescEl.textContent =
      votingMode === 'A'
        ? 'Pemain memilih secara rahasia bergiliran di HP; hasil dihitung otomatis.'
        : 'Diskusi lisan bersama, lalu satu orang menunjuk pemain yang tersingkir dengan konfirmasi.';
  }
}

async function ensureWordBank() {
  if (wordbankErrorBox) wordbankErrorBox.innerHTML = '';
  try {
    wordBank = await loadWordBank();
    renderSetupCategories();
    updateWizard();
    return true;
  } catch (err) {
    renderWordBankError(wordbankErrorBox, err.message, ensureWordBank);
    updateWizard();
    return false;
  }
}

if (addPlayerForm) {
  addPlayerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (players.length >= MAX_PLAYERS) {
      showError(`Maksimal ${MAX_PLAYERS} pemain.`);
      return;
    }
    const check = validatePlayerName(playerInput.value, players);
    if (!check.ok) {
      showError(check.error);
      return;
    }
    showError('');
    players.push(check.value);
    storage.setSavedPlayers(players);
    playerInput.value = '';
    undercoverCount = getRoleBounds(players.length).suggestedUndercover;
    renderPlayers();
    updateRoleUI();
    updateWizard();
    playerInput.focus();
  });
}

if (wizardNextBtn) {
  wizardNextBtn.addEventListener('click', async () => {
    if (currentStep === 0) {
      const check = validatePlayerList(players);
      if (!check.ok) {
        showError(check.error);
        return;
      }
      showError('');
    }
    if (currentStep === 1 && !wordBank && !(await ensureWordBank())) return;
    if (!canContinueStep()) return;
    currentStep = Math.min(currentStep + 1, 3);
    updateWizard();
  });
}

if (wizardBackBtn) {
  wizardBackBtn.addEventListener('click', () => {
    currentStep = Math.max(currentStep - 1, 0);
    updateWizard();
  });
}

if (ucMinusBtn) {
  ucMinusBtn.addEventListener('click', () => {
    undercoverCount -= 1;
    updateRoleUI();
  });
}

if (ucPlusBtn) {
  ucPlusBtn.addEventListener('click', () => {
    undercoverCount += 1;
    updateRoleUI();
  });
}

if (mwToggleBtn) {
  mwToggleBtn.addEventListener('click', () => {
    mrWhiteEnabled = !mrWhiteEnabled;
    updateRoleUI();
  });
}

for (const btn of voteModeBtns) {
  btn.addEventListener('click', () => {
    votingMode = btn.dataset.voteMode === 'B' ? 'B' : 'A';
    updateVoteModeUI();
  });
}

if (startBtn) {
  startBtn.addEventListener('click', async () => {
    if (currentStep !== 3) return;
    const check = validatePlayerList(players);
    if (!check.ok) {
      showError(check.error);
      return;
    }
    showError('');

    if (!wordBank) {
      const ok = await ensureWordBank();
      if (!ok) return;
    }

    const session = storage.getSession();
    const { gameState, selectedPairId, poolReset } = createGameState({
      playerNames: check.names,
      undercoverCount,
      mrWhiteEnabled,
      votingMode,
      categoryId,
      wordBank,
      usedPairIds: session.usedPairIds,
    });

    const nextUsed = poolReset ? [selectedPairId] : [...session.usedPairIds, selectedPairId];
    storage.setSession({ ...session, usedPairIds: nextUsed });
    storage.setSavedPlayers(check.names);
    storage.setGame(gameState);

    window.location.hash = '#/kartu-rahasia';
  });
}

renderPlayers();
updateRoleUI();
updateVoteModeUI();
updateWizard();
ensureWordBank();
