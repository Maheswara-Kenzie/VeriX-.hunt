const WORD_BANK_URL = './public/bank-kata-undercover.json';

/**
 * Memuat dan memvalidasi bank kata dari bank-kata-undercover.json.
 * Tidak ada bank cadangan di kode: gagal muat akan melempar Error agar UI menampilkan pesan + tombol Coba Lagi.
 * @returns {Promise<{ versi: number, kategori: Array<{ id: string, nama: string, pasangan: Array<{ a: string, b: string }> }> }>}
 */
export async function loadWordBank() {
  let response;
  try {
    response = await fetch(WORD_BANK_URL, { cache: 'no-cache' });
  } catch {
    throw new Error('Gagal terhubung untuk memuat bank kata. Pastikan aplikasi dijalankan lewat server lokal.');
  }

  if (!response.ok) {
    throw new Error(`Gagal memuat bank kata (status ${response.status}).`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Format file bank-kata-undercover.json tidak valid.');
  }

  if (!data || !Array.isArray(data.kategori) || data.kategori.length === 0) {
    throw new Error('Data kategori pada bank kata kosong atau tidak sesuai.');
  }

  const validCategories = data.kategori.filter(
    (kat) =>
      kat &&
      typeof kat.id === 'string' &&
      typeof kat.nama === 'string' &&
      Array.isArray(kat.pasangan) &&
      kat.pasangan.some((p) => p && typeof p.a === 'string' && typeof p.b === 'string'),
  );

  if (validCategories.length === 0) {
    throw new Error('Tidak ditemukan pasangan kata yang valid di bank kata.');
  }

  return {
    versi: Number.isFinite(data.versi) ? data.versi : 1,
    kategori: validCategories,
  };
}

/**
 * Menampilkan pesan error bank kata yang jelas beserta tombol "Coba lagi".
 * @param {HTMLElement} container
 * @param {string} message
 * @param {() => void} onRetry
 */
export function renderWordBankError(container, message, onRetry) {
  if (!container) return;
  container.innerHTML = '';

  const box = document.createElement('div');
  box.className =
    'rounded-lg border-2 border-light-error dark:border-dark-error bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container p-gutter-md flex flex-col gap-gutter-sm';

  const title = document.createElement('p');
  title.className = 'font-title text-title-md';
  title.textContent = 'Bank Kata Gagal Dimuat';

  const desc = document.createElement('p');
  desc.className = 'text-body-md';
  desc.textContent = message;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className =
    'self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded border-2 border-light-outline dark:border-dark-outline bg-light-surface-bright dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-lg';
  btn.textContent = 'Coba lagi';
  btn.addEventListener('click', onRetry);

  box.append(title, desc, btn);
  container.appendChild(box);
}
