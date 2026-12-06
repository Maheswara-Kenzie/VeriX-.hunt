import { initTheme } from '../js/theme.js';
import { storage, deobfuscateText } from '../js/storage.js';
import {
  ROLES,
  getPlayerRole,
  getPlayerWord,
  getRoleLabel,
  calculateGamePoints,
} from '../logic/game-logic.js';

initTheme();

const game = storage.getGame();

if (!game) {
  window.location.hash = '#/beranda';
} else if (game.phase !== 'ended') {
  window.location.hash = game.phase === 'reveal' ? '#/kartu-rahasia' : '#/diskusi-voting';
}

const roundBadgeEl = document.getElementById('round-badge');
const winnerTitleEl = document.getElementById('winner-title');
const winnerSubtitleEl = document.getElementById('winner-subtitle');
const wordCivilianEl = document.getElementById('word-civilian');
const wordUndercoverEl = document.getElementById('word-undercover');
const sessionGamesBadgeEl = document.getElementById('session-games-badge');
const scoreboardListEl = document.getElementById('scoreboard-list');
const rolesRevealListEl = document.getElementById('roles-reveal-list');

const playAgainBtn = document.getElementById('btn-play-again');
const newCategoryBtn = document.getElementById('btn-new-category');
const goHomeBtn = document.getElementById('btn-go-home');

function applyScoreAndHistoryOnce() {
  let session = storage.getSession();
  const civilianWord = deobfuscateText(game.civilianWordCipher);
  const undercoverWord = deobfuscateText(game.undercoverWordCipher);

  if (!game.scored) {
    const earned = calculateGamePoints(game);
    const nextScores = { ...(session.scores || {}) };
    for (const [name, pts] of Object.entries(earned)) {
      nextScores[name] = (nextScores[name] || 0) + pts;
    }

    session = {
      ...session,
      scores: nextScores,
      gamesPlayed: (session.gamesPlayed || 0) + 1,
    };
    storage.setSession(session);

    storage.addHistoryEntry({
      id: `sesi_${Date.now()}`,
      playedAt: new Date().toISOString(),
      categoryName: game.categoryName || 'Acak',
      winner: game.winner,
      rounds: game.round || 1,
      civilianWord,
      undercoverWord,
      players: game.players.map((p) => ({
        name: p.name,
        role: getPlayerRole(p),
        alive: p.alive,
        earned: earned[p.name] || 0,
      })),
    });

    game.scored = true;
    game.earnedPoints = earned;
    storage.setGame(game);
  }

  return { session, civilianWord, undercoverWord };
}

function render() {
  if (!game || game.phase !== 'ended') return;
  const { session, civilianWord, undercoverWord } = applyScoreAndHistoryOnce();

  if (roundBadgeEl) roundBadgeEl.textContent = `Ronde ${game.round || 1}`;
  if (wordCivilianEl) wordCivilianEl.textContent = civilianWord || '-';
  if (wordUndercoverEl) wordUndercoverEl.textContent = undercoverWord || '-';

  if (winnerTitleEl && winnerSubtitleEl) {
    if (game.winner === 'civilian') {
      winnerTitleEl.textContent = 'Tim Civilian Menang!';
      winnerSubtitleEl.textContent = 'Semua penyusup berhasil disingkirkan dari meja.';
    } else if (game.winner === 'mr_white') {
      winnerTitleEl.textContent = 'Mr. White Menang!';
      winnerSubtitleEl.textContent = 'Mr. White berhasil menebak kata milik Civilian dengan tepat.';
    } else {
      winnerTitleEl.textContent = 'Penyusup Menang!';
      winnerSubtitleEl.textContent = 'Jumlah penyusup yang tersisa menyamai atau melebihi Civilian.';
    }
  }

  if (sessionGamesBadgeEl) {
    sessionGamesBadgeEl.textContent = `${session.gamesPlayed || 1} game`;
  }

  const earned = game.earnedPoints || calculateGamePoints(game);

  if (scoreboardListEl) {
    scoreboardListEl.innerHTML = '';
    const entries = game.players
      .map((p) => ({
        name: p.name,
        total: session.scores?.[p.name] || 0,
        delta: earned[p.name] || 0,
        role: getPlayerRole(p),
      }))
      .sort((a, b) => b.total - a.total);

    entries.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className =
        'flex items-center justify-between gap-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container rounded-xl px-gutter-md py-3 border-2 border-light-outline-variant dark:border-dark-outline-variant';

      const left = document.createElement('div');
      left.className = 'flex items-center gap-gutter-sm min-w-0';

      const rank = document.createElement('span');
      rank.className = 'font-mono text-mono-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant w-6';
      rank.textContent = `#${idx + 1}`;

      const name = document.createElement('span');
      name.className = 'font-title text-title-md truncate';
      name.textContent = item.name;

      left.append(rank, name);

      const right = document.createElement('div');
      right.className = 'flex items-center gap-gutter-sm shrink-0';

      if (item.delta > 0) {
        const deltaBadge = document.createElement('span');
        deltaBadge.className =
          'px-gutter-sm py-0.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-label-sm';
        deltaBadge.textContent = `+${item.delta}`;
        right.appendChild(deltaBadge);
      }

      const total = document.createElement('span');
      total.className = 'font-mono text-mono-md tabular-nums';
      total.textContent = `${item.total} pt`;
      right.appendChild(total);

      li.append(left, right);
      scoreboardListEl.appendChild(li);
    });
  }

  if (rolesRevealListEl) {
    rolesRevealListEl.innerHTML = '';
    for (const p of game.players) {
      const role = getPlayerRole(p);
      const word = getPlayerWord(p);
      const li = document.createElement('li');
      li.className =
        'p-gutter-sm rounded-lg border-2 border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-xs';

      const top = document.createElement('div');
      top.className = 'flex items-center justify-between gap-gutter-xs';

      const name = document.createElement('span');
      name.className = 'font-title text-title-md truncate';
      name.textContent = p.name;

      const roleBadge = document.createElement('span');
      roleBadge.className =
        role === ROLES.CIVILIAN
          ? 'px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-low font-label text-label-sm border border-light-outline-variant dark:border-dark-outline-variant'
          : 'px-gutter-sm py-0.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm';
      roleBadge.textContent = getRoleLabel(role);

      top.append(name, roleBadge);

      const meta = document.createElement('p');
      meta.className = 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
      const statusText = p.alive ? 'Hidup' : 'Tersingkir';
      meta.textContent = role === ROLES.MR_WHITE ? `Tanpa kata • ${statusText}` : `Kata: ${word} • ${statusText}`;

      li.append(top, meta);
      rolesRevealListEl.appendChild(li);
    }
  }
}

if (playAgainBtn) {
  playAgainBtn.addEventListener('click', () => {
    const cat = game?.category || 'acak';
    storage.clearGame();
    window.location.hash = `#/setup-pemain?kategori=${encodeURIComponent(cat)}`;
  });
}

if (newCategoryBtn) {
  newCategoryBtn.addEventListener('click', () => {
    storage.clearGame();
    window.location.hash = '#/kategori';
  });
}

if (goHomeBtn) {
  goHomeBtn.addEventListener('click', () => {
    storage.clearGame();
    window.location.hash = '#/beranda';
  });
}

render();
