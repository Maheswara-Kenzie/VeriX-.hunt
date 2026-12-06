import { storage } from './storage.js';

/**
 * Menerapkan tema ke elemen root HTML dan memperbarui ikon tombol tema jika ada.
 * @param {'light' | 'dark'} theme
 */
export function applyTheme(theme) {
  const isDark = theme === 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);

  const buttons = document.querySelectorAll('[data-theme-toggle]');
  for (const btn of buttons) {
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('title', isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap');
    const icon = btn.querySelector('[data-theme-icon]');
    if (icon) {
      icon.textContent = isDark ? 'light_mode' : 'dark_mode';
    }
    const label = btn.querySelector('[data-theme-label]');
    if (label) {
      label.textContent = isDark ? 'Tema Terang' : 'Tema Gelap';
    }
  }
}

/**
 * Inisialisasi tema tersimpan dan pasang event listener pada tombol toggle.
 */
export function initTheme() {
  const current = storage.getTheme();
  applyTheme(current);

  const buttons = document.querySelectorAll('[data-theme-toggle]');
  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      storage.setTheme(next);
      applyTheme(next);
    });
  }
}
