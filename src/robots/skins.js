/* ===== スキン(柄) =====
   色替え(iro.js)の上に重ねる柄。IRO の4色の後ろに番号(1から)を付けて、保存も通信もいっしょに運ぶ。
   柄は部品の表面で計算するので、組み直しも絵の読み込みもいらない。塗るのは、メインの色の所だけ。
   need=[記録の名前, 数] があれば、それを満たすまで選べない(ui/yarikomi.js) */
const SKINS = [
  null,
  { n: '競走', p: 1, c: ['#f2f1ec', '#c8323c', '#1f4fa8', '#ffffff'] },
  { n: '雪原', p: 2, c: ['#e6ebf1', '#9fb0c2', '#5f7894', '#7ffff0'] },
  { n: '密林', p: 2, c: ['#66743f', '#3a462c', '#c9b98a', '#d8ff5a'] },
  { n: '夜叉', p: 6, c: ['#b3262e', '#1d1e25', '#f0b62e', '#ffd45a'], need: ['win', 3] },
  { n: '蜂の巣', p: 4, c: ['#e8b22e', '#23242b', '#fff3b8', '#ffc83d'], need: ['kill', 25] },
  { n: '夕焼け', p: 5, c: ['#ff8a4a', '#43265c', '#ffd45a', '#ffd45a'], need: ['play', 3] },
  { n: '廃鉄', p: 8, c: ['#a08a72', '#5a4a40', '#c8702e', '#ffae5a'], need: ['play', 10] },
  { n: '稲妻', p: 3, c: ['#1f2a50', '#3d4f8f', '#8feaff', '#8feaff'], need: ['mel', 40] },
  { n: '墨流し', p: 9, c: ['#f2efe8', '#2a2c33', '#c8323c', '#ff5038'], need: ['kill', 10] },
  { n: '玉虫', p: 7, c: ['#2f7f78', '#3b2f6b', '#c79aff', '#c79aff'], need: ['wall', 8000] },
  { n: '電脳', p: 10, c: ['#171a22', '#23303f', '#ff4ad0', '#6affea'], need: ['royale', 1] },
  { n: '黄金', p: 11, c: ['#e0ac3e', '#6f431c', '#fff3c4', '#fff3c4'], need: ['win', 25] },
  { n: '砂漠迷彩', p: 2, c: ['#c9ad7c', '#8a6b45', '#e6d6ae', '#ffd27a'] },
  { n: '雪迷彩', p: 2, c: ['#eef2f5', '#8d99a6', '#c4ced8', '#9fe8ff'] },
  { n: '夜戦', p: 2, c: ['#2f3a44', '#1a2028', '#46545f', '#7dffb0'] },
  { n: '泥まみれ', p: 8, c: ['#6f7352', '#4a4636', '#8b7a55', '#ffc06a'] }
];
const SKN = (() => {
  const T0 = { value: 0 },
    pool = new Map(),
    HEAD = `varying vec3 kP;uniform vec3 kM,kB,kC;uniform float kT;
vec3 kN(){
#ifdef FLAT_SHADED
return normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
#else
return normalize(vNormal);
#endif
}
float kh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float kn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float kf(vec3 p){return kn(p)*.55+kn(p*2.1)*.3+kn(p*4.3)*.15;}`,
    /* o=下の色, p=場所, 結果の色は q, 光は e, 光沢は r(粗さの倍率) と t(金属) */
    PAT = {
      1: 'float s=fract((p.x+p.y*.6+p.z*.35)*.42);q=s<.2?kC:s<.27?vec3(1.):s<.36?kB:o;r=.55;',
      2: 'vec3 g=floor(p*2.6);float n=kf(g*.34);q=n<.4?kB:n<.54?kC:o;r=1.15;',
      3: 'float n=abs(kf(p*1.1)-.5),l=smoothstep(.022,.0,n);q=mix(o,kB,smoothstep(.2,.0,n)*.6);e=kC*l*(1.1+.7*sin(kT*3.+p.y*2.));',
      4: 'vec2 u=vec2(p.x+p.z,p.y)*1.7;vec2 s=vec2(1.,1.732);vec2 a=mod(u,s)-s*.5,b=mod(u-s*.5,s)-s*.5;vec2 h=dot(a,a)<dot(b,b)?a:b;h=abs(h);float d=max(h.x,dot(h,normalize(s)));q=d>.43?kB:mix(o,kC,step(.8,kh(floor(vec3(u-h,1.)*2.)))*.5);r=.7;',
      5: 'float k=clamp(p.y*.16+.5+kn(p*1.5)*.12,0.,1.);q=k<.5?mix(kB,o,k*2.):mix(o,kC,k*2.-1.);r=.6;',
      6: 'float n=sin(p.y*3.4+kf(p*vec3(.9,.5,.9))*9.);q=mix(o,kB,smoothstep(.25,.4,n));r=.7;',
      7: 'float k=pow(1.-abs(dot(kN(),normalize(vViewPosition))),1.1);q=.5+.5*cos(6.2832*(k*1.1+p.y*.03+vec3(.0,.33,.67))+2.2);q=mix(o,q*.85+.05,.72);r=.35;t=.75;',
      8: 'float n=kf(p*1.3),m=kf(p*4.+3.);q=mix(o,vec3(.2,.075,.03)*(.6+m),smoothstep(.46,.62,n));q=mix(q,vec3(.42,.16,.05),smoothstep(.6,.66,n)*m);r=1.5;',
      9: 'vec3 w=p*.55+vec3(kf(p*.7),kf(p*.7+9.),kf(p*.7+17.))*2.2;float n=kf(w*1.5);float l=smoothstep(.05,.0,abs(n-.47))+smoothstep(.56,.62,n);q=mix(o,kB,clamp(l,0.,1.));q=mix(q,kC,smoothstep(.02,.0,abs(n-.56)));r=.8;',
      10: 'vec3 g=fract(p*.95)-.5;float l=min(min(abs(g.x),abs(g.y)),abs(g.z));float w=step(.62,kh(floor(p*.95)));q=o;float k=smoothstep(.035,.0,l)*w;e=mix(kC,vec3(.25,1.,.85),step(.5,kh(floor(p*.95)+7.)))*k*(.7+.9*pow(.5+.5*sin(kT*2.4-p.y*1.6),6.)*3.);r=.4;',
      11: 'q=mix(o,o*vec3(1.1,.92,.62),kf(p*2.));r=.32;t=.95;'
    };
  function patch(m, id, c) {
    const U = c && {
      kM: { value: new T.Color(c[0]) },
      kB: { value: new T.Color(c[1]) },
      kC: { value: new T.Color(c[2]) }
    };
    m.onBeforeCompile = s => {
      s.uniforms.kT = T0;
      if (U) Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 kP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nkP=position;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + HEAD)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
vec3 kE=vec3(0.);float kR=1.,kTm=-1.;
${
  id
    ? `{vec3 v=vColor.rgb;float a=max(v.r,max(v.g,v.b))+1e-4,b=max(kM.r,max(kM.g,kM.b))+1e-4;
if(distance(v/a,kM/b)<.13&&a>b*.22){vec3 p=kP,o=kM,q=kM,e=vec3(0.);float r=1.,t=-1.;{${PAT[id]}}
float sh=diffuseColor.r/max(v.r,1e-4);diffuseColor.rgb=q*clamp(sh,0.,1.4)*min(1.,a/b);kE=e;kR=r;kTm=t;}}`
    : ''
}
/* 使い込んだ汚れ: 下の方と、くぼみの筋をほんの少し暗く */
diffuseColor.rgb*=.9+.16*kf(kP*1.7);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*kR,.12,1.);'
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\nif(kTm>=0.)metalnessFactor=kTm;'
        )
        .replace(
          '#include <emissivemap_fragment>',
          /* 輪郭に、空の光がうすく回り込む */
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=kE;{float f=pow(1.-abs(dot(kN(),normalize(vViewPosition))),3.5);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.55,.7,.95)*f*.55;}'
        );
    };
    m.customProgramCacheKey = () => 'skn' + id;
    return m;
  }
  /* まわりの景色の映り込み。小さな部屋を1度だけ描いて作る */
  function env() {
    const s = new T.Scene(),
      box = (w, h, d, x, y, z, c) => {
        const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }));
        o.position.set(x, y, z);
        s.add(o);
      };
    box(40, 40, 40, 0, 0, 0, '#5b6a80');
    box(39, 0.5, 39, 0, 19, 0, '#a9bfdc');
    box(39, 0.5, 39, 0, -12, 0, '#4a4036');
    box(14, 0.5, 5, 4, 17, 4, new T.Color(9, 8, 6.5));
    box(0.5, 9, 20, 18, 5, 0, new T.Color(3, 3.4, 4));
    box(20, 5, 0.5, 0, 3, -18, new T.Color(2, 1.7, 1.3));
    for (let i = 0; i < 5; i++) box(1, 24, 1, -16 + i * 8, 0, 18, '#1c222c');
    const g = new T.PMREMGenerator(ren),
      t = g.fromScene(s, 0.03).texture;
    g.dispose();
    return t;
  }
  const NAMES = ['curvem', 'curve', 'camo', 'paint', 'mech'];
  let done = false;
  function init() {
    if (done) return;
    done = true;
    const M = RIG.X.mats,
      e = DET.off ? null : env();
    for (const k of NAMES) {
      if (e) {
        M[k].envMap = e;
        M[k].envMapIntensity = k === 'mech' || k === 'curvem' ? 0.75 : 0.5;
      }
      patch(M[k], 0);
      M[k].needsUpdate = true;
    }
  }
  return {
    T0,
    init,
    /* 元の材質 m0 と、色 c(5つ目が柄の番号)から、柄つきの材質を作る。使い回す */
    mat(m0, c, P) {
      const id = c && c[4],
        S = SKINS[id];
      if (!S || !NAMES.some(k => RIG.X.mats[k] === m0)) return m0;
      const q = [0, 1, 2].map(i => c[i] || P[i] || '#888888'),
        key = m0.uuid + S.p + q.join();
      let m = pool.get(key);
      if (!m) {
        m = patch(m0.clone(), S.p, q);
        pool.set(key, m);
      }
      return m;
    },
    put(o, c, P) {
      o.traverse(q => {
        if (!q.isMesh || Array.isArray(q.material)) return;
        const u = q.userData;
        if (!u.b0) u.b0 = u.m0 || q.material;
        const m = SKN.mat(u.b0, c, P),
          was = u.m0 || u.b0;
        if (m === was) return;
        u.m0 = m;
        if (q.material === was) q.material = m;
      });
    }
  };
})();
