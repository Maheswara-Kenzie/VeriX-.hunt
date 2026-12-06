import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { deobfuscateText } from '../src/js/storage.js';
import {
  ROLES,
  validatePlayerName,
  validatePlayerList,
  getRoleBounds,
  normalizeRoleConfig,
  pickWordPair,
  createGameState,
} from '../src/js/game-logic.js';

const wordBank = JSON.parse(fs.readFileSync(new URL('../bank-kata-undercover.json', import.meta.url), 'utf8'));

test('validasi nama dan daftar pemain (3-12, unik, tidak kosong, panjang terbatas)', () => {
  assert.equal(validatePlayerName('   ').ok, false);
  assert.equal(validatePlayerName('NamaTerlaluPanjangSekali12345').ok, false);
  assert.equal(validatePlayerName('Budi', ['budi']).ok, false);
  assert.equal(validatePlayerName('Budi', ['budi', 'Andi'], 0).ok, true);

  assert.equal(validatePlayerList(['A', 'B']).ok, false);
  assert.equal(validatePlayerList(['A', 'B', 'C']).ok, true);
  assert.equal(validatePlayerList(Array.from({ length: 13 }, (_, i) => `P${i}`)).ok, false);
});

test('tabel saran dan batas peran adil untuk 3 sampai 12 pemain', () => {
  assert.equal(getRoleBounds(3).suggestedUndercover, 1);
  assert.equal(getRoleBounds(3).canUseMrWhite, false);
  assert.equal(getRoleBounds(6).suggestedUndercover, 2);
  assert.equal(getRoleBounds(9).suggestedUndercover, 3);

  const c3 = normalizeRoleConfig(3, 2, true);
  assert.equal(c3.mrWhite, 0);
  assert.equal(c3.undercover, 1);
  assert.equal(c3.civilian, 2);

  const c12NoMw = normalizeRoleConfig(12, 99, false);
  assert.equal(c12NoMw.mrWhite, 0);
  assert.equal(c12NoMw.undercover, 5);
  assert.equal(c12NoMw.civilian, 7);
  assert.ok(c12NoMw.civilian > c12NoMw.undercover + c12NoMw.mrWhite);

  const c12WithMw = normalizeRoleConfig(12, 99, true);
  assert.equal(c12WithMw.mrWhite, 1);
  assert.equal(c12WithMw.undercover, 4);
  assert.equal(c12WithMw.civilian, 7);
  assert.ok(c12WithMw.civilian > c12WithMw.undercover + c12WithMw.mrWhite);
});

test('pickWordPair menghindari pasangan berulang dalam sesi dan mengacak posisi kata a/b', () => {
  const kat = wordBank.kategori[0];
  const allIds = kat.pasangan.map((_, idx) => `${kat.id}:${idx}`);
  const usedExceptLast = allIds.slice(0, -1);

  const picked = pickWordPair(wordBank, kat.id, usedExceptLast, () => 0.1);
  assert.equal(picked.pairId, allIds[allIds.length - 1]);
  assert.equal(picked.poolReset, false);

  const pickedB = pickWordPair(wordBank, kat.id, usedExceptLast, () => 0.9);
  assert.notEqual(picked.civilianWord, pickedB.civilianWord);

  const resetPick = pickWordPair(wordBank, kat.id, allIds, () => 0.2);
  assert.equal(resetPick.poolReset, true);
});

test('createGameState untuk 3 pemain (tanpa Mr. White) dan 12 pemain (dengan & tanpa Mr. White)', () => {
  const p3 = ['Ayu', 'Budi', 'Citra'];
  const { gameState: g3 } = createGameState({
    playerNames: p3,
    undercoverCount: 1,
    mrWhiteEnabled: true, // harus otomatis ditolak di 3 pemain
    votingMode: 'A',
    categoryId: 'acak',
    wordBank,
  });

  assert.equal(g3.phase, 'reveal');
  assert.equal(g3.players.length, 3);
  const roles3 = g3.players.map((p) => deobfuscateText(p.roleCipher));
  assert.equal(roles3.filter((r) => r === ROLES.CIVILIAN).length, 2);
  assert.equal(roles3.filter((r) => r === ROLES.UNDERCOVER).length, 1);
  assert.equal(roles3.filter((r) => r === ROLES.MR_WHITE).length, 0);

  const p12 = Array.from({ length: 12 }, (_, i) => `Pemain${i + 1}`);
  const { gameState: g12 } = createGameState({
    playerNames: p12,
    undercoverCount: 3,
    mrWhiteEnabled: true,
    votingMode: 'B',
    categoryId: 'acak',
    wordBank,
  });

  assert.equal(g12.players.length, 12);
  assert.equal(g12.votingMode, 'B');
  const roles12 = g12.players.map((p) => deobfuscateText(p.roleCipher));
  assert.equal(roles12.filter((r) => r === ROLES.CIVILIAN).length, 8);
  assert.equal(roles12.filter((r) => r === ROLES.UNDERCOVER).length, 3);
  assert.equal(roles12.filter((r) => r === ROLES.MR_WHITE).length, 1);

  const mwPlayer = g12.players.find((p) => deobfuscateText(p.roleCipher) === ROLES.MR_WHITE);
  assert.equal(deobfuscateText(mwPlayer.wordCipher), '');

  const firstSpeakerRole = deobfuscateText(g12.players[g12.speakerIndex].roleCipher);
  assert.notEqual(firstSpeakerRole, ROLES.MR_WHITE);
});

import {
  getSpeakingOrder,
  tallySecretVotes,
  evaluateWinCondition,
  eliminatePlayer,
  submitMrWhiteGuess,
  advanceToNextRound,
} from '../src/js/game-logic.js';
import { obfuscateText } from '../src/js/storage.js';

test('getSpeakingOrder berjalan searah jarum jam dan melewati pemain tersingkir', () => {
  const game = {
    speakerIndex: 2,
    players: [
      { id: 'p_1', name: 'A', alive: true },
      { id: 'p_2', name: 'B', alive: false },
      { id: 'p_3', name: 'C', alive: true },
      { id: 'p_4', name: 'D', alive: true },
    ],
  };
  const order = getSpeakingOrder(game).map((p) => p.name);
  assert.deepEqual(order, ['C', 'D', 'A']);
});

test('tallySecretVotes menentukan pemenang suara terbanyak dan menangani hasil seri', () => {
  const players = [
    { id: 'p_1', alive: true },
    { id: 'p_2', alive: true },
    { id: 'p_3', alive: true },
    { id: 'p_4', alive: false },
  ];

  const clear = tallySecretVotes({ p_1: 'p_2', p_3: 'p_2', p_2: 'p_1' }, players);
  assert.equal(clear.isTie, false);
  assert.equal(clear.eliminatedId, 'p_2');

  const tie = tallySecretVotes({ p_1: 'p_2', p_2: 'p_1', p_3: 'p_3' }, players);
  assert.equal(tie.isTie, true);
  assert.equal(tie.eliminatedId, null);
});

test('eliminatePlayer, tebakan Mr. White (normalisasi spasi/kapitalisasi), dan kasus tepi syarat menang', () => {
  const game = {
    phase: 'round',
    round: 1,
    speakerIndex: 0,
    civilianWordCipher: obfuscateText('Nasi Goreng'),
    undercoverWordCipher: obfuscateText('Mie Goreng'),
    players: [
      { id: 'p_1', name: 'Civ1', roleCipher: obfuscateText(ROLES.CIVILIAN), wordCipher: obfuscateText('Nasi Goreng'), alive: true, revealed: false },
      { id: 'p_2', name: 'Civ2', roleCipher: obfuscateText(ROLES.CIVILIAN), wordCipher: obfuscateText('Nasi Goreng'), alive: true, revealed: false },
      { id: 'p_3', name: 'UC1', roleCipher: obfuscateText(ROLES.UNDERCOVER), wordCipher: obfuscateText('Mie Goreng'), alive: true, revealed: false },
      { id: 'p_4', name: 'MW', roleCipher: obfuscateText(ROLES.MR_WHITE), wordCipher: '', alive: true, revealed: false },
    ],
  };

  // Kasus tepi: 2 Civilian + 1 penyusup -> game lanjut
  assert.equal(evaluateWinCondition([game.players[0], game.players[1], game.players[2]]), null);
  // Kasus tepi: 1 Civilian + 1 UC + 1 MW -> penyusup menang bersama
  assert.equal(evaluateWinCondition([game.players[0], game.players[2], game.players[3]]), 'impostor');

  // Singkirkan Mr. White -> masuk fase tebakan
  eliminatePlayer(game, 'p_4');
  assert.equal(game.phase, 'mr_white_guess');

  // Tebakan salah -> lanjut ke fase eliminated (2 Civ + 1 UC masih lanjut)
  submitMrWhiteGuess(game, 'Soto Ayam');
  assert.equal(game.mrWhiteGuessCorrect, false);
  assert.equal(game.phase, 'eliminated');

  // Lanjut ronde 2 -> singkirkan UC1 -> Civilian menang
  advanceToNextRound(game, () => 0);
  assert.equal(game.round, 2);
  eliminatePlayer(game, 'p_3');
  assert.equal(game.phase, 'ended');
  assert.equal(game.winner, 'civilian');

  // Uji tebakan Mr. White benar dengan spasi & huruf acak
  const game2 = {
    phase: 'mr_white_guess',
    civilianWordCipher: obfuscateText('Nasi Goreng'),
    players: game.players.map((p) => ({ ...p, alive: true })),
  };
  submitMrWhiteGuess(game2, '  nasi   GORENG ');
  assert.equal(game2.mrWhiteGuessCorrect, true);
  assert.equal(game2.winner, 'mr_white');
  assert.equal(game2.phase, 'ended');
});

import { calculateGamePoints } from '../src/js/game-logic.js';

test('calculateGamePoints menghitung poin pemenang +1 bonus hidup untuk semua skenario', () => {
  const basePlayers = [
    { id: 'p_1', name: 'Ayu', roleCipher: obfuscateText(ROLES.CIVILIAN), alive: true },
    { id: 'p_2', name: 'Budi', roleCipher: obfuscateText(ROLES.CIVILIAN), alive: false },
    { id: 'p_3', name: 'Citra', roleCipher: obfuscateText(ROLES.UNDERCOVER), alive: true },
    { id: 'p_4', name: 'Dodi', roleCipher: obfuscateText(ROLES.MR_WHITE), alive: false },
  ];

  // 1. Civilian menang
  const ptsCiv = calculateGamePoints({ winner: 'civilian', players: basePlayers });
  assert.deepEqual(ptsCiv, { Ayu: 3, Budi: 2, Citra: 0, Dodi: 0 });

  // 2. Penyusup (UC + MW) menang bersama (mis. kasus 3 pemain: 1 Civ + 1 UC + 1 MW hidup)
  const ptsImp = calculateGamePoints({
    winner: 'impostor',
    players: [
      { id: 'p_1', name: 'Ayu', roleCipher: obfuscateText(ROLES.CIVILIAN), alive: true },
      { id: 'p_3', name: 'Citra', roleCipher: obfuscateText(ROLES.UNDERCOVER), alive: true },
      { id: 'p_4', name: 'Dodi', roleCipher: obfuscateText(ROLES.MR_WHITE), alive: true },
    ],
  });
  assert.deepEqual(ptsImp, { Ayu: 0, Citra: 5, Dodi: 7 });

  // 3. Mr. White menang lewat tebakan kata setelah tersingkir
  const ptsMw = calculateGamePoints({ winner: 'mr_white', players: basePlayers });
  assert.deepEqual(ptsMw, { Ayu: 0, Budi: 0, Citra: 0, Dodi: 6 });
});
