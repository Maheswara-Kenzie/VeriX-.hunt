import { initTheme } from '../js/theme.js';
import { storage } from '../js/storage.js';

initTheme();

const savedPlayers = storage.getSavedPlayers();
const session = storage.getSession();
const activeGame = storage.getGame();

const statPlayersEl = document.getElementById('stat-players');
if (statPlayersEl && savedPlayers.length > 0) {
  statPlayersEl.textContent = String(savedPlayers.length);
}

const statRoundsEl = document.getElementById('stat-rounds');
if (statRoundsEl) {
  statRoundsEl.textContent = String(session.gamesPlayed || 0);
}

const resumeBtn = document.getElementById('btn-resume-game');
const activePill = document.getElementById('active-game-pill');

if (activeGame && resumeBtn) {
  let targetHref = './diskusi-voting.html';
  if (activeGame.phase === 'reveal') {
    targetHref = './kartu-rahasia.html';
  } else if (activeGame.phase === 'ended') {
    targetHref = './papan-skor.html';
  }
  resumeBtn.href = targetHref;
  resumeBtn.classList.remove('hidden');
  resumeBtn.classList.add('inline-flex');
  if (activePill) activePill.classList.remove('hidden');
}
