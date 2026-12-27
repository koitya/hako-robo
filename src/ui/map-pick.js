/* ===== マップ選び =====
   試合の前に、1画面使って選ぶ。友達との対戦では2人が1票ずつ入れ、割れたらルーレットで決める。
   部屋主が票をまとめる(ref.vote、ref.spin)。絵は maps/ の写真(800×450。マップを直したら tools/map-shots.py で撮り直す) */
const MPT = {
  city: '運河と折れた高速の廃墟',
  towers: '広い道と空中アリーナ',
  shibuya: '夜の交差点と坂の街',
  wild: '大峡谷と陸上戦艦',
  jungle: '倒せる大木と石の遺跡',
  yama: 'くり抜かれた雪山の基地',
  moon: '低い重力の巨大な穴',
  orbit: '折れた筒形の都市',
  grave: '沈んだ艦隊の残骸',
  fort: '中が空洞の小惑星',
  rand: 'どこになるかは、お楽しみ'
};
/* この遊び方で選べるか */
const mapOk = k =>
  k === 'rand' ||
  (Object.hasOwn(MAPS, k) && !MAPS[k].hide && !((net.on ? modeOf() : MODES[pickMode]).heavy && MAPS[k].zero));
const mapPic = k => (k === 'rand' ? 'none' : `url(${new URL('maps/' + k + '.webp?v=' + VER, document.baseURI)})`);
let mapSel = 'city',
  mapNext = null,
  spinT = 0;
const anyMap = () => pickOne(Object.keys(MAPS).filter(k => k !== mapId && mapOk(k)));
function mapDraw() {
  const L = [...Object.keys(MAPS).filter(k => !MAPS[k].hide), 'rand'],
    g = $('mpg');
  if (!g.children.length)
    g.innerHTML = L.map(
      k =>
        `<button data-m="${k}"><i${k === 'rand' ? '' : ` style="background-image:${mapPic(k)}"`}></i><b>${k === 'rand' ? 'おまかせ' : MAPS[k].name}</b><s class="a">自分</s><s class="b">友達</s></button>`
    ).join('');
  if (!mapOk(mapSel)) mapSel = 'jungle';
  const v = net.on && Array.isArray(ref.vote) ? ref.vote : ['', ''],
    a = ME();
  for (const b of g.children) {
    const k = b.dataset.m;
    b.setAttribute('aria-pressed', k === mapSel);
    b.disabled = !mapOk(k) || (net.on && !!ref.ready[a]);
    b.classList.toggle('va', net.on && !COM.on && v[a] === k);
    b.classList.toggle('vb', net.on && !COM.on && v[1 - a] === k);
  }
  $('mpn').textContent = mapSel === 'rand' ? 'おまかせ' : MAPS[mapSel].name;
  $('mpi').textContent = MPT[mapSel] || '';
  $('map').style.setProperty('--pic', mapPic(mapSel));
  $('mpo').disabled = net.on && !!ref.ready[a];
  $('mpo').textContent =
    !net.on || COM.on ? 'このマップで出る' : ref.ready[a] ? '友達の投票を待ってる' : 'このマップに投票';
}
function mapSet(k) {
  if (!mapOk(k) || (net.on && (ref.phase !== 'map' || ref.ready[ME()] || ref.spin))) return;
  mapSel = pickMap = k;
  try {
    localStorage.setItem('hako-map', k);
  } catch {}
  audio();
  tone('square', 300, 500, 0.07, 0.1);
  if (net.on) {
    if (net.host) mapVote(0, k);
    else send({ t: 'mv', k });
  }
  mapDraw();
}
/* 投票(部屋主) */
function mapVote(i, k) {
  if (ref.phase !== 'map' || ref.spin || typeof k !== 'string' || !mapOk(k)) return;
  ref.vote[i] = k;
  share();
}
$('mpg').onclick = e => {
  const b = e.target.closest('button');
  if (b && !b.disabled) mapSet(b.dataset.m);
};
/* もう一度押すと、そのまま決定 */
$('mpg').ondblclick = e => e.target.closest('button') && mapGo();
/* 決定 */
function mapGo() {
  if (scr !== 'map') return;
  audio();
  tone('square', 260, 780, 0.12, 0.16);
  if (!net.on) {
    if (mapNext) mapNext();
    return;
  }
  if (ref.phase !== 'map' || ref.ready[ME()] || ref.spin) return;
  mapSet(mapSel);
  iAmReady('map');
  mapDraw();
}
$('mpo').onclick = mapGo;
/* 的の練習などで、選んだ後に f へ進む */
function mapAsk(f) {
  mapSel = mapOk(pickMap) ? pickMap : 'city';
  mapNext = () => {
    setMap(mapSel === 'rand' ? anyMap() : mapSel);
    f();
  };
  show('map');
  say('');
}
/* ----- 部屋主: 始まりと締め切り ----- */
function goMap(next) {
  chgWant = false;
  Object.assign(ref, {
    mode: pickMode,
    map: '',
    want: '',
    vote: [mapOk(pickMap) ? pickMap : '', ''],
    spin: 0,
    phase: 'map',
    ready: [false, false],
    score: [0, 0],
    round: 0,
    win: -1,
    secs: 25,
    log: [{}, {}],
    od: [0, 0],
    next
  });
  /* マップが決まっている遊び方と、自動テストでは飛ばす */
  if (modeOf().map || TUNE.skipMap) {
    ref.want = modeOf().map || (pickMap === 'rand' || !mapOk(pickMap) ? anyMap() : pickMap);
    return mapDone();
  }
  share();
  deadline(mapClose, 26);
}
const mapDone = () => (ref.next === 'arm' ? goArm() : goMech());
function mapClose() {
  if (ref.phase !== 'map' || ref.spin) return;
  dl++;
  const [x, y] = ref.vote,
    a = x || y || 'rand',
    b = y || a,
    w = a === b ? a : R() < 0.5 ? a : b;
  /* おまかせに決まったら、ここで本物の行き先を引く */
  ref.want = w === 'rand' ? anyMap() : w;
  ref.spin = { a, b, w: w === a ? 0 : 1, r: ref.want };
  share();
  later(mapDone, a === b && w !== 'rand' ? 1300 : 4600);
}
/* ----- ルーレット(両方の画面) ----- */
let spinK = '',
  spinN = -1;
function spinDraw() {
  const s = net.on && ref.phase === 'map' && ref.spin && typeof ref.spin === 'object' ? ref.spin : null,
    e = $('rou');
  e.hidden = !s;
  if (!s) {
    spinK = '';
    return;
  }
  const nm = k => (Object.hasOwn(MAPS, k) ? MAPS[k].name : 'おまかせ'),
    k = [s.a, s.b, s.w, s.r].join();
  if (spinK !== k) {
    spinK = k;
    spinT = performance.now();
    spinN = -1;
    const L = s.a === s.b ? [s.a] : [s.a, s.b];
    e.className = L.length < 2 ? 'one' : '';
    e.innerHTML =
      `<p>${L.length < 2 ? (COM.on ? '出撃先' : '意見一致!') : 'ルーレット!'}</p><div>` +
      L.map(
        q => `<span style="background-image:${mapPic(Object.hasOwn(MAPS, q) ? q : 'rand')}"><b>${nm(q)}</b></span>`
      ).join('') +
      '</div>';
  }
  const t = (performance.now() - spinT) / 1000,
    C = e.querySelectorAll('span');
  if (C.length > 1) {
    /* だんだん遅くなり、最後に当たりで止まる */
    const N = 14 + (s.w ? 1 : 0),
      n = Math.min(N, Math.floor(N * (1 - (1 - Math.min(1, t / 2.7)) ** 2.1)));
    if (n !== spinN) {
      spinN = n;
      const q = n === N ? s.w : n % 2;
      C.forEach((c, i) => (c.className = i === q ? (n === N ? 'on win' : 'on') : n === N ? 'out' : ''));
      if (n === N) {
        e.querySelector('p').textContent = nm(s.r) + 'に決定!';
        SMP.play('clash', 0.8);
        tone('square', 520, 1040, 0.3, 0.2);
      } else tone('square', q ? 700 : 560, q ? 700 : 560, 0.04, 0.12);
    }
  } else if (spinN < 0) {
    spinN = 0;
    C[0].className = 'on win';
    SMP.play('clash', 0.6);
  }
  /* おまかせの中身を見せる */
  if (t > 3.1 && s.r !== [s.a, s.b][s.w]) {
    const c = C[Math.min(s.w, C.length - 1)];
    c.style.backgroundImage = mapPic(s.r);
    c.firstChild.textContent = nm(s.r);
    e.querySelector('p').textContent = nm(s.r) + 'に決定!';
  }
}
setInterval(spinDraw, 40);
addEventListener('keydown', e => {
  if (scr !== 'map' || e.repeat) return;
  const L = [...$('mpg').children].filter(b => !b.disabled).map(b => b.dataset.m),
    d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
  if (d) mapSet(L[(L.indexOf(mapSel) + L.length + d) % L.length]);
  else if (e.code === 'Enter') mapGo();
});
