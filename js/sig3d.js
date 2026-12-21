// Signature machines: the hero and the named enemy aces each fly a machine of their own. It is still built from the
// parts they carry (body, arms, legs and weapons decide the frame), but on top of that it wears its own paint, its own
// head and its own silhouette: wings, a banner, a hood, a tail, a halo of blades… so you know who it is from across
// the map. Colours stay muted, like the rest of the game.
//   SIG[pilot] = { name, scheme: { paint[5], trim }, head, extra(K, R), vehicle? }
//   R = { torso, shell, head, hips, BD } — the pivots of the machine being built (see mech3d.js)

export const SIG = {
  ron: {
    zh: '鐵鴉', en: 'Iron Raven', who: { zh: '洛恩（主角）', en: 'Ron (hero)' },
    desc: { zh: '鐵鴉小隊隊長的座機。深藍黑塗裝配暗金飾條，鳥喙形的護目鏡、向後掠的雙羽冠，背上三片一組的羽刃推進翼。', en: 'The Iron Ravens leader’s machine: blue-black with dark gold, a beaked visor, swept twin crests, and wing binders of three blades each on the back.' },
    scheme: { paint: ['#15171d', '#21252d', '#2f343d', '#434a55', '#5b636f'], trim: '#b8923e' },
    head: 'raven',
    extra(K, R) {
      const { mats, pr, blk } = K, { torso, shell, BD } = R;
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {   // wing binders: three blades fanning out and up
        const ang = s * (-0.55 - k * 0.32), len = 0.52 - k * 0.09;
        pr(torso, [0.05, 0.1, 0.012, 0.03, len, -0.18 - k * 0.04], k === 1 ? mats.accent : mats.paint2, s * (0.16 + k * 0.03) * BD.kw, (0.5 + len * 0.42) * BD.kh, -0.42 - k * 0.03, 'body', [0, 0, ang]);
        if (k === 0) blk(torso, 0.012, len * 0.9, 0.012, mats.trim, s * 0.2 * BD.kw, (0.52 + len * 0.42) * BD.kh, -0.47, 'body', [-0.33, 0, ang]);
      }
      for (const s of [-1, 1]) blk(shell, 0.12, 0.018, 0.012, mats.trim, s * 0.045, 0.1, 0.262, 'body', [0, 0, s * 0.75]);   // a gold V on the chest
    },
  },
  rask: {
    zh: '旗鷲', en: 'Standard', who: { zh: '拉斯克上校（第一章）', en: 'Colonel Rask (chapter 1)' },
    desc: { zh: '北方同盟的指揮官機：卡其色塗裝，寬沿指揮頭盔上有天線陣列和測距儀，腰後是長長的裙甲，背上插著紅色軍旗。', en: 'An Alliance command machine: khaki, a broad command helmet with an antenna array and a rangefinder, long rear tassets and a red standard on the back.' },
    scheme: { paint: ['#2e2a1e', '#464030', '#625a42', '#807658', '#a09572'], trim: '#a83a2a' },
    head: 'command',
    extra(K, R) {
      const { mats, pr, blk, cyl, put } = K, { torso, hips, BD } = R;
      cyl(torso, 0.014, 0.95, mats.metal, -0.16 * BD.kw, 0.78 * BD.kh, -0.42, 'body', 'y', 6);   // the standard
      blk(torso, 0.3, 0.2, 0.01, mats.trim, -0.02 * BD.kw, 1.08 * BD.kh, -0.42, 'body');
      blk(torso, 0.3, 0.03, 0.012, mats.accent, -0.02 * BD.kw, 1.0 * BD.kh, -0.42, 'body');
      blk(torso, 0.05, 0.05, 0.012, mats.edge, -0.02, 1.08 * BD.kh, -0.415, 'body');
      for (const s of [-1, 0, 1]) pr(hips, [0.14, 0.03, 0.12, 0.03, 0.34, -0.06], s ? mats.paint2 : mats.accent, s * 0.13, -0.2, -0.2, 'body', [0.18, 0, s * 0.12]);   // rear tassets
      void put;
    },
  },
  hound: {
    zh: '黑犬', en: 'Black Hound', who: { zh: '黑犬（宿敵）', en: 'The Black Hound (rival)' },
    desc: { zh: '傭兵王牌的格鬥機。消光黑配鏽橘，長吻的犬首帶兩片立耳，頸圈一排尖刺，背後雙排氣管，肩上加裝鋸齒刃。', en: 'The mercenary ace’s brawler: flat black with rust orange, a long-snouted hound head with two ears, a spiked collar, twin exhausts and serrated shoulder blades.' },
    scheme: { paint: ['#111113', '#1b1b1e', '#28282c', '#3a3a3f', '#505056'], trim: '#b8582a' },
    head: 'hound',
    extra(K, R) {
      const { mats, pr, cyl, blk } = K, { torso, shell, BD } = R;
      for (let k = -3; k <= 3; k++) pr(shell, [0.04, 0.04, 0.005, 0.005, 0.08], mats.metal, k * 0.08, 0.47, 0.12 - Math.abs(k) * 0.015, 'body');   // spiked collar
      for (const s of [-1, 1]) { cyl(torso, 0.045, 0.42, mats.metalD, s * 0.2 * BD.kw, 0.62 * BD.kh, -0.36, 'body', 'y', 8); cyl(torso, 0.055, 0.04, mats.accent, s * 0.2 * BD.kw, 0.84 * BD.kh, -0.36, 'body', 'y', 8); }
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) pr(torso, [0.03, 0.06, 0.005, 0.01, 0.1], mats.trim, s * (0.5 + k * 0.05) * BD.kw, (0.5 - k * 0.03) * BD.kh, -0.04 + k * 0.07, 'body', [0, 0, s * -0.9]);
      blk(shell, 0.2, 0.014, 0.012, mats.trim, 0, 0.06, 0.248, 'body');
    },
  },
  viper: {
    zh: '蝰蛇', en: 'Viper', who: { zh: '蝰蛇（第五章）', en: 'Viper (chapter 5)' },
    desc: { zh: '南方聯邦的偵察王牌。暗綠配芥黃，頭後張開一對眼鏡蛇般的頸罩，腰後拖著一節一節的尾狀穩定器。', en: 'The Union’s scout ace: dark green and mustard, a cobra hood flaring behind the head and a segmented tail stabiliser behind the waist.' },
    scheme: { paint: ['#141c16', '#1f2b21', '#2d3d2f', '#405642', '#58715a'], trim: '#a8903a' },
    head: 'cobra',
    extra(K, R) {
      const { mats, pr, blk } = K, { hips } = R;
      for (let k = 0; k < 6; k++) {   // the tail: segments trailing down and back
        const z = -0.22 - k * 0.1, y = -0.02 - k * 0.055, w = 0.12 - k * 0.014;
        pr(hips, [w, 0.1, w * 0.85, 0.09, 0.07], k % 2 ? mats.accent : mats.paint2, 0, y, z, 'body', [0.5, 0, 0]);
        if (k % 2 === 0) blk(hips, 0.012, 0.012, 0.08, mats.trim, 0, y + 0.04, z, 'body', [0.5, 0, 0]);
      }
      pr(hips, [0.01, 0.1, 0.01, 0.02, 0.16, -0.05], mats.trim, 0, -0.3, -0.84, 'body', [0.9, 0, 0]);
    },
  },
  sayer: {
    zh: '城塞', en: 'Bastille', who: { zh: '賽爾將軍（第六章）', en: 'General Sayer (chapter 6)' },
    desc: { zh: '要塞司令的重裝機。鋼藍配灰白，城垛形的頭部，雙肩外再疊一層堡壘裝甲，背上兩門向前伸的長管砲。', en: 'The fortress commander’s heavy machine: steel blue and off-white, a battlemented head, a second wall of armour over each shoulder and two long cannon reaching forward over the back.' },
    scheme: { paint: ['#181e26', '#252e3a', '#36424f', '#4b5a69', '#647585'], trim: '#b8b4a4' },
    head: 'crown',
    extra(K, R) {
      const { mats, pr, cyl, blk } = K, { torso, BD } = R;
      for (const s of [-1, 1]) {
        pr(torso, [0.12, 0.46, 0.1, 0.4, 0.34], mats.paint2, s * 0.66 * BD.kw, 0.36 * BD.kh, 0, 'body');   // bulwarks
        for (let k = 0; k < 3; k++) blk(torso, 0.135, 0.02, 0.44, k === 1 ? mats.trim : mats.accent, s * 0.66 * BD.kw, (0.24 + k * 0.1) * BD.kh, 0, 'body');
        cyl(torso, 0.035, 0.8, mats.metalD, s * 0.12 * BD.kw, 0.7 * BD.kh, -0.05, 'body', 'z', 8);   // the back cannons, reaching forward
        cyl(torso, 0.05, 0.12, mats.metal, s * 0.12 * BD.kw, 0.7 * BD.kh, 0.38, 'body', 'z', 8);
        pr(torso, [0.12, 0.22, 0.1, 0.18, 0.12], mats.metal, s * 0.12 * BD.kw, 0.64 * BD.kh, -0.36, 'body');
      }
    },
  },
  proto: {
    zh: '試作機 OX-0', en: 'Prototype OX-0', who: { zh: '奧林的試作機（第七章）', en: 'Orrin’s prototype (chapter 7)' },
    desc: { zh: '奧林公司的實驗機。灰白試驗塗裝，部分裝甲還沒裝上、露出骨架；細長的感測頭，右肩扛著一門超長的電磁砲。', en: 'Orrin’s test machine: grey-white test paint, panels left off so the frame shows, a slim sensor head and an over-long railgun across the right shoulder.' },
    scheme: { paint: ['#34363a', '#52565c', '#7c8086', '#a2a6aa', '#c2c5c6'], trim: '#3a64a0' },
    head: 'proto',
    extra(K, R) {
      const { mats, pr, cyl, blk } = K, { torso, shell, BD } = R;
      const x = 0.3 * BD.kw, y = 0.62 * BD.kh;   // the railgun
      pr(torso, [0.14, 0.2, 0.12, 0.18, 0.1], mats.metalD, x, y - 0.06, -0.2, 'body');
      for (const s of [-1, 1]) blk(torso, 0.025, 0.04, 1.15, mats.metal, x + s * 0.035, y, 0.12, 'body');
      blk(torso, 0.03, 0.02, 1.0, mats.trim, x, y + 0.03, 0.1, 'body');
      cyl(torso, 0.05, 0.3, mats.metalD, x, y, -0.32, 'body', 'z', 8);
      for (let k = 0; k < 4; k++) blk(torso, 0.1, 0.06, 0.02, mats.metal, x, y, -0.05 + k * 0.18, 'body');
      for (let k = 0; k < 3; k++) blk(shell, 0.5, 0.02, 0.02, mats.metalD, 0, 0.05 + k * 0.05, 0.255, 'body');   // the frame, showing under the chest
      for (const s of [-1, 1]) blk(shell, 0.02, 0.16, 0.02, mats.trim, s * 0.2, 0.12, 0.26, 'body');
    },
  },
  kessler: {
    zh: '利維坦', en: 'Leviathan', who: { zh: '凱斯勒（第七、九章）', en: 'Kessler (chapters 7 and 9)' },
    desc: { zh: '奧林保安部隊司令的巨型機。深青灰配黃銅，三道眼縫的圓頂頭盔，背上隆起的鯨背裝甲和三根煙囪，肩上錨形尖角。', en: 'Orrin’s security chief’s giant: deep slate and brass, a domed helm with three eye slits, a whale-back hump of armour with three stacks and anchor-like shoulder horns.' },
    scheme: { paint: ['#121a1c', '#1c282b', '#29393d', '#3a4f54', '#51686d'], trim: '#a07c40' },
    head: 'dome',
    extra(K, R) {
      const { mats, pr, cyl, blk } = K, { torso, BD } = R;
      pr(torso, [0.62, 0.3, 0.36, 0.2, 0.36, -0.04], mats.paint2, 0, 0.5 * BD.kh, -0.36, 'body');   // the hump
      for (let k = 0; k < 3; k++) blk(torso, 0.5 - k * 0.08, 0.02, 0.26, k === 1 ? mats.trim : mats.accent, 0, (0.38 + k * 0.1) * BD.kh, -0.38, 'body');
      for (const x of [-0.14, 0, 0.14]) { cyl(torso, 0.04, 0.36, mats.metalD, x * BD.kw, (0.78 + (x ? 0 : 0.06)) * BD.kh, -0.44, 'body', 'y', 8); cyl(torso, 0.05, 0.03, mats.metal, x * BD.kw, (0.97 + (x ? 0 : 0.06)) * BD.kh, -0.44, 'body', 'y', 8); }
      for (const s of [-1, 1]) { pr(torso, [0.1, 0.1, 0.01, 0.01, 0.26, 0, s * 0.12], mats.metal, s * 0.55 * BD.kw, 0.6 * BD.kh, 0.02, 'body'); pr(torso, [0.08, 0.06, 0.01, 0.01, 0.16, 0, s * 0.1], mats.metal, s * 0.55 * BD.kw, 0.56 * BD.kh, 0.02, 'body', [0, 0, s * -1.2]); }
    },
  },
  duke: {
    zh: '推土者', en: 'Dozer', who: { zh: '杜克（隊友，第八章成為敵人）', en: 'Duke (squadmate; an enemy in chapter 8)' },
    desc: { zh: '老兵杜克的重裝機。鏽橙配工程黃，方頭配格柵下顎，腰前掛著一片推土鏟裝甲，肩上一排探照燈。', en: 'Veteran Duke’s heavy machine: rust orange with work-site yellow, a square head with a grille jaw, a dozer blade of armour hung in front of the waist and a bar of floodlights on the shoulders.' },
    scheme: { paint: ['#2a1a10', '#422a18', '#5e3e22', '#7c5430', '#9a6e42'], trim: '#c8a03a' },
    head: 'bulldog',
    extra(K, R) {
      const { mats, pr, blk } = K, { hips, torso, BD } = R;
      pr(hips, [0.62, 0.06, 0.66, 0.05, 0.3, 0.04], mats.paint2, 0, -0.08, 0.3, 'body', [-0.12, 0, 0]);   // the dozer blade
      blk(hips, 0.66, 0.03, 0.03, mats.trim, 0, -0.22, 0.31, 'body');
      for (let k = -2; k <= 2; k++) blk(hips, 0.03, 0.22, 0.02, mats.accent, k * 0.12, -0.07, 0.335, 'body', [-0.12, 0, 0]);
      blk(torso, 0.5 * BD.kw, 0.05, 0.06, mats.metalD, 0, 0.62 * BD.kh, 0.06, 'body');
      for (let k = -2; k <= 2; k++) blk(torso, 0.06, 0.04, 0.02, mats.lamp, k * 0.1 * BD.kw, 0.62 * BD.kh, 0.095, 'body');
    },
  },
  halden: {
    zh: '鋼魂', en: 'Iron Soul', who: { zh: '哈爾登（最終首領）', en: 'Halden (final boss)' },
    desc: { zh: '奧林的最終機，哈爾登親自駕駛。暗緋紅配舊金，騎士頭盔上兩片高聳的冠刃，背後一圈八片刃組成的光環，腰前後長長的裙甲。', en: 'Orrin’s final machine, flown by Halden himself: dark crimson and old gold, a knight’s helm with two tall crest blades, a halo of eight blades on the back and long tassets front and back.' },
    scheme: { paint: ['#190d0f', '#291517', '#3c1f23', '#552d33', '#704047'], trim: '#a88c52' },
    head: 'knight',
    extra(K, R) {
      const { mats, pr, blk, cyl } = K, { torso, hips, BD } = R;
      const cy = 0.62 * BD.kh, cz = -0.46;   // the halo of blades
      cyl(torso, 0.06, 0.06, mats.metalD, 0, cy, cz + 0.06, 'body', 'z', 8);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, r = 0.36;
        pr(torso, [0.06, 0.02, 0.01, 0.01, 0.24], k % 2 ? mats.accent : mats.trim, Math.sin(a) * r, cy + Math.cos(a) * r, cz, 'body', [0, 0, -a]);
        blk(torso, 0.02, 0.2, 0.015, mats.metalD, Math.sin(a) * r * 0.55, cy + Math.cos(a) * r * 0.55, cz + 0.02, 'body', [0, 0, -a]);
      }
      for (const z of [0.2, -0.2]) for (const s of [-1, 1]) pr(hips, [0.14, 0.03, 0.12, 0.03, 0.4, z > 0 ? 0.04 : -0.06], z > 0 ? mats.accent : mats.paint2, s * 0.1, -0.24, z, 'body', [z > 0 ? -0.1 : 0.16, 0, s * 0.1]);
      blk(hips, 0.04, 0.3, 0.02, mats.trim, 0, -0.2, 0.235, 'body', [-0.1, 0, 0]);
    },
  },
  // the two commanders who do not fly wanzers: only their paint is their own
  wraith: { zh: '幽靈', en: 'Wraith', who: { zh: '幽靈（第二章，直升機）', en: 'Wraith (chapter 2, helicopter)' }, vehicle: 'heli',
    desc: { zh: '夜間攻擊直升機王牌。幾乎全黑的灰紫塗裝，暗紅飾條。', en: 'A night attack-helicopter ace: near-black grey-violet with dull red trim.' },
    scheme: { paint: ['#141218', '#1e1b24', '#2b2733', '#3c3746', '#524c5e'], trim: '#8a3a3a' } },
  brann: { zh: '鐵公爵', en: 'Iron Duke', who: { zh: '布蘭將軍（第三章，戰車）', en: 'General Brann (chapter 3, tank)' }, vehicle: 'tank',
    desc: { zh: '同盟裝甲軍團的旗艦戰車。深橄欖配黃銅。', en: 'The Alliance armoured corps’ flagship tank: deep olive with brass.' },
    scheme: { paint: ['#1a1e14', '#283020', '#38422c', '#4c583a', '#64724c'], trim: '#a8843e' } },
};
export const SIG_ORDER = ['ron', 'rask', 'hound', 'viper', 'sayer', 'proto', 'kessler', 'duke', 'halden', 'wraith', 'brann'];
// does this machine fly its pilot's signature? The hero's can be repainted in the hangar ('sig' = the signature paint)
export const sigOf = (u) => SIG[u.pilot] || null;
export const sigPaint = (u) => { const S = sigOf(u); if (!S) return null; if (u.side === 'p' && u.paint && u.paint !== 'sig') return null; return S.scheme; };

// ---- the signature heads; each returns the eye (the part that glows and blinks)
export function sigHead(K, head, kind) {
  const { mats, pr, blk, cyl } = K;
  let eye;
  if (kind === 'raven') {
    pr(head, [0.18, 0.2, 0.13, 0.15, 0.11, -0.02], mats.paint, 0, 0.06, 0, 'body');
    pr(head, [0.13, 0.07, 0.02, 0.02, 0.15], mats.accent, 0, 0.055, 0.15, 'body', [1.45, 0, 0]);   // the beak
    blk(head, 0.15, 0.03, 0.02, mats.ink, 0, 0.095, 0.1, 'body'); eye = blk(head, 0.1, 0.016, 0.02, mats.eye, 0, 0.095, 0.108, 'body');
    for (const s of [-1, 1]) pr(head, [0.025, 0.14, 0.008, 0.04, 0.22, -0.14], mats.trim, s * 0.06, 0.16, -0.02, 'body', [0, 0, s * -0.35]);
  } else if (kind === 'command') {
    pr(head, [0.26, 0.24, 0.22, 0.2, 0.12], mats.paint, 0, 0.06, 0, 'body');
    blk(head, 0.32, 0.02, 0.3, mats.accent, 0, 0.13, 0, 'body');   // the brim
    blk(head, 0.2, 0.03, 0.02, mats.ink, 0, 0.07, 0.12, 'body'); eye = blk(head, 0.07, 0.02, 0.02, mats.eye, -0.04, 0.07, 0.128, 'body');
    cyl(head, 0.03, 0.1, mats.metalD, 0.15, 0.08, 0.06, 'body', 'z', 8); blk(head, 0.03, 0.03, 0.02, mats.glass, 0.15, 0.08, 0.115, 'body');   // rangefinder
    for (const [x, h] of [[-0.09, 0.34], [-0.05, 0.24], [0.08, 0.28]]) cyl(head, 0.007, h, mats.metal, x, 0.14 + h / 2, -0.08, 'body', 'y', 4);
  } else if (kind === 'hound') {
    pr(head, [0.18, 0.2, 0.15, 0.16, 0.12], mats.paint, 0, 0.06, 0, 'body');
    pr(head, [0.12, 0.2, 0.08, 0.16, 0.07, 0.02], mats.paint2, 0, 0.05, 0.15, 'body');   // snout
    blk(head, 0.1, 0.02, 0.16, mats.metalD, 0, 0.01, 0.16, 'body');   // jaw
    for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 3; j++) blk(head, 0.012, 0.02, 0.012, mats.metal, k * 0.035, 0.0, 0.1 + j * 0.05, 'body');
    blk(head, 0.15, 0.022, 0.02, mats.ink, 0, 0.1, 0.085, 'body'); eye = blk(head, 0.035, 0.018, 0.02, mats.eye, -0.04, 0.1, 0.095, 'body'); blk(head, 0.035, 0.018, 0.02, mats.eye, 0.04, 0.1, 0.095, 'body');
    for (const s of [-1, 1]) pr(head, [0.06, 0.06, 0.005, 0.02, 0.16, -0.04], mats.paint, s * 0.07, 0.19, -0.03, 'body', [0, 0, s * -0.25]);   // ears
  } else if (kind === 'cobra') {
    pr(head, [0.15, 0.2, 0.1, 0.14, 0.12, 0.02], mats.paint, 0, 0.06, 0, 'body');
    blk(head, 0.12, 0.02, 0.02, mats.ink, 0, 0.085, 0.1, 'body'); eye = blk(head, 0.05, 0.016, 0.02, mats.eye, 0, 0.085, 0.108, 'body');
    for (const s of [-1, 1]) { pr(head, [0.02, 0.06, 0.02, 0.02, 0.3, 0, s * 0.08], mats.accent, s * 0.12, 0.08, -0.08, 'body', [0, 0, s * -1.0]); blk(head, 0.01, 0.2, 0.01, mats.trim, s * 0.15, 0.1, -0.06, 'body', [0, 0, s * -1.0]); }   // the hood
  } else if (kind === 'crown') {
    pr(head, [0.26, 0.24, 0.26, 0.24, 0.12], mats.paint, 0, 0.06, 0, 'body');
    for (const [x, z] of [[-0.1, 0.09], [0, 0.09], [0.1, 0.09], [-0.1, -0.09], [0.1, -0.09]]) blk(head, 0.05, 0.05, 0.05, mats.paint2, x, 0.145, z, 'body');   // battlements
    blk(head, 0.24, 0.028, 0.02, mats.ink, 0, 0.07, 0.122, 'body'); eye = blk(head, 0.16, 0.016, 0.02, mats.eye, 0, 0.07, 0.13, 'body');
    blk(head, 0.28, 0.015, 0.26, mats.trim, 0, 0.12, 0, 'body');
  } else if (kind === 'proto') {
    pr(head, [0.12, 0.2, 0.1, 0.16, 0.1, 0.02], mats.paint, 0, 0.05, 0, 'body');
    cyl(head, 0.04, 0.08, mats.metalD, 0, 0.11, 0.06, 'body', 'z', 8); eye = blk(head, 0.03, 0.03, 0.02, mats.eye, 0, 0.11, 0.105, 'body');   // the single lens
    for (const s of [-1, 1]) { blk(head, 0.012, 0.012, 0.2, mats.metal, s * 0.07, 0.15, -0.02, 'body'); blk(head, 0.02, 0.05, 0.04, mats.trim, s * 0.07, 0.05, 0.08, 'body'); }
    cyl(head, 0.006, 0.26, mats.metal, 0.05, 0.25, -0.08, 'body', 'y', 4);
  } else if (kind === 'dome') {
    cyl(head, 0.15, 0.1, mats.paint, 0, 0.05, 0, 'body', 'y', 12, 0.16); cyl(head, 0.11, 0.06, mats.paint2, 0, 0.13, 0, 'body', 'y', 12, 0.15);
    for (const x of [-0.06, 0, 0.06]) { blk(head, 0.035, 0.03, 0.02, mats.ink, x, 0.06, 0.15, 'body'); }
    eye = blk(head, 0.024, 0.016, 0.02, mats.eye, 0, 0.06, 0.158, 'body'); blk(head, 0.024, 0.016, 0.02, mats.eye, -0.06, 0.06, 0.158, 'body'); blk(head, 0.024, 0.016, 0.02, mats.eye, 0.06, 0.06, 0.158, 'body');
    blk(head, 0.33, 0.015, 0.02, mats.trim, 0, 0.1, 0.14, 'body');
  } else if (kind === 'bulldog') {
    pr(head, [0.26, 0.22, 0.24, 0.2, 0.1], mats.paint, 0, 0.06, 0, 'body');
    blk(head, 0.22, 0.05, 0.03, mats.grille, 0, 0.025, 0.12, 'body');   // grille jaw
    blk(head, 0.2, 0.025, 0.02, mats.ink, 0, 0.085, 0.112, 'body'); eye = blk(head, 0.04, 0.018, 0.02, mats.eye, -0.05, 0.085, 0.12, 'body'); blk(head, 0.04, 0.018, 0.02, mats.eye, 0.05, 0.085, 0.12, 'body');
    blk(head, 0.28, 0.03, 0.04, mats.trim, 0, 0.12, 0.08, 'body');
  } else { // knight
    pr(head, [0.18, 0.2, 0.14, 0.16, 0.14], mats.paint, 0, 0.07, 0, 'body');
    pr(head, [0.15, 0.05, 0.1, 0.03, 0.1, 0.03], mats.accent, 0, 0.05, 0.11, 'body');   // faceplate
    blk(head, 0.14, 0.015, 0.02, mats.ink, 0, 0.1, 0.1, 'body'); eye = blk(head, 0.11, 0.012, 0.02, mats.eye, 0, 0.1, 0.106, 'body');
    blk(head, 0.012, 0.08, 0.02, mats.ink, 0, 0.06, 0.13, 'body');
    for (const s of [-1, 1]) pr(head, [0.03, 0.1, 0.008, 0.03, 0.3, -0.1], mats.trim, s * 0.05, 0.25, -0.02, 'body', [0, 0, s * -0.15]);   // crest blades
  }
  return eye;
}
