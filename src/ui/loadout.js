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
    gat: svg('M2 6h16V4h14v3h32v3H34v2h30v3H34v2h30v3H32v3H18v-3h-4l-3 4H6l2-5H2z'),
    coil: svg('M2 9h12V6h8v3h4V6h4v3h4V6h4v3h4V6h4v3h20v3H26v2h40v3H22l-3 7h-6l2-7H2z'),
    needle: svg(
      'M4 10h14V7h20v3h12v5H34l-3 8h-6l2-8H12v5H4zM22 1l3 6h-3zM28 1l3 6h-3zM34 1l3 6h-3zM54 11l14 1.5L54 14z'
    ),
    arc: svg('M2 9h22V6h12v4h14l8-5h8l-9 7 9 7h-8l-8-5H36v4H26l-3 6h-6l2-6H2zM62 10l4 2.5-4 2.5z'),
    kugi: svg('M6 5h30v3h14v3h10v3H50v3H36v2h-8l-3 6h-7l2-6h-4v4H8v-9H6zM10 1h16v3H10z'),
    mori: svg('M1 10h26V7h10v3h14V6l17 6.5L51 19v-4H37v3h-9l-3 7h-6l2-7H9l-4 4H1z'),
    mute: svg('M12 7h22v1h24v6H34v2h-4l-2 3h-5l-3 6h-8l4-10h-4z'),
    yumi: svg(
      'M1 11h44V9h14l9 3.5-9 3.5H45v-2H28l-3 8h-6l2-8H1zM44 1c6 3 8 7 8 11.5S50 21 44 24l-1-2c4-3 5-6 5-9.500S47 6 43 3z'
    ),
    futa: svg('M14 7h26v3h14v4H38v2h-6l-2 3h-5l-3 6h-8l4-10h-4zM16 11h30v1H16z'),
    bass: svg('M1 10h7v2h30V9l6-6 7 3 4-2 6 2-2 5 3 5-3 6-8 1-5-2-5 1-3-5v-3H8v2H1z'),
    uchi: svg('M1 13h12v-4h2v4c20 0 36-1 53-7-12 9-32 11-53 10v4h-2v-4H1z'),
    katana: svg('M1 14h13v-4h3v4c20 0 38-2 52-9-10 11-30 14-52 13v4h-3v-4H1z'),
    spear: svg('M1 12h42v-3l5-3 21 7.5L48 21l-5-3v-3H1z'),
    saw: svg(
      'M2 7h20v3h42a4 4 0 0 1 0 8H22v3H2zM26 7l2-3 2 3zM34 7l2-3 2 3zM42 7l2-3 2 3zM50 7l2-3 2 3zM26 21l2 3 2-3zM34 21l2 3 2-3zM42 21l2 3 2-3zM50 21l2 3 2-3z'
    ),
    kata: svg('M8 4l9 3 8 7 21-3 14 2v3l-14 2-19 3-9-4-7 8h-6l6-11-6-6z'),
    knuckle: svg('M10 6h12v5h2V6h10v5h2V6h10v5h2V7h9v13H46v3H18v-3h-8z'),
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
  if (Object.hasOwn(MECHS, k.mech) && k.mech !== 'cuo' && !hidM(k.mech)) kit.mech = k.mech;
  for (const q in SL) if (SL[q].includes(k[q])) kit[q] = k[q];
  if (Object.hasOwn(NADES, k.nade)) kit.nade = k.nade;
} catch {}
/* 固有銃と同じ物や、2枠で同じ物は選べない。ぶつかったら別の銃にする */
function fixKit() {
  const g = handM(kit.mech);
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
  me.slots = [handM(kit.mech), kit.far, kit.near, kit.mel === 'own' || M.dango || M.first ? M.mel : kit.mel, 'nade'];
  me.slot = me.gun = 0;
  me.back = null;
  me.spin = 0;
  me.wep = me.slots[0];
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
  me.fm = false;
  me.mk = me.mkc = 0;
  ptnOff(0);
  bunOff(0);
  me.spt = me.spc = 0;
  me.bnc = me.amp = me.apc = 0;
  me.tv = me.tvc = me.ec = me.epc = me.jam = 0;
  me.fcd = 0;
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
  MK = Object.keys(MECHS).filter(k => k !== 'cuo' && !hidM(k));
const wk = (q, v) => (v === 'own' ? MECHS[kit.mech].mel : v);
let armSel = 'far';
/* 武器の分類。選ぶ画面はこの順に並ぶ */
const GRP = [
  ['連射', ['mg', 'rifle', 'smg', 'lmg', 'uzi', 'gat', 'coil', 'needle', 'mini', 'kugi']],
  ['単発', ['pistol', 'mute', 'futa', 'revolver', 'burst', 'dmr', 'mori', 'yumi', 'sniper']],
  ['散弾', ['shotgun', 'auto']],
  ['ビーム', ['beam', 'mega', 'charge']],
  ['特殊', ['arc', 'bazooka', 'launcher', 'bounce', 'flamer']],
  ['近接', ['blade', 'saber', 'katana', 'uchi', 'bass', 'kata', 'spear', 'saw', 'knuckle', 'drill', 'hammer', 'pile']],
  ['その他', ['shield', 'none']]
];
/* 数値から出す簡単なスペック: [名前, 棒の長さ0〜1, 表示] */
function specOf(k) {
  const w = WEAPONS[k],
    m = MEL[k];
  if (!w) return [];
  if (m) {
    const all = m.hits.reduce((a, h) => a + h.d, 0);
    return [
      ['威力', all / 88, k === 'pile' ? '一撃' : all],
      ['連撃', m.hits.length / 6, m.hits.length + '回'],
      ['間合い', m.reach / 32, m.reach + 'm'],
      ['次まで', 1 - m.cool / 3.4, m.cool + '秒']
    ];
  }
  if (w.type === 'hammer')
    return [
      ['威力', 1, w.dmg],
      ['連射', 0.08, '溜め2秒'],
      ['射程', 0.25, '中']
    ];
  const d = w.rocket ? BLAST[w.blast || 'rocket'].dmg : k === 'launcher' ? LOB.gl.dmg : w.dmg * (w.burst || 1),
    n = w.spin ? 20 : w.type === 'charge' ? 1 / w.time : 1 / (w.rate + (w.burst ? (w.burst - 1) * 0.07 : 0)),
    r = w.rocket || w.lob ? 220 : w.near;
  return [
    ['威力', d / 88, w.burst ? `${w.dmg}×${w.burst}` : d],
    ['連射', Math.sqrt(n / 20), n >= 1.5 ? `毎秒${Math.round(n)}発` : `${(1 / n).toFixed(1)}秒に1発`],
    ['射程', r / 300, r < 80 ? '近' : r < 200 ? '中' : '遠'],
    ['弾数', Math.sqrt(w.mag / 200), w.mag + '発'],
    ['装填', 1 - w.reload / 4.6, w.reload + '秒']
  ];
}
const nadeSpec = k => {
  const n = NADES[k];
  return [
    ['威力', (n.dmg || 0) / 88, n.dmg ? (k === 'therm' ? '継続' : n.dmg) : 'なし'],
    ['広さ', (n.r || n.half * 2) / 105, (n.r || n.half * 2) + 'm'],
    ['個数', n.n / 4, n.n + '個']
  ];
};
/* ----- 機体のマーク(出撃の演出と同じ形)。破片が集まってはまる ----- */
const badge = k => {
  const M = LAUNCH.MK[k];
  return `<svg class="bdg" viewBox="-1.3 -1.3 2.6 2.6" style="--c:${M.c}" aria-hidden="true">${M.p
    .map((p, i) => {
      const c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
      return `<polygon points="${p.map(q => q.join()).join(' ')}" style="--i:${i};--x:${(c[0] * 0.9).toFixed(2)}px;--y:${(c[1] * 0.9).toFixed(2)}px"/>`;
    })
    .join('')}</svg>`;
};
/* 機体の短い紹介: [ひとこと, 押す所, 固有の能力] */
const INTRO = {
  std: ['何でもこなす、基準の機体', '自動', '赤熱化: 本体が半分を切ると8秒速くなる'],
  fast: ['一番速い偵察役。装甲は紙', 'C', '熱視界: 壁の向こうの相手が見える'],
  heavy: ['4本腕の巨体。硬くて鈍い', 'C', '装甲パージ: 傷ついたら脱いで、速い機体に'],
  guard: ['盾で受けながら攻める', '右 / C', '右クリックで盾、Cで盾投げと衝撃波'],
  lady: ['姿を消して近づく', 'C', '光学迷彩: 撃つと解ける'],
  quad: ['車輪で走る4本脚。地上で最速', '特徴', '高く跳べるが、噴射での上昇は苦手'],
  drone: ['自爆ドローンを飛ばして戦う', '特徴', '操縦している間、本体は動けない'],
  ace: ['弾をかわして攻めに転じる', 'C', '見切り: 押した瞬間だけかわす。成功すると加速'],
  edge: ['走り撃ちと斬り込み', '特徴', '空中のダッシュが一番伸びる'],
  proto: ['装甲を捨てた、骨組みの機体', 'C', 'EMP: 近くの相手のエネルギーと能力を止める'],
  patrol: ['丈夫で燃費がいい、現場の機体', '特徴', '近づいて釘打ち機で仕留める'],
  grunt: ['散弾で押し込む重歩兵', '特徴', '撃ち続けるほど連射が速くなる'],
  chief: ['鎧武者。硬くて鈍い', 'C', '装甲パージ: 傷ついたら脱いで、専用の刀を抜く'],
  diver: ['深海の分厚い殻。硬くて鈍い', 'C', '装甲パージ: 傷ついたら脱いで、速い機体に'],
  belle: ['回復しながら粘る', 'C', '鈴の花: 輪の中にいる間、回復する'],
  raid: ['使い捨ての装備で速攻', 'C', '腕の砲を2発。使い切るほど身軽になる'],
  saihyo: ['攻める時だけ鋭い', 'C', '砕氷前進: 正面を守りながら突っ込む'],
  kishi: ['板金で全身を固めた騎士', '特徴', '正面からのダメージは3割減。背中は弱い'],
  haya: ['人型から飛行形態へ変形する', 'C', '変形: 見ている方へ飛び続ける。Shiftで加速'],
  tsubaki: ['影にまぎれて戦う、白磁の姉', 'C', '影分身: 自分そっくりの影が2体、走り出す'],
  todoro: ['ベースで殴る、音の機体', 'C', '大音量: 音の輪で周りの相手を吹き飛ばす'],
  yoru: ['ワイヤーで街を飛び回る忍び', 'E', 'ワイヤー: 押している間、壁へつないで飛ぶ'],
  kou: ['無骨な箱の下に、流れる体', 'C', '装甲パージ: 傷ついたら脱いで、身軽に。脱ぐと E でワイヤー'],
  iwato: ['泥まみれで戦線を支える量産機', '特徴', '前面装甲: 正面からのダメージは25%減。背中は少し弱い'],
  tomosi: ['灯台の頭を持つ、背の高い警備機', 'C', '探照灯: 4秒だけ、壁の向こうの相手が見える'],
  kuwa: ['頭のない工兵。左腕は排土板', 'C', '放電: 近くの相手の能力を止める'],
  shinkai: ['暗がりで獲物を探す、深海の体', 'C', '熱視界: 4秒だけ、壁の向こうの相手が見える'],
  wari: ['左右に割れて、2機で戦う', 'C', '分離: 片方は敵へ突っ込む相棒になる。もう一度Cで呼ぶ・合体'],
  dango: ['丸まって転がり、壁を歩く', 'C', '体当たり: 当たると跳ね返る'],
  cus: ['自分で組んだ機体', 'E', 'チップの特殊能力']
};
/* 性能の棒。いちばん低い機体が1、高い機体が10になるように目盛りを取る */
const MSTAT = [
  ['耐久', k => MECHS[k].hp / (MECHS[k].df || 1), k => Math.round(MECHS[k].hp / (MECHS[k].df || 1))],
  ['歩き', k => MECHS[k].speed, k => '×' + MECHS[k].speed.toFixed(2)],
  ['ダッシュ', k => MECHS[k].dash || MECHS[k].speed, k => '×' + (MECHS[k].dash || MECHS[k].speed).toFixed(2)],
  ['ジャンプ', k => MECHS[k].jump, k => '×' + MECHS[k].jump.toFixed(2)],
  ['エネルギー', k => MECHS[k].tank || 1, k => Math.round((MECHS[k].tank || 1) * 100) + '%']
];
const cells = (n, t, i = 0) =>
  `<span class="ce" style="--r:${i}">${Array.from({ length: 10 }, (_, j) => `<i style="--i:${j}"${j < n ? ' class="on"' : ''}></i>`).join('')}</span><b>${t}</b>`;
let pickK = '';
function drawPick() {
  IROP.draw();
  const k = kit.mech,
    M = MECHS[k],
    I = INTRO[k],
    fresh = pickK !== k + scr;
  pickK = k + scr;
  document.documentElement.style.setProperty('--ac', LAUNCH.MK[k].c);
  $('mn').textContent = k === 'cus' ? CUS.mine().name || 'カスタム' : M.name;
  $('mn').classList.toggle('lg', $('mn').textContent.length > 4);
  $('mi').textContent = I[0];
  $('mk').innerHTML = `<b>${I[1]}</b><span>${k === 'cus' ? CHIPS[CUS.mine().chip || 'wire'].name : I[2]}</span>`;
  if (fresh) $('mbd').innerHTML = badge(k);
  CUI.quickList();
  const all = MK.filter(q => q !== 'cus');
  if (fresh || k === 'cus')
    $('ms').innerHTML = MSTAT.map(([n, f, t], i) => {
      const v = all.map(f),
        a = Math.min(...v),
        b = Math.max(...v);
      return `<div><span>${n}</span>${cells(clamp(Math.round(1 + ((f(k) - a) / (b - a)) * 9), 1, 10), t(k), i)}</div>`;
    }).join('');
  {
    const w = M.cus && CUS.load(CUS.mine().p),
      q = (g, n) => `<div>${ICON[g] || ''}<span><small>${n}</small>${g === 'shield' ? '盾' : nameM(k, g)}</span></div>`;
    $('mw').innerHTML = w
      ? q(w.a, 'メイン') + (w.c ? q(w.c, 'サブ') : w.sh ? q('shield', 'サブ') : '') + (w.s ? q(w.s, '肩') : '')
      : M.first
        ? q(M.mel, '固有武器')
        : q(M.gun, '固有銃') + q(M.mel, '近接');
  }
  if (!$('mt').children.length)
    $('mt').innerHTML = MK.map(
      q =>
        `<button data-v="${q}" aria-label="${q === 'cus' ? 'カスタム' : MECHS[q].name}">${badge(q)}<em>${q === 'cus' ? 'カスタム' : MECHS[q].name}</em></button>`
    ).join('');
  for (const b of $('mt').children) {
    const on = b.dataset.v === k;
    b.setAttribute('aria-pressed', on);
    if (on && scr === 'mech')
      $('mt').scrollTo({
        left: b.offsetLeft - $('mt').clientWidth / 2 + b.offsetWidth / 2,
        behavior: calm ? 'auto' : 'smooth'
      });
  }
  if (scr === 'arm') drawArms();
}
/* ----- 武器選び -----
   左の列で枠を選ぶ → まん中の一覧から選ぶ → 右に性能。乗せるだけで性能が見え、今の装備との差も出る */
let armTab = 'far';
const armSlots = () => {
  const M = MECHS[kit.mech],
    gun = (v, x = {}) => ({ v, n: nameM(kit.mech, v), i: ICON[v], w: v, ...x }),
    nade = {
      id: 'nade',
      n: 'グレネード',
      cur: kit.nade,
      l: NK.map(k => ({ v: k, n: NADES[k].name, i: ICON.nade, nd: k }))
    };
  if (kit.mech === 'cus') {
    const b = CUS.mine(),
      p = b.p,
      w = CUS.load(p),
      two = (id, s, n) => {
        const o = s === 'left' ? 'right' : 'left';
        return {
          id,
          n,
          cur: p[s],
          g: 1,
          l: CUS.PARTS[s].map(q => ({
            v: q.id,
            n: q.n,
            i: ICON[q.id],
            w: q.id,
            t: q.d,
            off: CUS.noArm(s, q.id, p),
            oth: p[o] === q.id && q.id !== 'none'
          }))
        };
      };
    return [
      two('far', 'right', 'メイン'),
      two('near', 'left', 'サブ'),
      ...(w.s ? [{ id: 'sho', n: '肩(C)', cur: w.s, fix: '肩の武器は「組み立てる」で替える', l: [gun(w.s)] }] : []),
      nade,
      {
        id: 'chip',
        n: 'チップ(E)',
        cur: b.chip || 'wire',
        l: Object.keys(CHIPS).map(k => ({ v: k, n: CHIPS[k].name, i: ICON.chip, t: CHIPS[k].info }))
      }
    ];
  }
  const free = (id, n) => ({
    id,
    n,
    cur: kit[id],
    g: 1,
    l: POOL.map(v => gun(v, { off: v === handM(kit.mech), oth: kit[id === 'far' ? 'near' : 'far'] === v }))
  });
  return [
    {
      id: 'own',
      n: M.first ? '固有武器' : '固有銃',
      cur: handM(kit.mech),
      fix: '機体ごとに決まった武器',
      l: [gun(handM(kit.mech))]
    },
    free('far', '武器 1'),
    free('near', '武器 2'),
    /* 固有武器が近接の機体には、近接の枠を出さない */
    ...(M.first
      ? []
      : [
          {
            id: 'mel',
            n: '近接',
            cur: kit.mel,
            l: SL.mel.filter(v => v === 'own' || !M.dango).map(v => gun(wk('mel', v), { v }))
          }
        ]),
    nade
  ];
};
const armTabNow = L => L.find(s => s.id === armTab) || L[0];
function armOpen() {
  armTab = 'far';
}
const tile = (s, q) =>
  `<button data-v="${q.v}" aria-pressed="${q.v === s.cur}"${q.off ? ' disabled' : ''} class="${q.oth ? 'oth' : ''}"${q.nd ? ` style="--n:${NADES[q.nd].color}"` : ''}>${q.i || ''}<span>${q.n}</span></button>`;
function drawArms() {
  const L = armSlots(),
    s = armTabNow(L);
  armTab = s.id;
  $('as').innerHTML = L.map((q, i) => {
    const c = q.l.find(z => z.v === q.cur) || q.l[0];
    return `<button data-q="${q.id}" aria-pressed="${q === s}" class="${q.fix ? 'fix' : ''}"${c.nd ? ` style="--n:${NADES[c.nd].color}"` : ''}><b>${i + 1}</b>${c.i || ''}<span><small>${q.n}</small>${c.n}</span></button>`;
  }).join('');
  /* 銃は GRP の順(連射・単発・散弾・ビーム・特殊・近接)に並べる */
  const l = s.g ? GRP.flatMap(g => g[1].map(k => s.l.find(z => z.v === k)).filter(Boolean)) : s.l;
  $('ag').className = l.length > 16 ? 'many' : '';
  $('ag').innerHTML = s.fix ? `<p class="fx">${s.fix}</p>` : l.map(q => tile(s, q)).join('');
  armInfo();
}
/* 右の性能。v=乗せている物(なければ今の装備)。違う物なら、今の装備の長さを細い線で重ねる */
function armInfo(v) {
  const s = armTabNow(armSlots()),
    c = s.l.find(z => z.v === s.cur) || s.l[0],
    q = (v !== undefined && s.l.find(z => z.v === v)) || c,
    sp = z => (z.nd ? nadeSpec(z.nd) : z.w ? specOf(z.w) : []),
    A = sp(q),
    B = q === c ? null : sp(c),
    w = z => Math.round(clamp(z, 0.03, 1) * 100);
  $('ad').innerHTML =
    `<div class="hd"${q.nd ? ` style="--n:${NADES[q.nd].color}"` : ''}>${q.i || ''}<h3>${q.n}</h3></div>` +
    `<div class="sp">${A.map(([n, x, t], i) => {
      const o = B && B.find(z => z[0] === n),
        d = o ? x - o[1] : 0;
      return `<div><span>${n}</span><i><u style="width:${w(x)}%;--i:${i}"></u>${o ? `<s style="left:${w(o[1])}%"></s>` : ''}</i><b class="${d > 0.02 ? 'up' : d < -0.02 ? 'dn' : ''}">${t}</b></div>`;
    }).join('')}</div>` +
    `<p>${(q.nd ? NADES[q.nd].info : q.w && WEAPONS[q.w] ? WEAPONS[q.w].info : q.t) || ''}</p>`;
}
$('ag').addEventListener('pointerover', e => {
  const b = e.target.closest('button');
  if (b) armInfo(b.dataset.v);
});
$('ag').addEventListener('pointerleave', () => armInfo());
/* 枠を選ぶと、機体がその武器を構える */
function armShow() {
  if (kit.mech === 'cus') {
    if (armTab === 'far' || armTab === 'near') {
      armSel = armTab;
      CUI.hold('arm');
    }
  } else {
    if (armTab === 'far' || armTab === 'near') armSel = armTab;
    hm.wep =
      armTab === 'own'
        ? handM(kit.mech)
        : armTab === 'mel'
          ? wk('mel', kit.mel)
          : armTab === 'nade'
            ? hm.wep
            : kit[armTab];
  }
  hm.sw = 0.3;
}
$('as').onclick = e => {
  const b = e.target.closest('button');
  if (!b || deciding) return;
  armTab = b.dataset.q;
  armShow();
  tone('square', 240, 380, 0.06, 0.1);
  drawArms();
  $('as').querySelector(`[data-q=${armTab}]`).focus();
};
$('ag').onclick = e => {
  const b = e.target.closest('button');
  if (!b || deciding) return;
  const v = b.dataset.v;
  if (armTab === 'nade') kit.nade = v;
  else if (kit.mech === 'cus') {
    if (armTab === 'chip') pickChip(v);
    else pickC(v);
  } else if (armTab === 'mel') kit.mel = v;
  else {
    const o = armTab === 'far' ? 'near' : 'far';
    if (kit[o] === v) kit[o] = kit[armTab];
    kit[armTab] = v;
  }
  saveKit();
  armShow();
  tone('square', 260, 520, 0.08, 0.12);
  drawArms();
  const n = $('ag').querySelector(`[data-v="${v}"]`);
  if (n) n.focus();
};
function setMechPick(k) {
  if (deciding || scr !== 'mech' || k === kit.mech) return;
  /* 今まで本物だった機体は、置物にして円に残す */
  if (!SNAP[kit.mech].o || (kit.mech === 'cus' && SNAP.cus.key !== JSON.stringify(CUS.mine()))) ringKeep();
  kit.mech = k;
  saveKit();
  hm.mech = k;
  hm.sl = 'right';
  hm.wep = handM(k);
  hTurn = 0;
  hEye = 0.12;
  ringTo(k);
  holoSet(k);
  audio();
  hiss('lowpass', 700, 200, 0.3, 0.3);
  tone('square', 150, 90, 0.1, 0.13);
  if (net.on) sendK();
  drawPick();
}
const stepMech = d => setMechPick(MK[(MK.indexOf(kit.mech) + MK.length + d) % MK.length]);
$('mt').onclick = e => {
  const b = e.target.closest('button');
  if (b) setMechPick(b.dataset.v);
};
$('prev').onclick = () => stepMech(-1);
$('next').onclick = () => stepMech(1);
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
      wreckReset();
      soloGo = true;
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
      for (const [k, n] of [
        ...Object.entries(MAPS)
          .filter(([, m]) => !m.hide)
          .map(([k, m]) => [k, m.name]),
        ['rand', 'おまかせ']
      ]) {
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
  $('com').setAttribute('aria-expanded', !$('lvs').hidden);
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
addEventListener('keydown', e => {
  if (playing || e.repeat || e.target.tagName === 'INPUT') return;
  if (scr === 'mech' && (e.code === 'ArrowLeft' || e.code === 'KeyA')) $('prev').click();
  if (scr === 'mech' && (e.code === 'ArrowRight' || e.code === 'KeyD')) $('next').click();
});
