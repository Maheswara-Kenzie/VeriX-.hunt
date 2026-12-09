import { initTheme } from '../js/theme.js';
import { storage } from '../js/storage.js';
import { ROLES, getPlayerRole, getPlayerWord, getRoleLabel } from '../logic/game-logic.js';

initTheme();

let game = storage.getGame();

if (!game) {
  window.location.hash = '#/beranda';
} else if (game.phase === 'ended') {
  window.location.hash = '#/papan-skor';
} else if (game.phase !== 'reveal') {
  window.location.hash = '#/diskusi-voting';
}

let envelopeOpened = false;
let openingTimer = null;
let activeTear = null;

const progressEl = document.getElementById('reveal-progress');
const playerNameEl = document.getElementById('current-player-name');
const envelopeEl = document.getElementById('secret-envelope');
const letterDialog = document.getElementById('letter-dialog');
const letterTitleEl = document.getElementById('letter-title');
const letterRoleEl = document.getElementById('letter-role');
const letterLabelEl = document.querySelector('.letter-word-label');
const letterWordEl = document.getElementById('letter-word');
const letterNextBtn = document.getElementById('btn-letter-next');

const exitOpenBtn = document.getElementById('btn-exit-open');
const exitModal = document.getElementById('exit-modal');
const exitCancelBtn = document.getElementById('btn-exit-cancel');
const exitConfirmBtn = document.getElementById('btn-exit-confirm');

function render() {
  if (!game || game.phase !== 'reveal') return;
  const idx = Math.max(0, Math.min(game.revealIndex || 0, game.players.length - 1));
  const player = game.players[idx];
  if (progressEl) progressEl.textContent = `${idx + 1}/${game.players.length}`;
  if (playerNameEl) playerNameEl.textContent = player.name;
  if (envelopeEl) envelopeEl.setAttribute('aria-label', `Amplop rahasia untuk ${player.name}. Gesek garis sobekan di bagian atas untuk membuka.`);
}

function clearLetter() {
  if (letterTitleEl) letterTitleEl.textContent = '';
  if (letterRoleEl) letterRoleEl.textContent = '';
  if (letterLabelEl) letterLabelEl.textContent = '';
  if (letterWordEl) letterWordEl.textContent = '';
}

function resetEnvelope(instant = false) {
  if (openingTimer !== null) clearTimeout(openingTimer);
  openingTimer = null;
  activeTear = null;
  envelopeOpened = false;
  if (instant) envelopeEl?.classList.add('is-resetting');
  envelopeEl?.classList.remove('is-tearing', 'is-open');
  envelopeEl?.setAttribute('aria-expanded', 'false');
  envelopeEl?.style.removeProperty('--tear-progress');
  envelopeEl?.style.removeProperty('--flap-lift');
  envelopeEl?.style.removeProperty('--flap-angle');
  envelopeEl?.style.removeProperty('--letter-rise');
  envelopeEl?.style.removeProperty('--letter-angle');
  if (instant && envelopeEl) {
    void envelopeEl.offsetWidth;
    envelopeEl.classList.remove('is-resetting');
  }
}

function advancePlayer() {
  if (!game || game.phase !== 'reveal') return;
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
  envelopeEl?.focus();
}

function showLetter() {
  if (!envelopeOpened || !game || game.phase !== 'reveal' || letterDialog.open) return;
  if (openingTimer !== null) clearTimeout(openingTimer);
  openingTimer = null;
  const idx = Math.max(0, Math.min(game.revealIndex || 0, game.players.length - 1));
  const player = game.players[idx];
  const role = getPlayerRole(player);
  const isMrWhite = role === ROLES.MR_WHITE;

  letterTitleEl.textContent = player.name;
  letterRoleEl.textContent = getRoleLabel(role);
  letterLabelEl.textContent = isMrWhite ? 'KARTU RAHASIA' : 'KATA RAHASIA';
  letterWordEl.textContent = isMrWhite ? 'Tidak mendapat kata' : getPlayerWord(player);
  letterNextBtn.textContent = idx === game.players.length - 1 ? 'Sudah Dilihat · Mulai Ronde' : 'Sudah Dilihat · Selanjutnya';
  letterDialog.showModal();
  letterNextBtn.focus();
}

function openEnvelope(height = envelopeEl.getBoundingClientRect().height, direction = 1) {
  if (envelopeOpened || !game || game.phase !== 'reveal') return;
  envelopeOpened = true;
  envelopeEl.classList.remove('is-tearing');
  envelopeEl.classList.add('is-open');
  envelopeEl.setAttribute('aria-expanded', 'true');
  envelopeEl.style.setProperty('--tear-progress', '1');
  envelopeEl.style.setProperty('--letter-rise', `${-height * 0.76}px`);
  envelopeEl.style.setProperty('--letter-angle', `${-direction * 4}deg`);
  envelopeEl.style.removeProperty('--flap-lift');
  envelopeEl.style.removeProperty('--flap-angle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  openingTimer = window.setTimeout(showLetter, reducedMotion ? 0 : 420);
}

function dismissLetter(advance = false) {
  clearLetter();
  resetEnvelope(true);
  if (letterDialog.open) letterDialog.close();
  if (advance) {
    advancePlayer();
  } else {
    envelopeEl?.focus();
  }
}

function setTearProgress(progress, direction, height) {
  const amount = Math.max(0, Math.min(1, progress));
  envelopeEl.style.setProperty('--tear-progress', String(amount));
  envelopeEl.style.setProperty('--flap-lift', `${-amount * 56}px`);
  envelopeEl.style.setProperty('--flap-angle', `${-direction * amount * 76}deg`);
  envelopeEl.style.setProperty('--letter-rise', `${-amount * height * 0.76}px`);
  envelopeEl.style.setProperty('--letter-angle', `${-direction * amount * 4}deg`);
}

function startTear(event) {
  if (envelopeOpened || letterDialog.open || !event.isPrimary || event.button !== 0) return;
  const rect = envelopeEl.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const startsAtLeft = x <= rect.width * 0.18;
  const startsAtRight = x >= rect.width * 0.82;
  if (event.clientY - rect.top > 84 || (!startsAtLeft && !startsAtRight)) return;

  activeTear = {
    pointerId: event.pointerId,
    startX: event.clientX,
    direction: startsAtLeft ? 1 : -1,
    width: rect.width,
    height: rect.height,
    progress: 0,
  };
  envelopeEl.classList.add('is-tearing');
  envelopeEl.setPointerCapture(event.pointerId);
  event.preventDefault();
}

function moveTear(event) {
  if (!activeTear || event.pointerId !== activeTear.pointerId) return;
  const distance = (event.clientX - activeTear.startX) * activeTear.direction;
  activeTear.progress = Math.max(0, Math.min(1, distance / activeTear.width));
  setTearProgress(activeTear.progress, activeTear.direction, activeTear.height);
  event.preventDefault();
}

function endTear(event) {
  if (!activeTear || event.pointerId !== activeTear.pointerId) return;
  const completed = activeTear.progress >= 0.75;
  const direction = activeTear.direction;
  const height = activeTear.height;
  activeTear = null;
  envelopeEl.classList.remove('is-tearing');
  if (completed) {
    openEnvelope(height, direction);
  } else {
    setTearProgress(0, direction, height);
  }
}

function cancelTear(event) {
  if (!activeTear || event.pointerId !== activeTear.pointerId) return;
  const direction = activeTear.direction;
  const height = activeTear.height;
  activeTear = null;
  envelopeEl.classList.remove('is-tearing');
  setTearProgress(0, direction, height);
}

envelopeEl?.addEventListener('pointerdown', startTear);
envelopeEl?.addEventListener('pointermove', moveTear);
envelopeEl?.addEventListener('pointerup', endTear);
envelopeEl?.addEventListener('pointercancel', cancelTear);
envelopeEl?.addEventListener('click', (event) => {
  if (event.detail === 0) openEnvelope();
});
envelopeEl?.addEventListener('transitionend', (event) => {
  if (event.target.classList.contains('envelope-flap') && event.propertyName === 'transform' && envelopeOpened) showLetter();
});

letterDialog?.addEventListener('cancel', (event) => {
  event.preventDefault();
  dismissLetter();
});
letterNextBtn?.addEventListener('click', () => dismissLetter(true));

window.addEventListener('pageshow', () => {
  clearLetter();
  if (letterDialog.open) letterDialog.close();
  resetEnvelope();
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

window.addEventListener('pagehide', () => {
  clearLetter();
  if (letterDialog.open) letterDialog.close();
  resetEnvelope();
});

window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#/kartu-rahasia')) return;
  clearLetter();
  if (letterDialog.open) letterDialog.close();
  resetEnvelope();
});

if (exitOpenBtn && exitModal) {
  exitOpenBtn.addEventListener('click', () => exitModal.classList.remove('hidden'));
}
if (exitCancelBtn && exitModal) {
  exitCancelBtn.addEventListener('click', () => exitModal.classList.add('hidden'));
}
if (exitConfirmBtn) {
  exitConfirmBtn.addEventListener('click', () => {
    clearLetter();
    storage.clearGame();
    window.location.hash = '#/beranda';
  });
}

render();
