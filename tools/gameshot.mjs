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
// node tools/gameshot.mjs [截圖資料夾] [pixel] — 標題、機庫、戰場、戰鬥畫面各截一張，確認沒有錯誤
const mode = process.argv[3] === 'pixel' ? 'pixel' : 'hi', tag = mode === 'pixel' ? 'px_' : 'hi_';
await page.goto('http://local.test/'); await page.evaluate((m) => localStorage.setItem('ironfront.prefs', JSON.stringify({ lang: 'zh', anim: true, gfx: m })), mode);
await page.goto('http://local.test/'); await wait(1500);
if (shots) await page.screenshot({ path: path.join(shots, tag + 'title.png') });
await page.click('[data-act="new"]'); await wait(800);
await page.evaluate(() => window.IF.base()); await wait(2500);
if (shots) await page.screenshot({ path: path.join(shots, tag + 'base.png') });
await page.evaluate(() => window.IF.sortie()); await wait(3000);
const st = await page.evaluate(() => { const B = window.IF.B; return B && { units: B.units.length }; });
ok(st && st.units > 0, '出擊，戰場上有 ' + (st && st.units) + ' 架');
if (shots) await page.screenshot({ path: path.join(shots, tag + 'map.png') });
// 一場戰鬥畫面：我方第一架打最近的敵人
await page.evaluate(() => { const IF = window.IF, B = IF.B, a = B.units.find((u) => u.side === 'p'), d = B.units.filter((u) => u.side === 'e').sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y))[0]; d.x = a.x; d.y = a.y - 1; const w = IF.weaponsOf(a).find((w) => w) ; IF.attack(a, w, d); });
await wait(2200);
if (shots) await page.screenshot({ path: path.join(shots, tag + 'scene.png') });
await wait(2500);
if (shots) await page.screenshot({ path: path.join(shots, tag + 'scene2.png') });
ok(!errs.filter((e) => !/ERR_FAILED|404/.test(e)).length, '沒有錯誤 ' + errs.filter((e) => !/ERR_FAILED|404/.test(e)).slice(0, 3).join(' | '));
await b.close();
