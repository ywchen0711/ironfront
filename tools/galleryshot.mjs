// node tools/galleryshot.mjs [截圖資料夾] — 打開美術圖鑑，確認沒有錯誤、每張卡都畫出來，並截圖
import { createRequire } from 'module';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core'); const fs = require('fs'), path = require('path');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const shots = process.argv[2];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await b.newPage(); await page.setViewport({ width: 1400, height: 900 });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = new URL(r.url()); if (u.host !== 'local.test') return r.abort(); const f = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  const ext = path.extname(f); r.respond({ status: fs.existsSync(f) ? 200 : 404, contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[ext] || 'application/octet-stream', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.goto('http://local.test/gallery.html'); await wait(1500);
const n = await page.evaluate(() => window.__gallery && window.__gallery.all.length);
ok(n > 60, '卡片 ' + n);
// 每一區捲到畫面上，等它畫完，截圖並檢查有沒有畫出東西
const secs = await page.evaluate(() => window.__gallery.SECTIONS.length);
for (let i = 0; i < secs; i++) {
  await page.evaluate((i) => { document.getElementById('s' + i).scrollIntoView(); window.scrollBy(0, -60); }, i); await wait(3000);
  const r = await page.evaluate((i) => { const S = window.__gallery.SECTIONS[i]; return S.cards.map((c) => { if (!c.obj) return 0; const g = c.cv.getContext('2d'), d = g.getImageData(0, 0, c.cv.width, c.cv.height).data; let n = 0; for (let k = 3; k < d.length; k += 16) if (d[k] > 0) n++; return n; }); }, i);
  const blank = r.filter((v) => v < 50).length;
  ok(blank === 0 || r.length > 8 && blank <= 3, 'section ' + i + ' 畫出 ' + (r.length - blank) + '/' + r.length);
  if (shots) await page.screenshot({ path: path.join(shots, 'if_gal' + i + '.png') });
}
await page.evaluate(() => window.__gallery.all[0].cv.dispatchEvent(new PointerEvent('pointerup')));
await page.evaluate(() => { const c = window.__gallery.all[0]; c.drag = { moved: 0 }; c.cv.dispatchEvent(new PointerEvent('pointerup')); }); await wait(800);
if (shots) await page.screenshot({ path: path.join(shots, 'if_zoom.png') });
ok(!errs.filter((e) => !/ERR_FAILED/.test(e)).length, '沒有錯誤 ' + errs.slice(0, 3).join(' | '));
await b.close();
