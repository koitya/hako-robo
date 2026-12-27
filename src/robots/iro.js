/* ===== 機体の色替え =====
   ふつうの機体の色を、4つの枠(メイン・サブ・差し色・光)で塗り替える。見た目だけで、性能は変わらない。
   bake(rig.js)が「どの頂点が何色で作られたか」を geometry.userData.run に残すので、組み直さずに色だけ書き換える。
   枠の決まり方: 機体の色表 PAL の1つ目と同じ色=メイン、2つ目=サブ、3つ目と、ほかの鮮やかな色=差し色、光る部品=光 */
const IRO = (() => {
  const KEY = 'hako-iro',
    SLOT = ['メイン', 'サブ', '差し色', '光'],
    OK = /^#[0-9a-f]{6}$/;
  /* 中身や片割れは、元の機体と同じ色で塗る */
  const base = k => (/^wari/.test(k) ? 'wari' : MECHS[k] && MECHS[k].pn ? k.slice(0, -1) : k);
  /* 保存や相手から来た値は、必ずここを通す。変えていなければ null */
  const clean = a => {
    if (!Array.isArray(a)) return null;
    const q = SLOT.map((_, i) => (typeof a[i] === 'string' && OK.test(a[i]) ? a[i] : null));
    if (SKINS[a[4] | 0]) q.push(a[4] | 0);
    return q.some(Boolean) ? q : null;
  };
  const mine = {};
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k in s) if (Object.hasOwn(MECHS, k) && clean(s[k])) mine[k] = clean(s[k]);
  } catch {}
  /* 相手の機体の色: { k: 機体, c: 4色 } */
  let foe = null;
  const of = (team, k) => {
    k = base(k);
    return team ? (foe && foe.k === k ? foe.c : null) : mine[k] || null;
  };
  const C0 = new T.Color(),
    H0 = {};
  function slot(k, hex, P) {
    if (k === 'lit') return 3;
    if (hex === P.alt) return 0;
    const mech = k === 'mech';
    if (!P.alt && !mech && !['paint', 'curve', 'curvem', 'camo'].includes(k)) return -1;
    const i = P.slice(0, 3).findIndex(c => c && c.toLowerCase() === hex);
    if (i >= 0) return i;
    C0.set(hex).getHSL(H0, T.SRGBColorSpace);
    return H0.s > (mech ? 0.5 : 0.38) && H0.l > 0.18 && H0.l < 0.85 ? 2 : -1;
  }
  /* o の下の部品を塗る。c が null なら元の色へ戻す */
  const A = new T.Color(),
    N = new T.Color();
  function paint(o, P, c) {
    o.traverse(q => {
      const g = q.geometry,
        r = g && g.userData.run;
      if (!r || g.userData.keep) return;
      const a = g.attributes.color,
        w = g.userData.org || (g.userData.org = a.array.slice());
      a.array.set(w);
      if (c)
        for (const [s, n, hex, k] of r) {
          const i = slot(k, hex, P);
          if (i < 0 || !c[i]) continue;
          /* 影の濃さ(元の色に掛けてある明るさ)は残す */
          A.set(hex);
          N.set(c[i]);
          const m = A.r >= A.g && A.r >= A.b ? 0 : A.g >= A.b ? 1 : 2,
            d = [A.r, A.g, A.b][m] || 1;
          for (let v = s; v < s + n; v++) {
            const f = w[v * 3 + m] / d;
            a.array[v * 3] = N.r * f;
            a.array[v * 3 + 1] = N.g * f;
            a.array[v * 3 + 2] = N.b * f;
          }
        }
      a.needsUpdate = true;
    });
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(mine));
    } catch {}
  }
  return {
    SLOT,
    of,
    base,
    clean,
    paint,
    /* 元の色(色の見本で、今の色を見せるため) */
    org: k => {
      const P = k === 'dango' ? DANGO.PAL[0] : RIGX.PAL[k] && RIGX.PAL[k][0];
      return P ? [P[0], P[1], P[2] || '#f0b62e', '#7ffff0'] : ['#d8cfba', '#2f807a', '#f0b62e', '#7ffff0'];
    },
    set(k, i, c) {
      const q = mine[k] ? [...mine[k]] : [null, null, null, null];
      q[i] = c;
      const z = clean(q);
      if (z) mine[k] = z;
      else delete mine[k];
      save();
    },
    /* 柄つきのスキンを着せる。4色もいっしょに変わる */
    wear(k, i) {
      mine[k] = clean([...SKINS[i].c, i]);
      save();
    },
    reset(k) {
      delete mine[k];
      save();
    },
    foe(k, c) {
      const z = clean(c);
      foe = z && Object.hasOwn(MECHS, k) ? { k: base(k), c: z } : null;
    }
  };
})();
