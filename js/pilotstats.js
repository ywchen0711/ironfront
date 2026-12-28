// 駕駛員的個人能力：射擊、格鬥、智力、操作、運氣，以及六類武器的熟練度。
// 能力值 = 10 + 2 ×（等級 + 天賦）；戰鬥公式用的是「等級 + 天賦」這個點數，天賦 0 的人和以前只看等級時完全一樣。
// 運氣不隨等級成長（1–20，8 是普通）。熟練度靠使用累積：E D C B A S，C 是標準。

export const STATS = [
  { k: 'sht', zh: '射擊', en: 'Shooting', note: '近、中距離火器的命中' },
  { k: 'mel', zh: '格鬥', en: 'Melee', note: '格鬥武器的命中與威力' },
  { k: 'int', zh: '智力', en: 'Intellect', note: '飛彈與砲擊的命中、技能發動率' },
  { k: 'ctl', zh: '操作', en: 'Handling', note: '迴避' },
  { k: 'luk', zh: '運氣', en: 'Luck', note: '爆擊率、被爆擊率' },
];
export const PROF = {
  gun: { zh: '機槍', en: 'Guns', fams: ['mg', 'smg', 'hmg', 'chaingun', 'autocannon', 'flak'] },
  rifle: { zh: '步槍', en: 'Rifles', fams: ['rifle', 'sniper', 'amr', 'rail'] },
  close: { zh: '近距火器', en: 'Close-range', fams: ['shotgun', 'flamer', 'grenade', 'bazooka'] },
  missile: { zh: '飛彈火箭', en: 'Missiles', fams: ['rocket', 'missile', 'hmissile', 'aamissile', 'cluster', 'atgm', 'sam', 'rocketpod'] },
  artillery: { zh: '砲擊', en: 'Artillery', fams: ['mortar', 'howitzer', 'cannon'] },
  melee: { zh: '格鬥武器', en: 'Melee', fams: ['rod', 'knuckle', 'axe', 'blade', 'hammer', 'pile'] },
};
export const PROF_KEYS = Object.keys(PROF);
export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
export const RANK_PTS = [0, 40, 120, 260, 480, 800]; // 升到該級需要的累積點數
const FAM2 = {}; for (const [g, p] of Object.entries(PROF)) for (const f of p.fams) FAM2[f] = g;
export function profGroup(w) {
  if (!w) return 'gun';
  if (w.id === 'FIST' || w.cat === 'melee') return 'melee';
  if (FAM2[w.fam]) return FAM2[w.fam];
  return w.indirect ? 'artillery' : w.cat === 'long' ? 'missile' : 'gun';
}
export const rankOf = (pts) => { let r = 0; for (let i = 0; i < RANK_PTS.length; i++) if (pts >= RANK_PTS[i]) r = i; return r; };
// 每高（低）標準 C 一級：命中 ±3、威力 ±4%
export const PROF_ACC = 3, PROF_DMG = 0.04;

// 天賦：sht mel int ctl（加在等級上）、luk（運氣本身）、prof（起始熟練度，沒寫的是 C）
const T = (sht, mel, int, ctl, luk, prof = {}) => ({ sht, mel, int, ctl, luk, prof });
export const TALENT = {
  ron: T(2, 3, 2, 2, 12, { melee: 'B', gun: 'B', rifle: 'B' }),
  mia: T(3, -2, 4, 1, 10, { rifle: 'B', missile: 'B', melee: 'D' }),
  karl: T(0, 2, -1, -1, 7, { close: 'A', melee: 'B', rifle: 'D' }),
  lena: T(5, -2, 3, 2, 9, { rifle: 'A', melee: 'E', close: 'D' }),
  duke: T(2, 1, 0, -2, 5, { gun: 'A', missile: 'B' }),
  sora: T(3, -3, 2, 5, 9, { gun: 'B', missile: 'A', melee: 'E' }),
  greta: T(3, -1, 2, 0, 6, { artillery: 'A', gun: 'B', melee: 'D' }),
  pip: T(0, 1, -1, 3, 4, { gun: 'C', melee: 'C', missile: 'D' }),
  ivo: T(1, -3, 6, -2, 8, { artillery: 'S', gun: 'C', melee: 'E' }),
  anya: T(6, -1, 3, 3, 10, { rifle: 'S', missile: 'B', melee: 'D' }),
  tomas: T(2, -3, 5, 0, 8, { gun: 'A', missile: 'A', melee: 'E' }),
  hound: T(3, 6, 2, 3, 11, { melee: 'S', gun: 'A', missile: 'B' }),
  elise: T(-2, -3, 5, 0, 15, { melee: 'E' }),
  vet: T(1, 1, 0, 1, 8),
  veit: T(2, 0, 1, 0, 7, { rifle: 'B' }),
  rask: T(2, 1, 3, 0, 9, { rifle: 'B', missile: 'B' }),
  wraith: T(2, -3, 2, 4, 9, { gun: 'A', missile: 'A' }),
  brann: T(2, 0, 3, -2, 8, { artillery: 'A', gun: 'B' }),
  viper: T(2, 4, 1, 6, 10, { melee: 'A', gun: 'B' }),
  sayer: T(2, 0, 4, -1, 9, { gun: 'A', artillery: 'B', missile: 'B' }),
  kessler: T(2, 3, 2, 0, 6, { gun: 'A', melee: 'A', missile: 'B' }),
  proto: T(4, 2, 4, 2, 8, { rifle: 'A', melee: 'B' }),
  halden: T(4, 4, 5, 3, 14, { rifle: 'S', melee: 'A', missile: 'A', gun: 'A' }),
};
const NONE = T(0, 0, 0, 0, 8);
export const talentOf = (pilot) => TALENT[pilot] || NONE;
// 起始熟練度點數（存檔裡沒有時用）
export function startProf(pilot) {
  const t = talentOf(pilot), out = {};
  for (const g of PROF_KEYS) out[g] = RANK_PTS[RANKS.indexOf(t.prof[g] || 'C')];
  return out;
}
// 戰鬥公式用的點數：等級 + 天賦（運氣直接是運氣）
export function statPts(u, k) {
  const t = talentOf(u.pilot);
  return k === 'luk' ? t.luk : (u.lv || 1) + t[k];
}
// 畫面上顯示的能力值
export const statShow = (u, k) => (k === 'luk' ? statPts(u, k) : Math.max(1, 10 + 2 * statPts(u, k)));
export function profRank(u, g) { const p = (u.prof || startProf(u.pilot))[g]; return rankOf(p ?? RANK_PTS[2]); }
