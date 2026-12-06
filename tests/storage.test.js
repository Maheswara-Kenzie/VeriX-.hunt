import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHEMA_VERSION,
  MAX_HISTORY_ITEMS,
  STORAGE_KEYS,
  createStorage,
  obfuscateText,
  deobfuscateText,
} from '../src/js/storage.js';

function createMemoryBackend() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _raw: map,
  };
}

test('obfuscateText menyamarkan kata/peran dan dapat dikembalikan dengan benar', () => {
  const role = 'Undercover';
  const word = 'Nasi goreng';
  const maskedRole = obfuscateText(role);
  const maskedWord = obfuscateText(word);

  assert.notEqual(maskedRole, role);
  assert.notEqual(maskedWord, word);
  assert.ok(!maskedWord.includes('Nasi'));
  assert.equal(deobfuscateText(maskedRole), role);
  assert.equal(deobfuscateText(maskedWord), word);
  assert.equal(deobfuscateText('bukan-base64-!!!'), '');
});

test('storage menangani data JSON rusak tanpa crash', () => {
  const mem = createMemoryBackend();
  mem.setItem(STORAGE_KEYS.players, '{rusak-json');
  mem.setItem(STORAGE_KEYS.game, 'tidak-valid');
  mem.setItem(STORAGE_KEYS.history, '[123');

  const store = createStorage(mem);
  assert.deepEqual(store.getSavedPlayers(), []);
  assert.equal(store.getGame(), null);
  assert.deepEqual(store.getHistory(), []);
  assert.equal(store.getTheme(), 'light');
});

test('storage mengabaikan data dengan versi skema lama atau tidak cocok', () => {
  const mem = createMemoryBackend();
  mem.setItem(STORAGE_KEYS.players, JSON.stringify({ v: 0, data: ['Budi', 'Siti', 'Andi'] }));
  mem.setItem(STORAGE_KEYS.theme, JSON.stringify({ data: 'dark' }));
  mem.setItem(STORAGE_KEYS.session, JSON.stringify({ v: SCHEMA_VERSION + 99, data: { scores: {}, usedPairIds: [] } }));

  const store = createStorage(mem);
  assert.deepEqual(store.getSavedPlayers(), []);
  assert.equal(store.getTheme(), 'light');
  assert.deepEqual(store.getSession(), { scores: {}, usedPairIds: [], gamesPlayed: 0 });
});

test('storage tetap aman jika localStorage tidak tersedia atau melempar error', () => {
  const nullStore = createStorage(null);
  assert.equal(nullStore.isAvailable(), false);
  assert.equal(nullStore.setTheme('dark'), false);
  assert.equal(nullStore.getTheme(), 'light');
  assert.deepEqual(nullStore.getSavedPlayers(), []);

  const brokenBackend = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
    removeItem() {
      throw new Error('SecurityError');
    },
  };
  const brokenStore = createStorage(brokenBackend);
  assert.equal(brokenStore.isAvailable(), false);
  assert.equal(brokenStore.setSavedPlayers(['A', 'B', 'C']), false);
  assert.equal(brokenStore.getGame(), null);
  assert.equal(brokenStore.clearHistory(), false);
});

test('riwayat menyimpan maksimal 7 sesi serta clearHistory vs resetAllData sesuai cakupan', () => {
  const mem = createMemoryBackend();
  const store = createStorage(mem);

  store.setTheme('dark');
  store.setSavedPlayers(['Ayu', 'Budi', 'Citra']);
  store.setSession({ scores: { Ayu: 3 }, usedPairIds: ['p1'], gamesPlayed: 1 });

  for (let i = 1; i <= 9; i += 1) {
    store.addHistoryEntry({ id: `sesi-${i}` });
  }

  const history = store.getHistory();
  assert.equal(history.length, MAX_HISTORY_ITEMS);
  assert.equal(history[0].id, 'sesi-9');
  assert.equal(history[6].id, 'sesi-3');

  assert.equal(store.clearHistory(), true);
  assert.deepEqual(store.getHistory(), []);
  assert.equal(store.getTheme(), 'dark');
  assert.deepEqual(store.getSavedPlayers(), ['Ayu', 'Budi', 'Citra']);
  assert.equal(store.getSession().scores.Ayu, 3);

  assert.equal(store.resetAllData(), true);
  assert.equal(store.getTheme(), 'light');
  assert.deepEqual(store.getSavedPlayers(), []);
  assert.deepEqual(store.getSession(), { scores: {}, usedPairIds: [], gamesPlayed: 0 });
});
