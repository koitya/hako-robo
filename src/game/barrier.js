/* ===== バリアの見た目と音 =====
   残りの計算は部屋主がする(online.js の judge と、250ミリ秒ごとの回復)。数値は config.js の BAR */
const BARM = [0, 1].map(
    () =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        fog: false,
        uniforms: { a: { value: 0 }, b: { value: 0 }, c: { value: new T.Color('#6fc0ff') } },
        vertexShader:
          'varying vec3 p,n,v;void main(){p=position;vec4 e=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-e.xyz;gl_Position=projectionMatrix*e;}',
        /* 六角の網目。割れる時(b)は、網目ごとにばらばらに消える */
        fragmentShader: `uniform float a,b;uniform vec3 c;varying vec3 p,n,v;
 float H(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 u=vec2(atan(p.x,p.z)*3.2,p.y*3.4);vec2 s=vec2(1.,1.7320508);vec2 g=mod(u,s)-s*.5,h=mod(u-s*.5,s)-s*.5;
 bool k=dot(g,g)<dot(h,h);vec2 q=k?g:h,i=u-q;q=abs(q);float d=max(q.x,dot(q,normalize(s)));
 float l=smoothstep(.40,.49,d),r=pow(1.-abs(dot(normalize(n),normalize(v))),2.);
 float m=b>0.?step(b,H(floor(i*7.))):1.;
 gl_FragColor=vec4(mix(c,vec3(1.),l*.5),(l*.75+r*.5+.05+b*.35)*a*m);}`
      })
  ),
  BARO = BARM.map(m => {
    const o = new T.Mesh(new T.SphereGeometry(1, 28, 20), m);
    o.visible = false;
    o.renderOrder = 9;
    scene.add(o);
    return { o, t: 0, br: 0 };
  });
/* own=自分の物か br=割れたか */
function barFx(m, own, br) {
  const q = BARO[own ? 0 : 1];
  q.br = br ? 1 : q.br > 0 && q.t > 0 ? q.br : 0;
  q.t = br ? 0.55 : Math.max(q.t, 0.24);
  if (!br) {
    if (own) tone('sine', 1500, 900, 0.05, 0.09);
    else tone('triangle', 1900, 2500, 0.05, 0.07);
    return;
  }
  const c = m.pos.clone().setY(m.pos.y + 9);
  for (let i = 0; i < 34; i++) {
    const d = rv(1).normalize();
    emit(
      bits,
      tmp.copy(c).addScaledVector(d, 9),
      d
        .clone()
        .multiplyScalar(40 + R() * 60)
        .add(V(0, 14, 0)),
      0.5 + R() * 0.5,
      0.7 + R() * 1.1,
      0,
      '#eaf7ff',
      '#5fb4ff',
      55
    );
  }
  wave(c, 26, '#8fd0ff');
  /* ガラスが割れるような音 */
  const z = v => {
    hiss('highpass', 6500, 2600, 0.28, 0.6 * v);
    for (const [f, t] of [
      [2700, 0],
      [3500, 40],
      [2200, 85],
      [4100, 130]
    ])
      setTimeout(() => tone('triangle', f, f * 0.55, 0.16, 0.16 * v), t);
    tone('square', 420, 60, 0.2, 0.28 * v);
  };
  z(own ? 1 : 0.85);
  if (own) {
    bump(0.9);
    flashMsg = 'バリアが割れた!';
  } else {
    hitT = 0.4;
    flashMsg = 'バリア破壊!';
  }
  flashT = performance.now();
}
function barDraw(dt) {
  [me, ri].forEach((m, i) => {
    const q = BARO[i],
      on = q.t > 0 && net.on && (i ? ri.alive && op.root.visible : !me.dead && !FPV.live());
    q.t -= dt;
    q.o.visible = on;
    if (!on) return;
    const k = q.br ? clamp(q.t / 0.55, 0, 1) : clamp(q.t / 0.24, 0, 1),
      s = q.br ? 1 + (1 - k) * 0.35 : 1;
    q.o.position.copy(m.pos);
    q.o.position.y += 9;
    q.o.scale.set(8.6 * s, 11 * s, 8.6 * s);
    BARM[i].uniforms.a.value = q.br ? 0.95 : k * 0.55 * (i ? 1 : 0.4);
    BARM[i].uniforms.b.value = q.br ? 1.02 - k : 0;
  });
}
let barWas = 0;
/* 自分のバリアの棒。戻り始めた時と、満タンになった時は音で知らせる */
function barHud(r, a) {
  const v = num(r.bar && r.bar[a], 500),
    m = num(r.bmax && r.bmax[a], 500);
  $('bau').style.width = (m ? clamp((v / m) * 100, 0, 100) : 0) + '%';
  $('bat').textContent =
    v > 0 || r.phase !== 'fight' ? 'バリア ' + Math.ceil(v) + ' / ' + m : 'バリアなし! 4秒隠れると戻る';
  $('hp').classList.toggle('bare', r.phase === 'fight' && !(v > 0) && !!r.alive[a]);
  if (r.phase === 'fight' && v > barWas + 0.5) {
    if (barWas <= 0.01) tone('sine', 380, 900, 0.4, 0.16);
    else if (v >= m) {
      tone('sine', 900, 1350, 0.18, 0.16);
      BARO[0].br = 0;
      BARO[0].t = 0.24;
    }
  }
  barWas = v;
}
