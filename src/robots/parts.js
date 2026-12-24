/* ---- 作り込み用: 面取り箱(b)、円柱(c)、管(t)を1つのメッシュにまとめる ----
   ['b',幅,高,奥,x,y,z,色,面取り,上のすぼみ,rx,ry,rz]  ['c',上半径,下半径,長さ,x,y,z,色,向き(x/y/z),分割]  ['t',[[x,y,z]…],太さ,色] */
const grime = canvas(512, 512, g => {
  g.fillStyle = '#f4f2ee';
  g.fillRect(0, 0, 512, 512);
  const q = (n, f) => {
    for (let i = 0; i < n; i++) f(rnd() * 512, rnd() * 512);
  };
  q(260, (x, y) => {
    const r = 20 + rnd() * 70,
      a = g.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, `rgba(${rnd() < 0.5 ? '120,108,96' : '255,255,255'},.10)`);
    a.addColorStop(1, 'rgba(120,108,96,0)');
    g.fillStyle = a;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  });
  q(70, (x, y) => {
    const h = 30 + rnd() * 120,
      a = g.createLinearGradient(0, y, 0, y + h);
    a.addColorStop(0, 'rgba(74,58,46,.34)');
    a.addColorStop(1, 'rgba(74,58,46,0)');
    g.fillStyle = a;
    g.fillRect(x, y, 1.5 + rnd() * 5, h);
  });
  q(170, (x, y) => {
    g.fillStyle = rnd() < 0.7 ? 'rgba(84,78,74,.42)' : 'rgba(160,150,140,.6)';
    g.beginPath();
    const n = (5 + rnd() * 4) | 0,
      r = 0.6 + rnd() ** 4 * 4.2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28,
        k = r * (0.5 + rnd());
      g.lineTo(x + Math.cos(a) * k * 1.6, y + Math.sin(a) * k);
    }
    g.fill();
  });
  q(90, (x, y) => {
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(60,56,54,.4)';
    g.lineWidth = 0.6 + rnd();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + rnd() * 46 - 23, y + rnd() * 18 - 9);
    g.stroke();
  });
});
const REAL = new T.MeshStandardMaterial({
  vertexColors: true,
  map: grime,
  roughness: 0.62,
  metalness: 0.12,
  flatShading: true
});
function real(list) {
  const P = [],
    N = [],
    C = [],
    U = [],
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    AX = { x: [0, 0, PI / 2], y: [0, 0, 0], z: [PI / 2, 0, 0] };
  const push = (g, col, x, y, z, rot, shade = true) => {
    g = g.index ? g.toNonIndexed() : g;
    g.applyMatrix4(m.compose(V(x, y, z), q.setFromEuler(e.set(...rot)), V(1, 1, 1)));
    g.computeVertexNormals();
    const p = g.attributes.position,
      n = g.attributes.normal,
      k = new T.Color(col).multiplyScalar(0.95 + rnd() * 0.1),
      ou = rnd(),
      ov = rnd();
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y,
      h = g.boundingBox.max.y - y0 || 1;
    for (let i = 0; i < p.count; i += 3) {
      let nx = 0,
        ny = 0,
        nz = 0;
      for (let j = 0; j < 3; j++) {
        nx += n.getX(i + j);
        ny += n.getY(i + j);
        nz += n.getZ(i + j);
      }
      nx = Math.abs(nx);
      ny = Math.abs(ny);
      nz = Math.abs(nz);
      for (let j = 0; j < 3; j++) {
        const X = p.getX(i + j),
          Y = p.getY(i + j),
          Z = p.getZ(i + j),
          a = shade ? lerp(0.74, 1.04, (Y - y0) / h) : 1;
        P.push(X, Y, Z);
        N.push(n.getX(i + j), n.getY(i + j), n.getZ(i + j));
        C.push(k.r * a, k.g * a, k.b * a);
        if (ny > nx && ny > nz) U.push(X / 6 + ou, Z / 6 + ov);
        else if (nx > nz) U.push(Z / 6 + ou, Y / 6 + ov);
        else U.push(X / 6 + ou, Y / 6 + ov);
      }
    }
  };
  for (const p of list) {
    if (p[0] === 'b') {
      const [, w, h, d, x, y, z, c, bv = 0.18, tp = 1, rx = 0, ry = 0, rz = 0] = p;
      push(bevel(w, h, d, Math.min(bv, w * 0.45, h * 0.45, d * 0.45), tp), c, x, y, z, [rx, ry, rz]);
    } else if (p[0] === 'c') {
      const [, a, b, l, x, y, z, c, ax = 'y', sg = 12, o = [0, 0, 0]] = p,
        t = AX[ax];
      push(new T.CylinderGeometry(a, b, l, sg), c, x, y, z, [t[0] + o[0], t[1] + o[1], t[2] + o[2]]);
    } else
      push(
        new T.TubeGeometry(new T.CatmullRomCurve3(p[1].map(v => V(...v))), 14, p[2], 6),
        p[3],
        0,
        0,
        0,
        [0, 0, 0],
        false
      );
  }
  const g = new T.BufferGeometry();
  for (const [n, a, k] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['color', C, 3],
    ['uv', U, 2]
  ])
    g.setAttribute(n, new T.Float32BufferAttribute(a, k));
  return g;
}
function bevel(w, h, d, b, tp) {
  const H = [w / 2, h / 2, d / 2],
    pt = (s, a) => s.map((q, i) => q * (i === a ? H[i] : H[i] - b)),
    tri = [],
    add3 = (...v) => {
      const A = V(...v[0]),
        B = V(...v[1]),
        C = V(...v[2]),
        n = B.clone().sub(A).cross(C.clone().sub(A)),
        o = A.clone().add(B).add(C);
      if (n.dot(o) < 0) [v[1], v[2]] = [v[2], v[1]];
      tri.push(...v[0], ...v[1], ...v[2]);
    },
    S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3,
      v = (a + 2) % 3;
    for (const s of S) {
      const c = (x, y) => {
        const q = [0, 0, 0];
        q[a] = s;
        q[u] = x;
        q[v] = y;
        return pt(q, a);
      };
      add3(c(-1, -1), c(1, -1), c(1, 1));
      add3(c(-1, -1), c(1, 1), c(-1, 1));
      for (const t of S) {
        const e = (f, z) => {
          const q = [0, 0, 0];
          q[a] = s;
          q[u] = t;
          q[v] = z;
          return pt(q, f);
        };
        add3(e(a, -1), e(u, -1), e(u, 1));
        add3(e(a, -1), e(u, 1), e(a, 1));
      }
    }
  }
  for (const x of S) for (const y of S) for (const z of S) add3(pt([x, y, z], 0), pt([x, y, z], 1), pt([x, y, z], 2));
  const g = new T.BufferGeometry(),
    p = new Float32Array(tri);
  if (tp !== 1)
    for (let i = 0; i < p.length; i += 3) {
      const k = lerp(1, tp, (p[i + 1] + h / 2) / h);
      p[i] *= k;
      p[i + 2] *= k;
    }
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  return g;
}
/* 印字: 機体番号、注意書き、虎縞 */
const decals = {},
  decal = (k, w, h, f) =>
    decals[k] ||
    (decals[k] = new T.MeshStandardMaterial({
      map: canvas(w, h, f),
      transparent: true,
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      depthWrite: false
    }));
const chip = (g, w, h, n) => {
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 3, rnd() * 3, 0, 7);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
};
const DNUM = c =>
  decal('num' + c, 256, 160, g => {
    g.fillStyle = c;
    g.font = '900 150px "Dela Gothic One",Impact,sans-serif';
    g.textAlign = 'center';
    g.fillText('07', 128, 132);
    chip(g, 256, 160, 60);
  });
const DWARN = () =>
  decal('warn', 256, 128, g => {
    g.fillStyle = '#ffc83d';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#1c1a1c';
    g.fillRect(8, 8, 240, 34);
    g.fillStyle = '#ffc83d';
    g.font = '700 28px sans-serif';
    g.textAlign = 'center';
    g.fillText('⚠ 注意 CAUTION', 128, 35);
    g.fillStyle = '#1c1a1c';
    g.font = '700 21px sans-serif';
    g.fillText('可動部に近づくな', 128, 72);
    g.font = '16px sans-serif';
    g.fillText('油圧 21MPa / 24V', 128, 102);
    chip(g, 256, 128, 40);
  });
const DTIGER = () =>
  decal('tiger', 256, 32, g => {
    g.fillStyle = '#ffc83d';
    g.fillRect(0, 0, 256, 32);
    g.fillStyle = '#201d20';
    for (let i = -1; i < 9; i++) {
      g.beginPath();
      g.moveTo(i * 32, 32);
      g.lineTo(i * 32 + 16, 32);
      g.lineTo(i * 32 + 32, 0);
      g.lineTo(i * 32 + 16, 0);
      g.fill();
    }
    chip(g, 256, 32, 30);
  });
const DTXT = (t, c) =>
  decal('t' + t + c, 256, 48, g => {
    g.fillStyle = c;
    g.font = '700 34px sans-serif';
    g.textAlign = 'center';
    g.fillText(t, 128, 37);
    chip(g, 256, 48, 14);
  });
const stick = (p, m, w, h, x, y, z, ry = 0, rx = 0, rz = 0) => {
  const o = new T.Mesh(new T.PlaneGeometry(w, h), m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz, 'YXZ');
  o.receiveShadow = true;
  p.add(o);
  return o;
};
