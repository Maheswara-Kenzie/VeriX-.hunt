export function siteHeaderMarkup() {
  return `<header data-site-header class="site-header flex items-center justify-between gap-gutter-md">
    <a href="./index.html" class="flex items-center gap-gutter-md">
      <img src="./public/avatar.png" alt="" class="w-10 h-10 shrink-0 rounded-xl border-2 border-light-outline dark:border-dark-outline object-cover object-center">
      <span class="inline-flex items-center gap-1.5 font-title text-title-lg tracking-tight">
        <span>VeriX</span>
        <span class="inline-block -rotate-3 px-2 py-0.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-primary italic border border-light-outline-variant dark:border-dark-outline-variant" style="font-family: Georgia, 'Times New Roman', serif;">.hunt</span>
      </span>
    </a>
    <button type="button" data-theme-toggle aria-label="Ganti tema terang/gelap" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border-2 border-light-outline dark:border-dark-outline font-label text-label-lg" aria-pressed="false">
      <span class="material-symbols-outlined text-title-md" data-theme-icon aria-hidden="true">dark_mode</span>
      <span class="hidden sm:inline" data-theme-label>Tema Gelap</span>
    </button>
  </header>`;
}
