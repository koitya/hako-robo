/* ===== 空気中のちり =====
   カメラのまわり CHR 四方だけに粒を置き、はみ出したら反対側へ回す。数が少ないので軽い。
   色と流れはマップごと。画面を抑える設定では出さない */
const CHR = 150,
  CHIRI = {
    wild: ['#ffdca8', 7, 0.5],
    city: ['#d8e0dc', 3, 0.4],
    towers: ['#ffe6bd', 3, 0.35],
    shibuya: ['#ffd0e6', 2, 0.35],
    jungle: ['#f4ffcf', 2.5, 0.45],
    yama: ['#ffffff', 9, 0.95],
    moon: ['#dfe6ff', 0.6, 0.4],
    orbit: ['#bfd4ff', 0, 0.5]
  };
const chiri = (() => {
  const n = 170,
    p = new Float32Array(n * 3).map(() => R() * CHR),
    g = new T.BufferGeometry(),
    o = new T.Points(
      g,
      new T.PointsMaterial({
        map: glowTex,
        size: 0.55,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false
      })
    );
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  o.frustumCulled = false;
  scene.add(o);
  return { o, p, n };
})();
function chiriTick(dt) {
  const { o, p, n } = chiri,
    c = CHIRI[mapId];
  o.visible = !!c && !calm && !(me.tv > 0);
  if (!o.visible) return;
  o.material.color.set(c[0]);
  o.material.opacity = c[2];
  const q = [cam.position.x, cam.position.y, cam.position.z].map(v => v - CHR / 2);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) {
      const j = i * 3 + k;
      let v = p[j] + (k === 1 ? Math.sin(time * 0.6 + i) * 0.5 : k ? 0.35 : 1) * c[1] * dt - q[k];
      v -= Math.floor(v / CHR) * CHR;
      p[j] = v + q[k];
    }
  o.geometry.attributes.position.needsUpdate = true;
}
