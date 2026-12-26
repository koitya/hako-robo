{
  const c = location.hash.slice(1).toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(c)) {
    $('code').value = c;
    setTimeout(() => {
      show('match');
      say('合言葉 ' + c + ' の部屋に招待されてる。「入る」を押してね');
    });
  }
}
$('gB').style.strokeDasharray = $('gA').style.strokeDasharray = '100 200';
$('slots').innerHTML = [0, 1, 2, 3, 4].map(i => `<div id="sl${i}" data-n="${i + 1}"></div>`).join('');
const svg = d => `<svg viewBox="0 0 70 27"><path d="${d}"/></svg>`,
  ICON = {
    mg: svg('M1 9h11V6h20v3h8v2h16V9h6v2h6v3h-6v2h-6v-2H40v2h-6v9H20v-9h-3l-3 6H9l2-6H1z'),
    smg: svg('M4 8h12V5h22v3h10v2h8v3h-8v2H36v11h-6V15h-6l-3 7h-5l2-7H8v3H4z'),
    burst: svg('M4 6h34V4h4v2h10v2h12v2H54v1h10v2H54v1h10v2H52v2H36l-3 7h-5l2-7H18v9h-7v-9H4z'),
    dmr: svg('M1 11h15l3-2h3V5h14v4h6v2h26v3H46v2h-9v7h-5v-7h-8l-3 6h-5l2-6H1z'),
    lmg: svg('M1 8h13V5h22v2h16v2h16v4H52v2H40v11H20V15h-4l-3 7H8l2-7H1z'),
    auto: svg('M2 8h14V6h20v2h30v7H40a8 8 0 1 1-13 0h-7l-3 7h-5l2-7H2z'),
    beam: svg('M2 10l10-5h26v2h28l3 3H40v3h29l-3 3H38v2H24l-3 6h-5l2-6H2z'),
    swarm: svg('M2 3h24v21H2zM30 4h22l8 3-8 3H30zM30 11h26l8 3-8 3H30zM30 18h22l8 3-8 3H30z'),
    drone: svg('M4 5h20v3H4zM46 5h20v3H46zM12 8h4v5h12l3-4h8l3 4h12V8h4v8H44l-4 6H30l-4-6H12z'),
    rifle: svg('M1 9h4l3 2h12V7h4V5h12v2h6v3h26v3H48v2H38l2 8h-7l-3-8h-6l-3 6h-5l2-6h-6l-4 4H1z'),
    bounce: svg('M2 8h20V5h10v3h10v3h22l-7-7h5l8 8v3l-8 8h-5l7-7H42v3h-9l-3 6h-7l2-6H14L5 24H2z'),
    revolver: svg('M10 8h14l3-3h12l3 3h24v5H42l-3 4H27l-2 2h-3l-5 7H7l6-12h-3z'),
    shotgun: svg('M2 8h66v4H46v2h20v4H32l-6 8h-7l3-8H12L4 23H2z'),
    sniper: svg('M1 12h20V5h20v4h-4v3h32v3H36v3h-8l-3 7h-6l2-7h-9L3 22H1z'),
    bazooka: svg('M2 6h5l3 2h44l4-3h8v15h-8l-4-3H38v8h-6v-8h-8v6h-5v-6h-9l-3 2H2z'),
    blade: svg('M2 11h14V7h4v4h42l6 3-6 3H20v4h-4v-4H2z'),
    uzi: svg('M4 2h22v3h6v3H20v2h-3v8h-5v-8H9v4H5v-5H4zM36 11h22v3h6v3H52v2h-3v8h-5v-8h-3v4h-4v-5h-1z'),
    mini: svg('M2 7h14l3-3h14v3h33v3H33v2h33v3H33v2h33v3H33v3H19l-3-3h-4v4H6v-4H2z'),
    pistol: svg('M14 7h38v7H34l-2 4h-7l-3 8h-9l4-12h-3z'),
    hammer: svg(
      'M2 12h5v3H2zM9 12h5v3H9zM16 12h5v3h-5zM23 12h5v3h-5zM30 12h5v3h-5zM40 6l5 2V2h5l1 5 6-3 3 4-4 4 7 2-1 5-6-1 2 6-5 2-3-5-4 4-4-3 2-5-6 1v-5l5-2-4-4z'
    ),
    charge: svg('M1 10h12V6h16v3h38v4H33v2h34v4H30v3h-7v4h-6v-4h-4v-4H1z'),
    pile: svg('M2 7h24v13H2zM28 9h9v9h-9zM39 12h20l9 1.5-9 1.5H39z'),
    dagger: svg('M4 6h9V3h3v3h14l5 2-5 2H16v3h-3v-3H4zM34 17h9v-3h3v3h16l5 2-5 2H46v3h-3v-3h-9z'),
    tackle: svg('M4 5h14l10 8-10 9H4l8-9zM24 5h14l10 8-10 9H24l8-9zM52 4h14v19H52z'),
    bash: svg('M22 2h26v14l-13 9-13-9zM4 8h12v3H4zM4 15h12v3H4z'),
    nade: svg('M28 6h5V2h12l5 7-3 2-5-5h-3a10 10 0 1 1-11 1z')
  };
/* 装備の選択 */
const kit = { mech: 'std', far: 'smg', near: 'shotgun', mel: 'own', nade: 'frag' };
try {
  const k = JSON.parse(localStorage.getItem('hako-kit') || '{}');
  if (Object.hasOwn(MECHS, k.mech) && k.mech !== 'cuo' && !MECHS[k.mech].pn) kit.mech = k.mech;
  for (const q in SL) if (SL[q].includes(k[q])) kit[q] = k[q];
  if (Object.hasOwn(NADES, k.nade)) kit.nade = k.nade;
} catch {}
/* 固有銃と同じ物や、2枠で同じ物は選べない。ぶつかったら別の銃にする */
function fixKit() {
  const g = MECHS[kit.mech].gun;
  for (const [a, b] of [
    ['far', 'near'],
    ['near', 'far']
  ])
    if (kit[a] === g || (a === 'near' && kit[a] === kit[b]))
      kit[a] = ['smg', 'shotgun', 'dmr', 'burst'].find(k => k !== g && k !== kit[b]);
}
function applyKit() {
  fixKit();
  skin(my, null);
  Object.assign(me, { hid: 0, hush: 0, ce: 1, drn: null, dcd: 0, pgt: 0, pgq: 0 });
  const M = MECHS[kit.mech];
  me.mech = kit.mech;
  me.slots = [M.gun, kit.far, kit.near, kit.mel === 'own' || M.dango ? M.mel : kit.mel, 'nade'];
  me.slot = me.gun = 0;
  me.back = null;
  me.spin = 0;
  me.wep = M.gun;
  me.nk = kit.nade;
  me.nn = NADES[kit.nade].n;
  for (const g of WK) if (WEAPONS[g].mag) me.mags[g] = WEAPONS[g].mag;
  aimN = false;
  my.ball.material.color.set(NADES[kit.nade].color);
  me.cs = 0;
  me.chip = null;
  me.wire = me.bell = null;
  me.rd = null;
  me.bow = null;
  me.bcd = me.xcd = 0;
  me.bq = 0;
  me.fo = 0;
  me.disc = false;
  me.s2 = me.sm = null;
  if (kit.mech === 'cus') cusKit();
}
const saveKit = () => {
    try {
      localStorage.setItem('hako-kit', JSON.stringify(kit));
    } catch {}
  },
  MK = Object.keys(MECHS).filter(k => k !== 'cuo' && !MECHS[k].pn);
const bar = (t, v, q) => `<span>${t}</span><i><u style="width:${v}%"></u></i><span>${q}</span>`,
  wline = (k, t) => `<div>${ICON[k]}<span><b>${t}: ${WEAPONS[k].name}</b>${WEAPONS[k].info}</span></div>`;
$('mt').innerHTML = MK.map(k => `<button data-v="${k}">${k === 'cus' ? 'カスタム' : MECHS[k].name}</button>`).join('');
const RG = { 近: '近距離', 中: '中距離', 遠: '遠距離' };
const SN = { far: ['2', '遠・中距離'], near: ['3', '近距離の銃'], mel: ['4', '近接'] },
  wk = (q, v) => (v === 'own' ? MECHS[kit.mech].mel : v);
let armSel = 'far';
/* 武器の分類。選ぶ画面はこの順に並ぶ */
const GRP = [
  ['連射', ['mg', 'rifle', 'smg', 'lmg', 'uzi', 'mini']],
  ['単発', ['pistol', 'revolver', 'burst', 'dmr', 'sniper']],
  ['散弾', ['shotgun', 'auto']],
  ['ビーム', ['beam', 'mega', 'charge']],
  ['特殊', ['bazooka', 'launcher', 'bounce', 'flamer']],
  ['近接', ['blade', 'saber', 'drill', 'hammer', 'pile']],
  ['その他', ['shield', 'none']]
];
const grouped = (ids, f) =>
  GRP.map(([n, l]) => [n, l.filter(k => ids.includes(k))])
    .filter(g => g[1].length)
    .map(([n, l]) => `<div class="gr"><h4>${n}</h4><div>${l.map(f).join('')}</div></div>`)
    .join('');
/* 数値から出す簡単なスペック: [名前, 棒の長さ0〜1, 表示] */
function specOf(k) {
  const w = WEAPONS[k],
    m = MEL[k];
  if (!w) return [];
  if (m) {
    const all = m.hits.reduce((a, h) => a + h.d, 0);
    return [
      ['威力', all / 88, m.hits.length > 1 ? `${m.hits.length}連撃で${all}` : k === 'pile' ? '一撃' : all],
      ['間合い', m.reach / 32, m.reach + 'm'],
      ['隙', (m.miss + m.cool) / 4, m.cool < 1.5 ? '小' : m.cool < 2 ? '中' : '大']
    ];
  }
  if (w.type === 'hammer')
    return [
      ['威力', 1, w.dmg],
      ['連射', 0.08, '溜め2秒'],
      ['射程', 0.25, '中']
    ];
  const d = w.rocket ? BLAST[w.blast || 'rocket'].dmg : k === 'launcher' ? LOB.gl.dmg : w.dmg * (w.burst || 1),
    n = k === 'mini' ? 20 : w.type === 'charge' ? 1 / w.time : 1 / (w.rate + (w.burst ? (w.burst - 1) * 0.07 : 0)),
    r = w.rocket || w.lob ? 220 : w.near;
  return [
    ['威力', d / 88, w.burst ? `${w.dmg}×${w.burst}` : d],
    ['連射', Math.sqrt(n / 20), n >= 1.5 ? `毎秒${Math.round(n)}発` : `${(1 / n).toFixed(1)}秒に1発`],
    ['射程', r / 300, r < 80 ? '近' : r < 200 ? '中' : '遠'],
    ['弾数', Math.sqrt(w.mag / 200), w.mag + '発']
  ];
}
const spec = k => {
  const s = specOf(k);
  return s.length
    ? `<span class="spec">${s.map(([n, v, t]) => `<span><i>${n}</i><u><s style="width:${Math.round(clamp(v, 0.06, 1) * 100)}%"></s></u><em>${t}</em></span>`).join('')}</span>`
    : '';
};
function drawArms() {
  if (kit.mech === 'cus') return drawArmsC();
  fixKit();
  const g = MECHS[kit.mech].gun,
    B = (q, v, x = '') => {
      const k = wk(q, v),
        own = q !== 'mel' && k === g,
        o = q !== 'mel' && kit[q === 'far' ? 'near' : 'far'] === v;
      return `<button data-s="${q}" data-v="${v}" aria-pressed="${kit[q] === v}"${own ? ' disabled' : ''} class="${o ? 'oth' : ''}">${ICON[k]}<span>${WEAPONS[k].name}</span></button>`;
    };
  $('ag').innerHTML =
    `<div class="two">${['far', 'near'].map((q, i) => `<button data-q="${q}" aria-pressed="${armSel === q}"><b>${i + 2}</b>${ICON[kit[q]]}<span>${WEAPONS[kit[q]].name}</span></button>`).join('')}</div><div class="pool">${grouped(POOL, v => B(armSel, v))}</div><div class="sg"><h3><b>4</b>近接</h3><div>${SL.mel
      .filter(v => v === 'own' || !MECHS[kit.mech].dango)
      .map(v => B('mel', v))
      .join('')}</div></div>`;
}
$('an').innerHTML = NK.map(k => `<button data-v="${k}">${NADES[k].name}</button>`).join('');
/* 格納庫 */
const hg = new T.Scene();
hg.background = new T.Color('#121828');
hg.fog = new T.Fog('#1a2338', 60, 190);
const hcam = new T.PerspectiveCamera(40, 1, 0.5, 400);
const hm = {
  pos: V(),
  vel: V(),
  yaw: 0,
  pitch: 0,
  face: 0,
  legYaw: 0,
  walk: 0,
  crouch: 0,
  recoil: 0,
  mel: null,
  ground: true,
  boost: false,
  jet: false,
  wep: 'bounce',
  mech: 'std',
  stun: 0,
  thr: 0,
  guard: false,
  sw: 0,
  rel: 0,
  ads: 0,
  ham: null,
  chg: 0
};
let hEye = 1,
  hT = 0,
  hFlash = 9,
  hSpin = 0,
  hLook = V(6, 10, 0),
  hPos = V(-2, 8, -40),
  drag = null,
  deciding = false;
const flare = glow('#8ffcff', 1),
  flareW = glow('#ffffff', 1),
  eyeL = new T.PointLight('#7ffff0', 0, 60, 1.6);
hg.add(flare, flareW, eyeL);
flare.visible = flareW.visible = false;
{
  const B = [],
    b = (w, h, d, x, y, z, c, ...q) => B.push([w, h, d, x, y, z, c, ...q]);
  b(150, 1, 150, 0, -0.5, 20, '#4a546c');
  for (let i = -7; i <= 7; i++) b(0.25, 0.06, 150, i * 10, 0.03, 20, '#3a435a');
  for (let i = 0; i < 14; i++) b(150, 0.06, 0.25, 0, 0.03, -50 + i * 10, '#3a435a');
  b(26, 0.5, 26, 0, 0.1, 0, '#2c3448');
  for (let i = 0; i < 26; i++) {
    const q = i % 2 ? '#ffc83d' : '#23222e';
    b(1, 0.2, 2, -12.5 + i, 0.42, -12, q);
    b(1, 0.2, 2, -12.5 + i, 0.42, 12, q);
    b(2, 0.2, 1, -12, 0.42, -12.5 + i, q);
    b(2, 0.2, 1, 12, 0.42, -12.5 + i, q);
  }
  b(150, 70, 2, 0, 35, 52, '#2b3650');
  for (const x of [-1, 1]) b(2, 70, 150, x * 62, 35, 20, '#27314a');
  b(150, 2, 150, 0, 66, 20, '#1a2236');
  for (const x of [-46, -31, 31, 46]) b(3, 70, 5, x, 35, 49, '#3b4866');
  for (let i = 0; i < 7; i++) b(130, 1.6, 1.6, 0, 60, -40 + i * 15, '#39455f');
  /* 整備用の足場。両脇から機体をはさむ */
  for (const x of [-1, 1]) {
    for (const z of [-5, 9]) b(1.4, 30, 1.4, x * 17, 15, z, '#c86a34');
    for (const y of [8, 16, 24]) {
      b(6, 0.7, 19, x * 16.5, y, 2, '#8a90a6');
      b(0.3, 2, 19, x * 13.7, y + 1.3, 2, '#ffc83d');
      for (const z of [-6, 2, 10]) b(0.3, 2, 0.3, x * 13.7, y + 1, z, '#c86a34');
    }
    b(5, 1.4, 1.4, x * 11, 17, 5, '#8a90a6');
    b(1.6, 2.4, 2.4, x * 8.6, 17, 5, '#5b6074');
    /* 人(1.8)で大きさを見せる */ for (const [y, z, c] of [
      [8.35, -3, '#ffc83d'],
      [16.35, 6, '#e8ecf4'],
      [0, -10, '#ffc83d']
    ])
      (b(0.7, 1.1, 0.5, x * (y ? 16.5 : 13.8), y + 1.2, z, c),
        b(0.45, 0.5, 0.45, x * (y ? 16.5 : 13.8), y + 2, z, '#e8b48f'),
        b(0.6, 0.8, 0.4, x * (y ? 16.5 : 13.8), y + 0.4, z, '#2f3b55'));
  }
  /* 奥の格納扉と隣の区画 */
  b(44, 46, 1, 0, 23, 50.6, '#36415e');
  for (let i = 0; i < 8; i++) b(44, 0.7, 1.4, 0, 3 + i * 6, 50.2, '#2a344e');
  for (const x of [-22, 22]) b(2.4, 48, 3, x, 24, 49.6, '#ffc83d');
  for (const x of [-40, 40]) {
    b(12, 20, 8, x, 10, 34, '#39455f');
    b(9, 9, 9, x * 0.86, 4.5, 14, '#4a5672');
    b(6, 5, 6, x * 0.86, 11.5, 14, '#c86a34');
    b(5, 3, 8, x * 0.9, 1.5, -12, '#ffc83d');
    b(3, 3.4, 3, x * 0.9, 4.6, -11, '#2f3b55');
  }
  for (const x of [-1, 1])
    for (let i = 0; i < 4; i++) b(1, 1, 70, x * (54 + i * 1.6), 30 + i * 3, 10, i % 2 ? '#c86a34' : '#5b6880');
  hg.add(mesh(boxes(B)));
  const L = (w, h, d, x, y, z, c) => {
    const o = mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, fog: false }), false);
    o.position.set(x, y, z);
    hg.add(o);
  };
  for (const x of [-24, 0, 24]) for (const z of [-10, 18]) L(12, 0.5, 2.4, x, 58, z, '#fff2d8');
  for (const x of [-1, 1])
    for (const y of [12, 20, 28]) L(0.4, 0.4, 17, x * 13.6, y - 4.6, 2, x > 0 ? '#5ff0e0' : '#ff9a4a');
  L(40, 0.6, 0.6, 0, 46.6, 49.4, '#ff9a4a');
  for (const x of [-1, 1]) L(0.5, 40, 0.5, x * 20, 22, 49.4, '#ff9a4a');
  const sign = canvas(512, 256, g => {
    g.fillStyle = '#36415e';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#e8ecf4';
    g.font = '900 190px "Dela Gothic One",sans-serif';
    g.textAlign = 'center';
    g.fillText('07', 256, 200);
  });
  const sg = new T.Mesh(new T.PlaneGeometry(28, 14), new T.MeshLambertMaterial({ map: sign }));
  sg.position.set(-8, 26, 49.4);
  sg.rotation.y = PI;
  hg.add(sg);
  hg.add(new T.HemisphereLight('#aebfe8', '#2a2f48', 1.5));
  const k = new T.SpotLight('#fff0d8', 5200, 130, 0.62, 0.5, 1.75);
  k.position.set(-22, 48, -34);
  k.target.position.set(0, 8, 0);
  k.castShadow = true;
  k.shadow.mapSize.set(2048, 2048);
  k.shadow.bias = -0.0008;
  k.shadow.normalBias = 0.3;
  hg.add(k, k.target);
  const a = new T.PointLight('#ff8a3c', 1500, 80, 1.7),
    c = new T.PointLight('#3fe8dc', 1300, 80, 1.7);
  a.position.set(-20, 18, 18);
  c.position.set(22, 20, 14);
  hg.add(a, c);
}
function enterHangar(v) {
  hT = 0;
  hFlash = 9;
  deciding = false;
  $('mok').disabled = $('aok').disabled = false;
  $('aback').hidden = net.on;
  hEye = v === 'mech' ? 0.12 : 1;
  my.root.visible = true;
  hm.mech = kit.mech;
  hm.wep = v === 'mech' ? MECHS[kit.mech].gun : kit.far;
  if (v === 'mech') hSpin = 2.6;
  hm.sl = 'right';
  hm.ads = 0;
  hm.bare = false;
  if (kit.mech === 'cus') {
    hm.wep = MECHS.cus.gun;
    if (v === 'arm') {
      armSel = 'far';
      CUI.hold('arm');
    }
  }
  if (v === 'arm') armInfo();
  if (v === 'cus') {
    hEye = 1;
    CUI.open();
  }
  drawPick();
}
function drawPick() {
  const M = MECHS[kit.mech];
  $('mn').textContent = kit.mech === 'cus' ? CUS.mine().name || 'カスタム' : M.name;
  CUI.quickList();
  $('mi').textContent = M.info;
  $('ms').innerHTML =
    bar('本体', (M.hp - Math.round(M.hp * BAR.part)) / 1.88, M.hp - Math.round(M.hp * BAR.part)) +
    bar('シールド', (M.hp * BAR.part) / 1.88, Math.round(M.hp * BAR.part)) +
    bar('速さ', (M.speed / 1.25) * 100, '×' + M.speed) +
    bar('ジャンプ', Math.min(100, M.jump * 49), '×' + M.jump) +
    bar('エネルギー', (M.tank || 1) * 80, Math.round((M.tank || 1) * 100) + '%');
  {
    const w = M.cus && CUS.load(CUS.mine().p);
    $('mw').innerHTML = w
      ? wline(w.a, 'メイン(前回)') +
        (w.c
          ? wline(w.c, 'サブ(前回)')
          : w.sh
            ? '<div>' + ICON.shield + '<span><b>サブ: 盾</b>右クリックで構えたまま撃てる</span></div>'
            : '') +
        (w.s ? wline(w.s, '肩') : '')
      : wline(M.gun, '銃') + wline(M.mel, '近接');
  }
  drawArms();
  {
    const u = !!M.cus;
    $('ag').hidden = false;
    $('aw').hidden = u;
    $('awc').hidden = !u;
  }
  $('a1').textContent = WEAPONS[M.gun].name;
  for (const [i, k] of [
    ['mt', 'mech'],
    ['an', 'nade']
  ])
    for (const b of $(i).children) b.setAttribute('aria-pressed', b.dataset.v === kit[k]);
}
const nadeInfo = () => `<span>${NADES[kit.nade].name}×${NADES[kit.nade].n}: ${NADES[kit.nade].info}</span>`;
/* 選ばなくても、マウスを乗せるだけでスペックが見える */
$('ag').addEventListener('pointerover', e => {
  const b = e.target.closest('button[data-v],button[data-c]');
  if (!b) return;
  if (b.dataset.c) infoC(b.dataset.c);
  else armInfo(wk(b.dataset.s, b.dataset.v));
});
$('ag').addEventListener('pointerleave', () => armInfo(kit[armSel]));
const armInfo = (g = kit.far) => {
  if (kit.mech === 'cus') return infoC();
  $('ad').innerHTML = `<b>${WEAPONS[g].name}</b>${spec(g)}<span>${WEAPONS[g].info}</span>${nadeInfo()}`;
};
function setMechPick(k, dir = 1) {
  if (deciding || scr !== 'mech') return;
  kit.mech = k;
  saveKit();
  hm.mech = k;
  hm.sl = 'right';
  hm.wep = MECHS[k].gun;
  hSpin = dir * 2.4;
  hEye = 0.12;
  audio();
  hiss('lowpass', 700, 200, 0.35, 0.35);
  tone('square', 150, 90, 0.12, 0.15);
  if (net.on) sendK();
  drawPick();
}
$('mt').onclick = e => {
  const b = e.target.closest('button');
  if (b) setMechPick(b.dataset.v);
};
$('prev').onclick = () => setMechPick(MK[(MK.indexOf(kit.mech) + MK.length - 1) % MK.length], -1);
$('next').onclick = () => setMechPick(MK[(MK.indexOf(kit.mech) + 1) % MK.length]);
$('ag').onclick = e => {
  const b = e.target.closest('button');
  if (!b || deciding) return;
  if (kit.mech === 'cus') {
    if (b.dataset.c) pickC(b.dataset.c);
    else {
      armSel = b.dataset.q;
      CUI.hold();
      hm.sw = 0.3;
      tone('square', 240, 380, 0.06, 0.1);
      drawPick();
      infoC();
      $('ag').querySelector(`[data-q=${armSel}]`).focus();
    }
    return;
  }
  if (b.dataset.q) {
    armSel = b.dataset.q;
    hm.wep = kit[armSel];
    hm.sw = 0.3;
    tone('square', 240, 380, 0.06, 0.1);
    drawPick();
    armInfo(kit[armSel]);
    $('ag').querySelector(`[data-q=${armSel}]`).focus();
    return;
  }
  const q = b.dataset.s,
    v = b.dataset.v;
  if (q !== 'mel') {
    const o = q === 'far' ? 'near' : 'far';
    if (kit[o] === v) kit[o] = kit[q];
  }
  kit[q] = v;
  hm.wep = wk(q, v);
  saveKit();
  hm.sw = 0.3;
  tone('square', 260, 520, 0.08, 0.12);
  drawPick();
  armInfo(wk(q, v));
  const n = document.querySelector(`#ag [data-s=${q}][data-v=${v}]`);
  if (n) n.focus();
};
$('an').onclick = e => {
  const b = e.target.closest('button');
  if (!b || deciding) return;
  kit.nade = b.dataset.v;
  saveKit();
  tone('square', 400, 600, 0.06, 0.1);
  drawPick();
  armInfo();
};
/* 決定: 目が光って起動 */
function eyeOn(big) {
  hFlash = 0;
  hEye = 1;
  tone('sine', 180, 1900, 0.42, 0.22);
  setTimeout(() => {
    tone('triangle', 2400, 1700, 0.7, 0.25);
    tone('sine', 70, 50, 0.8, 0.5);
    hiss('bandpass', 900, 3000, 0.35, 0.25);
  }, 330);
}
function decide() {
  if (deciding) return;
  if (scr === 'cus') show('mech');
  const s0 = scr;
  if (s0 !== 'mech' && s0 !== 'arm') return;
  deciding = true;
  audio();
  $('mok').disabled = $('aok').disabled = true;
  if (s0 === 'mech') {
    eyeOn();
    applyKit();
    if (net.on)
      setTimeout(() => {
        if (net.on && ref.phase === 'mech') iAmReady('mech');
      }, 1300);
    else
      setTimeout(() => {
        if (scr === 'mech' && solo) {
          show('arm');
        }
      }, 1300);
  } else {
    eyeOn();
    applyKit();
    if (net.on) {
      iAmReady('arm');
      if (!auto1) enter();
    } else {
      if (pickMap === 'rand') setMap(mapFor());
      enter();
    }
  }
}
/* マップ選び。部屋では、部屋を作った人が決める */
let wantD = '';
function drawMaps() {
  const g = net.on && !net.host,
    v = net.on ? ref.want : pickMap;
  wantD = ref.want;
  for (const p of document.querySelectorAll('.mpk')) {
    if (!p.children[1]) {
      for (const [k, n] of [...Object.entries(MAPS).map(([k, m]) => [k, m.name]), ['rand', 'おまかせ']]) {
        const b = document.createElement('button');
        b.dataset.m = k;
        b.textContent = n;
        b.onclick = () => chooseMap(k);
        p.append(b);
      }
      p.append(document.createElement('i'));
    }
    for (const b of p.querySelectorAll('button')) {
      b.setAttribute('aria-pressed', b.dataset.m === v);
      b.disabled = g;
    }
    p.lastChild.textContent = g ? '部屋を作った人が選ぶ' : '';
  }
}
function chooseMap(k) {
  if (deciding || (net.on && !net.host)) return;
  pickMap = k;
  try {
    localStorage.setItem('hako-map', k);
  } catch {}
  tone('square', 300, 500, 0.07, 0.1);
  if (net.on) {
    ref.want = k;
    share();
    warm();
  }
  drawMaps();
  if (!net.on && k !== 'rand')
    setTimeout(() => {
      if (!net.on && pickMap === k) setMap(k);
    }, 30);
}
/* 対戦中に引っかからないよう、使うマップを選択画面のうちに作っておく */
function warm() {
  const v = ref.want;
  let t = 900;
  for (const k in MAPS)
    if ((v === 'rand' || v === k) && !WORLD[k]) {
      timers.push(
        setTimeout(() => {
          if (PICKING()) buildMap(k);
        }, t)
      );
      t += 700;
    }
}
drawMaps();
$('mok').onclick = $('aok').onclick = decide;
$('aback').onclick = () => show('mech');
$('chg').onclick = () => {
  solo = true;
  show('mech');
  say('');
};
$('com').onclick = () => {
  $('lvs').hidden = !$('lvs').hidden;
};
for (const b of $('lvs').querySelectorAll('button'))
  b.onclick = () => {
    audio();
    $('lvs').hidden = true;
    comStart(+b.dataset.l);
  };
$('vs').onclick = () => {
  audio();
  show('match');
  say('');
};
$('how').onclick = () => {
  const h = $('keys').hidden;
  $('keys').hidden = !h;
  $('how').setAttribute('aria-expanded', h);
};
addEventListener('mousedown', e => {
  if ((hangar() && e.target === $('menu')) || (hangar() && e.target.tagName === 'SECTION')) drag = e.clientX;
});
addEventListener('mousemove', e => {
  if (drag !== null) {
    hm.yaw += (e.clientX - drag) * 0.008;
    drag = e.clientX;
  }
});
addEventListener('mouseup', () => (drag = null));
addEventListener('keydown', e => {
  if (playing || e.repeat || e.target.tagName === 'INPUT') return;
  if (scr === 'mech' && (e.code === 'ArrowLeft' || e.code === 'KeyA')) $('prev').click();
  if (scr === 'mech' && (e.code === 'ArrowRight' || e.code === 'KeyD')) $('next').click();
});
function hangarTick(dt) {
  hT += dt;
  time += dt;
  hFlash += dt;
  hSpin = damp(hSpin, 0, 4.2, dt);
  if (drag === null)
    hm.yaw +=
      Math.atan2(
        Math.sin((scr === 'cus' ? CUI.yaw() : scr === 'mech' ? 0.3 : 0.42) - hm.yaw),
        Math.cos((scr === 'cus' ? CUI.yaw() : scr === 'mech' ? 0.3 : 0.42) - hm.yaw)
      ) *
      (1 - Math.exp(-1.2 * dt));
  hm.sw -= dt;
  const y = hm.yaw;
  hm.yaw = y + hSpin;
  hm.face = hm.yaw;
  pose(my, hm, dt, false, 0, 0);
  hm.yaw = y;
  if (scr === 'cus') CUI.tick();
  my.root.visible = true;
  const narrow = innerWidth < 900,
    arm = scr === 'arm',
    P = arm
      ? V(-8, 13, -27)
      : V(
          -3,
          ['heavy', 'quad', 'cus', 'dango'].includes(kit.mech) ? 8 : 6.5,
          scr === 'cus' ? -46 : ['heavy', 'quad', 'cus', 'dango'].includes(kit.mech) ? -43 : -39
        ),
    K = arm ? V(narrow ? 2 : 7.5, 11, 0) : V(narrow ? 2 : 7.5, 10.2, 0);
  if (hFlash < 1.5 && scr === 'mech') {
    P.lerp(V(-2, 15.5, -19), 0.55);
    K.lerp(V(2, 14.6, 0), 0.7);
  }
  hPos.lerp(P, 1 - Math.exp(-3.4 * dt));
  hLook.lerp(K, 1 - Math.exp(-3.4 * dt));
  hcam.position.copy(hPos);
  hcam.position.x += Math.sin(hT * 0.4) * 0.5;
  hcam.aspect = innerWidth / innerHeight;
  hcam.fov = hcam.aspect < 1 ? 58 : 40;
  hcam.updateProjectionMatrix();
  hcam.lookAt(hLook);
  /* 目の光: じわっと点いて、横に伸びる閃光 */
  const f = hFlash,
    on = f < 1.5;
  let g = 0;
  if (on) g = f < 0.33 ? (f / 0.33) * 0.35 : Math.exp(-(f - 0.33) * 2.6);
  if (on && f > 0.3 && f < 0.4) g = 1.15;
  (my.eye.userData.m0 || my.eye.material).color
    .set(my.eye.userData.c)
    .multiplyScalar(on ? (f < 0.3 ? 0.2 + f * 2 : 1 + g) : hEye);
  const e = my.eye.getWorldPosition(tmp);
  const d = tmp2.copy(hcam.position).sub(e).normalize();
  for (const q of [flare, flareW]) {
    q.position.copy(e).addScaledVector(d, 1.6);
    q.visible = g > 0.02;
  }
  flare.scale.set(calm ? 8 : 6 + g * 40, 0.7 + g * 2, 1);
  flareW.scale.set(2 + g * 5.5, 1.4 + g * 3, 1);
  flare.material.opacity = Math.min(1, g * 1.1);
  flareW.material.opacity = Math.min(1, g);
  eyeL.position.copy(e).addScaledVector(d, 4);
  eyeL.intensity = calm ? g * 30 : g * 110;
}
