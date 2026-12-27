/* 残像: 走っている瞬間の姿を数枚だけ薄く残す */
const TRAIL = Array.from({ length: 14 }, () => ({
  t: 0,
  l: [],
  m: new T.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: 0, fog: false })
}));
let tn = 0;
function trail(B, me, dt, sp) {
  me.mkb = Math.max(0, (me.mkb || 0) - dt);
  if (
    !B.rig ||
    !(me.mkb > 0 || (me.boost && sp > (me.tb > 0 ? 40 : me.mech === 'fast' ? 55 : me.mech === 'lady' ? 60 : 999))) ||
    B.sk
  )
    return;
  B.tr = (B.tr || 0) - dt;
  if (B.tr > 0) return;
  B.tr = me.mech === 'fast' ? 0.045 : 0.07;
  const g = TRAIL[(tn = (tn + 1) % TRAIL.length)];
  const own = B === my && !photo;
  g.t = g.max = own ? 0.17 : me.mech === 'fast' ? 0.36 : 0.24;
  g.k = (own ? 0.2 : 0.42) * (me.mech === 'fast' ? 1 : 0.7);
  g.m.color.set(me.tb > 0 ? TB(B)[0] : B === my ? '#8ec3e6' : '#e88a6a');
  if (me.tb > 0) {
    B.tr = 0.04;
    g.k = own ? 0.3 : 0.6;
    g.t = g.max = own ? 0.2 : 0.34;
  }
  B.root.updateMatrixWorld(true);
  let n = 0;
  for (const o of B.rig.all) {
    if (!o.isMesh || !o.geometry.attributes.color || o.geometry.attributes.position.count < 200) continue;
    let q = g.l[n];
    if (!q) {
      q = new T.Mesh(o.geometry, g.m);
      q.matrixAutoUpdate = false;
      q.frustumCulled = false;
      scene.add(q);
      g.l.push(q);
    }
    q.geometry = o.geometry;
    q.matrix.copy(o.matrixWorld);
    q.matrixWorldNeedsUpdate = true;
    q.visible = true;
    /* 手前から描いて、1枚の影として重ならないようにする */ const e = o.matrixWorld.elements;
    q.renderOrder = 20 + Math.hypot(e[12] - cam.position.x, e[13] - cam.position.y, e[14] - cam.position.z) * 0.01;
    n++;
  }
  for (let i = n; i < g.l.length; i++) g.l[i].visible = false;
}
function trails(dt) {
  for (const g of TRAIL)
    if (g.t > 0) {
      g.t -= dt;
      g.m.opacity = Math.max(0, g.t / g.max) ** 1.6 * g.k;
      if (g.t <= 0) for (const o of g.l) o.visible = false;
    }
}
/* ---- ターボの光。自分は青、相手は赤紫 ---- */
const TB = B => (B === my ? ['#5fc8ff', '#d8f4ff'] : ['#ff5a7a', '#ffe0ea']),
  TBM = [0, 1].map(i => [addM(i ? '#ff5a7a' : '#4fc0ff', 0.85), addM('#fff', 0.95)]),
  RN = 26,
  Zf = new T.Vector3(0, 0, 1);
function ribbon() {
  const g = new T.BufferGeometry(),
    n = RN * 2,
    ix = [];
  for (let i = 0; i < RN - 1; i++) {
    const a = i * 2;
    ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setIndex(ix);
  const m = addM('#fff', 1);
  m.vertexColors = true;
  const o = new T.Mesh(g, m);
  o.frustumCulled = false;
  o.visible = false;
  scene.add(o);
  return o;
}
const RB = [
  [ribbon(), ribbon()],
  [ribbon(), ribbon()]
];
function turboFx(B, m, dt) {
  const own = B === my ? 0 : 1,
    on = m.tb > 0 && !m.mel && !m.dead && !(m.cloak > 0.35) && !photo,
    h = (B.th = B.th || []),
    p = m.pos,
    v = m.vel,
    C = TB(B);
  if (on !== !!B.ton) {
    B.ton = on;
    for (const f of B.jets || [])
      if (f.children && f.children.length > 1 && f.children[0].material) {
        for (const i of [0, 1]) {
          const c = f.children[i];
          c.userData.m1 = c.userData.m1 || c.material;
          c.material = on ? TBM[own][i] : c.userData.m1;
        }
        if (f.children[2]) f.children[2].material.color.set(on ? C[0] : '#ffb050');
      }
    if (on && MP.zero) {
      B.tw = 0.25;
      h.length = 0;
    } else if (on) {
      B.tw = 0;
      h.length = 0;
      const d = tmp2.copy(v).normalize().clone(),
        c = V(p.x, p.y + 9, p.z).addScaledVector(d, -5); /* 点火 */
      for (const [r, k] of [
        [34, 0],
        [20, 1]
      ]) {
        wave(c, r, C[k], false);
        const w = waves[wn];
        w.dir = new T.Quaternion().setFromUnitVectors(Zf, d);
        w.gl = own ? 2.4 : 1.3;
      }
      for (let i = 0; i < 26; i++)
        emit(
          bits,
          tmp.copy(c).add(rv(3)),
          d
            .clone()
            .multiplyScalar(-70 - R() * 90)
            .add(rv(46)),
          0.25 + R() * 0.35,
          0.9,
          0.2,
          C[1],
          C[0],
          0,
          3
        );
      if (own)
        from(p, 320, n => {
          hiss('bandpass', 300, 3000, 0.5, 0.8 * n);
          tone('sine', 140, 45, 0.35, 0.5 * n);
        });
    }
  }
  if (on) {
    h.unshift([p.x, p.y, p.z, Math.sin(m.face ?? m.yaw), Math.cos(m.face ?? m.yaw), 0]);
    B.tw -= dt;
    if (B.tw <= 0 && v.length() > 40) {
      B.tw = 0.11;
      /* 突き抜けた空気の輪 */ const d = tmp2.copy(v).normalize();
      wave(tmp.set(p.x, p.y + 9, p.z).addScaledVector(d, -6), 15, C[0], false);
      const w = waves[wn];
      w.dir = new T.Quaternion().setFromUnitVectors(Zf, d);
      w.gl = 0.5;
    }
    if (R() < dt * 70) {
      const q = tmp.set(p.x, p.y + 9, p.z).add(rv(6));
      emit(
        bits,
        q,
        V(-v.x * 0.25, -v.y * 0.25, -v.z * 0.25).add(rv(14)),
        0.25 + R() * 0.25,
        0.7,
        0.1,
        C[1],
        C[0],
        0,
        1.5
      );
    }
  }
  for (const q of h) q[5] += dt;
  while (h.length && (h[h.length - 1][5] > 0.42 || h.length > RN)) h.pop();
  const a = h.length > 1;
  RB[own].forEach((o, k) => {
    o.visible = a;
    if (!a) return;
    const P = o.geometry.attributes.position,
      K = o.geometry.attributes.color,
      s = k ? 1 : -1,
      c = new T.Color(C[0]),
      w = new T.Color(C[1]);
    const pt = i => {
      const q = h[Math.min(i, h.length - 1)];
      return V(q[0] + q[4] * s * 4.6, q[1] + 12, q[2] - q[3] * s * 4.6);
    };
    let A = pt(0);
    for (let i = 0; i < RN; i++) {
      const N = pt(i + 1),
        q = h[Math.min(i, h.length - 1)],
        f = Math.max(0, 1 - q[5] / 0.42),
        e = i >= h.length ? 0 : (MP.zero ? 0.3 : 1) * f * clamp((A.distanceTo(cam.position) - 10) / 16, 0, 1);
      const d = N.clone().sub(A);
      if (d.lengthSq() < 1e-4) d.copy(v).negate();
      const sd = d
        .cross(tmp.copy(A).sub(cam.position))
        .normalize()
        .multiplyScalar(0.35 + 1.15 * f);
      P.setXYZ(i * 2, A.x + sd.x, A.y + sd.y, A.z + sd.z);
      P.setXYZ(i * 2 + 1, A.x - sd.x, A.y - sd.y, A.z - sd.z);
      for (const j of [0, 1]) {
        const u = f * f * (MP.zero ? 0.15 : 0.7);
        K.setXYZ(i * 2 + j, lerp(c.r, w.r, u) * e, lerp(c.g, w.g, u) * e, lerp(c.b, w.b, u) * e);
      }
      A = N;
    }
    P.needsUpdate = K.needsUpdate = true;
  });
}
/* 流れる線: 自分の周りの空気 */
const NSL = 48,
  slM = new T.InstancedMesh(new T.BoxGeometry(0.09, 0.09, 1), addM('#fff4e0', 0), NSL),
  slP = Array.from({ length: NSL }, () => V(1e4, 0, 0));
slM.frustumCulled = false;
slM.layers.set(0);
scene.add(slM);
let rush = 0;
const sd = new T.Object3D();
function speedFx(dt) {
  const sp = me.vel.length(),
    f = me.mech === 'fast' ? 1 : me.mech === 'quad' ? 0.9 : me.mech === 'lady' ? 0.6 : 0.35,
    tz = me.tb > 0 && !me.mel,
    w = me.boost && !me.dead && !photo ? (tz ? 1.25 : clamp((sp - 45) / 70, 0, 1) * f) : 0;
  slM.material.color.set(tz ? '#9fe0ff' : '#fff4e0');
  rush = damp(rush, w, w > rush ? (tz ? 22 : 7) : tz ? 5 : 8, dt);
  slM.visible = rush > 0.03;
  $('rush').style.opacity = calm ? 0 : rush * 0.6;
  if (rush > 0.03)
    $('rush').style.transform = `rotate(${(((time * 61) | 0) * 47) % 360}deg) scale(${1.25 + R() * 0.15})`;
  if (!slM.visible) return;
  slM.material.opacity = rush * (tz ? 0.5 : 0.26);
  const d = tmp.copy(me.vel).normalize().clone();
  slP.forEach((p, i) => {
    if (p.distanceTo(cam.position) > 95 || tmp2.copy(p).sub(cam.position).dot(d) < -25) {
      const a = R() * PI * 2,
        r = 15 + R() * 26;
      p.copy(cam.position)
        .addScaledVector(d, 30 + R() * 60)
        .add(
          V(
            Math.cos(a) * r * Math.abs(d.z) + Math.sin(a) * r * d.x * 0.2,
            Math.sin(a) * r * 0.7,
            Math.cos(a) * r * Math.abs(d.x)
          )
        );
    }
    sd.position.copy(p);
    sd.lookAt(tmp2.copy(p).add(d));
    sd.scale.set(1, 1, 7 + rush * 20);
    sd.updateMatrix();
    slM.setMatrixAt(i, sd.matrix);
  });
  slM.instanceMatrix.needsUpdate = true;
}
/* 光学迷彩: 先に背景だけを描き、それを機体の面の向きに応じてずらして貼る */
const CLOAK = new T.ShaderMaterial({
    uniforms: {
      b: { value: null },
      r: { value: new T.Vector2(1, 1) },
      o: { value: 0 },
      t: { value: 0 },
      k: { value: 1 }
    },
    vertexShader:
      'varying vec3 n,v,w;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 n,v,w;uniform sampler2D b;uniform vec2 r;uniform float o,t,k;void main(){vec3 N=normalize(n);float f=1.-abs(dot(N,normalize(v)));vec2 u=gl_FragCoord.xy/r;
 float q=sin(w.y*1.7+t*5.)*.5+sin(w.x*1.3+w.z*1.1-t*4.)*.5;vec2 d=(N.xy*(1.+o*2.2)+q*(.06+o*.5))*vec2(r.y/r.x,1.)*1.25*k/max(length(v),12.);
 vec3 c=vec3(texture2D(b,u+d*(1.+.08+o*.25)).r,texture2D(b,u+d).g,texture2D(b,u+d*(1.-.08-o*.25)).b);
 c+=k*vec3(.7,.93,1.)*(pow(f,4.)*(.035+o*.3)+o*.09*smoothstep(.6,1.,sin(w.y*6.-t*14.)));gl_FragColor=vec4(c,1.);}`
  }),
  HOT = new T.MeshLambertMaterial({
    vertexColors: true,
    color: '#a8553a',
    emissive: '#d92a04',
    emissiveIntensity: 0.55
  });
/* 機体全体の見た目を差し替える(迷彩、赤熱化)。null で元に戻す */
function skin(B, m) {
  if (B.sk === m) return;
  B.sk = m;
  B.root.traverse(o => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh) {
      o.visible = m !== CLOAK;
      return;
    }
    const u = o.userData;
    if (!u.m0) u.m0 = o.material;
    if (u.m0.blending === T.AdditiveBlending) {
      return;
    }
    o.material = m === HOT && !u.m0.vertexColors ? u.m0 : m || u.m0;
    o.layers.set(m === CLOAK ? 1 : 0);
    if (u.cs === undefined) u.cs = o.castShadow;
    o.castShadow = m !== CLOAK && u.cs;
  });
}
let B2 = 0,
  L2 = 0;

function camera(dt) {
  fovK = damp(fovK, me.tb > 0 && !me.mel ? 1.75 : me.boost ? (me.mech === 'fast' ? 1.5 : 0.85) : 0, 7, dt);
  cam.fov = lerp(62 + fovK * (calm ? 5 : 19), W0().zoom || 62, me.ads);
  cam.updateProjectionMatrix();
  if (STG.on) STG.view();
  else if (!me.started) {
    const a = time * 0.12 + 0.75;
    tmp.set(me.pos.x + Math.sin(a) * 27, me.pos.y + 9 + Math.sin(time * 0.2) * 3, me.pos.z - Math.cos(a) * 27);
    cam.position.copy(tmp);
    cam.lookAt(me.pos.x + Math.cos(a) * 9, me.pos.y + 11, me.pos.z + Math.sin(a) * 9);
  } else {
    camDir.set(-Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch));
    const Mc = MECHS[me.mech],
      sc = W0().scope ? me.ads : 0,
      hi = lerp(Mc.up || 18.5, 16.5, sc),
      /* 真上・真下を向くほど横へ寄せて、自分の体で狙う先が隠れないようにする */
      sw = lerp(Mc.side || 6.5, 3, sc) + 3.5 * T.MathUtils.smoothstep(Math.abs(me.pitch), 0.9, 1.4),
      side = V(Math.cos(me.yaw), 0, -Math.sin(me.yaw));
    tmp2.set(me.pos.x, me.pos.y + 12, me.pos.z);
    tmp2.y += Math.min(hi - 12, Math.max(0, cast(tmp2, V(0, 1, 0), hi) - 1.5));
    const sd = Math.min(sw, Math.max(0, cast(tmp2, side, sw + 1.5) - 1.5));
    tmp2.addScaledVector(side, sd);
    camPos.x = damp(camPos.x, tmp2.x, 26, dt);
    camPos.y = damp(camPos.y, tmp2.y, sc > 0.1 ? 30 : 18, dt);
    camPos.z = damp(camPos.z, tmp2.z, 26, dt);
    const bk = camDir.clone().negate(),
      far = lerp(31 + fovK * 3, W0().scope ? 4 : 19, me.ads),
      w = cast(camPos, bk, far + 3) - 1.5,
      wd = clamp(w, 3, far);
    camDist = w < camDist && w < far ? wd : damp(camDist, wd, me.ads > 0.1 ? 14 : 6, dt);
    cam.position.copy(camPos).addScaledVector(bk, camDist);
    cam.lookAt(tmp.copy(cam.position).add(camDir));
    my.root.visible = camDist > 9 && !me.dead;
    const gh = (me.mech === 'heavy' || (me.cs && MECHS.cus.bw > 7)) && me.ads > 0.35;
    if (my.gh !== gh) {
      my.gh = gh;
      ghost(gh);
    }
  }
  if (me.started && !STG.on) {
    FPV.view(dt);
    wallCam(dt);
  }
  if (photo) {
    const q = V(Math.sin(PH.y) * Math.cos(PH.p), Math.sin(PH.p), Math.cos(PH.y) * Math.cos(PH.p)),
      c = me.pos.clone();
    c.y += 9.5;
    cam.position.copy(c).addScaledVector(q, Math.max(10, Math.min(PH.r, cast(c, q, PH.r + 2) - 1.5)));
    cam.fov = 50;
    cam.updateProjectionMatrix();
    cam.lookAt(c);
    my.root.visible = true;
    shake = 0;
  }
  if (me.drn && !STG.on) {
    const d = me.drn;
    cam.position.copy(d.p);
    cam.fov = 88;
    cam.updateProjectionMatrix();
    cam.lookAt(tmp.copy(d.p).add(dronePilot(d)));
    cam.rotateZ(-d.r);
    my.root.visible = true;
    shake *= 0.5;
  }
  if (me.started && !STG.on && !me.drn) omoCam(dt);
  shake = damp(shake, 0, 7, dt);
  if (shake > 0.01) {
    const t = performance.now() * 0.001;
    cam.position.x += Math.sin(t * 71) * shake * 0.7;
    cam.position.y += Math.sin(t * 89 + 1) * shake * 0.8;
    cam.rotateZ(Math.sin(t * 63) * shake * 0.012);
  }
  let sm = 0;
  for (const c of clouds) sm = Math.max(sm, inSmoke(cam.position, c));
  scene.fog.color.set(ENV.fog).lerp(pc.set('#c9c2cb'), sm);
  scene.fog.near = lerp(ENV.near, 4, sm);
  scene.fog.far = lerp(ENV.far, 62, Math.sqrt(sm));
  sky.visible = sm < 0.6;
  scene.background = sm < 0.6 ? null : scene.fog.color;
  {
    const c = cam.position,
      un = GH.u && c.y < GH.ce + 2 && maskAt(c.x, c.z) > 0;
    hemi.intensity = damp(hemi.intensity, un ? MP.in : MP.hemi[2], 5, 1 / 60);
  }
  sky.position.copy(cam.position);
  const g = Math.round;
  const sc = STG.on ? STG.at : me.drn ? me.drn.p : me.pos;
  sun.target.position.set(g(sc.x / 4) * 4, MP.zero ? g(sc.y / 4) * 4 : 0, g(sc.z / 4) * 4);
  DUST(!!MP.zero && me.started && !STG.on, me.vel);
  HEAD(!!MP.zero && me.started && !photo && !STG.on, me.vel);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 420);
}
