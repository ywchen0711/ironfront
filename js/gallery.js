// 鋼魂戰線 美術圖鑑：所有不同結構的機甲、部件、武器、塗裝、載具和專屬機，每張卡片都是會轉的 3D 模型
// One WebGL renderer draws every card in turn (at half size, then blown up so the pixels stay crisp) into the card's
// own 2D canvas; only cards on screen are drawn. Drag a card to turn it; click to see it large.
import * as THREE from './lib/three.module.min.js';
import { ITEM } from './data.js?v=18';
import { buildMech, poseMech, SCHEMES, GFX, setEnv } from './mech3d.js?v=18';
import { SIG, SIG_ORDER } from './sig3d.js?v=18';
import { enemyKit } from './mapgen.js?v=18';
import { MAKERS } from './items.js?v=18';

const $ = (s) => document.querySelector(s);
const HP = { body: 1, armL: 1, armR: 1, legs: 1 };
const BASE = { side: 'p', pilot: 'grunt', body: 'B-PW5', armL: 'A-PW5', armR: 'A-PW5', legs: 'L-PW5', wL: null, wR: 'W-mg5', sh: null };
const nm = (id) => (id && ITEM[id] ? ITEM[id].zh : '—');
const famId = (f, t = 5) => { for (let k = t; k >= 1; k--) { const id = Object.keys(ITEM).find((i) => ITEM[i].kind === 'weapon' && ITEM[i].fam === f && ITEM[i].tier === k); if (id) return id; } return Object.keys(ITEM).find((i) => ITEM[i].fam === f); };
const R0 = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// ---------------------------------------------------------------- what is on show
const FAM_ZH = { mg: '機槍', smg: '衝鋒槍', hmg: '重機槍', rifle: '步槍', sniper: '狙擊步槍', amr: '反器材步槍', rail: '電磁步槍', shotgun: '霰彈槍', bazooka: '火箭筒', grenade: '榴彈槍', flamer: '火焰噴射器',
  rod: '電磁棍', knuckle: '衝擊拳套', axe: '重斧', blade: '戰刀', hammer: '戰鎚', pile: '打樁機', shieldL: '輕盾', shieldH: '重盾',
  rocket: '火箭莢艙', missile: '飛彈', hmissile: '重飛彈', cluster: '集束飛彈', aamissile: '防空飛彈', mortar: '迫擊砲' };
const LOOK_ZH = { B1: '標準型（單眼、冠飾）', B2: '厚重型（雙眼、側腹裝甲）', B4: '輕量型（V 字天線、背翼）', B3: '重裝型（護目鏡、雙煙囪）',
  A1: '標準肩甲', A2: '圓形肩甲', A4: '尖刺肩甲', A3: '重裝肩甲', L1: '標準腿', L2: '重裝腿', L4: '輕量鰭腿', L3: '履帶', L5: '氣墊' };
const LOOK_MK = { B1: 'PW', B2: 'BI', B4: 'KA', B3: 'GH', A1: 'PW', A2: 'BI', A4: 'KA', A3: 'GH', L1: 'PW', L2: 'BI', L4: 'KA' };
const SECTIONS = [];
const sec = (title, note, cards) => SECTIONS.push({ title, note, cards });

const SIGKIT = {
  ron: { body: 'B-PW5', armL: 'A-PW5', armR: 'A-PW5', legs: 'L-PW5', wR: 'W-rifle5', wL: 'W-shieldL5', sh: 'W-missile5' },
  rask: { body: 'B-BI2', armL: 'A-BI2', armR: 'A-BI2', legs: 'L-BI2', wR: 'W-rifle2', wL: 'W-shieldH2', sh: 'W-missile2' },
  hound: { body: 'B-GH9', armL: 'A-GH9', armR: 'A-GH9', legs: 'L-KA9', wR: 'W-hmg8', wL: 'W-axe8', sh: 'W-hmissile7' },
  viper: { body: 'B-KA6', armL: 'A-KA6', armR: 'A-KA6', legs: 'L-KA6', wR: 'W-smg6', wL: 'W-blade6', sh: null },
  sayer: { body: 'B-GH7', armL: 'A-GH7', armR: 'A-GH7', legs: 'L-GH7', wR: 'W-hmg7', wL: 'W-shieldH7', sh: 'W-mortar6' },
  proto: { body: 'B-OD8', armL: 'A-OD8', armR: 'A-OD8', legs: 'L-KA8', wR: 'W-rail7', wL: 'W-blade7', sh: null },
  kessler: { body: 'B-GH9', armL: 'A-GH9', armR: 'A-GH9', legs: 'L-TR9', wR: 'W-hmg9', wL: 'W-hammer9', sh: 'W-cluster9' },
  duke: { body: 'B-GH8', armL: 'A-GH8', armR: 'A-GH8', legs: 'L-TR8', wR: 'W-hmg8', wL: 'W-shieldH8', sh: 'W-missile8' },
  halden: { body: 'B-OD10', armL: 'A-OD10', armR: 'A-OD10', legs: 'L-PW10', wR: 'W-rail10', wL: 'W-blade10', sh: 'W-hmissile10' },
  wraith: { body: 'H-heli4', legs: 'D-rotor4', armR: 'M-turret4', armL: 'M-pylon4', wR: 'W-chaingun3', wL: 'W-rocketpod3', sh: 'W-atgm3' },
  brann: { body: 'H-tank4', legs: 'D-tracks4', armR: 'M-turret4', armL: 'M-pylon4', wR: 'W-cannon3', wL: 'W-mg4', sh: null },
};
sec('專屬機甲', '主角和每一位首領都有自己的機體：自己的塗裝、頭部和輪廓。零件還是照他們裝備的機身、手臂、腿和武器組成，所以換零件也看得出是誰。', SIG_ORDER.map((p) => {
  const S = SIG[p];
  return { big: 1, t: S.zh + '　' + S.en, s: S.who.zh, d: S.desc.zh, u: { ...BASE, ...SIGKIT[p], pilot: p, side: p === 'ron' || p === 'duke' ? 'p' : 'e', boss: p !== 'ron' } };
}));
sec('對照：一般機', '同樣的零件，沒有專屬外觀時的樣子（我方橄欖綠、敵方鋼灰）。', [
  { t: '我方一般機', s: '洛恩的零件', u: { ...BASE, ...SIGKIT.ron, pilot: 'grunt' } },
  { t: '敵方一般機', s: '黑犬的零件', u: { ...BASE, ...SIGKIT.hound, pilot: 'grunt', side: 'e' } },
  { t: '敵方一般機', s: '哈爾登的零件', u: { ...BASE, ...SIGKIT.halden, pilot: 'grunt', side: 'e' } },
]);
sec('機身結構', '機身決定胸甲、頭部和背上的東西。', ['B1', 'B2', 'B4', 'B3'].map((L) => ({ t: L + '　' + LOOK_ZH[L], s: MAKERS[LOOK_MK[L]].zh + '系', u: { ...BASE, body: `B-${LOOK_MK[L]}5` } })));
sec('手臂結構', '手臂決定肩甲的形狀和大小。', ['A1', 'A2', 'A4', 'A3'].map((L) => ({ t: L + '　' + LOOK_ZH[L], s: MAKERS[LOOK_MK[L]].zh + '系', u: { ...BASE, armL: `A-${LOOK_MK[L]}5`, armR: `A-${LOOK_MK[L]}5` } })));
sec('腿部結構', '兩足、履帶和氣墊；履帶走得慢但很硬，氣墊能過水。', [
  ...['L1', 'L2', 'L4'].map((L) => ({ t: L + '　' + LOOK_ZH[L], s: MAKERS[LOOK_MK[L]].zh + '系', u: { ...BASE, legs: `L-${LOOK_MK[L]}5` } })),
  { t: 'L3　履帶', s: '歌利亞', u: { ...BASE, legs: 'L-TR5' } }, { t: 'L5　氣墊', s: '隼航', u: { ...BASE, legs: 'L-HV5' } },
]);
sec('廠商整套', '每家廠商的機身＋手臂＋腿整套。', ['PW', 'BI', 'KA', 'GH', 'ZK', 'OD'].map((mk) => ({ t: MAKERS[mk].zh + '　' + MAKERS[mk].en, s: '裝甲 ' + (MAKERS[mk].armour || 'M'),
  u: { ...BASE, body: `B-${mk}5`, armL: `A-${mk}5`, armR: `A-${mk}5`, legs: `L-${['PW', 'BI', 'KA', 'GH'].includes(mk) ? mk : 'PW'}5` } })));
sec('射擊武器（右手）', '槍拿在右手，照片是瞄準的姿勢。', ['mg', 'smg', 'hmg', 'rifle', 'sniper', 'amr', 'rail', 'shotgun', 'bazooka', 'grenade', 'flamer'].map((f) => ({ t: FAM_ZH[f], s: nm(famId(f)), pose: 'aim', u: { ...BASE, wR: famId(f) } })));
sec('格鬥武器與盾牌（左手）', '', ['rod', 'knuckle', 'axe', 'blade', 'hammer', 'pile', 'shieldL', 'shieldH'].map((f) => ({ t: FAM_ZH[f], s: nm(famId(f)), pose: 'guard', u: { ...BASE, wL: famId(f) } })));
sec('肩部武器', '扛在左肩上，有彈藥數。', ['rocket', 'missile', 'hmissile', 'cluster', 'aamissile', 'mortar'].map((f) => ({ t: FAM_ZH[f], s: nm(famId(f)), u: { ...BASE, sh: famId(f) } })));
sec('塗裝', '機庫可以選的六種塗裝，加上敵軍和首領的配色。', [
  ...SCHEMES.map((k) => ({ t: { olive: '橄欖綠', desert: '沙漠', navy: '海軍藍', arctic: '雪地灰', crimson: '赤紅', black: '暗夜黑' }[k], s: k, u: { ...BASE, paint: k, wL: famId('shieldL'), sh: famId('missile') } })),
  { t: '敵軍', s: '鋼灰配橘', u: { ...BASE, side: 'e', wL: famId('shieldL'), sh: famId('missile') } },
]);
const VCLS = { tank: '戰車', apc: '裝甲車', heli: '攻擊直升機', spg: '自走砲', aa: '防空車' };
sec('載具', '戰車、裝甲車、直升機、自走砲和防空車，以及任務目標。', [
  ...Object.keys(VCLS).map((c) => ({ t: VCLS[c], s: nm(enemyKit(c, 5, R0()).body), u: { side: 'e', pilot: 'grunt', ...enemyKit(c, 5, R0()) } })),
  { t: '補給卡車', s: '護送目標', u: { side: 'p', pilot: 'grunt', body: 'S-truck', legs: 'D-wheels1', armL: 'M-pylon1', armR: 'M-turret1' } },
  { t: '通訊塔', s: '防守／破壞目標', u: { side: 'e', pilot: 'grunt', body: 'S-tower', legs: 'S-base', armL: 'S-base', armR: 'S-base' } },
  { t: '燃料庫', s: '防守／破壞目標', u: { side: 'e', pilot: 'grunt', body: 'S-depot', legs: 'S-base', armL: 'S-base', armR: 'S-base' } },
]);

// ---------------------------------------------------------------- the renderer
// 平滑 (預設)：畫成兩倍大再縮小，加上多重取樣，邊緣不會有鋸齒；像素：半解析度放大，跟遊戲裡一樣
let smooth = localStorage.ifGalPixel !== '1';
const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.setPixelRatio(1); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.outputColorSpace = THREE.SRGBColorSpace;
gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
GFX.hi = smooth;
// 反射用的環境：上亮下暗的天空，加兩塊柔光板 (金屬和座艙玻璃才有反光)
{
  const es = new THREE.Scene(), sky = new THREE.SphereGeometry(10, 32, 16), col = [];
  for (let i = 0; i < sky.attributes.position.count; i++) { const y = sky.attributes.position.getY(i) / 10, c = new THREE.Color().lerpColors(new THREE.Color('#2a261f'), new THREE.Color('#9aa4b4'), Math.max(0, Math.min(1, (y + 0.3) / 1.2))); col.push(c.r, c.g, c.b); }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  es.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, y, z, k] of [[-5, 5, 4, 3], [6, 3, -3, 1.6]]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.95, k * 0.88), side: THREE.DoubleSide })); pl.position.set(x, y, z); pl.lookAt(0, 0, 0); es.add(pl); }
  setEnv(new THREE.PMREMGenerator(gl).fromScene(es, 0.03).texture);
}
const scn = new THREE.Scene();
scn.add(new THREE.HemisphereLight('#c8ccd4', '#3a342a', 1.3));
const sun = new THREE.DirectionalLight('#ffe8c8', 2.5); sun.position.set(-1.8, 3.6, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.012;
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -1.5, near: 0.5, far: 12 }); sun.shadow.camera.updateProjectionMatrix(); scn.add(sun);
const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.08, 72), new THREE.MeshStandardMaterial({ color: '#3a3832', roughness: 0.8, metalness: 0.3 })); deck.position.y = -0.04; deck.receiveShadow = true; scn.add(deck);
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.02, 6, 96), new THREE.MeshBasicMaterial({ color: '#8a7038' })); ring.rotation.x = Math.PI / 2; scn.add(ring);
const cmr = new THREE.PerspectiveCamera(30, 1, 0.5, 20);
let pose = 'stance';
const POSES = { stance: '戰鬥姿勢', idle: '待機', walk: '走路', aim: '瞄準' };

function poseOf(c, t) {
  const p = c.pose && pose === 'stance' ? c.pose : pose;
  if (p === 'walk') return { t, walk: 1, phase: t * 6 };
  if (p === 'aim') return { t, aim: 1 };
  if (p === 'guard') return { t, stance: 1, guard: 1, sway: Math.sin(t * 1.25) };
  if (p === 'idle') return { t };
  return { t, stance: 1, sway: Math.sin(t * 1.25) };
}
function make(c) {
  const u = { ...c.u, hp: { ...HP } };
  const m = buildMech(u); m.bar.visible = m.star.visible = m.mark.visible = false;
  const holder = new THREE.Group(); holder.add(m.group);
  poseMech(m, u, poseOf(c, 0));
  const box = new THREE.Box3().setFromObject(m.group), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const r = Math.max(size.y * 0.62, Math.hypot(size.x, size.z) * 0.5, 0.6);
  return { u, m, holder, fit: { y: Math.max(0.45, mid.y), d: r / Math.tan((15 * Math.PI) / 180) * 1.05 } };
}
function draw(c, t) {
  if (!c.obj) c.obj = make(c);
  const { u, m, holder, fit } = c.obj, cv = c.cv, css = c.css || 240, k = smooth ? 2 : 1;
  if (cv.width !== css * k) cv.width = cv.height = css * k;
  const w = cv.width, h = cv.height, px = smooth ? 1 : 2;
  const rw = Math.round(w / px), rh = Math.round(h / px);
  if (gl.domElement.width !== rw || gl.domElement.height !== rh) gl.setSize(rw, rh, false);
  cmr.aspect = rw / rh; cmr.position.set(0, fit.y + fit.d * 0.32, fit.d); cmr.lookAt(0, fit.y, 0); cmr.updateProjectionMatrix();
  holder.rotation.y = c.spin; scn.add(holder);
  poseMech(m, u, poseOf(c, t));
  gl.render(scn, cmr);
  scn.remove(holder);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = smooth; g.clearRect(0, 0, w, h); g.drawImage(gl.domElement, 0, 0, rw, rh, 0, 0, w, h);
}

// ---------------------------------------------------------------- the page
const all = [];
let zoomed = null;
function cardEl(c, host) {
  const el = document.createElement('div'); el.className = 'card' + (c.big ? ' big' : '');
  const cv = document.createElement('canvas'); c.css = c.big ? 320 : 240; cv.width = cv.height = c.css;
  el.appendChild(cv);
  el.insertAdjacentHTML('beforeend', `<div class="cap"><b>${c.t}</b>${c.s ? `<span>${c.s}</span>` : ''}${c.d ? `<p>${c.d}</p>` : ''}</div>`);
  host.appendChild(el);
  c.cv = cv; c.el = el; c.spin = -0.5 + Math.random() * 0.3; c.on = false; c.drag = null;
  cv.addEventListener('pointerdown', (e) => { c.drag = { x: e.clientX, moved: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!c.drag) return; const dx = e.clientX - c.drag.x; c.spin += dx * 0.012; c.drag.x = e.clientX; c.drag.moved += Math.abs(dx); });
  cv.addEventListener('pointerup', () => { const click = c.drag && c.drag.moved < 4; c.drag = null; if (click) zoom(c); });
  all.push(c);
}
function build() {
  const main = $('#main'), nav = $('#nav');
  SECTIONS.forEach((S, i) => {
    const h = document.createElement('section'); h.id = 's' + i;
    h.innerHTML = `<h2>${S.title}<small>${S.cards.length} 款</small></h2>${S.note ? `<p class="note">${S.note}</p>` : ''}<div class="grid"></div>`;
    main.appendChild(h); S.cards.forEach((c) => cardEl(c, h.querySelector('.grid')));
    nav.insertAdjacentHTML('beforeend', `<a href="#s${i}">${S.title}</a>`);
  });
  $('#poses').innerHTML = Object.keys(POSES).map((k) => `<button data-pose="${k}" class="${k === pose ? 'on' : ''}">${POSES[k]}</button>`).join('') + `　<button id="smooth" class="${smooth ? '' : 'on'}">像素風</button>`;
  document.body.classList.toggle('pixel', !smooth);
  $('#smooth').addEventListener('click', (e) => { e.stopPropagation(); smooth = !smooth; GFX.hi = smooth; all.forEach((c) => { c.obj = null; }); if (zoomed) zoomed.obj = null; localStorage.ifGalPixel = smooth ? '0' : '1'; e.target.classList.toggle('on', !smooth); document.body.classList.toggle('pixel', !smooth); });
  $('#poses').addEventListener('click', (e) => { const b = e.target.closest('[data-pose]'); if (!b) return; pose = b.dataset.pose; document.querySelectorAll('[data-pose]').forEach((x) => x.classList.toggle('on', x === b)); });
  const io = new IntersectionObserver((es) => es.forEach((e) => { const c = all.find((k) => k.el === e.target); if (c) c.on = e.isIntersecting; }), { rootMargin: '100px' });
  all.forEach((c) => io.observe(c.el));
  $('#count').textContent = all.length;
}
// a large view of one card
function zoom(c) {
  const box = $('#zoom'); box.hidden = false;
  const z = { ...c, big: 1, spin: c.spin, obj: null };
  box.innerHTML = `<div class="zin"><canvas width="640" height="640"></canvas><div class="cap"><b>${c.t}</b>${c.s ? `<span>${c.s}</span>` : ''}${c.d ? `<p>${c.d}</p>` : ''}<table>${['body', 'armL', 'armR', 'legs', 'wR', 'wL', 'sh'].filter((k) => c.u[k]).map((k) => `<tr><td>${{ body: '機身', armL: '左臂', armR: '右臂', legs: '腿部', wR: '右手', wL: '左手', sh: '肩部' }[k]}</td><td>${nm(c.u[k])}</td></tr>`).join('')}</table><p class="hint">拖曳旋轉，點外面關閉</p></div></div>`;
  z.cv = box.querySelector('canvas'); z.css = 640; z.on = true;
  z.cv.addEventListener('pointerdown', (e) => { z.drag = { x: e.clientX }; z.cv.setPointerCapture(e.pointerId); e.stopPropagation(); });
  z.cv.addEventListener('pointermove', (e) => { if (!z.drag) return; z.spin += (e.clientX - z.drag.x) * 0.012; z.drag.x = e.clientX; });
  z.cv.addEventListener('pointerup', () => { z.drag = null; });
  zoomed = z;
}
$('#zoom').addEventListener('click', (e) => { if (e.target.id === 'zoom') { $('#zoom').hidden = true; zoomed = null; } });

let frame = 0;
function loop() {
  requestAnimationFrame(loop);
  const t = performance.now() / 1000; frame++;
  if (zoomed) { if (!zoomed.drag) zoomed.spin += 0.006; draw(zoomed, t); }
  // cards on screen: half of them each frame, so a long page stays smooth
  all.forEach((c, i) => { if (!c.on || (i + frame) % 2) return; if (!c.drag) c.spin += 0.008; draw(c, t); });
}
build(); loop();
window.__gallery = { all, SECTIONS };
