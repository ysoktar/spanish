// Derlenmiş siteyi (dist/) gerçek Chromium'da kullanıcı gibi gezer. Kullanım: npm run verify [-- --only quiz] [-- --out klasör]
// Playwright'ın kurulu tarayıcısı yoksa CHROMIUM_PATH ya da sistemdeki Chrome kullanılır.
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright-core';

const {values: args} = parseArgs({options: {only: {type: 'string'}, out: {type: 'string', default: 'verify-output'}}});
const dist = path.resolve(import.meta.dirname, '../dist');
if (!existsSync(path.join(dist, 'index.html'))) throw new Error('dist/ yok; önce: npm run build');
mkdirSync(args.out, {recursive: true});

const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};
const server = createServer((req, res) => {
  const {pathname} = new URL(req.url, 'http://localhost');
  const file = path.join(dist, pathname === '/' ? 'index.html' : path.normalize(pathname));
  if (!file.startsWith(dist) || !existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, {'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream'}).end(readFileSync(file));
});
await new Promise(done => { server.listen(0, '127.0.0.1', done); });
const base = `http://127.0.0.1:${server.address().port}/`;

const executablePath = [process.env.CHROMIUM_PATH, '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
const browser = await chromium.launch(executablePath ? {executablePath} : {channel: 'chrome'});

const assert = (ok, message) => { if (!ok) throw new Error(message); };
const equal = (got, want, message) => assert(got === want, `${message}: beklenen ${JSON.stringify(want)}, gelen ${JSON.stringify(got)}`);
const PHONE = {width: 390, height: 844}, NARROW = {width: 320, height: 700}, DESKTOP = {width: 1280, height: 850};
const PAGES = ['home', 'courses', 'verbs', 'grammar', 'vocab', 'practice', 'writing', 'book', 'book?book=A1', 'search', 'lesson/001-presente', 'lesson/002-indefinido', 'lesson/004-subjuntivo'];
const focused = page => page.evaluate(() => document.activeElement.id || document.activeElement.tagName);

// WCAG 1.4.3: görünen her metnin zeminiyle kontrastı.
function lowContrast() {
  const parse = s => { const v = s.replace(/^color\(srgb/, '').match(/[\d.]+/g).map(Number); const c = s.startsWith('color(') ? v.map((x, i) => i < 3 ? x * 255 : x) : v; return c.length < 4 ? [...c, 1] : c; };
  const lum = c => { const [r, g, b] = c.map(x => { const v = x / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const backdrop = el => { const layers = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); layers.push(c); if (c[3] === 1) break; } return layers.reduceRight((under, c) => over(c, under), [255, 255, 255, 1]); };
  const bad = new Set();
  for (const e of document.querySelectorAll('body *')) {
    const box = e.getBoundingClientRect(), style = getComputedStyle(e);
    if (!box.width || !box.height || style.visibility === 'hidden' || e.disabled || e.closest('[aria-hidden=true]')) continue;
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
    const bg = backdrop(e), a = lum(over(parse(style.color), bg)), b = lum(bg), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const size = Number.parseFloat(style.fontSize), large = size >= 24 || (size >= 18.67 && style.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) bad.add(`${e.tagName.toLowerCase()}.${e.className} ${ratio.toFixed(2)}`);
  }
  return [...bad];
}

const journeys = {
  async 'routes-320'(open) {
    const page = await open('home', {viewport: NARROW});
    const failures = await page.evaluate(() => {
      const routes = ['home', 'courses', 'verbs', 'grammar', 'vocab', 'practice', 'writing', 'book', 'search', 'notes', 'slides', 'bilinmeyen',
        ...lessons.map(l => 'lesson/' + l.id), ...notebook.map(n => 'notes/' + n.id), ...slides.map(n => 'slides/' + n.id)];
      return routes.flatMap(r => {
        history.replaceState(null, '', '#/' + r); render();
        const extra = document.documentElement.scrollWidth - innerWidth;
        return [extra > 0 && `${r}: ${extra}px taşma`, document.querySelectorAll('#app h1').length !== 1 && `${r}: h1 sayısı 1 değil`].filter(Boolean);
      });
    });
    assert(!failures.length, failures.join('\n'));
  },
  async contrast(open) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await open('home', {colorScheme, viewport: PHONE});
      equal(await page.evaluate(() => document.documentElement.dataset.theme), colorScheme, 'sistem teması');
      for (const route of PAGES) {
        await go(page, route);
        const bad = await page.evaluate(lowContrast);
        assert(!bad.length, `${colorScheme} ${route}: ${bad.join(', ')}`);
      }
      await go(page, 'practice');
      await page.getByRole('button', {name: 'Başlat'}).click();
      await page.locator('.option').first().click();
      const bad = await page.evaluate(lowContrast);
      assert(!bad.length, `${colorScheme} test sorusu: ${bad.join(', ')}`);
      await shot(page, `contrast-${colorScheme}`);
    }
  },
  async 'menu-keyboard'(open) {
    const page = await open('home', {viewport: PHONE});
    await page.keyboard.press('Tab');
    equal(await focused(page), 'skip-link', 'ilk odak');
    await page.keyboard.press('Tab');
    equal(await focused(page), 'open-menu', 'kapalı menü odak almamalı');
    await page.keyboard.press('Enter');
    equal(await focused(page), 'close-menu', 'menü açılınca odak');
    equal(await page.getAttribute('#open-menu', 'aria-expanded'), 'true', 'aria-expanded');
    await shot(page, 'menu-open');
    await page.keyboard.press('Escape');
    equal(await focused(page), 'open-menu', 'Escape sonrası odak');
    await page.click('#open-menu');
    await page.locator('.primary-nav').getByRole('link', {name: 'Gramer kuralları'}).click();
    await page.getByRole('heading', {level: 1, name: 'Gramer kuralları'}).waitFor();
    equal(await focused(page), 'app', 'sayfa değişince odak');
    equal(await page.locator('.primary-nav [aria-current=page]').getAttribute('data-nav'), 'grammar', 'aria-current');
  },
  async quiz(open) {
    const page = await open('practice', {viewport: DESKTOP});
    await page.selectOption('#quiz-count', '5');
    await page.getByRole('button', {name: 'Başlat'}).click();
    for (let i = 0; i < 5; i++) {
      await page.getByText(`Soru ${i + 1} / 5`).waitFor();
      await page.keyboard.press('a');
      equal(await page.locator('.option:disabled').count(), 4, 'cevaptan sonra seçenekler kilitlenir');
      await page.locator('#quiz-feedback').waitFor();
      await page.keyboard.press('Enter');
    }
    await page.getByRole('heading', {level: 1, name: 'Sonuçların'}).waitFor();
    await shot(page, 'quiz-result');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('hola_quizHistory')));
    equal(saved.length, 1, 'kayıtlı deneme'); equal(saved[0].total, 5, 'kayıtlı soru');
    const missed = saved[0].total - saved[0].correct;
    if (missed) { await page.getByRole('button', {name: 'Yanlışları tekrar çöz'}).click(); await page.getByText(`Soru 1 / ${missed}`).waitFor(); }
  },
  async lesson(open) {
    const page = await open('lesson/002-indefinido', {viewport: DESKTOP});
    const form = page.locator('.recall-form').first();
    await form.locator('input').fill((await form.getAttribute('data-recall-answer')).toUpperCase());
    await form.getByRole('button', {name: 'Kontrol et'}).click();
    await form.getByText('Örnek cevapla eşleşti.').waitFor();
    await page.locator('[data-action=mark-next]').click();
    await page.getByRole('status').getByText('Ders tamamlandı').waitFor();
    await page.waitForFunction(() => location.hash.startsWith('#/lesson/') && !location.hash.endsWith('002-indefinido'));
    assert(await page.evaluate(() => JSON.parse(localStorage.getItem('hola_completed')).includes('002-indefinido')), 'ders tamamlandı olarak saklanmalı');
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#status-text').textContent.startsWith('1 /'));
  },
  async verbs(open) {
    const page = await open('verbs', {viewport: PHONE});
    await page.getByRole('button', {name: 'Tüm fiiller'}).click();
    for (const id of ['verb-course', 'verb-tense', 'verb-kind']) assert((await page.locator('#' + id).boundingBox()).width >= 140, `${id} seçimi okunamayacak kadar dar`);
    await page.focus('#verb-tense');
    await page.selectOption('#verb-tense', 'subj');
    equal(await focused(page), 'verb-tense', 'seçimden sonra odak kaybolmamalı');
    assert(await page.locator('.conj-table').getByText('hable', {exact: true}).count() > 0, 'tablo seçilen zamana geçmeli');
    await page.getByRole('button', {name: 'Tek fiil'}).click();
    await page.fill('#verb-search', 'tener');
    await page.getByRole('heading', {level: 2, name: 'tener', exact: true}).waitFor();
    equal(await page.locator('.tense-card mark.irr', {hasText: 'g'}).count() > 0, true, 'tenga: düzensiz kısım işaretli');
    await page.selectOption('#verb-course', '001');
    equal(await page.locator('.verb-detail').getByRole('button', {name: 'Presente de subjuntivo'}).count(), 0, '001 seçiliyken subjuntivo gizli');
    await shot(page, 'verbs-001');
  },
  async 'vocab-writing-search'(open) {
    const page = await open('vocab', {viewport: DESKTOP});
    await page.getByRole('button', {name: 'Kartlar'}).click();
    await page.locator('.flashcard').press('Enter');
    await page.locator('.answer-word').waitFor();
    await page.getByRole('button', {name: 'Sonraki kart'}).click();
    await page.getByText(/^2 \/ \d+$/).waitFor();
    await page.setViewportSize(PHONE);
    await go(page, 'writing');
    const story = await page.locator('#writing-select option', {hasText: 'Un cuento'}).getAttribute('value');
    await page.selectOption('#writing-select', story);
    await page.getByRole('heading', {level: 2, name: /Un cuento/}).waitFor();
    await page.setViewportSize(DESKTOP);
    await go(page, 'home');
    await go(page, 'writing');
    await page.locator('.writing-item').first().click();
    await page.fill('#writing-input', 'Ayer fui al cine');
    await page.reload();
    await page.locator('.writing-item').first().click();
    equal(await page.inputValue('#writing-input'), 'Ayer fui al cine', 'taslak saklanmalı');
    await page.keyboard.press('/');
    await page.keyboard.type('gustar');
    await page.getByRole('heading', {level: 1, name: '“gustar”'}).waitFor();
    equal(await focused(page), 'global-search', 'yazarken odak arama kutusunda kalmalı');
    assert(await page.locator('#app .row').count() > 0, 'gustar için ders bulunmalı');
  },
  async offline(open) {
    const page = await open('home', {viewport: PHONE, serviceWorkers: 'allow'});
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.context().setOffline(true);
    await page.goto(base + '#/lesson/001-presente');
    await page.reload();
    await page.locator('.explain').waitFor();
  },
};

async function go(page, route) { await page.evaluate(r => { location.hash = '#/' + r; }, route); await page.waitForFunction(r => location.hash === '#/' + r && document.querySelector('#app h1'), route); await page.evaluate(() => new Promise(done => { requestAnimationFrame(() => requestAnimationFrame(done)); })); }
const shot = (page, name) => page.screenshot({path: path.join(args.out, name + '.png')});

async function run(name, journey) {
  const errors = [], contexts = [];
  const open = async (route, options) => {
    const context = await browser.newContext({serviceWorkers: 'block', reducedMotion: 'reduce', ...options});
    contexts.push(context);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror', e => errors.push('sayfa hatası: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('konsol: ' + m.text()); });
    await page.goto(base + '#/' + route);
    return page;
  };
  try {
    await journey(open);
    assert(!errors.length, errors.join('\n'));
    return {name, ok: true};
  } catch (error) {
    await contexts.at(-1)?.pages()[0]?.screenshot({path: path.join(args.out, `HATA-${name}.png`)}).catch(() => {});
    return {name, ok: false, error: [error.message, ...errors].join('\n')};
  } finally {
    await Promise.all(contexts.map(c => c.close()));
  }
}

const selected = Object.entries(journeys).filter(([name]) => !args.only || name === args.only);
if (!selected.length) throw new Error(`--only için seçenekler: ${Object.keys(journeys).join(', ')}`);
const results = await Promise.all(selected.map(([name, journey]) => run(name, journey)));
await browser.close();
server.close();
for (const r of results) console.log(r.ok ? `✓ ${r.name}` : `✗ ${r.name}\n${r.error}`);
writeFileSync(path.join(args.out, 'results.json'), JSON.stringify(results, null, 2));
process.exitCode = results.every(r => r.ok) ? 0 : 1;
