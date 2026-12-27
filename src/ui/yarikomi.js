/* ===== やり込み =====
   遊んだ分だけ階級が上がり、条件を満たすとスキン(robots/skins.js の need)が開く。記録はこのブラウザに残る。
   性能には一切影響させない(2人の強さに差が付かないように) */
const YARI = (() => {
  const KEY = 'hako-yari',
    NAMES = {
      win: ['勝つ', '回'],
      kill: ['撃破する', '機'],
      play: ['試合をする', '回'],
      mel: ['近接を当てる', '発'],
      wall: ['壁を走る', 'm'],
      race: ['レースで勝つ', '回'],
      ball: ['球技で勝つ', '回'],
      royale: ['バトロワで1位', '回']
    },
    RANK = ['見習い', '整備兵', '操縦士', '一番機', '小隊長', '歴戦', '撃墜王', '鬼神', '伝説', '箱の主'],
    PT = { win: 60, kill: 12, play: 25, mel: 2, wall: 0.02, race: 40, ball: 40, royale: 60 };
  let D = {};
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k in NAMES) D[k] = clamp(+s[k] || 0, 0, 1e9);
    D.best = s.best && typeof s.best === 'object' ? s.best : {};
  } catch {
    D = { best: {} };
    for (const k in NAMES) D[k] = 0;
  }
  const save = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(D));
      } catch {}
    },
    pts = () => Object.keys(PT).reduce((a, k) => a + D[k] * PT[k], 0),
    /* 階級 n になるのに要る点 */
    at = n => 90 * n * n + 60 * n,
    level = p => {
      let n = 0;
      while (n < RANK.length - 1 && p >= at(n + 1)) n++;
      return n;
    },
    open = s => !s.need || D[s.need[0]] >= s.need[1],
    need = s => {
      const [k, n] = s.need;
      return `${NAMES[k][0]} ${Math.floor(Math.min(D[k], n))}/${n}`;
    };
  function draw() {
    const p = pts(),
      n = level(p),
      a = at(n),
      b = n < RANK.length - 1 ? at(n + 1) : p,
      nx = SKINS.filter(s => s && !open(s)).sort((x, y) => D[y.need[0]] / y.need[1] - D[x.need[0]] / x.need[1])[0];
    $('yar').innerHTML =
      `<small>階級 ${n + 1}</small><b>${RANK[n]}</b><div><u style="width:${clamp((p - a) / (b - a || 1), 0, 1) * 100}%"></u></div>` +
      (nx ? `<p>次のスキン「${nx.n}」 ${need(nx)}</p>` : '<p>スキンを全部集めた!</p>');
  }
  return {
    open,
    need,
    draw,
    add(k, n = 1) {
      D[k] += n;
    },
    /* 試合の終わり。増えた点と、新しく開いた物を返す */
    end(r) {
      const p0 = pts(),
        n0 = level(p0),
        S0 = SKINS.filter(s => s && open(s)),
        w = resWin(r);
      D.play++;
      D.wall += MYS.wall;
      D.mel += MYS.mel || 0;
      D.kill += (MYS.kill || 0) + (r.mode === 'duel' ? r.score[ME()] | 0 : 0);
      if (w) D.win++;
      if (w && ['race', 'ball', 'royale'].includes(r.mode)) D[r.mode]++;
      let rec = '';
      if (r.mode === 'race' && w) {
        const t = Math.round((performance.now() - fightAt - 2400) / 100) / 10,
          o = D.best[mapId];
        rec = `<li>タイム ${t.toFixed(1)}秒${!o || t < o ? ' 自己ベスト!' : ` (ベスト ${o.toFixed(1)}秒)`}</li>`;
        if (!o || t < o) D.best[mapId] = t;
      }
      save();
      const p = pts(),
        n = level(p),
        L = SKINS.filter(s => s && open(s) && !S0.includes(s));
      return (
        rec +
        `<li>経験 +${Math.round(p - p0)}</li>` +
        (n > n0 ? `<li class="up">階級が上がった! ${RANK[n]}</li>` : '') +
        L.map(s => `<li class="up">スキン「${s.n}」が開いた!</li>`).join('')
      );
    }
  };
})();
