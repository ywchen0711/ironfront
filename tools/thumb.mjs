// node tools/thumb.mjs 輸出資料夾 — Pixel Playground 縮圖：精緻畫質的戰鬥特寫＋標題
import { createRequire } from 'module';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core'); const fs = require('fs'), path = require('path');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const shots = process.argv[2];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await b.newPage(); await page.setViewport({ width: 1600, height: 900 });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = new URL(r.url()); if (u.host !== 'local.test') return r.abort(); const f = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  const ext = path.extname(f); r.respond({ status: fs.existsSync(f) ? 200 : 404, contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[ext] || 'application/octet-stream', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };

await page.goto('http://local.test/'); await page.evaluate(() => localStorage.setItem('ironfront.prefs', JSON.stringify({ lang: 'zh', anim: true, gfx: 'hi' })));
await page.goto('http://local.test/'); await wait(1500);
await page.click('[data-act="new"]'); await wait(800);
await page.evaluate(() => window.IF.base()); await wait(1500);
await page.evaluate(() => window.IF.sortie()); await wait(3000);
await page.evaluate(() => { const IF = window.IF, B = IF.B, a = B.units.find((u) => u.side === 'p'), d = B.units.filter((u) => u.side === 'e').sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y))[0]; d.x = a.x; d.y = a.y - 1; IF.attack(a, IF.weaponsOf(a).find((w) => w), d); });
const T = +(process.argv[3] || 2000);
await page.evaluate(() => { CanvasRenderingContext2D.prototype.fillText = () => {}; });   // 不要傷害數字與提示文字
await wait(T - 300);
await page.addStyleTag({ content: 'body *:not(canvas){visibility:hidden !important} canvas{visibility:visible !important}' });
await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:64px;top:52px;z-index:99999;visibility:visible !important;font-family:"Noto Serif TC","Microsoft JhengHei",serif;pointer-events:none';
  d.innerHTML = '<div style="visibility:visible !important;font-size:112px;font-weight:900;letter-spacing:10px;color:#e8dcc0;text-shadow:0 5px 0 #2a2418,0 0 24px rgba(0,0,0,.65)">鋼魂戰線</div><div style="visibility:visible !important;margin-top:6px;font:700 30px sans-serif;letter-spacing:10px;color:#d8a848;text-shadow:0 2px 6px rgba(0,0,0,.8)">IRON FRONT</div>';
  document.body.appendChild(d); });
await wait(300);
await page.screenshot({ path: path.join(shots, 'thumb-' + T + '.png') });
await b.close();
