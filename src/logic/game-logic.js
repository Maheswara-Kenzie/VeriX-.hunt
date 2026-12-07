import { obfuscateText, deobfuscateText } from '../js/storage.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const MAX_PLAYER_NAME_LENGTH = 18;

export const ROLES = Object.freeze({
  CIVILIAN: 'civilian',
  UNDERCOVER: 'undercover',
  MR_WHITE: 'mr_white',
});

/**
 * Validasi satu nama pemain (tidak kosong, panjang terbatas, tidak kembar case-insensitive).
 * @param {string} rawName
 * @param {string[]} existingNames
 * @param {number} [ignoreIndex]
 */
export function validatePlayerName(rawName, existingNames = [], ignoreIndex = -1) {
  const trimmed = typeof rawName === 'string' ? rawName.trim().replace(/\s+/g, ' ') : '';
  if (!trimmed) {
    return { ok: false, value: '', error: 'Nama pemain tidak boleh kosong.' };
  }
  if (trimmed.length > MAX_PLAYER_NAME_LENGTH) {
    return { ok: false, value: trimmed, error: `Nama maksimal ${MAX_PLAYER_NAME_LENGTH} karakter.` };
  }
  const lower = trimmed.toLowerCase();
  const isDuplicate = existingNames.some(
    (name, idx) => idx !== ignoreIndex && typeof name === 'string' && name.trim().toLowerCase() === lower,
  );
  if (isDuplicate) {
    return { ok: false, value: trimmed, error: `Nama "${trimmed}" sudah ada di daftar.` };
  }
  return { ok: true, value: trimmed };
}

/**
 * Validasi seluruh daftar pemain (3-12 pemain, unik).
 * @param {string[]} names
 */
export function validatePlayerList(names) {
  if (!Array.isArray(names) || names.length < MIN_PLAYERS) {
    return { ok: false, names: [], error: `Minimal ${MIN_PLAYERS} pemain untuk memulai.` };
  }
  if (names.length > MAX_PLAYERS) {
    return { ok: false, names: [], error: `Maksimal ${MAX_PLAYERS} pemain.` };
  }
  const clean = [];
  for (const name of names) {
    const check = validatePlayerName(name, clean);
    if (!check.ok) {
      return { ok: false, names: [], error: check.error };
    }
    clean.push(check.value);
  }
  return { ok: true, names: clean };
}

/**
 * Saran otomatis jumlah Undercover dan batas adil agar Civilian tetap mayoritas.
 * Tabel saran: 3-5 = 1 UC, 6-8 = 2 UC, 9-12 = 3 UC.
 * Mr. White: toggle 0 atau 1 (butuh min. 4 pemain).
 * @param {number} playerCount
 */
export function getRoleBounds(playerCount) {
  const count = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Number(playerCount) || MIN_PLAYERS));
  let suggestedUndercover = 1;
  if (count >= 9) suggestedUndercover = 3;
  else if (count >= 6) suggestedUndercover = 2;

  const canUseMrWhite = count >= 4;
  const maxImpostors = Math.floor((count - 1) / 2);

  return {
    playerCount: count,
    suggestedUndercover,
    canUseMrWhite,
    maxImpostors,
  };
}

/**
 * Menormalkan jumlah Undercover dan Mr. White agar tetap dalam batas adil (Civilian mayoritas).
 * @param {number} playerCount
 * @param {number} requestedUndercover
 * @param {boolean | number} requestedMrWhite
 */
export function normalizeRoleConfig(playerCount, requestedUndercover, requestedMrWhite) {
  const bounds = getRoleBounds(playerCount);
  const mrWhite = bounds.canUseMrWhite && Boolean(requestedMrWhite) ? 1 : 0;
  const minUndercover = bounds.playerCount === 4 && mrWhite === 1 ? 0 : 1;
  const maxUndercover = Math.max(minUndercover, bounds.maxImpostors - mrWhite);
  const undercover = Math.max(minUndercover, Math.min(maxUndercover, Number(requestedUndercover) || 0));
  const civilian = bounds.playerCount - undercover - mrWhite;

  return {
    playerCount: bounds.playerCount,
    civilian,
    undercover,
    mrWhite,
    minUndercover,
    maxUndercover,
    suggestedUndercover: bounds.suggestedUndercover,
    canUseMrWhite: bounds.canUseMrWhite,
  };
}

/**
 * Mengacak array menggunakan Fisher-Yates.
 * @template T
 * @param {T[]} items
 * @param {() => number} [rng]
 * @returns {T[]}
 */
export function shuffleArray(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Memilih satu pasangan kata secara acak tanpa mengulang pasangan di sesi yang sama
 * selama masih ada pilihan, lalu mengacak mana yang menjadi kata Civilian.
 * @param {{ kategori: Array<{ id: string, nama: string, pasangan: Array<{ a: string, b: string }> }> }} wordBank
 * @param {string} [categoryId]
 * @param {string[]} [usedPairIds]
 * @param {() => number} [rng]
 */
export function pickWordPair(wordBank, categoryId = 'acak', usedPairIds = [], rng = Math.random) {
  if (!wordBank || !Array.isArray(wordBank.kategori) || wordBank.kategori.length === 0) {
    throw new Error('Bank kata tidak tersedia.');
  }

  const selectedCategories =
    categoryId === 'acak'
      ? wordBank.kategori
      : wordBank.kategori.filter((k) => k.id === categoryId);

  const sourceCategories = selectedCategories.length > 0 ? selectedCategories : wordBank.kategori;
  const pool = [];
  for (const kat of sourceCategories) {
    kat.pasangan.forEach((pair, idx) => {
      pool.push({
        pairId: `${kat.id}:${idx}`,
        categoryId: kat.id,
        categoryName: kat.nama,
        a: pair.a,
        b: pair.b,
      });
    });
  }

  if (pool.length === 0) {
    throw new Error('Tidak ada pasangan kata pada kategori yang dipilih.');
  }

  const usedSet = new Set(Array.isArray(usedPairIds) ? usedPairIds : []);
  const unused = pool.filter((item) => !usedSet.has(item.pairId));
  const poolReset = unused.length === 0;
  const candidates = poolReset ? pool : unused;

  const chosen = candidates[Math.floor(rng() * candidates.length)];
  const aIsCivilian = rng() < 0.5;

  return {
    pairId: chosen.pairId,
    categoryId: chosen.categoryId,
    categoryName: chosen.categoryName,
    civilianWord: aIsCivilian ? chosen.a : chosen.b,
    undercoverWord: aIsCivilian ? chosen.b : chosen.a,
    poolReset,
  };
}

/**
 * Membuat state awal permainan siap mulai (fase 'reveal', kartu masih tertutup).
 */
export function createGameState({
  playerNames,
  undercoverCount,
  mrWhiteEnabled,
  votingMode = 'A',
  categoryId = 'acak',
  wordBank,
  usedPairIds = [],
  rng = Math.random,
}) {
  const playerCheck = validatePlayerList(playerNames);
  if (!playerCheck.ok) {
    throw new Error(playerCheck.error);
  }

  const rolesConfig = normalizeRoleConfig(playerCheck.names.length, undercoverCount, mrWhiteEnabled);
  const wordPick = pickWordPair(wordBank, categoryId, usedPairIds, rng);

  const rolePool = [
    ...Array(rolesConfig.civilian).fill(ROLES.CIVILIAN),
    ...Array(rolesConfig.undercover).fill(ROLES.UNDERCOVER),
    ...Array(rolesConfig.mrWhite).fill(ROLES.MR_WHITE),
  ];
  const shuffledRoles = shuffleArray(rolePool, rng);

  const players = playerCheck.names.map((name, idx) => {
    const role = shuffledRoles[idx];
    const word =
      role === ROLES.CIVILIAN
        ? wordPick.civilianWord
        : role === ROLES.UNDERCOVER
          ? wordPick.undercoverWord
          : '';
    return {
      id: `p_${idx + 1}`,
      name,
      roleCipher: obfuscateText(role),
      wordCipher: obfuscateText(word),
      alive: true,
      revealed: false,
    };
  });

  // Pembicara pertama ronde 1 dipilih acak, bukan Mr. White
  const nonMrWhiteIndices = shuffledRoles
    .map((role, idx) => (role !== ROLES.MR_WHITE ? idx : -1))
    .filter((idx) => idx !== -1);
  const speakerIndex = nonMrWhiteIndices[Math.floor(rng() * nonMrWhiteIndices.length)];

  const gameState = {
    phase: 'reveal',
    category: categoryId,
    categoryName: wordPick.categoryName,
    pairId: wordPick.pairId,
    votingMode: votingMode === 'B' ? 'B' : 'A',
    round: 1,
    speakerIndex,
    revealIndex: 0,
    civilianWordCipher: obfuscateText(wordPick.civilianWord),
    undercoverWordCipher: obfuscateText(wordPick.undercoverWord),
    players,
    votes: {},
    voteTurnIndex: 0,
    eliminatedId: null,
    winner: null,
    createdAt: new Date().toISOString(),
  };

  return {
    gameState,
    selectedPairId: wordPick.pairId,
    poolReset: wordPick.poolReset,
  };
}

/**
 * Mengambil peran pemain yang disamarkan.
 * @param {{ roleCipher: string }} player
 */
export function getPlayerRole(player) {
  return deobfuscateText(player?.roleCipher || '');
}

/**
 * Mengambil kata rahasia pemain yang disamarkan.
 * @param {{ wordCipher: string }} player
 */
export function getPlayerWord(player) {
  return deobfuscateText(player?.wordCipher || '');
}

/**
 * Label peran ramah pengguna.
 * @param {string} role
 */
export function getRoleLabel(role) {
  if (role === ROLES.UNDERCOVER) return 'Undercover';
  if (role === ROLES.MR_WHITE) return 'Mr. White';
  return 'Civilian';
}

/**
 * Urutan giliran bicara lisan (mulai dari speakerIndex, searah jarum jam, melewati pemain tersingkir).
 * @param {{ players: Array<{ id: string, name: string, alive: boolean }>, speakerIndex: number }} game
 */
export function getSpeakingOrder(game) {
  const players = game?.players || [];
  const total = players.length;
  if (total === 0) return [];
  const start = ((Number(game.speakerIndex) || 0) % total + total) % total;
  const order = [];
  for (let offset = 0; offset < total; offset += 1) {
    const p = players[(start + offset) % total];
    if (p && p.alive) {
      order.push(p);
    }
  }
  return order;
}

/**
 * Memilih pembicara pertama acak di antara pemain yang masih hidup.
 * @param {Array<{ alive: boolean }>} players
 * @param {() => number} [rng]
 */
export function pickNextSpeakerIndex(players, rng = Math.random) {
  const aliveIndices = players
    .map((p, idx) => (p.alive ? idx : -1))
    .filter((idx) => idx !== -1);
  if (aliveIndices.length === 0) return 0;
  return aliveIndices[Math.floor(rng() * aliveIndices.length)];
}

/**
 * Menghitung hasil voting rahasia (Mode A).
 * Jika suara terbanyak seri, tidak ada pemain yang gugur (isTie = true).
 * @param {Record<string, string>} votes
 * @param {Array<{ id: string, alive: boolean }>} players
 */
export function tallySecretVotes(votes, players) {
  const aliveIds = new Set(players.filter((p) => p.alive).map((p) => p.id));
  const counts = {};
  for (const id of aliveIds) {
    counts[id] = 0;
  }

  for (const [voterId, targetId] of Object.entries(votes || {})) {
    if (aliveIds.has(voterId) && aliveIds.has(targetId)) {
      counts[targetId] = (counts[targetId] || 0) + 1;
    }
  }

  let maxVotes = 0;
  for (const c of Object.values(counts)) {
    if (c > maxVotes) maxVotes = c;
  }

  const topTargets =
    maxVotes > 0
      ? Object.entries(counts)
          .filter(([, c]) => c === maxVotes)
          .map(([id]) => id)
      : [];

  const isTie = topTargets.length !== 1;
  return {
    counts,
    maxVotes,
    topTargets,
    isTie,
    eliminatedId: isTie ? null : topTargets[0],
  };
}

/**
 * Mengevaluasi syarat menang sesuai aturan standar & kasus tepi.
 * @param {Array<{ alive: boolean, roleCipher: string }>} players
 * @returns {'civilian' | 'impostor' | null}
 */
export function evaluateWinCondition(players) {
  let aliveCivilians = 0;
  let aliveImpostors = 0;

  for (const p of players) {
    if (!p.alive) continue;
    const role = getPlayerRole(p);
    if (role === ROLES.CIVILIAN) {
      aliveCivilians += 1;
    } else if (role === ROLES.UNDERCOVER || role === ROLES.MR_WHITE) {
      aliveImpostors += 1;
    }
  }

  if (aliveImpostors === 0) return 'civilian';
  if (aliveImpostors >= aliveCivilians) return 'impostor';
  return null;
}

/**
 * Menyingkirkan pemain, mengungkap perannya (tanpa kata), dan memperbarui fase permainan.
 * @param {object} game
 * @param {string} targetId
 */
export function eliminatePlayer(game, targetId) {
  const target = game.players.find((p) => p.id === targetId && p.alive);
  if (!target) {
    throw new Error('Pemain target tidak ditemukan atau sudah tersingkir.');
  }

  target.alive = false;
  target.revealed = true;
  game.eliminatedId = target.id;
  game.mrWhiteGuessCorrect = null;

  const role = getPlayerRole(target);
  if (role === ROLES.MR_WHITE) {
    game.phase = 'mr_white_guess';
    return game;
  }

  const winner = evaluateWinCondition(game.players);
  if (winner) {
    game.winner = winner;
    game.phase = 'ended';
  } else {
    game.phase = 'eliminated';
  }
  return game;
}

/**
 * Memproses tebakan kata Civilian oleh Mr. White yang baru tersingkir.
 * Normalisasi: trim, rapikan spasi ganda, abaikan kapitalisasi.
 * @param {object} game
 * @param {string} guessText
 */
export function submitMrWhiteGuess(game, guessText) {
  const normalize = (s) => (typeof s === 'string' ? s.trim().replace(/\s+/g, ' ').toLowerCase() : '');
  const expected = normalize(deobfuscateText(game.civilianWordCipher));
  const actual = normalize(guessText);

  if (actual && actual === expected) {
    game.mrWhiteGuessCorrect = true;
    game.winner = 'mr_white';
    game.phase = 'ended';
    return game;
  }

  game.mrWhiteGuessCorrect = false;
  const winner = evaluateWinCondition(game.players);
  if (winner) {
    game.winner = winner;
    game.phase = 'ended';
  } else {
    game.phase = 'eliminated';
  }
  return game;
}

/**
 * Memulai ronde berikutnya setelah hasil seri atau eliminasi non-akhir.
 * @param {object} game
 * @param {() => number} [rng]
 */
export function advanceToNextRound(game, rng = Math.random) {
  game.round = (Number(game.round) || 1) + 1;
  game.votes = {};
  game.voteTurnIndex = 0;
  game.eliminatedId = null;
  game.mrWhiteGuessCorrect = null;
  game.phase = 'round';
  game.speakerIndex = pickNextSpeakerIndex(game.players, rng);
  return game;
}

/**
 * Menghitung poin yang diperoleh tiap pemain pada akhir game.
 * Aturan: Civilian = 2, Undercover = 4, Mr. White = 6, +1 jika masih hidup di akhir game.
 * @param {object} game
 * @returns {Record<string, number>} Peta nama pemain -> poin ronde ini
 */
export function calculateGamePoints(game) {
  const earned = {};
  if (!game || !Array.isArray(game.players)) return earned;

  for (const p of game.players) {
    const role = getPlayerRole(p);
    let pts = 0;

    if (game.winner === 'civilian' && role === ROLES.CIVILIAN) {
      pts = 2 + (p.alive ? 1 : 0);
    } else if (game.winner === 'impostor') {
      if (role === ROLES.UNDERCOVER) {
        pts = 4 + (p.alive ? 1 : 0);
      } else if (role === ROLES.MR_WHITE) {
        pts = 6 + (p.alive ? 1 : 0);
      }
    } else if (game.winner === 'mr_white' && role === ROLES.MR_WHITE) {
      pts = 6 + (p.alive ? 1 : 0);
    }

    earned[p.name] = pts;
  }

  return earned;
}
