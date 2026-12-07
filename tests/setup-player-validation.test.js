import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAYER_NAME_LENGTH, validatePlayerList, validatePlayerName } from '../src/logic/game-logic.js';

test('validasi tambah pemain menolak nama kosong, duplikat, dan batas terlampaui', () => {
  assert.equal(validatePlayerName('   ').ok, false);
  assert.equal(validatePlayerName('Budi', ['budi']).ok, false);
  assert.equal(validatePlayerName('X'.repeat(MAX_PLAYER_NAME_LENGTH + 1)).ok, false);
  assert.equal(validatePlayerList(Array.from({ length: 13 }, (_, i) => `Pemain${i}`)).ok, false);
  assert.deepEqual(validatePlayerName('  Budi   Santoso '), { ok: true, value: 'Budi Santoso' });
});
