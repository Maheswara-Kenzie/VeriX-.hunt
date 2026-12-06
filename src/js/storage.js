export const SCHEMA_VERSION = 1;
export const MAX_HISTORY_ITEMS = 7;

export const STORAGE_KEYS = Object.freeze({
  theme: 'verix_theme',
  players: 'verix_players',
  session: 'verix_session',
  game: 'verix_game',
  history: 'verix_history',
});

const MASK_KEY = 'verix_hunt_v1_mask';
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/**
 * Menyamarkan teks (peran/kata) dengan XOR + Base64 agar tidak terbaca polos di DevTools.
 * @param {string} plainText
 * @returns {string}
 */
export function obfuscateText(plainText) {
  if (typeof plainText !== 'string' || plainText.length === 0) return '';
  const bytes = textEncoder.encode(plainText);
  const keyBytes = textEncoder.encode(MASK_KEY);
  const xored = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i += 1) {
    xored[i] = bytes[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 13) & 0xff);
  }
  let binary = '';
  for (let i = 0; i < xored.length; i += 1) {
    binary += String.fromCharCode(xored[i]);
  }
  return btoa(binary);
}

/**
 * Mengembalikan teks yang disamarkan. Aman jika input rusak.
 * @param {string} cipherText
 * @returns {string}
 */
export function deobfuscateText(cipherText) {
  if (typeof cipherText !== 'string' || cipherText.length === 0) return '';
  try {
    const binary = atob(cipherText);
    const keyBytes = textEncoder.encode(MASK_KEY);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i) ^ keyBytes[i % keyBytes.length] ^ ((i * 13) & 0xff);
    }
    return textDecoder.decode(bytes);
  } catch {
    return '';
  }
}

function getDefaultBackend() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Membuat instance modul penyimpanan tunggal berversi dan tahan error.
 * @param {Storage | null | (() => Storage | null)} [backendOrGetter]
 */
export function createStorage(backendOrGetter = getDefaultBackend) {
  function resolveBackend() {
    try {
      const backend = typeof backendOrGetter === 'function' ? backendOrGetter() : backendOrGetter;
      if (!backend || typeof backend.getItem !== 'function' || typeof backend.setItem !== 'function') {
        return null;
      }
      return backend;
    } catch {
      return null;
    }
  }

  function readVersioned(key, fallbackValue, validator) {
    const backend = resolveBackend();
    if (!backend) return fallbackValue;
    try {
      const raw = backend.getItem(key);
      if (!raw) return fallbackValue;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.v !== SCHEMA_VERSION) {
        return fallbackValue;
      }
      if (validator && !validator(parsed.data)) {
        return fallbackValue;
      }
      return parsed.data;
    } catch {
      return fallbackValue;
    }
  }

  function writeVersioned(key, data) {
    const backend = resolveBackend();
    if (!backend) return false;
    try {
      const payload = JSON.stringify({ v: SCHEMA_VERSION, data });
      backend.setItem(key, payload);
      return true;
    } catch {
      return false;
    }
  }

  function removeKey(key) {
    const backend = resolveBackend();
    if (!backend || typeof backend.removeItem !== 'function') return false;
    try {
      backend.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  return {
    isAvailable() {
      const backend = resolveBackend();
      if (!backend) return false;
      try {
        const probe = 'verix__probe';
        backend.setItem(probe, '1');
        backend.removeItem(probe);
        return true;
      } catch {
        return false;
      }
    },

    getTheme() {
      const theme = readVersioned(STORAGE_KEYS.theme, 'light', (d) => d === 'light' || d === 'dark');
      return theme;
    },

    setTheme(theme) {
      const safeTheme = theme === 'dark' ? 'dark' : 'light';
      return writeVersioned(STORAGE_KEYS.theme, safeTheme);
    },

    getSavedPlayers() {
      return readVersioned(
        STORAGE_KEYS.players,
        [],
        (d) => Array.isArray(d) && d.every((item) => typeof item === 'string'),
      );
    },

    setSavedPlayers(names) {
      if (!Array.isArray(names)) return false;
      const clean = names.filter((n) => typeof n === 'string').slice(0, 12);
      return writeVersioned(STORAGE_KEYS.players, clean);
    },

    getSession() {
      return readVersioned(
        STORAGE_KEYS.session,
        { scores: {}, usedPairIds: [], gamesPlayed: 0 },
        (d) => d && typeof d === 'object' && d.scores && typeof d.scores === 'object' && Array.isArray(d.usedPairIds),
      );
    },

    setSession(session) {
      if (!session || typeof session !== 'object') return false;
      return writeVersioned(STORAGE_KEYS.session, {
        scores: session.scores && typeof session.scores === 'object' ? session.scores : {},
        usedPairIds: Array.isArray(session.usedPairIds) ? session.usedPairIds : [],
        gamesPlayed: Number.isFinite(session.gamesPlayed) ? session.gamesPlayed : 0,
      });
    },

    getGame() {
      return readVersioned(
        STORAGE_KEYS.game,
        null,
        (d) => d && typeof d === 'object' && typeof d.phase === 'string' && Array.isArray(d.players),
      );
    },

    setGame(game) {
      if (!game || typeof game !== 'object') return false;
      return writeVersioned(STORAGE_KEYS.game, game);
    },

    clearGame() {
      return removeKey(STORAGE_KEYS.game);
    },

    getHistory() {
      return readVersioned(
        STORAGE_KEYS.history,
        [],
        (d) => Array.isArray(d),
      );
    },

    addHistoryEntry(entry) {
      if (!entry || typeof entry !== 'object') return false;
      const current = this.getHistory();
      const next = [entry, ...current].slice(0, MAX_HISTORY_ITEMS);
      return writeVersioned(STORAGE_KEYS.history, next);
    },

    /** Hanya mengosongkan daftar riwayat sesi; data lain tetap utuh. */
    clearHistory() {
      return removeKey(STORAGE_KEYS.history);
    },

    /** Menghapus seluruh data VeriX .hunt (riwayat, sesi, game, pemain, tema). */
    resetAllData() {
      let allOk = true;
      for (const key of Object.values(STORAGE_KEYS)) {
        if (!removeKey(key)) {
          allOk = false;
        }
      }
      return allOk;
    },
  };
}

export const storage = createStorage();
