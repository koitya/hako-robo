/* ===== 無重力での噴射の炎 =====
   m.th=噴射で進もうとしている向き、m.pw=強さ(0〜1。0.4くらいまでが普通の移動、1がアフターバーナー)。
   機体の噴射口のうち、進む向きと逆を向いている物を選んで、そこから炎を伸ばす */
const BURN = (() => {
  const N = 8,
    geo = new T.CylinderGeometry(1, 1, 1, 14, 24, true).translate(0, 0.5, 0),
    mk = (c0, c1, c2, core) =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        fog: false,
        uniforms: {
          t: { value: 0 },
          p: { value: 0 },
          e: { value: 1 },
          a: { value: new T.Color(c0) },
          b: { value: new T.Color(c1) },
          c: { value: new T.Color(c2) }
        },
        /* 太さ: 口から少し膨らんで先細り。強い時は、くびれと膨らみが並ぶ */
        vertexShader: `uniform float t,p;varying float y;varying vec3 n,v;void main(){y=position.y;
 float w=sin(y*22.-t*9.)*.5+.5;float r=(.55+.75*smoothstep(0.,.13,y))*pow(1.-y,.75)*(1.+p*${core ? '.75' : '.18'}*(w-.5)*(1.-y))*(1.+.07*sin(t*71.+y*9.));
 vec3 q=vec3(position.x*r,y,position.z*r);vec4 e=modelViewMatrix*vec4(q,1.);n=normalMatrix*vec3(position.x,.15,position.z);v=-e.xyz;gl_Position=projectionMatrix*e;}`,
        /* 縁を薄くして、中身の詰まったガスに見せる */
        fragmentShader: `uniform float t,p,e;uniform vec3 a,b,c;varying float y;varying vec3 n,v;void main(){float f=abs(dot(normalize(n),normalize(v)));
 float g=pow(f,${core ? '1.4' : '2.1'})*pow(1.-y,${core ? '1.1' : '1.5'})*smoothstep(0.,.03,y);
 vec3 k=mix(a,b,smoothstep(0.,.24,y));k=mix(k,c,smoothstep(.18,.6,y));
 float d=pow(sin(y*22.-t*9.)*.5+.5,3.)*p*(1.-y);g*=${core ? '1.+d*1.8' : '.8+d*.5'};
 g*=.88+.12*sin(t*53.+y*31.);gl_FragColor=vec4(k,g*(.35+.65*p)*e);}`
      }),
    kit = own => {
      const out = own ? mk('#9fdcff', '#3f8dff', '#ff7a2c') : mk('#ffc0d0', '#ff4a72', '#ff8a2c'),
        inn = own ? mk('#ffffff', '#d5f1ff', '#6fb8ff', true) : mk('#ffffff', '#ffe0ea', '#ff7a9a', true),
        l = [];
      for (let i = 0; i < N; i++) {
        const g = new T.Group(),
          a = new T.Mesh(geo, out),
          b = new T.Mesh(geo, inn),
          s = glow0(own ? '#7cc4ff' : '#ff7a9a');
        b.scale.set(0.5, 0.68, 0.5);
        a.renderOrder = 6;
        b.renderOrder = 7;
        a.frustumCulled = b.frustumCulled = false;
        g.add(a, b);
        g.visible = s.visible = false;
        scene.add(g, s);
        l.push({ g, s, a, b, k: 0 });
      }
      return { l, out, inn, p: 0, d: V(0, 0, -1), on: false };
    },
    K = [kit(true), kit(false)],
    up = V(0, 1, 0),
    back = V(),
    at = V(),
    ax = V(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion();
  return (B, m, dt) => {
    m.zj = !!MP.zero;
    const own = B === my,
      k = K[own ? 0 : 1],
      ok = !!MP.zero && !m.dead && !(m.cloak > 0.35) && B.root.visible && m.th,
      w = ok ? m.pw || 0 : 0;
    k.p = damp(k.p, w, w > k.p ? 16 : 9, dt);
    if (!ok || k.p < 0.02) {
      if (k.on)
        for (const f of k.l) {
          f.g.visible = f.s.visible = false;
          f.k = 0;
        }
      k.on = false;
      return;
    }
    k.on = true;
    if (w > 0) k.d.lerp(m.th, 1 - Math.exp(-18 * dt)).normalize();
    back.copy(k.d).negate();
    /* 炎を真後ろから覗き込むと光が重なって機体が見えなくなるので、その分だけ暗くする */
    const end = Math.abs(back.dot(at.copy(cam.position).sub(m.pos).normalize())),
      dim = lerp(1, own ? 0.45 : 0.6, clamp((end - 0.35) / 0.5, 0, 1));
    const P = k.p,
      hot = clamp((P - 0.45) / 0.55, 0, 1);
    for (const u of [k.out.uniforms, k.inn.uniforms]) {
      u.t.value = time % 100;
      u.p.value = P;
      u.e.value = lerp(1, dim, hot);
    }
    /* 噴射口を選ぶ。口の向きが合っている物を優先し、同じ場所に重ならないようにする */
    B.root.updateMatrixWorld(true);
    const c = [];
    for (const j of B.jets || []) {
      const e = j.matrixWorld.elements,
        z = V(-e[4], -e[5], -e[6]).normalize();
      c.push({
        x: V(e[12], e[13], e[14]),
        z,
        s: z.dot(back) + Math.min(0.5, (j.userData.r || 0.5) * 0.4) + (j.userData.sole ? 0.35 : 0)
      });
    }
    c.sort((a, b) => b.s - a.s);
    const use = [];
    for (const f of c) {
      if (use.length >= N) break;
      if (use.some(o => o.x.distanceToSquared(f.x) < 1.2)) continue;
      use.push(f);
    }
    k.l.forEach((f, i) => {
      const u = use[i];
      f.g.visible = !!u;
      f.s.visible = !!u && hot > 0.05;
      if (!u) return;
      /* 口の向きから大きく外れる炎は小さくする */
      const fit = clamp(0.55 + 0.45 * u.z.dot(back), 0.3, 1);
      ax.copy(u.z).multiplyScalar(0.35).add(back).normalize();
      q.setFromUnitVectors(up, ax);
      f.g.position.copy(u.x);
      f.g.quaternion.copy(q);
      const fl = 0.9 + R() * 0.2,
        len = (3.2 + 6.5 * Math.min(1, P / 0.45) + 21 * hot) * fit * fl,
        r = (0.42 + 0.35 * Math.min(1, P / 0.45) + 0.75 * hot) * (0.75 + 0.25 * fit);
      f.g.scale.set(r, len, r);
      f.s.position.copy(at.copy(u.x).addScaledVector(ax, 1.2));
      f.s.scale.setScalar((4 + 4 * hot) * fit * fl);
      f.s.material.opacity = 0.5 * hot * dim;
    });
    /* 点火: 大きく噴かし始めた瞬間に、炎の輪と火花 */
    if (hot > 0.35 && !k.lit) {
      k.lit = true;
      const o = V(m.pos.x, m.pos.y + 9, m.pos.z).addScaledVector(back, 5);
      for (const [r, z] of [
        [30, '#ff8a3c'],
        [18, '#e4f6ff']
      ]) {
        wave(o, r, z, false);
        const y = waves[wn];
        y.dir = new T.Quaternion().setFromUnitVectors(Zf, back);
        y.gl = 1.1;
      }
      for (let i = 0; i < 22; i++)
        emit(
          bits,
          at.copy(o).add(rv(4)),
          back
            .clone()
            .multiplyScalar(60 + R() * 110)
            .add(rv(34))
            .addScaledVector(m.vel, 0.4),
          0.35 + R() * 0.4,
          0.8,
          0.1,
          '#fff0c8',
          '#ff6a2c',
          0,
          2
        );
      if (own) {
        tone('sine', 88, 32, 0.6, 0.6);
        hiss('lowpass', 1500, 220, 0.8, 0.8);
      }
    }
    if (hot < 0.1) k.lit = false;
    /* 燃えている間: 火の粉、低い唸り、機体の照り返し、わずかな揺れ */
    if (hot > 0.3) {
      if (use.length && R() < dt * 45)
        emit(
          bits,
          use[(R() * use.length) | 0].x,
          back
            .clone()
            .multiplyScalar(70 + R() * 50)
            .add(rv(14))
            .addScaledVector(m.vel, 0.4),
          0.3 + R() * 0.3,
          0.45,
          0.1,
          '#ffe2a8',
          '#ff5a2c',
          0,
          1
        );
      k.n = (k.n || 0) - dt;
      if (own && k.n < 0) {
        k.n = 0.16;
        hiss('lowpass', 420 + R() * 260, 160, 0.3, 0.42 * hot);
      }
      if (own) {
        flash.color.set('#ff9a50');
        flash.position.copy(m.pos).addScaledVector(back, 9);
        flash.position.y += 9;
        flash.intensity = Math.max(flash.intensity, 420 * hot * (0.85 + R() * 0.3));
        if (!calm) shake = Math.max(shake, 0.16 * hot);
      }
    }
  };
})();
