/* 起伏は点対称。g は重力の倍率、nav は歩いて回る床の上限 */
const MAPS = {
  /* 球技の専用。マップの一覧には出さない */
  dome: {
    name: '競技場',
    hide: true,
    in: 2.4,
    make: mkDome,
    lim: 198,
    ring: 900,
    g: 1,
    cap: 102,
    nav: 2,
    start: [0, 0, 78],
    heals: [
      [0, 118, 1],
      [0, -118, 1],
      [-84, 0, 1]
    ],
    spots: [
      [0, 78, 0, -78],
      [30, 78, -30, -78],
      [-30, 78, 30, -78]
    ],
    sky: 0,
    fog: ['#1c2838', 300, 1200],
    hemi: ['#f0f5ff', '#9aa6b8', 3.3],
    sun: ['#fff6e6', 1.6],
    dir: [-0.3, 0.9, 0.35],
    rail: () => false
  },
  /* レースの専用 */
  sea: {
    name: '海上コース',
    hide: true,
    in: 2.6,
    make: mkSea,
    lim: 900,
    ring: 2000,
    g: 1,
    cap: 178,
    nav: 60,
    start: [-420, 50, 780],
    heals: [
      [880, 880, 1],
      [-880, -880, 1],
      [880, -880, 1]
    ],
    spots: [
      [-420, 770, -420, 790],
      [-420, 770, -420, 790],
      [-420, 770, -420, 790]
    ],
    sky: 2,
    fog: ['#b9d3da', 700, 2600],
    hemi: ['#eaf4fa', '#6f9aa2', 1.9],
    sun: ['#fff0d2', 3],
    dir: [-0.5, 0.62, 0.45],
    rail: () => false
  },
  /* バトロワの専用。big=広いマップ */
  isle: {
    name: '大孤島',
    hide: true,
    in: 3.4,
    make: mkIsle,
    big: true,
    lim: 1000,
    ring: 1500,
    g: 1,
    cap: 340,
    nav: 60,
    start: [300, 0, 500],
    heals: [
      [0, 0, 1],
      [470, -260, 1],
      [-470, 260, 1]
    ],
    spots: [
      [300, 420, -300, -420],
      [250, 480, -250, -480],
      [620, -420, -620, 420]
    ],
    sky: 0,
    fog: ['#c2d0d2', 420, 1900],
    hemi: ['#ecf3f5', '#7f8a5e', 1.85],
    sun: ['#fff1d2', 2.9],
    dir: [-0.5, 0.66, 0.5],
    dust: '#b8a67e',
    rail: () => false
  },
  city: {
    name: '市街地',
    in: 3.7,
    make: mkCanal,
    lim: 545,
    ring: 820,
    g: 1,
    cap: 340,
    nav: 2,
    start: [180, 0, 400],
    heals: [
      [0, 0, -20],
      [0, 374, 1],
      [0, -374, 1]
    ],
    spots: [
      [180, 360, -180, -360],
      [360, 200, -360, -200],
      [-180, 360, 180, -360]
    ],
    sky: 0,
    fog: ['#b4bfc0', 420, 1900],
    hemi: ['#e2ecf0', '#77756a', 2],
    sun: ['#fff3de', 2.8],
    dir: [-0.5, 0.66, 0.56],
    rail: canalRail
  },
  /* 平らな地面と広い道。lim=広さ、ring=リングの最初の半径(隅まで届く大きさ) */
  towers: {
    name: 'ビル街',
    in: 2,
    make: mkTowers,
    lim: 560,
    ring: 860,
    g: 1,
    cap: 380,
    nav: 1,
    start: [100, 0, 300],
    heals: [
      [0, 0, 27],
      [0, -310, 1],
      [0, 310, 1]
    ],
    spots: [
      [-300, -300, 300, 300],
      [300, -330, -300, 330],
      [-300, 0, 300, 0]
    ],
    sky: 2,
    fog: ['#d8c3a4', 560, 2300],
    hemi: ['#e6ecf2', '#8b7f72', 1.7],
    sun: ['#ffe2b4', 3.0],
    dir: [-0.55, 0.6, 0.58],
    rail: p => p.y < 3
  },
  /* 本物の地図データから。交差点へ向かって下る坂の街 */
  shibuya: {
    name: '渋谷',
    in: 2,
    make: mkShibuya8m,
    g: 1,
    cap: 260,
    nav: 1,
    start: [-12, 0, -20],
    heals: [
      [-12, -48, 1],
      [164, -190, 1],
      [-58, 236, 1]
    ],
    spots: [
      [267, -113, 11, 183],
      [-192, -92, 309, -276],
      [114, 204, 319, -223]
    ],
    sky: 3,
    fog: ['#3a3450', 380, 1500],
    hemi: ['#a9b6e8', '#9a7280', 1.7],
    sun: ['#cdd4ff', 1.5],
    dir: [-0.55, 0.62, 0.5],
    rail: () => false
  },
  wild: {
    name: '荒野',
    in: 3,
    make: mkCanyon,
    lim: 545,
    ring: 820,
    g: 1,
    cap: 300,
    nav: 112,
    start: [CANYON.cx(330), 0, 380],
    heals: [
      [0, 0, 1],
      [CANYON.cx(-236), -236, 1],
      [CANYON.cx(236), 236, 1]
    ],
    spots: [
      [CANYON.cx(-380), -380, CANYON.cx(380), 380],
      [400, -110, -400, 110],
      [CANYON.cx(290), 290, CANYON.cx(-290), -290]
    ],
    sky: 2,
    fog: ['#e0b98a', 420, 2000],
    hemi: ['#e4e6ea', '#a5764c', 1.75],
    sun: ['#ffe2b6', 3.1],
    dir: [-0.62, 0.6, 0.38],
    rail: canyonRoad
  },
  jungle: {
    name: 'ジャングル',
    in: 2.4,
    make: mkJungle,
    lim: 545,
    ring: 820,
    g: 1,
    cap: 280,
    nav: 60,
    start: [190, 0, 160],
    heals: [
      [138, -96, 1],
      [-138, 96, 1],
      [0, 0, 16]
    ],
    spots: [
      [190, 160, -190, -160],
      [-150, 330, 150, -330],
      [250, -60, -250, 60]
    ],
    sky: 2,
    fog: ['#b9c4a0', 150, 900],
    hemi: ['#dcead0', '#5c6b40', 1.7],
    sun: ['#fff0c4', 2.7],
    dir: [-0.45, 0.72, 0.5],
    dust: '#a8987a',
    leaf: '#6f9a48',
    wet: JUNGLE.wet,
    rail: () => false
  },
  yama: {
    name: '雪山の基地',
    in: 2.3,
    make: mkYama,
    lim: 545,
    ring: 820,
    g: 1,
    cap: 300,
    nav: 30,
    start: [370, 0, 170],
    heals: [
      [0, 0, 1],
      [118, -52, 70],
      [-118, 52, 70]
    ],
    spots: [
      [370, 170, -370, -170],
      [0, 420, 0, -420],
      [400, -130, -400, 130]
    ],
    sky: 0,
    fog: ['#c3d0df', 260, 1500],
    hemi: ['#e6f0fb', '#8f9db2', 1.75],
    sun: ['#fff4e0', 2.5],
    dir: [-0.6, 0.5, 0.45],
    dust: '#eef3f8',
    leaf: '#dfe8f0',
    rail: () => false
  },
  moon: {
    name: '月面',
    in: 3.3,
    make: mkCrater,
    lim: 545,
    ring: 820,
    g: 0.42,
    cap: 330,
    nav: 4,
    start: [300, 0, 300],
    heals: [
      [0, 0, -50],
      [258, 0, 4],
      [-258, 0, 4]
    ],
    spots: [
      [330, 60, -330, -60],
      [40, 330, -40, -330],
      [-250, 330, 250, -330]
    ],
    sky: 1,
    fog: ['#090b11', 700, 2600],
    hemi: ['#93a5cc', '#5a5b64', 1.05],
    sun: ['#ffffff', 3.7],
    dir: [-0.62, 0.5, 0.5],
    rail: () => false
  },
  /* 地面なし。zero があると、動きは src/game/zero.js に切り替わる */
  orbit: {
    name: '宇宙空間',
    zero: true,
    in: 1,
    make: mkOrbit,
    lim: 545,
    ring: 820,
    g: 0,
    low: -20,
    cap: 340,
    nav: 150,
    start: [-190, 150, -110],
    heals: [
      [34, 126, 48.4],
      [-34, -126, 48.4],
      [0, 0, 150]
    ],
    spots: [
      /* 後ろ60mと正面220mに、機体の太さ以上の空きがある所だけ */
      [-300, -200, 300, 200],
      [-440, 330, 440, -330],
      [300, 330, -300, -330]
    ],
    sky: 1,
    fog: ['#090b11', 900, 3200],
    hemi: ['#9db0d8', '#5c5f70', 1.45],
    sun: ['#fffaf0', 3.6],
    dir: [-0.62, 0.5, 0.5],
    rail: () => false
  },
  /* 沈んだ艦隊。船の中の通路を抜けて戦う */
  grave: {
    name: '艦の墓場',
    zero: true,
    in: 1,
    make: mkGrave,
    lim: 545,
    ring: 820,
    g: 0,
    low: -20,
    cap: 340,
    nav: 150,
    start: [-60, 150, -250],
    heals: [
      [210, 60, 146],
      [-210, -60, 146],
      [0, 0, 254]
    ],
    spots: [
      [-430, 60, 430, -60],
      [-430, 330, 430, -330],
      [330, 330, -330, -330]
    ],
    sky: 1,
    fog: ['#170d10', 700, 2800],
    hemi: ['#e8bda6', '#5c6080', 2.3],
    sun: ['#ffb27a', 3.9],
    dir: [0.7, 0.34, 0.5],
    rail: () => false
  },
  /* 中がくりぬかれた小惑星 */
  fort: {
    name: '岩の要塞',
    zero: true,
    in: 1,
    make: mkFort,
    lim: 545,
    ring: 820,
    g: 0,
    low: -70,
    cap: 400,
    nav: 150,
    start: [-330, 150, -200],
    heals: [
      [32, 0, 230],
      [120, 0, 142],
      [-120, 0, 142]
    ],
    spots: [
      [-430, 60, 430, -60],
      [-400, 330, 400, -330],
      [330, 330, -330, -330]
    ],
    sky: 1,
    fog: ['#0a1018', 800, 3000],
    hemi: ['#bcdce6', '#66707e', 2.1],
    sun: ['#f2f8ff', 3.4],
    dir: [-0.5, 0.62, -0.45],
    rail: () => false
  }
};
const WORLD = {},
  onMap = [],
  ENV = { fog: '#aab2b4', near: 190, far: 1180 },
  G0 = TUNE.gravity;
let mapId = '',
  MP = MAPS.city;
function buildMap(id) {
  if (WORLD[id]) return WORLD[id];
  const g = new T.Group(),
    w = (WORLD[id] = { g, solids: [], roofs: [], h: null, top: 0 });
  seed = 11;
  const q = MAPS[id].make(g, w.solids, w.roofs);
  if (q) Object.assign(w, q);
  if (g.userData.dirt) w.dirt = g.userData.dirt;
  g.visible = false;
  scene.add(g);
  return w;
}
function setMap(id) {
  if (id === mapId || !Object.hasOwn(MAPS, id)) return;
  const w = buildMap(id);
  mapId = id;
  MP = MAPS[id];
  LIM = MP.lim || 374;
  for (const k in WORLD) WORLD[k].g.visible = k === id;
  solids.length = roofs.length = 0;
  for (const b of w.solids) solids.push(b);
  for (const b of w.roofs) roofs.push(b);
  balls.length = 0;
  for (const b of w.balls || []) balls.push(b);
  GH.on = !!w.h;
  GH.h = w.h;
  GH.f = w.f || null;
  GH.top = w.top;
  GH.u = w.u || null;
  GH.fl = w.fl;
  GH.ce = w.ce;
  TUNE.gravity = G0 * MP.g;
  [ENV.fog, ENV.near, ENV.far] = MP.fog;
  hemi.color.set(MP.hemi[0]);
  hemi.groundColor.set(MP.hemi[1]);
  hemi.intensity = MP.hemi[2];
  sun.color.set(MP.sun[0]);
  sun.intensity = MP.sun[1];
  sunDir.set(...MP.dir).normalize();
  sky.material.uniforms.s.value.copy(sunDir);
  sky.material.uniforms.k.value = MP.sky;
  for (const f of onMap) f();
}
const freeSpot = (x, z, y) => !solids.some(b => b.h > y + 1 && (b.y0 || 0) < y + 20 && inB(b, x, z, 8));
/* 選んだマップ。rand はおまかせ */
let pickMap = 'city';
try {
  const v = localStorage.getItem('hako-map');
  if (v === 'rand' || Object.hasOwn(MAPS, v)) pickMap = v;
} catch {}
/* 試合のマップ。投票で決まった所(ref.want) */
const mapFor = () => (net.on && (modeOf().map || (Object.hasOwn(MAPS, ref.want) && ref.want))) || mapId || 'city';
/* 保存してあったマップで開く。万一建てられなくても、ゲームは止めずに市街地で開く */
try {
  setMap(pickMap === 'rand' ? 'city' : pickMap);
} catch (e) {
  console.error(e);
  pickMap = 'city';
  setMap('city');
}
/* 端に近づくと見える赤い壁 */
const EDGE = [-1, 1].flatMap(q =>
  [0, 1].map(v => {
    const o = mesh(
      new T.PlaneGeometry(780, 520),
      new T.MeshBasicMaterial({
        color: '#ff5a3c',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: T.DoubleSide,
        fog: false
      }),
      false
    );
    if (v) o.rotation.y = PI / 2;
    o.userData = { q, v };
    scene.add(o);
    return o;
  })
);
/* 回復スポット */
const HEALS = MP.heals.map(([x, z]) => {
  const o = new T.Group(),
    m = new T.MeshBasicMaterial({ color: '#5dffa0' }),
    c = new T.Group();
  c.add(mesh(new T.BoxGeometry(2, 6, 2), m, false), mesh(new T.BoxGeometry(6, 2, 2), m, false));
  c.position.y = 8;
  const g = glow0('#5dffa0');
  g.position.y = 8;
  const b = mesh(new T.CylinderGeometry(6, 6, 0.8, 24), new T.MeshLambertMaterial({ color: '#2f8f62' }), false);
  b.position.y = 0.4;
  o.add(c, g, b);
  o.position.set(x, 0, z);
  scene.add(o);
  return { x, z, y: 0, c, g, o };
});
/* 起動した時のマップにも合わせるので、作った直後に1回呼ぶ */
const setEdge = () => {
  for (const o of EDGE) {
    const { q, v } = o.userData;
    o.position.set(v ? q * (LIM + 7) : 0, 120, v ? 0 : q * (LIM + 7));
    o.scale.x = LIM / 374;
  }
};
setEdge();
onMap.push(setEdge);
const setHeals = () =>
  HEALS.forEach((h, i) => {
    const q = MP.heals[i];
    [h.x, h.z] = q;
    h.y = MP.zero ? q[2] : floorAt(h.x, h.z, q[2] === undefined ? 8 + GH.top : q[2], 1);
    h.o.position.set(h.x, h.y, h.z);
  });
onMap.push(setHeals, wreckReset);
