import { initTheme } from '../js/theme.js';
import { storage } from '../js/storage.js';
import { ROLES, getPlayerRole, getPlayerWord } from '../logic/game-logic.js';

initTheme();

let game = storage.getGame();

if (!game) {
  window.location.hash = '#/beranda';
} else if (game.phase === 'ended') {
  window.location.hash = '#/papan-skor';
} else if (game.phase !== 'reveal') {
  window.location.hash = '#/diskusi-voting';
}

// Status terbuka HANYA di memori agar refresh/back selalu tertutup
let isCardOpen = false;

const progressEl = document.getElementById('reveal-progress');
const playerNameEl = document.getElementById('current-player-name');
const revealedPlayerNameEl = document.getElementById('revealed-player-name');
const wordEyebrowEl = document.getElementById('word-eyebrow');
const secretWordEl = document.getElementById('secret-word-display');
const secretHintEl = document.getElementById('secret-word-hint');
const flipCardEl = document.getElementById('flipbook-card');
const actionBtn = document.getElementById('btn-card-action');
const actionIconEl = document.getElementById('btn-card-icon');
const actionTextEl = document.getElementById('btn-card-text');

const exitOpenBtn = document.getElementById('btn-exit-open');
const exitModal = document.getElementById('exit-modal');
const exitCancelBtn = document.getElementById('btn-exit-cancel');
const exitConfirmBtn = document.getElementById('btn-exit-confirm');

function render() {
  if (!game || game.phase !== 'reveal') return;
  const idx = Math.max(0, Math.min(game.revealIndex || 0, game.players.length - 1));
  const player = game.players[idx];
  const isLast = idx === game.players.length - 1;

  if (progressEl) progressEl.textContent = `${idx + 1}/${game.players.length}`;
  if (playerNameEl) playerNameEl.textContent = player.name;
  if (revealedPlayerNameEl) revealedPlayerNameEl.textContent = player.name;

  if (flipCardEl) {
    flipCardEl.classList.toggle('is-flipped', isCardOpen);
  }

  if (isCardOpen) {
    const role = getPlayerRole(player);
    const word = getPlayerWord(player);
    if (role === ROLES.MR_WHITE) {
      if (wordEyebrowEl) wordEyebrowEl.textContent = 'Peran rahasiamu';
      if (secretWordEl) secretWordEl.textContent = 'Mr. White';
      if (secretHintEl) {
        secretHintEl.textContent = 'Kamu tidak mendapat kata. Dengarkan petunjuk lain & berpura-puralah!';
      }
    } else {
      if (wordEyebrowEl) wordEyebrowEl.textContent = 'Kata rahasiamu';
      if (secretWordEl) secretWordEl.textContent = word;
      if (secretHintEl) {
        secretHintEl.textContent = 'Ingat kata ini baik-baik. Jangan sampai penyusup menebaknya!';
      }
    }
    if (actionIconEl) actionIconEl.textContent = 'visibility_off';
    if (actionTextEl) {
      actionTextEl.textContent = isLast ? 'Tutup Kartu & Mulai Ronde' : 'Tutup & Serahkan ke Berikutnya';
    }
  } else {
    // Pastikan teks rahasia tidak tertinggal di DOM saat tertutup
    if (wordEyebrowEl) wordEyebrowEl.textContent = 'Kata rahasiamu';
    if (secretWordEl) secretWordEl.textContent = '•••';
    if (secretHintEl) secretHintEl.textContent = '';
    if (actionIconEl) actionIconEl.textContent = 'visibility';
    if (actionTextEl) actionTextEl.textContent = 'Ketuk Kartu untuk Buka';
  }
}

function handleCardToggle() {
  if (!game || game.phase !== 'reveal') return;

  if (!isCardOpen) {
    isCardOpen = true;
    render();
    return;
  }

  // Tutup kartu dan lanjut ke pemain berikutnya
  isCardOpen = false;
  const nextIndex = (game.revealIndex || 0) + 1;

  if (nextIndex >= game.players.length) {
    game.revealIndex = game.players.length;
    game.phase = 'round';
    storage.setGame(game);
    window.location.hash = '#/diskusi-voting';
    return;
  }

  game.revealIndex = nextIndex;
  storage.setGame(game);
  window.history.replaceState(null, '', '#/kartu-rahasia');
  render();
}

if (flipCardEl) {
  flipCardEl.addEventListener('click', handleCardToggle);
  flipCardEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardToggle();
    }
  });
}

if (actionBtn) {
  actionBtn.addEventListener('click', handleCardToggle);
}

// Selalu paksa kartu tertutup saat kembali lewat bfcache / back button
window.addEventListener('pageshow', () => {
  isCardOpen = false;
  game = storage.getGame();
  if (!game) {
    window.location.hash = '#/beranda';
    return;
  }
  if (game.phase === 'ended') {
    window.location.hash = '#/papan-skor';
    return;
  }
  if (game.phase !== 'reveal') {
    window.location.hash = '#/diskusi-voting';
    return;
  }
  render();
});

if (exitOpenBtn && exitModal) {
  exitOpenBtn.addEventListener('click', () => exitModal.classList.remove('hidden'));
}
if (exitCancelBtn && exitModal) {
  exitCancelBtn.addEventListener('click', () => exitModal.classList.add('hidden'));
}
if (exitConfirmBtn) {
  exitConfirmBtn.addEventListener('click', () => {
    storage.clearGame();
    window.location.hash = '#/beranda';
  });
}

render();
