import { siteHeaderMarkup } from './components/site-header.js';

const screenNames = new Set([
  'aturan', 'diskusi-voting', 'history', 'kartu-rahasia', 'kategori', 'papan-skor', 'setup-pemain',
]);

let navigationId = 0;

function updateHeaderShade() {
  const header = document.querySelector('[data-site-header]');
  if (header) header.dataset.scrolled = String(window.scrollY > 0);
}

function resetScroll() {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  document.querySelectorAll('*').forEach((element) => {
    if (element.scrollTop || element.scrollLeft) {
      element.scrollTop = 0;
      element.scrollLeft = 0;
    }
  });
}

function getScreenFromUrl() {
  const hash = location.hash.slice(2).split('?')[0];
  return screenNames.has(hash) ? hash : 'beranda';
}

async function showScreen(name, { push = false, search = '' } = {}) {
  if (!screenNames.has(name) && name !== 'beranda') name = 'beranda';
  if (push) history.pushState(null, '', `#/${name}${search}`);
  const id = ++navigationId;
  if (name === 'beranda' && !location.hash) return;

  const file = name === 'beranda' ? 'index.html' : `src/screens/${name}.html`;
  const response = await fetch(`./${file}`);
  if (!response.ok || id !== navigationId) return;

  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  if (id !== navigationId) return;
  if (['beranda', 'kategori', 'history', 'aturan'].includes(name)) {
    const header = page.querySelector('[data-site-header]');
    if (header) header.outerHTML = siteHeaderMarkup();
  }
  document.title = page.title;
  document.body.className = page.body.className;
  document.body.innerHTML = page.body.innerHTML.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  resetScroll();

  const pageScript = page.querySelector('script[type="module"][src]');
  const modulePath = name === 'beranda' ? './src/screens/beranda.js' : pageScript?.getAttribute('src');
  if (modulePath) {
    const moduleUrl = new URL(modulePath.replace('./src/js/pages/', './src/screens/'), location.href);
    moduleUrl.searchParams.set('visit', String(id));
    const script = document.createElement('script');
    script.type = 'module';
    script.src = moduleUrl.href;
    document.body.append(script);
  }
  updateHeaderShade();
}

export function startApp() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = new URL(link.href, location.href);
    if (target.origin !== location.origin || !target.pathname.endsWith('.html')) return;
    const name = target.pathname.split('/').pop().replace('.html', '');
    if (name !== 'index' && !screenNames.has(name)) return;
    event.preventDefault();
    showScreen(name, { push: true, search: target.search });
  });

  addEventListener('scroll', updateHeaderShade, { passive: true });
  addEventListener('hashchange', () => showScreen(getScreenFromUrl()));
  if (!location.hash) history.replaceState(null, '', '#/beranda');
  showScreen(getScreenFromUrl());
  updateHeaderShade();
}
