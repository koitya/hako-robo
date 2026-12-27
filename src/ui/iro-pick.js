/* ===== 色を変える画面(ロボ選び) =====
   4つの枠から1つ選び、見本か自由な色を押すと、その場で塗り替わる。塗り方は robots/iro.js */
const IROP = (() => {
  let open = false,
    slot = 0;
  const p = $('irp');
  function draw() {
    const k = kit.mech,
      can = k !== 'cus';
    $('iro').hidden = !can;
    if (!can) open = false;
    p.hidden = !open;
    $('iro').setAttribute('aria-expanded', open);
    $('iro').textContent = open ? '閉じる' : 'スキン・色';
    if (!open) return;
    const now = IRO.of(0, k) || [],
      org = IRO.org(k),
      L = slot === 3 ? CUS.EYES : CUS.MAIN;
    const sk = now[4] | 0;
    p.innerHTML =
      `<div class="sk">${SKINS.map((s, i) => {
        if (!s) return `<button data-k="0" aria-pressed="${!sk}">元の色</button>`;
        const ok = YARI.open(s);
        return `<button data-k="${i}" aria-pressed="${sk === i}" ${ok ? '' : 'disabled'} style="--a:${s.c[0]};--b:${s.c[1]};--c:${s.c[2]}"><i></i>${s.n}${ok ? '' : `<small>${YARI.need(s)}</small>`}</button>`;
      }).join('')}</div>` +
      `<div class="sl">${IRO.SLOT.map((n, i) => `<button data-s="${i}" aria-pressed="${i === slot}"><i style="background:${now[i] || org[i]}"></i>${n}</button>`).join('')}</div>` +
      `<div class="pl">${L.map(c => `<button data-c="${c}" aria-label="色 ${c}" aria-pressed="${now[slot] === c}" style="background:${c}"></button>`).join('')}` +
      `<label>自由な色<input type="color" value="${now[slot] || org[slot]}"></label></div>` +
      `<button data-r="1" ${now.length ? '' : 'disabled'}>全部元に戻す</button>`;
  }
  /* 塗り替えて、円に並ぶ置物は次に離れる時に作り直す */
  function apply() {
    const k = kit.mech,
      s = SNAP[k];
    my.ink(k);
    if (s && s.o) {
      s.g.remove(s.o);
      for (const m of s.o.children) m.geometry.dispose();
      s.o = null;
    }
  }
  const put = c => {
    if (deciding) return;
    IRO.set(kit.mech, slot, c);
    apply();
  };
  p.onclick = e => {
    const b = e.target.closest('button');
    if (!b || deciding) return;
    if (b.dataset.k) {
      const i = +b.dataset.k;
      if (i) IRO.wear(kit.mech, i);
      else IRO.reset(kit.mech);
      apply();
    } else if (b.dataset.s) slot = +b.dataset.s;
    else if (b.dataset.c) put(b.dataset.c);
    else if (b.dataset.r) {
      IRO.reset(kit.mech);
      apply();
    }
    tone('square', 260, 520, 0.06, 0.1);
    draw();
  };
  p.oninput = e => {
    if (e.target.type === 'color') put(e.target.value.toLowerCase());
  };
  p.onchange = draw;
  $('iro').onclick = () => {
    open = !open;
    tone('square', 240, 380, 0.06, 0.1);
    draw();
  };
  return { draw, close: () => ((open = false), draw()) };
})();
