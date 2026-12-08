import { initTheme } from '../js/theme.js';
import { storage } from '../js/storage.js';

initTheme();

const list = document.getElementById('history-list');
const empty = document.getElementById('history-empty');
const count = document.getElementById('history-count-badge');
const lastWinner = document.getElementById('summary-winner');
const lastPlayed = document.getElementById('summary-last-time');

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Tanggal tidak tersedia' : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function winnerLabel(winner) {
  return winner === 'civilian' ? 'Civilian' : winner === 'mr_white' ? 'Mr. White' : 'Penyusup';
}

function roleLabel(role) {
  return role === 'undercover' ? 'Undercover' : role === 'mr_white' ? 'Mr. White' : 'Civilian';
}

function render() {
  const history = storage.getHistory().slice(0, 7);
  count.textContent = `${history.length}/7 Sesi`;
  lastWinner.textContent = history[0] ? winnerLabel(history[0].winner) : '—';
  lastPlayed.textContent = history[0] ? formatDate(history[0].playedAt) : '—';
  empty.classList.toggle('hidden', history.length > 0);
  list.replaceChildren();

  for (const entry of history) {
    const card = document.createElement('article');
    card.className = 'flex flex-col gap-gutter-sm rounded-xl border-2 border-light-outline dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-gutter-md';
    const heading = document.createElement('div');
    heading.className = 'flex flex-wrap items-center justify-between gap-gutter-sm';
    const date = document.createElement('p');
    date.className = 'flex items-center gap-gutter-xs font-mono text-mono-md tabular-nums';
    const dateIcon = document.createElement('span');
    dateIcon.className = 'material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant';
    dateIcon.setAttribute('aria-hidden', 'true');
    dateIcon.textContent = 'schedule';
    const dateText = document.createElement('span');
    dateText.textContent = formatDate(entry.playedAt);
    date.append(dateIcon, dateText);
    const winner = document.createElement('span');
    winner.className = `rounded-full border border-light-outline dark:border-dark-outline px-gutter-sm py-gutter-xs font-label text-label-sm ${entry.winner === 'civilian' ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface' : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'}`;
    winner.textContent = `Menang: ${winnerLabel(entry.winner)}`;
    heading.append(date, winner);

    const players = entry.players || [];
    const scores = players.map((player) => ({ ...player, score: Number(player.earned) || 0 }));
    const highest = scores.length ? scores.reduce((best, player) => player.score > best.score ? player : best) : null;
    const lowest = scores.length ? scores.reduce((best, player) => player.score < best.score ? player : best) : null;
    const scoreGrid = document.createElement('div');
    scoreGrid.className = 'grid grid-cols-2 gap-gutter-sm';
    for (const [label, player] of [['Skor Tertinggi', highest], ['Skor Terendah', lowest]]) {
      const scoreBox = document.createElement('div');
      scoreBox.className = 'min-w-0 rounded-lg bg-light-surface-container dark:bg-dark-surface-container px-gutter-sm py-gutter-xs';
      const scoreLabel = document.createElement('p');
      scoreLabel.className = 'font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant';
      scoreLabel.textContent = label;
      const scoreValue = document.createElement('p');
      scoreValue.className = 'font-title text-title-md break-words tabular-nums';
      scoreValue.textContent = player ? `${player.name} (${player.score} pt)` : '—';
      scoreBox.append(scoreLabel, scoreValue);
      scoreGrid.append(scoreBox);
    }

    const detailsButton = document.createElement('button');
    detailsButton.type = 'button';
    detailsButton.className = 'flex min-h-11 w-full items-center justify-between gap-gutter-sm pt-gutter-xs text-left text-light-on-surface-variant dark:text-dark-on-surface-variant';
    detailsButton.setAttribute('aria-expanded', 'false');
    const detailsLabel = document.createElement('span');
    detailsLabel.className = 'font-label text-label-sm';
    detailsLabel.textContent = `${players.length} Pemain · ${entry.categoryName || 'Acak'}`;
    const chevron = document.createElement('span');
    chevron.className = 'material-symbols-outlined text-title-md';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = 'expand_more';
    detailsButton.append(detailsLabel, chevron);

    const detailPanel = document.createElement('div');
    detailPanel.className = 'hidden flex-col border-t border-light-outline-variant dark:border-dark-outline pt-gutter-xs';
    players.forEach((player, index) => {
      const row = document.createElement('div');
      row.className = 'flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant/40 dark:border-dark-outline/50 py-gutter-xs last:border-b-0';
      const identity = document.createElement('div');
      identity.className = 'flex min-w-0 flex-wrap items-center gap-gutter-xs';
      const number = document.createElement('span');
      number.className = 'w-6 font-mono text-mono-md tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant';
      number.textContent = `#${index + 1}`;
      const name = document.createElement('span');
      name.className = 'break-words font-title text-title-md';
      name.textContent = player.name;
      const role = document.createElement('span');
      role.className = 'rounded-full bg-light-surface-container dark:bg-dark-surface-container px-gutter-xs py-0.5 font-label text-label-sm';
      role.textContent = roleLabel(player.role);
      identity.append(number, name, role);
      const points = document.createElement('span');
      points.className = 'shrink-0 font-mono text-mono-md tabular-nums';
      points.textContent = `${Number(player.earned) || 0} pt`;
      row.append(identity, points);
      detailPanel.append(row);
    });

    detailsButton.addEventListener('click', () => {
      const expanded = detailsButton.getAttribute('aria-expanded') === 'true';
      detailsButton.setAttribute('aria-expanded', String(!expanded));
      detailPanel.classList.toggle('hidden', expanded);
      detailPanel.classList.toggle('flex', !expanded);
      chevron.textContent = expanded ? 'expand_more' : 'expand_less';
    });
    card.append(heading, scoreGrid, detailsButton, detailPanel);
    list.append(card);
  }
}

document.getElementById('btn-clear-history').addEventListener('click', () => {
  if (!confirm('Hapus semua riwayat sesi? Data lain tetap tersimpan.')) return;
  storage.clearHistory();
  render();
});

document.getElementById('btn-reset-all').addEventListener('click', () => {
  if (!confirm('Reset semua data? Riwayat, skor, game aktif, nama pemain, dan tema akan dihapus.')) return;
  storage.resetAllData();
  location.hash = '#/beranda';
});

render();
