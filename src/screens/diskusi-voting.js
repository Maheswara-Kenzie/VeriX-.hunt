import { initTheme } from '../js/theme.js';
import { storage } from '../js/storage.js';
import {
  getPlayerRole,
  getRoleLabel,
  getSpeakingOrder,
  tallySecretVotes,
  eliminatePlayer,
  submitMrWhiteGuess,
  advanceToNextRound,
} from '../logic/game-logic.js';

initTheme();

let game = storage.getGame();

if (!game) {
  window.location.hash = '#/beranda';
} else if (game.phase === 'reveal') {
  window.location.hash = '#/kartu-rahasia';
} else if (game.phase === 'ended') {
  window.location.hash = '#/papan-skor';
}

// State lokal di memori untuk bilik suara Mode A & target konfirmasi Mode B
let isSecretBoothOpen = false;
let pendingOpenElimTargetId = null;
let notificationContinuation = null;

const roundBadgeEl = document.getElementById('round-badge');
const categoryTagEl = document.getElementById('category-tag');
const starterNameEl = document.getElementById('starter-name');
const aliveCountBadgeEl = document.getElementById('alive-count-badge');
const speakingOrderListEl = document.getElementById('speaking-order-list');
const eliminatedSectionEl = document.getElementById('eliminated-section');
const eliminatedListEl = document.getElementById('eliminated-list');
const actionPanelEl = document.getElementById('action-panel');
const votingModeLabelEl = document.getElementById('voting-mode-label');

const confirmElimModal = document.getElementById('confirm-elim-modal');
const elimTargetNameEl = document.getElementById('elim-target-name');
const elimCancelBtn = document.getElementById('btn-elim-cancel');
const elimConfirmBtn = document.getElementById('btn-elim-confirm');
const confirmTieModal = document.getElementById('confirm-tie-modal');
const tieCancelBtn = document.getElementById('btn-tie-cancel');
const tieConfirmBtn = document.getElementById('btn-tie-confirm');
const gameNotificationModal = document.getElementById('game-notification-modal');
const gameNotificationMessage = document.getElementById('game-notification-message');
const gameNotificationCloseBtn = document.getElementById('btn-game-notification-close');

const exitOpenBtn = document.getElementById('btn-exit-open');
const exitModal = document.getElementById('exit-modal');
const exitCancelBtn = document.getElementById('btn-exit-cancel');
const exitConfirmBtn = document.getElementById('btn-exit-confirm');

function saveAndRender() {
  storage.setGame(game);
  render();
}

function showGameNotification(message, afterClose = null) {
  if (!gameNotificationModal || !gameNotificationMessage) return;
  gameNotificationMessage.textContent = message;
  notificationContinuation = afterClose;
  gameNotificationModal.classList.remove('hidden');
  gameNotificationCloseBtn?.focus();
}

function closeGameNotification() {
  if (!gameNotificationModal) return;
  gameNotificationModal.classList.add('hidden');
  const continuation = notificationContinuation;
  notificationContinuation = null;
  continuation?.();
}

function eliminateAndNotify(targetId) {
  const target = game.players.find((player) => player.id === targetId && player.alive);
  if (!target) return;
  const targetName = target.name;
  eliminatePlayer(game, targetId);
  saveAndRender();
  showGameNotification(`${targetName} telah tereliminasi`);
}

function renderPlayersAndOrder() {
  const order = getSpeakingOrder(game);
  const eliminated = game.players.filter((p) => !p.alive);

  if (roundBadgeEl) roundBadgeEl.textContent = `Ronde ${game.round} • Petunjuk Lisan`;
  if (categoryTagEl) categoryTagEl.textContent = game.categoryName || 'Acak';
  if (starterNameEl) starterNameEl.textContent = order[0]?.name || '-';
  if (aliveCountBadgeEl) aliveCountBadgeEl.textContent = `${order.length} hidup`;
  if (votingModeLabelEl) {
    votingModeLabelEl.textContent =
      game.votingMode === 'B' ? 'Mode B: Diskusi Lisan' : 'Mode A: Voting Rahasia';
  }

  if (speakingOrderListEl) {
    speakingOrderListEl.innerHTML = '';
    order.forEach((p, idx) => {
      const li = document.createElement('li');
      li.className =
        'flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-lg border-2 border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container';

      const left = document.createElement('div');
      left.className = 'flex items-center gap-gutter-sm min-w-0';

      const badge = document.createElement('span');
      badge.className =
        idx === 0
          ? 'w-7 h-7 shrink-0 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-label-sm flex items-center justify-center border border-light-outline dark:border-dark-outline'
          : 'w-7 h-7 shrink-0 rounded-full bg-light-surface-container dark:bg-dark-surface-container-low font-mono text-label-sm flex items-center justify-center border border-light-outline-variant dark:border-dark-outline-variant';
      badge.textContent = String(idx + 1);

      const nameEl = document.createElement('span');
      nameEl.className = 'font-title text-title-md truncate';
      nameEl.textContent = p.name;

      left.append(badge, nameEl);

      if (idx === 0) {
        const tag = document.createElement('span');
        tag.className = 'shrink-0 font-label text-label-sm text-light-primary dark:text-dark-primary';
        tag.textContent = 'Mulai';
        li.append(left, tag);
      } else {
        li.append(left);
      }
      speakingOrderListEl.appendChild(li);
    });
  }

  if (eliminatedSectionEl && eliminatedListEl) {
    eliminatedListEl.innerHTML = '';
    eliminatedSectionEl.classList.toggle('hidden', eliminated.length === 0);
    for (const p of eliminated) {
      const li = document.createElement('li');
      li.className =
        'inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-dim dark:bg-dark-surface-dim font-label text-label-sm';
      const roleLabel = getRoleLabel(getPlayerRole(p));
      li.textContent = `${p.name} (${roleLabel})`;
      eliminatedListEl.appendChild(li);
    }
  }
}

/**
 * Membangun indikator mode voting ("Diskusi Lisan" | "Voting Rahasia") sesuai pilihan awal di Setup.
 * Mode voting dikunci selama game berjalan dan tidak dapat diubah di tengah permainan.
 */
function buildModeSwitcher() {
  const wrap = document.createElement('div');
  wrap.className =
    'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-full p-1 border-2 border-light-outline dark:border-dark-outline grid grid-cols-2';

  const makeTab = (label, mode) => {
    const active = game.votingMode === mode;
    const span = document.createElement('span');
    span.setAttribute('aria-current', active ? 'true' : 'false');
    span.className = active
      ? 'bg-light-inverse-surface dark:bg-dark-primary text-light-inverse-on-surface dark:text-dark-on-primary rounded-full py-2.5 font-label text-label-lg text-center select-none'
      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-50 rounded-full py-2.5 font-label text-label-lg text-center select-none';
    span.textContent = label;
    return span;
  };

  wrap.append(makeTab('Diskusi Lisan', 'B'), makeTab('Voting Rahasia', 'A'));
  return wrap;
}

/**
 * Membangun kartu pemain 2 kolom persis seperti foto:
 * Nama di kiri atas, ikon vote koral di kanan atas, label "Eliminasi" / "Pilih" di bawah.
 */
function buildPlayerVoteCard(player, subLabel, disabled, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.disabled = disabled;
  btn.className =
    'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-xl p-gutter-md border-2 border-light-outline dark:border-dark-outline flex flex-col gap-gutter-xs text-left transition-transform duration-state-change active:scale-[0.98] disabled:opacity-45';

  const top = document.createElement('div');
  top.className = 'w-full flex items-center justify-between gap-gutter-xs';

  const nameEl = document.createElement('span');
  nameEl.className = 'font-title text-title-md truncate';
  nameEl.textContent = player.name;

  const icon = document.createElement('span');
  icon.className = 'material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary shrink-0';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = 'how_to_vote';

  top.append(nameEl, icon);

  const sub = document.createElement('span');
  sub.className = 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
  sub.textContent = subLabel;

  btn.append(top, sub);
  if (!disabled && onClick) {
    btn.addEventListener('click', onClick);
  }
  return btn;
}

function renderActionPanel() {
  if (!actionPanelEl) return;
  actionPanelEl.innerHTML = '';

  const alivePlayers = game.players.filter((p) => p.alive);

  if (game.phase === 'vote_tie') {
    const banner = document.createElement('div');
    banner.className =
      'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline dark:border-dark-primary rounded-xl p-gutter-md flex items-center gap-gutter-sm';
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = 'balance';
    const txt = document.createElement('p');
    txt.className = 'font-body text-body-md';
    txt.innerHTML = '<strong>Hasil voting seri!</strong> Tidak ada pemain yang gugur. Lanjutkan ke ronde berikutnya.';
    banner.append(icon, txt);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className =
      'w-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary py-3.5 rounded-full border-2 border-light-outline dark:border-dark-outline font-label text-label-lg';
    nextBtn.textContent = 'Lanjut ke Ronde Berikutnya';
    nextBtn.addEventListener('click', () => {
      advanceToNextRound(game);
      saveAndRender();
    });

    actionPanelEl.append(banner, nextBtn);
    return;
  }

  if (game.phase === 'mr_white_guess') {
    const mwPlayer = game.players.find((p) => p.id === game.eliminatedId);
    const title = document.createElement('h2');
    title.className = 'font-headline text-headline-md';
    title.textContent = 'Mr. White Tersingkir!';

    const desc = document.createElement('p');
    desc.className = 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
    desc.textContent = `${mwPlayer?.name || 'Pemain'} adalah Mr. White! Ia mendapat 1 kesempatan menebak kata milik Civilian.`;

    const form = document.createElement('form');
    form.className = 'flex flex-col gap-gutter-sm';

    const input = document.createElement('input');
    input.type = 'text';
    input.required = true;
    input.placeholder = 'Ketik tebakan kata Civilian...';
    input.className =
      'w-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline dark:border-dark-outline rounded-lg px-gutter-md py-3 font-body text-body-lg focus:border-light-primary dark:focus:border-dark-primary focus:outline-none';

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className =
      'w-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary py-3.5 rounded-full border-2 border-light-outline dark:border-dark-outline font-label text-label-lg';
    submitBtn.textContent = 'Kirim Tebakan Terakhir';

    form.append(input, submitBtn);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!input.value.trim()) return;
      submitMrWhiteGuess(game, input.value);
      saveAndRender();
    });

    actionPanelEl.append(title, desc, form);
    return;
  }

  if (game.phase === 'eliminated' || game.phase === 'ended') {
    const elimPlayer = game.players.find((p) => p.id === game.eliminatedId);
    const roleLabel = elimPlayer ? getRoleLabel(getPlayerRole(elimPlayer)) : '-';

    const title = document.createElement('h2');
    title.className = 'font-headline text-headline-md';
    title.textContent = `${elimPlayer?.name || 'Pemain'} Tersingkir`;

    const roleBox = document.createElement('div');
    roleBox.className =
      'rounded-lg border-2 border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-xs';
    const roleText = document.createElement('p');
    roleText.className = 'font-title text-title-lg';
    roleText.textContent = `Peran: ${roleLabel}`;
    const noteText = document.createElement('p');
    noteText.className = 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
    noteText.textContent =
      game.mrWhiteGuessCorrect === false
        ? 'Tebakan Mr. White salah! Kata pemain tetap dirahasiakan sampai akhir game.'
        : 'Kata pemain yang tersingkir tetap dirahasiakan sampai akhir game.';
    roleBox.append(roleText, noteText);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className =
      'w-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary py-3.5 rounded-full border-2 border-light-outline dark:border-dark-outline font-label text-label-lg';

    if (game.phase === 'ended') {
      nextBtn.textContent = 'Lihat Pemenang & Papan Skor';
      nextBtn.addEventListener('click', () => {
        window.location.hash = '#/papan-skor';
      });
    } else {
      nextBtn.textContent = 'Lanjut ke Ronde Berikutnya';
      nextBtn.addEventListener('click', () => {
        advanceToNextRound(game);
        saveAndRender();
      });
    }

    actionPanelEl.append(title, roleBox, nextBtn);
    return;
  }

  // Fase 'round' / 'vote_secret' / 'vote_open': tampilkan UI sesuai foto!
  actionPanelEl.appendChild(buildModeSwitcher());

  // Header "Pilih Pemain" + tombol "Ulang Voting"
  const headerRow = document.createElement('div');
  headerRow.className = 'flex items-center justify-between gap-gutter-sm pt-gutter-xs';

  const heading = document.createElement('h2');
  heading.className = 'font-title text-title-lg';
  heading.textContent = 'Pilih Pemain';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className =
    'inline-flex items-center gap-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface px-gutter-sm py-gutter-xs rounded-full border-2 border-light-outline dark:border-dark-outline font-label text-label-sm shrink-0';
  const rIcon = document.createElement('span');
  rIcon.className = 'material-symbols-outlined text-label-lg';
  rIcon.setAttribute('aria-hidden', 'true');
  rIcon.textContent = 'refresh';
  const rText = document.createElement('span');
  rText.textContent = 'Ulang Voting';
  resetBtn.append(rIcon, rText);
  resetBtn.addEventListener('click', () => {
    game.votes = {};
    game.voteTurnIndex = 0;
    isSecretBoothOpen = false;
    saveAndRender();
  });

  headerRow.append(heading, resetBtn);
  actionPanelEl.appendChild(headerRow);

  // Mode A: Voting Rahasia bergiliran
  if (game.votingMode === 'A') {
    const turnIdx = Math.max(0, Math.min(game.voteTurnIndex || 0, alivePlayers.length - 1));
    const voter = alivePlayers[turnIdx];

    const voterBanner = document.createElement('div');
    voterBanner.className =
      'bg-light-surface-container dark:bg-dark-surface-container rounded-xl p-gutter-md border-2 border-light-outline dark:border-dark-outline flex items-center justify-between gap-gutter-md';
    const left = document.createElement('div');
    const lbl = document.createElement('p');
    lbl.className = 'font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant';
    lbl.textContent = 'Pemilih saat ini';
    const vName = document.createElement('p');
    vName.className = 'font-title text-title-lg';
    vName.textContent = voter.name;
    left.append(lbl, vName);

    const prog = document.createElement('span');
    prog.className = 'font-mono text-mono-md tabular-nums';
    prog.textContent = `${turnIdx + 1}/${alivePlayers.length}`;
    voterBanner.append(left, prog);
    actionPanelEl.appendChild(voterBanner);

    if (!isSecretBoothOpen) {
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className =
        'w-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary py-3.5 rounded-full border-2 border-light-outline dark:border-dark-outline font-label text-label-lg';
      openBtn.textContent = `Buka Bilik Suara (${voter.name})`;
      openBtn.addEventListener('click', () => {
        isSecretBoothOpen = true;
        renderActionPanel();
      });
      actionPanelEl.appendChild(openBtn);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-2 gap-gutter-sm items-stretch';
    for (const cand of alivePlayers) {
      const isSelf = alivePlayers.length > 1 && cand.id === voter.id;
      const card = buildPlayerVoteCard(
        cand,
        isSelf ? 'Diri sendiri' : 'Pilih',
        isSelf,
        () => {
          game.votes[voter.id] = cand.id;
          isSecretBoothOpen = false;
          if (turnIdx + 1 < alivePlayers.length) {
            game.voteTurnIndex = turnIdx + 1;
            saveAndRender();
            return;
          }
          const result = tallySecretVotes(game.votes, game.players);
          if (result.isTie) {
            game.phase = 'vote_tie';
            saveAndRender();
          } else {
            eliminateAndNotify(result.eliminatedId);
          }
        },
      );
      grid.appendChild(card);
    }
    actionPanelEl.appendChild(grid);
    return;
  }

  // Mode B: Diskusi Lisan — grid 2 kolom persis seperti foto
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-2 gap-gutter-sm items-stretch';
  for (const cand of alivePlayers) {
    const card = buildPlayerVoteCard(cand, 'Eliminasi', false, () => {
      pendingOpenElimTargetId = cand.id;
      if (elimTargetNameEl) elimTargetNameEl.textContent = cand.name;
      if (confirmElimModal) confirmElimModal.classList.remove('hidden');
    });
    grid.appendChild(card);
  }
  actionPanelEl.appendChild(grid);

  const tieBtn = document.createElement('button');
  tieBtn.type = 'button';
  tieBtn.className =
    'w-full py-2.5 rounded-full border-2 border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant';
  tieBtn.textContent = 'Hasil Voting Seri (Lanjut Ronde)';
  tieBtn.addEventListener('click', () => {
    confirmTieModal?.classList.remove('hidden');
  });
  actionPanelEl.appendChild(tieBtn);
}

function render() {
  if (!game) return;
  renderPlayersAndOrder();
  renderActionPanel();
}

if (elimCancelBtn && confirmElimModal) {
  elimCancelBtn.addEventListener('click', () => {
    pendingOpenElimTargetId = null;
    confirmElimModal.classList.add('hidden');
  });
}

if (elimConfirmBtn && confirmElimModal) {
  elimConfirmBtn.addEventListener('click', () => {
    if (!pendingOpenElimTargetId) return;
    const targetId = pendingOpenElimTargetId;
    pendingOpenElimTargetId = null;
    confirmElimModal.classList.add('hidden');
    eliminateAndNotify(targetId);
  });
}

if (tieCancelBtn && confirmTieModal) {
  tieCancelBtn.addEventListener('click', () => confirmTieModal.classList.add('hidden'));
}
if (tieConfirmBtn && confirmTieModal) {
  tieConfirmBtn.addEventListener('click', () => {
    confirmTieModal.classList.add('hidden');
    game.phase = 'vote_tie';
    storage.setGame(game);
    showGameNotification('Voting di-skip karena hasil seri', () => {
      advanceToNextRound(game);
      saveAndRender();
    });
  });
}
if (gameNotificationCloseBtn) {
  gameNotificationCloseBtn.addEventListener('click', closeGameNotification);
}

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

// Saat halaman dibuka ulang lewat bfcache, tutup bilik suara rahasia
window.addEventListener('pageshow', () => {
  isSecretBoothOpen = false;
  game = storage.getGame();
  if (!game) {
    window.location.hash = '#/beranda';
    return;
  }
  if (game.phase === 'reveal') {
    window.location.hash = '#/kartu-rahasia';
    return;
  }
  if (game.phase === 'ended') {
    window.location.hash = '#/papan-skor';
    return;
  }
  render();
});

render();
