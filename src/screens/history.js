import { initTheme } from '../js/theme.js';
import { storage } from '../js/storage.js';

initTheme();

const list = document.getElementById('history-list');
const empty = document.getElementById('history-empty');
const count = document.getElementById('history-count-badge');
const topPlayer = document.getElementById('summary-top-player');
const lastPlayed = document.getElementById('summary-last-time');

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Tanggal tidak tersedia' : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function render() {
  const history = storage.getHistory().slice(0, 7);
  const scores = Object.entries(storage.getSession().scores || {}).sort((a, b) => b[1] - a[1]);
  count.textContent = `${history.length}/7 Sesi`;
  topPlayer.textContent = scores[0] ? `${scores[0][0]} · ${scores[0][1]} pt` : 'Belum ada';
  lastPlayed.textContent = history[0] ? formatDate(history[0].playedAt) : '—';
  empty.classList.toggle('hidden', history.length > 0);
  list.replaceChildren();

  for (const entry of history) {
    const card = document.createElement('article');
    card.className = 'rounded-xl border-2 border-light-outline dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-gutter-md';
    const heading = document.createElement('div');
    heading.className = 'flex flex-wrap items-center justify-between gap-gutter-sm';
    const title = document.createElement('h3');
    title.className = 'font-title text-title-md';
    title.textContent = entry.categoryName || 'Acak';
    const winner = document.createElement('span');
    winner.className = 'font-label text-label-sm text-light-tertiary dark:text-dark-tertiary';
    winner.textContent = `Menang: ${entry.winner === 'civilian' ? 'Civilian' : entry.winner === 'mr_white' ? 'Mr. White' : 'Penyusup'}`;
    heading.append(title, winner);
    const detail = document.createElement('p');
    detail.className = 'mt-gutter-sm text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
    detail.textContent = `${formatDate(entry.playedAt)} · Ronde ${entry.rounds || 1} · ${entry.players?.length || 0} pemain`;
    const players = document.createElement('p');
    players.className = 'mt-gutter-xs text-body-md';
    players.textContent = (entry.players || []).map((player) => `${player.name} (${player.earned || 0} pt)`).join(', ');
    card.append(heading, detail, players);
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
