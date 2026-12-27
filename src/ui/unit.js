/* ===== 試合中の計器 =====
   左下=機体(マーク・名前・シールド・本体)、右下=残弾(大きな数字と弾倉の目盛り)、真ん中=照準のまわりの飾り。
   機体ごとに色(マークの色)と形(HTH の型)が変わる。型は見た目だけで、読む場所はどの機体でも同じ */
const HTH = {
    /* 角=軍用 線=細くて速い 厚=重い 現=工事現場 和=筆と刃 電=電子 */
    fast: 'sen',
    lady: 'sen',
    ace: 'sen',
    edge: 'sen',
    haya: 'sen',
    belle: 'sen',
    heavy: 'atsu',
    quad: 'atsu',
    guard: 'atsu',
    grunt: 'atsu',
    diver: 'atsu',
    saihyo: 'atsu',
    dango: 'atsu',
    iwato: 'kaku',
    tomosi: 'den',
    patrol: 'gen',
    kuwa: 'gen',
    chief: 'wa',
    tsubaki: 'wa',
    yoru: 'wa',
    kishi: 'wa',
    proto: 'den',
    drone: 'den',
    wari: 'den',
    todoro: 'den',
    shinkai: 'den'
  },
  /* 照準のまわりの飾り(折り返して左側に出す。右側は残弾の数字があるので空ける) */
  HDC = {
    kaku: 'M104-40h10v80h-10M114 0h9',
    sen: 'M96-66L118-30V30L96 66M124-12l12 12-12 12',
    atsu: 'M102-46h15v20h-15zM102-12h15v24h-15zM102 26h15v20h-15z',
    gen: 'M102-44l16 10v10l-16-10zM102-18l16 10V2l-16-10zM102 8l16 10v10l-16-10zM102 34l16 10v10l-16-10z',
    wa: 'M94-72Q128-36 122 4Q118 40 92 72Q110 34 110 0Q110-38 94-72z',
    den: 'M104-34v68M111-22v44M118-10v20M126-3v6'
  };
{
  $('hp').insertAdjacentHTML(
    'afterbegin',
    '<span id="ubg"></span><b id="unm"></b><span id="unn"><b id="uhp"></b><i id="ubr"></i></span>'
  );
  $('an').insertAdjacentHTML('beforebegin', '<div id="mgz"><u></u></div>');
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.id = 'hdc';
  g.innerHTML = '<path transform="scale(-1 1)"/>';
  $('gA').parentNode.appendChild(g);
}
let unK = '',
  mgK = '',
  uhp0 = 0,
  uhT = 0;
function unitHud() {
  const k = me.mech === 'cus' ? 'cus' : MECHS[me.mech].pn || (MECHS[me.mech].wa ? 'wari' : me.mech),
    M = LAUNCH.MK[k] || LAUNCH.MK.std,
    th = HTH[k] || 'kaku';
  if (unK !== k) {
    unK = k;
    const h = $('hud');
    for (const c of [...h.classList]) if (c.startsWith('h-')) h.classList.remove(c);
    h.classList.add('h-' + th);
    h.style.setProperty('--hc', M.c);
    $('ubg').innerHTML = badge(LAUNCH.MK[k] ? k : 'std');
    for (const p of $('hdc').children) p.setAttribute('d', HDC[th]);
    $('hdc').setAttribute('class', th === 'kaku' || th === 'sen' || th === 'den' ? 'ln' : '');
  }
  put('unm', k === 'cus' ? CUS.mine().name || 'カスタム' : MECHS[me.mech].name);
  if (net.on) {
    const a = ME(),
      v = Math.ceil(num(ref.hp[a], 500)),
      m = num(ref.max[a], 500) || 1;
    put('uhp', String(v));
    put('ubr', String(Math.ceil(num(ref.bar[a], 500))));
    if (v < uhp0) uhT = 0.3;
    uhp0 = v;
    uhT = Math.max(0, uhT - 1 / 60);
    const c = (v / m < 0.35 ? 'dg ' : '') + (uhT > 0 ? 'ht' : '');
    if ($('unn').className !== c) $('unn').className = c;
  }
  /* 弾倉の目盛り。多い弾は40目盛りにまとめる */
  const wp = W0(),
    n = wp.mag || 0,
    e = $('mgz'),
    q = n ? Math.min(40, n) : 0,
    kk = q + (me.rel ? 'r' : '');
  if (mgK !== kk) {
    mgK = kk;
    e.style.visibility = q ? '' : 'hidden';
    e.style.setProperty('--n', q || 1);
    e.style.setProperty('--gp', q > 24 ? '2px' : '4px');
    e.className = me.rel ? 'rel' : '';
  }
  if (q)
    e.firstChild.style.transform = `scaleX(${me.rel ? clamp(1 - me.rel / wp.reload, 0, 1) : Math.ceil((me.mags[me.wep] / n) * q) / q})`;
}
