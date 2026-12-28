// node tools/codextest.mjs [截圖資料夾] — 戰史資料庫：每個分頁、每個條目都打開一次，不能出錯；劇透照進度鎖住
import { createRequire } from 'module';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core'); const fs = require('fs'), path = require('path');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const shots = process.argv[2];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await b.newPage(); await page.setViewport({ width: 1400, height: 860 });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = new URL(r.url()); if (u.host !== 'local.test') return r.abort(); const f = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  const ext = path.extname(f); r.respond({ status: fs.existsSync(f) ? 200 : 404, contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[ext] || 'application/octet-stream', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
// 沒有存檔：只開第一章
await page.goto('http://local.test/'); await page.evaluate(() => { localStorage.removeItem('ironfront.save'); localStorage.removeItem('ironfront.codexSpoil'); });
await page.goto("http://local.test/codex.html"); await wait(2500); if (!(await page.evaluate(() => !!window.__codex))) { console.log("ERRS", errs); process.exit(1); }
const tabs = await page.evaluate(() => window.__codex.TABS.map((t) => ({ id: t.id, n: t.groups.reduce((s, g) => s + g.items.length, 0) })));
ok(tabs.length === 6, 'tabs: ' + tabs.map((t) => t.id + '(' + t.n + ')').join(' '));
await page.click('[data-tab="story"]'); await wait(300);
ok(await page.evaluate(() => document.querySelectorAll('#list .it.lock').length === 9), 'no save: 9 of 10 chapters locked');
await page.click('[data-tab="people"]'); await wait(300);
await page.evaluate(() => [...document.querySelectorAll('#list .it')].find((e) => e.textContent.includes('杜克')).click()); await wait(300);
ok(await page.evaluate(() => !document.querySelector('#detail').textContent.includes('背叛') && document.querySelector('#detail').textContent.includes('解鎖')), 'Duke: betrayal hidden before chapter 8');
// 全部打開
await page.click('#spoil'); await wait(200);
let n = 0;
for (const t of tabs) {
  await page.click(`[data-tab="${t.id}"]`); await wait(200);
  const cnt = await page.evaluate(() => document.querySelectorAll('#list .it').length);
  for (let i = 0; i < cnt; i++) { await page.evaluate((k) => document.querySelectorAll('#list .it')[k].click(), i); await wait(i % 6 === 0 ? 250 : 40); n++; }
  await page.evaluate(() => document.querySelectorAll('#list .it')[0].click()); await wait(900);
  if (shots) await page.screenshot({ path: path.join(shots, 'codex-' + t.id + '.png') });
}
ok(n > 80, 'opened ' + n + ' entries');
ok(await page.evaluate(() => !document.querySelector('#detail').textContent.includes('undefined')), 'no "undefined" in text');
// 遊戲裡的「資料庫」按鈕：開出框，按回遊戲關掉
await page.goto('http://local.test/index.html'); await wait(2500);
await page.evaluate(() => document.querySelector('[data-act="codex"]').click()); await wait(2500);
const fr = await page.$('#codexFrame'); ok(!!fr, 'in-game button opens codex frame');
if (fr) { const cf = await fr.contentFrame(); await cf.click('#back'); await wait(500); ok(!(await page.$('#codexFrame')), 'back closes the frame'); }
const bad = errs.filter((e) => !/ERR_FAILED|404/.test(e)); ok(bad.length === 0, 'no errors ' + bad.slice(0, 3).join(' | '));
await b.close();
