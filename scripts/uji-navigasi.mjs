import { chromium } from 'playwright';
import { startLayoutServer } from './layout-server.js';

const labels = [
  ['Beranda', 'beranda'],
  ['Kategori Kata', 'kategori'],
  ['History Permainan', 'history'],
  ['Aturan Permainan', 'aturan'],
];
const { server, baseUrl } = await startLayoutServer();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await page.route('**/*', (route) => route.request().url().startsWith(baseUrl) ? route.continue() : route.abort());
  const failures = [];
  const checkTop = async (label) => {
    await page.waitForTimeout(100);
    const positions = await page.evaluate(() => ({
      window: window.scrollY,
      document: document.documentElement.scrollTop,
      body: document.body.scrollTop,
      inner: document.querySelector('[data-test-inner-scroll]')?.scrollTop ?? null,
      descendants: [...document.querySelectorAll('body *')]
        .filter((el) => el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY.match(/auto|scroll/))
        .map((el) => ({ selector: el.id ? `#${el.id}` : el.tagName.toLowerCase(), top: el.scrollTop })),
    }));
    if (positions.window || positions.document || positions.body || positions.inner || positions.descendants.some((el) => el.top)) {
      failures.push({ label, positions });
    }
    return positions;
  };

  for (const [label, route] of labels) {
    const startingRoute = route === 'history' ? 'aturan' : 'history';
    await page.goto(`${baseUrl}/index.html#/${startingRoute}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      const scroller = document.createElement('div');
      scroller.dataset.testInnerScroll = 'true';
      scroller.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:20px;overflow:auto;visibility:hidden';
      scroller.innerHTML = '<div style="height:200px;width:1px"></div>';
      document.documentElement.insertBefore(scroller, document.body);
      scroller.scrollTop = 100;
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    const navLink = page.locator(`nav[aria-label="Navigasi Utama"] a[aria-label="${label}"]:visible`).first();
    await navLink.click();
    await page.waitForFunction((r) => location.hash === `#/${r}`, route);
    await page.waitForTimeout(200);
    await checkTop(`${label}: klik menu`);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.goBack();
    await page.waitForFunction((r) => location.hash === `#/${r}`, startingRoute);
    await checkTop(`${label}: back`);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.goForward();
    await page.waitForFunction((r) => location.hash === `#/${r}`, route);
    await checkTop(`${label}: forward`);
    console.log(`${label}: klik/back/forward ${failures.length ? 'GAGAL' : 'lulus'}`);
  }

  await page.goto(`${baseUrl}/index.html#/beranda`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => {
    const { loadWordBank } = await import('./src/js/word-bank.js');
    const { createGameState } = await import('./src/logic/game-logic.js');
    const { storage } = await import('./src/js/storage.js');
    const { gameState } = createGameState({ playerNames: ['Tes A', 'Tes B', 'Tes C'], undercoverCount: 1, mrWhiteEnabled: false, wordBank: await loadWordBank() });
    storage.setGame(gameState);
    location.hash = '#/kartu-rahasia';
  });
  await page.waitForFunction(() => location.hash === '#/kartu-rahasia' && document.querySelector('#secret-word-display'));
  await page.waitForFunction(() => document.querySelector('#secret-word-display')?.textContent?.trim() === '•••');
  const secretIsClosed = async () => (await page.locator('#secret-word-display').textContent())?.trim() === '•••';
  if (!(await secretIsClosed())) failures.push({ label: 'kartu rahasia: awal', positions: { text: await page.locator('#secret-word-display').textContent() } });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#secret-word-display', { state: 'attached' });
  await page.waitForFunction(() => document.querySelector('#secret-word-display')?.textContent?.trim() === '•••');
  if (!(await secretIsClosed())) failures.push({ label: 'kartu rahasia: refresh', positions: { text: await page.locator('#secret-word-display').textContent() } });
  await page.locator('#flipbook-card').hover();
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
  await page.waitForTimeout(100);
  const opened = (await page.locator('#secret-word-display').textContent())?.trim() !== '•••';
  await page.goBack();
  await page.waitForFunction(() => location.hash === '#/beranda');
  await page.goForward();
  await page.waitForFunction(() => location.hash === '#/kartu-rahasia' && document.querySelector('#secret-word-display')?.textContent?.trim() === '•••');
  await page.waitForTimeout(200);
  if (opened && !(await secretIsClosed())) failures.push({ label: 'kartu rahasia: back/forward', positions: { text: await page.locator('#secret-word-display').textContent() } });
  console.log(`Kartu rahasia: refresh/back/forward ${failures.some((x) => x.label.startsWith('kartu rahasia')) ? 'GAGAL' : 'lulus'}`);
  console.log(failures.length ? `GAGAL: ${JSON.stringify(failures)}` : 'TOTAL: semua pemeriksaan navigasi lulus');
  if (failures.length) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
