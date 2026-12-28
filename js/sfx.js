// 鋼魂戰線的聲音：全部用 Web Audio 即時合成，不必下載檔案。
//   混音台：音樂、音效兩條匯流排 → 壓縮器 → 喇叭，另有一個共用的殘響（卷積）與節拍延遲。
//   音效：依武器家族各有一套（機槍、步槍、狙擊、霰彈、砲、軌道砲、火焰、火箭、飛彈、榴彈、砲擊），
//         命中依傷害類型（金屬、爆炸、近戰），另有擦身而過、零件破壞、機體爆炸、機甲腳步、介面音。
//   音樂：一個小型編曲器，八首曲子（標題、機庫、簡報、兩首我方戰鬥、敵軍回合、勝利、敗北）。
let ac = null, mute = (() => { try { return localStorage.getItem('ironfront.mute') === '1'; } catch (e) { return false; } })();
let musicOn = (() => { try { return localStorage.getItem('ironfront.music') !== '0'; } catch (e) { return true; } })();
let master, comp, sfxBus, musBus, rev, revIn, delay, delayIn, noiseW, noiseP, noiseB, shaper;
export const muted = () => mute;
export function setMute(m) { mute = m; try { localStorage.setItem('ironfront.mute', m ? '1' : '0'); } catch (e) { /* ignore */ } if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.05); if (m) { const p = pending; stopMusic(); pending = p; } else resumeMusic(); }
export const musicEnabled = () => musicOn;
export function setMusic(on) { musicOn = on; try { localStorage.setItem('ironfront.music', on ? '1' : '0'); } catch (e) { /* ignore */ } if (musBus) musBus.gain.setTargetAtTime(on ? MUS_VOL : 0, ac.currentTime, 0.2); if (on) resumeMusic(); else { const p = pending; stopMusic(); pending = p; } }
const MUS_VOL = 0.36;

function ctx() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const sr = ac.sampleRate;
    // 三種雜訊：白、粉紅（較溫和）、棕（低沉，爆炸與腳步用）
    const mk = (fn) => { const b = ac.createBuffer(1, sr * 2, sr), d = b.getChannelData(0); fn(d); return b; };
    noiseW = mk((d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    noiseP = mk((d) => { let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; } });
    noiseB = mk((d) => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; } });
    master = ac.createGain(); master.gain.value = mute ? 0 : 0.9;
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22;
    master.connect(comp).connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
    musBus = ac.createGain(); musBus.gain.value = musicOn ? MUS_VOL : 0; musBus.connect(master);
    // 殘響：2.6 秒、立體聲、高頻衰減較快的脈衝響應
    rev = ac.createConvolver(); const len = Math.floor(sr * 2.6), ir = ac.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.9 - k * 0.75); d[i] = lp * Math.pow(1 - k, 2.4) * (i < sr * 0.012 ? i / (sr * 0.012) : 1); } }
    rev.buffer = ir; revIn = ac.createGain(); revIn.gain.value = 1; const revOut = ac.createGain(); revOut.gain.value = 0.55;
    revIn.connect(rev).connect(revOut).connect(master);
    // 音樂用的節拍延遲（附點八分音符），回授裡有低通，越後面越暗
    delay = ac.createDelay(2); delay.delayTime.value = 0.32; const fb = ac.createGain(); fb.gain.value = 0.32; const dl = ac.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2400;
    delayIn = ac.createGain(); delayIn.connect(delay); delay.connect(dl).connect(fb).connect(delay); const dOut = ac.createGain(); dOut.gain.value = 0.5; dl.connect(dOut).connect(musBus); dOut.connect(revIn);
    // 輕微的飽和，讓槍聲與爆炸更扎實
    shaper = ac.createWaveShaper(); const n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); } shaper.curve = cv; shaper.oversample = '2x'; shaper.connect(sfxBus);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

// ─────────────────────────────── 基本零件
// 把一個聲源接到匯流排；rev = 殘響送出量，pan = 左右（-1～1），drive = 經過飽和器
function route(node, bus, rev = 0, pan = 0, drive = false) {
  let n = node;
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n.connect(p); n = p; }
  n.connect(drive ? shaper : bus);
  if (rev > 0) { const s = ac.createGain(); s.gain.value = rev; n.connect(s).connect(revIn); }
  return n;
}
// 振盪器：f → f2（指數滑音），a 起音，d 長度，指數衰減
function osc(t, d, o) {
  const v = ac.createOscillator(), g = ac.createGain();
  v.type = o.type || 'sine'; v.frequency.setValueAtTime(o.f, t); if (o.f2) v.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.glide || d));
  if (o.detune) v.detune.value = o.detune;
  const a = o.a || 0.004, pk = o.v || 0.2;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let out = v.connect(g);
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; out = out.connect(f); }
  route(out, o.bus || sfxBus, o.rev || 0, o.pan || 0, o.drive);
  v.start(t); v.stop(t + d + 0.05);
  return v;
}
// 雜訊：buf 選白／粉紅／棕，濾波器頻率可從 f 掃到 f2
function nz(t, d, o) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = o.buf === 'b' ? noiseB : o.buf === 'p' ? noiseP : noiseW; s.playbackRate.value = o.rate || 1;
  f.type = o.ft || 'lowpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t + (o.sweep || d)); f.Q.value = o.q || 0.7;
  const a = o.a || 0.002, pk = o.v || 0.3;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + a);
  if (o.hold) g.gain.setValueAtTime(pk, t + a + o.hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  route(s.connect(f).connect(g), o.bus || sfxBus, o.rev || 0, o.pan || 0, o.drive);
  s.start(t, Math.random() * 1.5); s.stop(t + d + 0.05);
}
// 金屬：不和諧的泛音（像敲在鋼板上），base 決定大小
function metal(t, base, d, v, pan = 0, rev = 0.25) {
  [1, 2.76, 5.40, 8.93, 13.3].forEach((r, i) => osc(t, d * (1 - i * 0.15), { f: base * r * (1 + (Math.random() - 0.5) * 0.01), v: v / (1 + i * 0.9), type: 'sine', pan, rev }));
}
const R = (a, b) => a + Math.random() * (b - a);

// ─────────────────────────────── 武器
// 一發子彈：音爆的「啪」＋槍身的「砰」＋低頻的推力＋機械聲＋尾音
function gunshot(t, p, o) {
  const pan = o.pan || 0;
  nz(t, 0.03 * p.len, { ft: 'highpass', f: 3200, v: 0.32 * p.v, pan, drive: true });
  nz(t, 0.09 * p.len, { ft: 'bandpass', f: p.body, f2: p.body * 0.6, q: 0.9, v: 0.5 * p.v, pan, drive: true, rev: 0.12 });
  osc(t, 0.1 * p.len, { f: p.low, f2: p.low * 0.45, v: 0.38 * p.v, pan, drive: true });
  if (p.click) osc(t + 0.004, 0.012, { f: 2400, type: 'square', v: 0.03, pan });
  nz(t + 0.02, p.tail, { buf: 'p', ft: 'lowpass', f: 1600, f2: 300, v: 0.09 * p.v, pan, rev: p.rev || 0.3 });
}
const FIRE = {
  mg: (t, o) => gunshot(t, { v: 0.8, body: R(950, 1100), low: 130, len: 1, tail: 0.18, click: 1 }, o),
  hmg: (t, o) => gunshot(t, { v: 1, body: R(700, 800), low: 95, len: 1.25, tail: 0.25, click: 1 }, o),
  rifle: (t, o) => { gunshot(t, { v: 1.1, body: 820, low: 90, len: 1.4, tail: 0.45, rev: 0.4 }, o); osc(t + 0.22, 0.03, { f: 1700, type: 'square', v: 0.025, pan: o.pan }); },
  sniper: (t, o) => { gunshot(t, { v: 1.25, body: 1300, low: 80, len: 1.2, tail: 0.8, rev: 0.55 }, o); nz(t + 0.17, 0.25, { buf: 'p', ft: 'bandpass', f: 900, v: 0.06, pan: -(o.pan || 0), rev: 0.5 }); },
  shotgun: (t, o) => { gunshot(t, { v: 1.2, body: 600, low: 75, len: 1.8, tail: 0.35, rev: 0.35 }, o); nz(t, 0.22, { buf: 'p', f: 3000, f2: 500, v: 0.25, pan: o.pan, drive: true }); [0.34, 0.42].forEach((d) => osc(t + d, 0.03, { f: d < 0.4 ? 900 : 1300, type: 'square', v: 0.05, pan: o.pan, lp: 2500 })); },
  shell: (t, o) => { gunshot(t, { v: 1.3, body: 420, low: 55, len: 2.6, tail: 0.9, rev: 0.5 }, o); nz(t, 0.5, { buf: 'b', f: 600, f2: 120, v: 0.5, pan: o.pan, drive: true }); },
  rail: (t, o) => { osc(t - 0.1, 0.12, { f: 300, f2: 3500, type: 'sawtooth', v: 0.06, lp: 4000, pan: o.pan }); nz(t, 0.05, { ft: 'highpass', f: 5000, v: 0.35, pan: o.pan }); osc(t, 0.35, { f: 3200, f2: 180, type: 'sawtooth', v: 0.1, lp: 5000, pan: o.pan, rev: 0.4 }); metal(t, 1600, 0.5, 0.05, o.pan, 0.4); },
  flame: (t, o) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); s.buffer = noiseB; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.6; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); lfo.frequency.value = 17; lg.gain.value = 0.25; lfo.connect(lg).connect(g.gain); route(s.connect(f).connect(g), sfxBus, 0.25, o.pan, true); s.start(t, Math.random()); s.stop(t + 0.4); lfo.start(t); lfo.stop(t + 0.4); },
  flak: (t, o) => { gunshot(t, { v: 0.9, body: 700, low: 100, len: 1, tail: 0.2 }, o); gunshot(t + 0.07, { v: 0.7, body: 760, low: 110, len: 0.9, tail: 0.2 }, o); },
  rocket: (t, o, fly) => { osc(t, 0.08, { f: 160, f2: 60, v: 0.35, pan: o.pan, drive: true }); nz(t, 0.06, { ft: 'highpass', f: 2500, v: 0.2, pan: o.pan }); nz(t + 0.02, (fly || 0.32) + 0.25, { buf: 'p', ft: 'bandpass', f: 500, f2: 2600, sweep: fly || 0.32, q: 1.4, v: 0.32, a: 0.03, pan: o.pan, rev: 0.2 }); },
  missile: (t, o, fly) => { osc(t, 0.06, { f: 1480, type: 'square', v: 0.03, lp: 3000, pan: o.pan }); osc(t + 0.08, 0.06, { f: 1480, type: 'square', v: 0.03, lp: 3000, pan: o.pan }); osc(t + 0.14, 0.12, { f: 120, f2: 50, v: 0.35, pan: o.pan, drive: true }); nz(t + 0.14, (fly || 0.55) + 0.3, { buf: 'p', ft: 'bandpass', f: 350, f2: 1800, sweep: fly || 0.55, q: 1.1, v: 0.38, a: 0.06, hold: 0.1, pan: o.pan, rev: 0.25 }); },
  grenade: (t, o) => { osc(t, 0.12, { f: 190, f2: 85, v: 0.4, pan: o.pan, drive: true }); nz(t, 0.08, { f: 900, v: 0.2, pan: o.pan }); },
  artillery: (t, o, fly) => { nz(t, 0.9, { buf: 'b', f: 380, f2: 90, v: 0.55, pan: o.pan, rev: 0.6, drive: true }); osc(t, 0.5, { f: 70, f2: 32, v: 0.4, pan: o.pan }); const f = fly || 0.75; osc(t + f * 0.25, f * 0.72, { f: 2300, f2: 650, glide: f * 0.72, type: 'sine', v: 0.05, a: 0.1, rev: 0.3 }); },
};
const FAM_FIRE = { mg: 'mg', hmg: 'hmg', rifle: 'rifle', sniper: 'sniper', shotgun: 'shotgun', rocket: 'rocket', missile: 'missile', hmissile: 'missile' };
function fireFor(o) { return FIRE[FAM_FIRE[o.fam]] || FIRE[o.fx] || FIRE.mg; }

// ─────────────────────────────── 命中
function explosion(t, k, pan = 0) {
  osc(t, 0.9 * k, { f: 75, f2: 26, glide: 0.8 * k, v: 0.6, pan, drive: true });
  nz(t, 1.4 * k, { buf: 'b', f: 2200, f2: 140, sweep: 1.1 * k, v: 0.75, pan, drive: true, rev: 0.5 });
  nz(t, 0.18, { ft: 'highpass', f: 1800, v: 0.3, pan });
  for (let i = 0; i < 14 * k; i++) nz(t + 0.05 + Math.random() * 0.7 * k, 0.03, { ft: 'bandpass', f: R(1800, 5000), q: 2, v: R(0.04, 0.12), pan: pan + R(-0.3, 0.3) }); // 碎片劈啪
}
const HIT = {
  kin: (t, o) => { const pan = o.pan || 0; nz(t, 0.04, { ft: 'bandpass', f: 2600, q: 1.2, v: 0.4, pan, drive: true }); metal(t, R(700, 1300), 0.28, 0.09, pan); osc(t, 0.09, { f: 170, f2: 80, v: 0.3, pan, drive: true }); },
  pellets: (t, o) => { for (let i = 0; i < 5; i++) { const d = i * 0.012 + Math.random() * 0.01; nz(t + d, 0.03, { ft: 'bandpass', f: R(2000, 3500), q: 1.5, v: 0.18, pan: o.pan }); metal(t + d, R(900, 1700), 0.15, 0.03, o.pan, 0.15); } osc(t, 0.1, { f: 150, f2: 70, v: 0.3, pan: o.pan, drive: true }); },
  exp: (t, o) => explosion(t, 0.8, o.pan),
  axe: (t, o) => { metal(t, R(260, 320), 0.7, 0.22, o.pan, 0.35); nz(t, 0.16, { buf: 'p', f: 3000, f2: 400, v: 0.55, pan: o.pan, drive: true }); osc(t, 0.2, { f: 110, f2: 45, v: 0.5, pan: o.pan, drive: true }); },
  knuckle: (t, o) => { osc(t, 0.16, { f: 140, f2: 50, v: 0.6, pan: o.pan, drive: true }); nz(t, 0.08, { buf: 'p', f: 1600, v: 0.5, pan: o.pan, drive: true }); metal(t, R(380, 460), 0.35, 0.08, o.pan); },
  rod: (t, o) => { for (let i = 0; i < 9; i++) osc(t + i * 0.022, 0.03, { f: R(300, 2600), type: 'square', v: 0.05, lp: 5000, pan: o.pan }); osc(t, 0.35, { f: 120, type: 'sawtooth', v: 0.08, lp: 900, pan: o.pan }); nz(t, 0.3, { ft: 'highpass', f: 4500, v: 0.18, pan: o.pan, rev: 0.2 }); metal(t, 500, 0.3, 0.07, o.pan); },
};
function hitFor(o) {
  if (o.cat === 'melee') return HIT[o.fam] || HIT.knuckle;
  if (o.cat === 'long' || ['rocket', 'missile', 'artillery', 'grenade', 'shell'].includes(o.fx)) return HIT.exp;
  if (o.fx === 'pellets') return HIT.pellets;
  if (o.fx === 'flame') return (t, oo) => nz(t, 0.4, { buf: 'b', ft: 'bandpass', f: 700, v: 0.4, pan: oo.pan, rev: 0.2 });
  return HIT.kin;
}
function whizz(t, o) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseW; f.type = 'bandpass'; f.Q.value = 7;
  f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.2);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.07); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  let n = s.connect(f).connect(g);
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.setValueAtTime(o.pan || 0, t); p.pan.linearRampToValueAtTime(-(o.pan || 0), t + 0.2); n = n.connect(p); }
  n.connect(sfxBus); s.start(t, Math.random()); s.stop(t + 0.25);
  if (Math.random() < 0.4) osc(t + 0.05, 0.25, { f: R(2400, 3200), f2: R(1500, 1900), v: 0.03, pan: -(o.pan || 0), rev: 0.3 }); // 跳彈
}

// ─────────────────────────────── 一般音效（舊名稱保留）
const S = {
  click: (k, o, t) => { osc(t, 0.03, { f: 2100, v: 0.035, lp: 3500 }); nz(t, 0.015, { ft: 'highpass', f: 5000, v: 0.04 }); },
  tick: (k, o, t) => osc(t, 0.02, { f: 2600, v: 0.025, lp: 4000 }),
  step: (k, o, t) => { // 機甲腳步：沉重的落地＋伺服馬達＋液壓洩氣
    const p = R(0.92, 1.08);
    osc(t, 0.22, { f: 72 * p, f2: 38, v: 0.45, drive: true });
    nz(t, 0.14, { buf: 'b', f: 380, v: 0.45, drive: true });
    osc(t - 0.1, 0.13, { f: 210 * p, f2: 320 * p, type: 'sawtooth', v: 0.025, lp: 1200, q: 3 });
    nz(t + 0.03, 0.12, { ft: 'highpass', f: 5200, v: 0.035, a: 0.02 });
    metal(t, 180 * p, 0.2, 0.025, 0, 0.1);
  },
  start: (k, o, t) => { // 回合開始：銅管和弦 + 定音鼓
    [62, 65, 69, 74].forEach((m, i) => brass(t + i * 0.015, m, 0.7, 1.3, sfxBus));
    taiko(t, 0.8, sfxBus);
  },
  shot: (k, o, t) => fireFor(o || {})(t, o || {}, o && o.fly),
  launch: (k, o, t) => fireFor(o || { fx: 'missile' })(t, o || {}, o && o.fly),
  hit: (k, o, t) => hitFor(o || {})(t, o || {}),
  clang: (k, o, t) => hitFor(Object.assign({ cat: 'melee' }, o))(t, o || {}),
  miss: (k, o, t) => { if (o && (o.cat === 'long' || ['rocket', 'missile', 'artillery', 'grenade'].includes(o.fx))) { explosion(t, 0.45, o.pan); } else whizz(t, o || {}); },
  broke: (k, o, t) => { metal(t, R(160, 220), 0.6, 0.12, o && o.pan); nz(t, 0.25, { buf: 'p', f: 2500, f2: 300, v: 0.4, pan: o && o.pan, drive: true }); for (let i = 0; i < 8; i++) nz(t + Math.random() * 0.3, 0.02, { ft: 'highpass', f: 6000, v: 0.08, pan: o && o.pan }); },
  boom: (k, o, t) => { explosion(t, 1.2 * k, o && o.pan); explosion(t + 0.28, 0.6, (o && o.pan || 0) + 0.2); explosion(t + 0.55, 0.5, (o && o.pan || 0) - 0.2); },
  swing: (k, o, t) => { nz(t, 0.24, { buf: 'p', ft: 'bandpass', f: 400, f2: 1800, q: 2, v: 1.2, a: 0.08, pan: o && o.pan }); osc(t, 0.2, { f: 180, f2: 300, type: 'sawtooth', v: 0.03, lp: 900, q: 4, pan: o && o.pan }); },
  buy: (k, o, t) => { bell(t, 88, 0.6, 0.9, sfxBus); bell(t + 0.08, 95, 0.9, 0.8, sfxBus); nz(t, 0.25, { ft: 'highpass', f: 7000, v: 0.03, rev: 0.2 }); },
  win: () => playMusic('victory'),
  lose: () => playMusic('defeat'),
};
let last = {};
export function sfx(name, k = 1, o) {
  if (mute) return;
  const now = performance.now(); if (name !== 'shot' && name !== 'hit' && now - (last[name] || 0) < 45) return; last[name] = now;
  try { ctx(); S[name]?.(Math.max(0.2, Math.min(1.4, k)), o, ac.currentTime + 0.01); } catch (e) { /* no sound */ }
}

// ─────────────────────────────── 樂器
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function env(g, t, a, peak, d, rel = 0.15) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, d - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + rel); }
function kick(t, v, bus) { osc(t, 0.38, { f: 150, f2: 42, glide: 0.11, v: 0.85 * v, bus }); nz(t, 0.012, { ft: 'highpass', f: 3000, v: 0.12 * v, bus }); }
function snare(t, v, bus) { nz(t, 0.2, { buf: 'w', ft: 'bandpass', f: 1900, q: 0.6, v: 0.38 * v, bus, rev: 0.22 }); osc(t, 0.1, { f: 200, f2: 160, type: 'triangle', v: 0.22 * v, bus }); }
function hat(t, v, bus, open) { nz(t, open ? 0.22 : 0.045, { ft: 'highpass', f: 8500, v: 0.11 * v, bus }); }
function tom(t, m, v, bus) { osc(t, 0.4, { f: hz(m), f2: hz(m) * 0.6, v: 0.5 * v, bus, rev: 0.2 }); }
function taiko(t, v, bus) { osc(t, 0.8, { f: 92, f2: 52, glide: 0.5, v: 0.75 * v, bus, rev: 0.45 }); nz(t, 0.2, { buf: 'b', f: 500, v: 0.4 * v, bus, rev: 0.3 }); }
function bass(t, m, d, v, bus) {
  const o1 = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = hz(m); o2.frequency.value = hz(m - 12);
  f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(1100, t + 0.012); f.frequency.exponentialRampToValueAtTime(300, t + Math.min(0.25, d));
  const g2 = ac.createGain(); g2.gain.value = 0.5; o2.connect(g2).connect(f); o1.connect(f); f.connect(g); env(g, t, 0.006, 0.22 * v, d, 0.05);
  g.connect(bus); o1.start(t); o2.start(t); o1.stop(t + d + 0.1); o2.stop(t + d + 0.1);
}
function pad(t, notes, d, v, bus, bright = 1000) {
  for (const m of notes) for (const dt of [-9, 0, 8]) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dt;
    f.type = 'lowpass'; f.frequency.value = bright; f.Q.value = 0.5; env(g, t, Math.min(0.6, d * 0.3), 0.022 * v, d, 0.6);
    o.connect(f).connect(g); g.connect(bus); const s = ac.createGain(); s.gain.value = 0.6; g.connect(s).connect(revIn);
    o.start(t); o.stop(t + d + 0.8);
  }
}
function strings(t, m, d, v, bus) {
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 5.3; lg.gain.value = 6; lfo.connect(lg);
  for (const dt of [-6, 6]) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dt; lg.connect(o.detune);
    f.type = 'lowpass'; f.frequency.value = 2600; env(g, t, Math.min(0.18, d * 0.4), 0.05 * v, d, 0.3);
    o.connect(f).connect(g); g.connect(bus); const s = ac.createGain(); s.gain.value = 0.45; g.connect(s).connect(revIn);
    o.start(t); o.stop(t + d + 0.4);
  }
  lfo.start(t); lfo.stop(t + d + 0.4);
}
function brass(t, m, d, v, bus) {
  for (const [type, dt, lv] of [['sawtooth', -5, 1], ['sawtooth', 5, 1], ['square', 0, 0.4]]) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = type; o.frequency.value = hz(m); o.detune.value = dt;
    f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(2800, t + 0.06); f.frequency.exponentialRampToValueAtTime(1300, t + 0.3);
    env(g, t, 0.035, 0.045 * v * lv, d, 0.12);
    o.connect(f).connect(g); g.connect(bus); const s = ac.createGain(); s.gain.value = 0.35; g.connect(s).connect(revIn);
    o.start(t); o.stop(t + d + 0.25);
  }
}
function pluck(t, m, d, v, bus) {
  const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'square'; o.frequency.value = hz(m); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.18);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.12, d));
  o.connect(f).connect(g); g.connect(bus); const s = ac.createGain(); s.gain.value = 0.5; g.connect(s).connect(delayIn);
  o.start(t); o.stop(t + d + 0.3);
}
function bell(t, m, d, v, bus) { // FM 鐘聲／鋼琴
  const c = ac.createOscillator(), mo = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
  c.frequency.value = hz(m); mo.frequency.value = hz(m) * 2; mg.gain.setValueAtTime(hz(m) * 3, t); mg.gain.exponentialRampToValueAtTime(hz(m) * 0.2, t + d);
  mo.connect(mg).connect(c.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.6);
  c.connect(g); g.connect(bus); const s = ac.createGain(); s.gain.value = 0.5; g.connect(s).connect(revIn); const s2 = ac.createGain(); s2.gain.value = 0.25; g.connect(s2).connect(delayIn);
  c.start(t); mo.start(t); c.stop(t + d + 0.7); mo.stop(t + d + 0.7);
}
const INST = { brass, strings, bell, pluck };

// ─────────────────────────────── 曲子
// 和弦：'根音半音數 + 性質'（m 小、M 大、s 掛四），相對於調性主音。
// 旋律：每小節一串 '半音:十六分音符數'，r 是休止。
// 鼓：16 格字串，x 重、o 輕、. 空；bass 字串：r 根音 o 高八度 5 五度 - 延長 . 休止；arp：和弦音索引 0-3
const TRACKS = {
  title: { // 鋼之魂：緩慢、莊嚴，鐘聲旋律與低沉的鼓
    bpm: 72, key: 62, bars: 8, chords: ['0m', '-4M', '3M', '-2M', '0m', '5m', '-4M', '7M'],
    pad: 1, padBright: 900, bassPat: 'r-------5-------', bassOct: -24,
    drums: { taiko: 'x.......x.......' }, drumBars: { taiko: [0, 2, 4, 6, 7] },
    lead: { inst: 'bell', oct: 12, v: 0.9, bars: ['7:6 10:2 12:8', '10:4 8:4 7:8', '5:6 7:2 8:4 12:4', '10:12 r:4', '12:6 14:2 15:8', '14:4 12:4 10:8', '8:4 10:4 12:4 14:4', '14:8 11:8'] },
    counter: { inst: 'strings', oct: -12, v: 0.7, bars: ['0:16', '-2:16', '0:16', '-2:16', '3:16', '2:16', '0:16', '1:16'] },
  },
  base: { // 整備中：平靜的電子琶音
    bpm: 96, key: 57, bars: 8, chords: ['0m', '-4M', '3M', '-2M', '0m', '-4M', '3M', '-2M'],
    pad: 1, padBright: 700, arp: '0123210301232103', arpOct: 12, arpV: 0.7, bassPat: 'r.....r.r.......', bassOct: -12,
    drums: { kick: 'x.......x.......', hat: '..o...o...o...o.', snare: '............o...' },
    lead: { inst: 'bell', oct: 12, v: 0.6, bars: ['', '', '', '', '12:3 14:3 15:2 r:8', '12:4 10:4 7:8', '10:3 12:3 14:2 r:8', '12:8 r:8'] },
  },
  brief: { // 作戰簡報：緊張的弦樂頑固音型
    bpm: 112, key: 52, bars: 8, chords: ['0m', '0m', '-4M', '-2M', '0m', '0m', '5m', '7M'],
    arp: '0303030303030303', arpInst: 'strings', arpOct: 0, arpV: 0.5, arpLen: 0.7, bassPat: 'r.r.r.r.r.r.r.r.', bassOct: -12, pad: 1, padBright: 600,
    drums: { hat: 'o.o.o.o.o.o.o.o.', taiko: 'x...............' },
    lead: { inst: 'brass', oct: 0, v: 0.8, bars: ['7:8 5:4 3:4', '2:16', '3:8 7:8', '5:16', '7:8 8:4 7:4', '12:16', '10:8 7:8', '11:8 7:8'] },
  },
  battle: { // 鋼鐵戰線：我方回合，進行曲般的推進感
    bpm: 138, key: 62, bars: 8, chords: ['0m', '0m', '-4M', '-2M', '0m', '0m', '5m', '7M'],
    pad: 1, padBright: 1400, arp: '0120012001200120', arpOct: 12, arpV: 0.45, bassPat: 'r.r.o.r.r.r.o.r.', bassOct: -24,
    drums: { kick: 'x...x...x...x..x', snare: '....x.......x...', hat: 'x.ox.ox.x.ox.oxo' }, fill: { snare: '....x...x.x.xxxx', kick: 'x...x...x.......' },
    lead: { inst: 'brass', oct: 0, v: 1, bars: ['0:4 7:4 5:2 7:2 10:4', '7:12 r:4', '5:4 3:4 5:2 7:2 8:4', '7:8 r:4 10:2 12:2', '12:6 10:2 12:4 14:4', '15:8 14:4 12:4', '10:4 12:4 14:4 15:4', '14:12 r:4'] },
    counter: { inst: 'strings', oct: -12, v: 0.6, bars: ['12:16', '10:16', '10:16', '10:16', '12:16', '15:16', '14:16', '13:16'] },
  },
  battle2: { // 鋼鐵風暴：後半章節的我方回合，更快更兇
    bpm: 152, key: 55, bars: 8, chords: ['0m', '-4M', '-2M', '7M', '0m', '-4M', '5m', '7M'],
    pad: 1, padBright: 1600, arp: '0123012301230123', arpOct: 12, arpV: 0.4, bassPat: 'r.rr.rr.rr.rr.r.', bassOct: -24,
    drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'xoxoxoxoxoxoxoxo' }, fill: { snare: '....x...xxx.x.xx', kick: 'x...x...x...x...' },
    lead: { inst: 'strings', oct: 12, v: 0.9, bars: ['7:4 10:4 12:4 14:4', '15:8 14:4 10:4', '12:4 14:4 15:4 17:4', '14:8 11:8', '19:6 17:2 15:4 14:4', '15:8 12:8', '10:4 12:4 14:4 15:4', '14:16'] },
    counter: { inst: 'brass', oct: -12, v: 0.8, bars: ['7:2 r:6 7:2 r:6', '7:2 r:6 7:2 r:6', '5:2 r:6 5:2 r:6', '6:2 r:6 6:2 r:6', '7:2 r:6 7:2 r:6', '7:2 r:6 7:2 r:6', '8:2 r:6 8:2 r:6', '6:2 r:2 6:2 r:2 9:2 r:2 9:2 r:2'] },
  },
  enemy: { // 敵影：敵軍回合，陰暗的鼓與低音銅管
    bpm: 126, key: 48, bars: 8, chords: ['0m', '0m', '-4M', '-5M', '0m', '0m', '5m', '7M'],
    pad: 1, padBright: 500, bassPat: 'r..r..r.r.r..r..', bassOct: -12,
    drums: { kick: 'x..x..x...x..x..', tom: '..........x...x.', hat: 'o.o.o.o.o.o.o.o.', snare: '............x...' },
    stabs: 'x..x..x.........', stabInst: 'brass', stabOct: -12,
    lead: { inst: 'strings', oct: 12, v: 0.55, bars: ['15:8 14:4 12:4', '11:16', '12:8 15:4 17:4', '14:16', '15:8 17:4 15:4', '14:8 12:8', '13:8 12:8', '11:16'] },
  },
  victory: { // 勝利：一次性的銅管號角
    bpm: 120, key: 62, bars: 3, once: 1, chords: ['0M', '5M', '0M'], pad: 1, padBright: 1600,
    drums: { taiko: 'x.......x.x.x...', snare: '........xxxx....' }, drumBars: { taiko: [0, 2], snare: [1] },
    lead: { inst: 'brass', oct: 0, v: 1.1, bars: ['0:2 4:2 7:2 12:6 r:2 11:2', '12:4 9:4 12:4 14:4', '12:16'] },
    counter: { inst: 'brass', oct: -12, v: 0.7, bars: ['7:16', '9:16', '7:16'] },
  },
  defeat: { // 敗北：低沉的弦樂下行
    bpm: 60, key: 50, bars: 3, once: 1, chords: ['0m', '-4M', '0m'], pad: 1, padBright: 500,
    lead: { inst: 'strings', oct: 12, v: 1.6, bars: ['12:8 10:8', '8:8 7:8', '7:16'] },
    counter: { inst: 'strings', oct: -12, v: 1.2, bars: ['0:16', '-4:16', '0:16'] },
    drums: { taiko: 'x...............' }, drumBars: { taiko: [0, 2] },
  },
};
export const TRACK_NAMES = Object.keys(TRACKS);
function chordNotes(tr, bar) {
  const c = tr.chords[bar % tr.chords.length], root = parseInt(c, 10), q = c.slice(String(root).length);
  const iv = q === 'M' ? [0, 4, 7] : q === 's' ? [0, 5, 7] : [0, 3, 7];
  return { root: tr.key + root, tones: iv.map((x) => tr.key + root + x) };
}
const parseLine = (s) => (s || '').trim().split(/\s+/).filter(Boolean).map((tok) => { const [n, l] = tok.split(':'); return { n: n === 'r' ? null : +n, len: +l || 4 }; });

let cur = null; const playing = []; let timer = null, pending = null;
function scheduleStep(p, step, t) {
  const tr = p.tr, spb = 60 / tr.bpm / 4, bar = Math.floor(step / 16) % tr.bars, s = step % 16, bus = p.gain;
  const last = bar === tr.bars - 1, ch = chordNotes(tr, bar);
  // 鼓
  const dr = last && tr.fill ? Object.assign({}, tr.drums, tr.fill) : tr.drums || {};
  for (const [k, pat] of Object.entries(dr)) {
    if (tr.drumBars && tr.drumBars[k] && !tr.drumBars[k].includes(bar)) continue;
    const c = pat[s]; if (c !== 'x' && c !== 'o') continue; const v = c === 'x' ? 1 : 0.55;
    if (k === 'kick') kick(t, v, bus); else if (k === 'snare') snare(t, v, bus); else if (k === 'hat') hat(t, v, bus, false); else if (k === 'taiko') taiko(t, v, bus); else if (k === 'tom') tom(t, tr.key - 12 + (s % 3) * 3, v, bus);
  }
  // 低音
  if (tr.bassPat) { const c = tr.bassPat[s]; if (c && c !== '.' && c !== '-') { let n = 1; while (tr.bassPat[s + n] === '-') n++; const m = ch.root + (tr.bassOct || 0) + (c === 'o' ? 12 : c === '5' ? 7 : 0); bass(t, m, n * spb * 0.92, 1, bus); } }
  // 琶音
  if (tr.arp) { const c = tr.arp[s]; if (c && c !== '.') { const i = +c, m = (i === 3 ? ch.root + 12 : ch.tones[i]) + (tr.arpOct || 0); (INST[tr.arpInst] || pluck)(t, m, spb * (tr.arpLen || 1.6), tr.arpV || 0.6, bus); } }
  // 和弦墊
  if (s === 0 && tr.pad) pad(t, ch.tones.map((m) => m - 12), spb * 16, 1, bus, tr.padBright);
  if (tr.stabs && tr.stabs[s] === 'x') for (const m of ch.tones) (INST[tr.stabInst] || brass)(t, m + (tr.stabOct || 0), spb * 1.5, 0.5, bus);
  // 旋律與副旋律
  if (s === 0) for (const L of [tr.lead, tr.counter]) {
    if (!L) continue; let at = 0;
    for (const nt of parseLine(L.bars[bar])) { if (nt.n != null) (INST[L.inst] || brass)(t + at * spb, tr.key + nt.n + (L.oct || 0), nt.len * spb * 0.95, L.v || 1, bus); at += nt.len; }
  }
}
function tick() {
  if (!ac) return;
  const ahead = ac.currentTime + 0.18;
  for (const p of playing.slice()) {
    if (p.stopAt && ac.currentTime > p.stopAt) { playing.splice(playing.indexOf(p), 1); try { p.gain.disconnect(); } catch (e) { /* gone */ } continue; }
    if (p.stopAt) continue;
    const spb = 60 / p.tr.bpm / 4;
    while (p.next < ahead) {
      if (p.tr.once && p.step >= p.tr.bars * 16) { p.stopAt = p.next + 4; break; }
      scheduleStep(p, p.step, p.next); p.next += spb; p.step++;
    }
  }
}
// 播放一首曲子：同一首不重來；換曲時舊的淡出、新的淡入
export function playMusic(name) {
  pending = name;
  if (mute || !musicOn) return;
  if (cur && cur.name === name && !cur.stopAt) return;
  try { ctx(); } catch (e) { return; }
  if (ac.state !== 'running') { ac.resume(); }
  const tr = TRACKS[name]; if (!tr) return;
  const now = ac.currentTime;
  for (const p of playing) if (!p.stopAt) { p.gain.gain.cancelScheduledValues(now); p.gain.gain.setValueAtTime(p.gain.gain.value, now); p.gain.gain.linearRampToValueAtTime(0.0001, now + 1.2); p.stopAt = now + 1.3; }
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(1, now + (tr.once ? 0.05 : 0.9)); g.connect(musBus);
  delay.delayTime.setValueAtTime(60 / tr.bpm * 0.75, now);
  cur = { name, tr, gain: g, step: 0, next: now + 0.1 };
  playing.push(cur);
  if (!timer) timer = setInterval(tick, 25);
  tick();
}
export function stopMusic() { pending = null; if (!ac) return; const now = ac.currentTime; for (const p of playing) if (!p.stopAt) { p.gain.gain.linearRampToValueAtTime(0.0001, now + 0.8); p.stopAt = now + 0.9; } cur = null; }
export const currentMusic = () => (cur && !cur.stopAt ? cur.name : null);
function resumeMusic() { if (pending && (!cur || cur.stopAt || cur.name !== pending)) { const n = pending; cur = null; playMusic(n); } }
// 瀏覽器要等使用者第一次點擊或按鍵才准出聲：那時候補放
if (typeof window !== 'undefined') {
  const unlock = () => { try { ctx(); if (pending && (!cur || cur.name !== pending)) { const n = pending; cur = null; playMusic(n); } } catch (e) { /* no audio */ } };
  window.addEventListener('pointerdown', unlock, { capture: true }); window.addEventListener('keydown', unlock, { capture: true });
}
// 測試用：量測輸出的音量（峰值、RMS）
let an = null;
export function _analyser() { ctx(); if (!an) { an = ac.createAnalyser(); an.fftSize = 2048; comp.connect(an); } return an; }
