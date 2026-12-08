import { chromium } from 'playwright';
import { startLayoutServer } from './layout-server.js';

const widths = [360, 390, 430, 768, 1280, 1440];
const themes = ['light', 'dark'];
const screens = ['beranda', 'kategori', 'setup-pemain', 'kartu-rahasia', 'diskusi-voting', 'papan-skor', 'aturan', 'history'];

const { server, baseUrl } = await startLayoutServer();
const browser = await chromium.launch();
try {
  const rows = [];
  for (const width of widths) {
    for (const theme of themes) {
      for (const screen of screens) {
        const page = await browser.newPage({ viewport: { width, height: 800 } });
        await page.route('**/*', (route) => route.request().url().startsWith(baseUrl) ? route.continue() : route.abort());
        await page.goto(`${baseUrl}/index.html#/` + (screen === 'beranda' ? 'beranda' : screen), { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(150);
        await page.evaluate((mode) => {
          document.documentElement.classList.toggle('dark', mode === 'dark');
          const spacer = document.createElement('div');
          spacer.dataset.layoutTestSpacer = 'true';
          spacer.style.cssText = 'height:1200px;width:1px;max-width:100%;pointer-events:none';
          document.body.append(spacer);
        }, theme);
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const result = await page.evaluate(() => {
          const root = document.documentElement;
          const offenders = [...document.querySelectorAll('body *')].filter((el) => {
            const rect = el.getBoundingClientRect();
            return rect.right > root.clientWidth + 1 || rect.left < -1;
          }).map((el) => ({
            selector: el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + [...el.classList].slice(0, 3).map((c) => `.${c}`).join(''),
            left: Math.round(el.getBoundingClientRect().left),
            right: Math.round(el.getBoundingClientRect().right),
          })).slice(0, 8);
          return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, offenders };
        });
        const excess = Math.max(0, result.scrollWidth - result.clientWidth);
        rows.push({ screen, width, theme, status: excess === 0 ? 'LULUS' : 'GAGAL', excess, offenders: result.offenders });
        await page.close();
      }
    }
  }
  console.log('LAYAR | LEBAR | TEMA | HASIL | LEBIH (px) | ELEMEN');
  for (const row of rows) console.log(`${row.screen} | ${row.width} | ${row.theme} | ${row.status} | ${row.excess} | ${row.excess ? JSON.stringify(row.offenders) : '-'}`);
  console.log(`TOTAL: ${rows.filter((r) => r.excess === 0).length} lulus, ${rows.filter((r) => r.excess > 0).length} gagal dari ${rows.length}`);
  if (rows.some((row) => row.excess > 0)) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
