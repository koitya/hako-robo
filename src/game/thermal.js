/* ===== 高速の C: 熱視界 =====
   数秒だけ、画面が熱の絵になり、相手が壁の向こうでも光って見える。光学迷彩も見破る。
   強いので、使った瞬間に相手へ「見られている!」と伝わる。m.tv=残り秒。撃った弾は壁を抜けない */
const THERM = { time: 4, cool: 18 };
const TH = (() => {
  /* 描き終わった画面を、冷たい青の絵に塗り替える板 */
  const cold = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      fog: false,
      uniforms: { m: { value: null }, r: { value: new T.Vector2() }, a: { value: 0 }, t: { value: 0 } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D m;uniform vec2 r;uniform float a,t;
 void main(){vec2 u=gl_FragCoord.xy/r;vec3 c=texture2D(m,u).rgb;float l=dot(c,vec3(.3,.59,.11));
 vec3 k=mix(vec3(.012,.018,.075),vec3(.05,.17,.46),smoothstep(0.,.55,l));k=mix(k,vec3(.42,.2,.55),smoothstep(.72,1.,l)*.6);
 k*=.93+.07*sin(gl_FragCoord.y*1.6+t*9.);float v=length(u-.5);k*=1.-v*v*.7;gl_FragColor=vec4(mix(c,k,a),1.);}`
    }),
    /* 熱い物。胴が一番熱く、手足の先ほど赤い */
    hot = new T.ShaderMaterial({
      fog: false,
      uniforms: { y: { value: 0 } },
      vertexShader:
        'varying vec3 n;varying float h;uniform float y;void main(){n=normalize(normalMatrix*normal);vec4 w=modelMatrix*vec4(position,1.);h=w.y-y;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 n;varying float h;void main(){float t=clamp(clamp(1.-abs(h-12.)/13.,0.,1.)*.75+pow(abs(n.z),.7)*.45,0.,1.);
 vec3 c=t<.4?mix(vec3(.45,.05,.4),vec3(.95,.2,.1),t/.4):t<.75?mix(vec3(.95,.2,.1),vec3(1.,.75,.1),(t-.4)/.35):mix(vec3(1.,.75,.1),vec3(1.,1.,.9),(t-.75)/.25);gl_FragColor=vec4(c,1.);}`
    }),
    flat = new T.Scene(),
    body = new T.Scene(),
    q = new T.Mesh(new T.PlaneGeometry(2, 2), cold),
    oc = new T.Camera(),
    off = [];
  q.frustumCulled = false;
  flat.add(q);
  body.overrideMaterial = hot;
  body.matrixWorldAutoUpdate = false;
  let a = 0;
  return {
    get a() {
      return a;
    },
    tick(dt) {
      a = clamp(a + (me.tv > 0 && !me.dead ? dt / 0.16 : -dt / 0.25), 0, 1);
    },
    draw() {
      if (a <= 0) return;
      grabScreen();
      cold.uniforms.m.value = grab;
      cold.uniforms.r.value.copy(O2);
      cold.uniforms.a.value = a;
      cold.uniforms.t.value = calm ? 0 : time;
      ren.autoClear = false;
      const su = ren.shadowMap.autoUpdate;
      ren.shadowMap.autoUpdate = false;
      ren.render(flat, oc);
      if (a > 0.5) {
        ren.clearDepth();
        for (const f of foes) {
          const o = f === ri ? op.root : f.o;
          if (!o || !f.alive || (f === ri && ri.dead)) continue;
          /* 光や半透明の飾りは、熱の絵には出さない */
          off.length = 0;
          o.traverse(e => {
            if (e.visible && (e.isSprite || (e.isMesh && e.material.transparent && e.material !== CLOAK))) {
              e.visible = false;
              off.push(e);
            }
          });
          hot.uniforms.y.value = f.pos.y;
          body.children = [o];
          cam.layers.enable(1);
          ren.render(body, cam);
          cam.layers.set(0);
          for (const e of off) e.visible = true;
        }
        body.children = [];
      }
      ren.autoClear = true;
      ren.shadowMap.autoUpdate = su;
    }
  };
})();
function thermSkill(dt, lk) {
  me.tvc = Math.max(0, (me.tvc || 0) - dt);
  if (me.tv > 0) {
    me.tv = me.dead ? 0 : Math.max(0, me.tv - dt);
    if (!me.tv) tone('sine', 700, 240, 0.25, 0.16);
  }
  TH.tick(dt);
  const c = !!key.KeyC,
    hit = c && !me.kt && !lk;
  me.kt = c;
  if (!MECHS[me.mech].therm) {
    me.tv = 0;
    return;
  }
  if (!hit) return;
  if (me.tvc > 0 || me.dead) {
    tone('square', 200, 150, 0.1, 0.12);
    return;
  }
  me.tv = THERM.time;
  me.tvc = THERM.cool;
  tone('sine', 240, 1500, 0.3, 0.22);
  hiss('bandpass', 700, 3600, 0.35, 0.3);
}
/* 相手が使い始めた時の知らせ */
function thermSeen(on) {
  if (on && !(ri.tv > 0) && !me.dead) {
    flashMsg = '見られている!';
    flashT = performance.now();
    for (const t of [0, 130, 260]) setTimeout(() => tone('square', 1250, 1250, 0.07, 0.16), t);
  }
  ri.tv = on ? 1 : 0;
}
