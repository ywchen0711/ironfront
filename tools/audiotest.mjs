// node tools/audiotest.mjs — 每首曲子播幾秒、每個音效各放一次，量測峰值與 RMS：不能靜音、不能爆音、不能出錯
import { createRequire } from 'module';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core'); const fs = require('fs'), path = require('path');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = new URL(r.url()); if (u.host !== 'local.test') return r.abort(); const f = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  const ext = path.extname(f); r.respond({ status: fs.existsSync(f) ? 200 : 404, contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[ext] || 'application/octet-stream', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.goto('http://local.test/'); await wait(1200);
await page.evaluate(async () => { window.A = await import('./js/sfx.js?v=21'); window.A.setMute(false); window.A.setMusic(true); window.an = window.A._analyser(); window.meter = (ms) => new Promise((res) => { const d = new Float32Array(2048); let pk = 0, sum = 0, n = 0; const t0 = performance.now(); const iv = setInterval(() => { window.an.getFloatTimeDomainData(d); for (const x of d) { pk = Math.max(pk, Math.abs(x)); sum += x * x; n++; } if (performance.now() - t0 > ms) { clearInterval(iv); res({ pk: +pk.toFixed(3), rms: +Math.sqrt(sum / n).toFixed(4) }); } }, 20); }); });
for (const name of await page.evaluate(() => window.A.TRACK_NAMES)) {
  await page.evaluate((n) => window.A.playMusic(n), name);
  await wait(1500);
  const m = await page.evaluate(() => window.meter(5000));
  ok(m.rms > 0.01 && m.pk < 1.0, `music ${name}: peak ${m.pk} rms ${m.rms}`);
}
await page.evaluate(() => window.A.stopMusic()); await wait(1500);
const tests = [['shot', { fam: 'mg', fx: 'bullet' }], ['shot', { fam: 'hmg', fx: 'bullet' }], ['shot', { fam: 'rifle', fx: 'bullet' }], ['shot', { fam: 'sniper', fx: 'bullet' }], ['shot', { fam: 'shotgun', fx: 'pellets' }], ['shot', { fx: 'shell' }], ['shot', { fx: 'rail' }], ['shot', { fx: 'flame' }], ['shot', { fx: 'flak' }], ['shot', { fam: 'rocket', fx: 'rocket', fly: 0.32 }], ['shot', { fam: 'missile', fx: 'missile', fly: 0.55 }], ['shot', { fx: 'grenade' }], ['shot', { fx: 'artillery', fly: 0.75 }],
  ['hit', { fx: 'bullet', cat: 'short' }], ['hit', { fx: 'pellets', cat: 'short' }], ['hit', { fx: 'missile', cat: 'long' }], ['hit', { fam: 'axe', cat: 'melee' }], ['hit', { fam: 'knuckle', cat: 'melee' }], ['hit', { fam: 'rod', cat: 'melee' }],
  ['miss', { fx: 'bullet' }], ['miss', { fx: 'missile', cat: 'long' }], ['broke', {}], ['boom', {}], ['swing', {}], ['step', {}], ['click', {}], ['buy', {}], ['start', {}]];
for (const [n, o] of tests) {
  await page.evaluate((n2, o2) => { window.A.sfx(n2, 1, o2); }, n, o);
  const m = await page.evaluate(() => window.meter(900));
  ok(m.pk > 0.02 && m.pk < 1.0, `sfx ${n} ${o.fam || o.fx || ''}: peak ${m.pk} rms ${m.rms}`);
  await wait(500);
}
const bad = errs.filter((e) => !/ERR_FAILED|404/.test(e)); ok(bad.length === 0, 'no errors ' + bad.join(' | '));
await b.close();
