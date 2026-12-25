const T = THREE,
  $ = i => document.getElementById(i),
  R = Math.random,
  PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let seed = 11;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, 1.5));
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(ren.domElement);
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(62, 1, 1, 3000);
scene.fog = new T.Fog('#aab2b4', 190, 1180);
const size = () => {
  ren.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
};
addEventListener('resize', size);
size();

/* 空と光 */
const sunDir = V(-0.42, 0.72, 0.6).normalize();
const sky = new T.Mesh(
  new T.SphereGeometry(2000, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { s: { value: V(-0.42, 0.72, 0.6).normalize() }, k: { value: 0 } },
    vertexShader:
      'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 s;uniform float k;
 float H(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
 float Q(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float F(vec3 p){return Q(p)*.53+Q(p*2.1+5.)*.27+Q(p*4.3+11.)*.13+Q(p*8.7)*.07;}
 void main(){vec3 n=normalize(d);float h=max(n.y,0.);
 if(k>.5&&k<1.5){vec3 c=vec3(.008,.010,.018);vec3 q=n*150.,g=floor(q),f=fract(q)-.5;float r=H(g);c+=step(.988,r)*smoothstep(.42,.05,length(f))*mix(vec3(.6,.75,1.),vec3(1.,.9,.75),H(g+3.))*(.35+.9*H(g+7.));
  float w=dot(n,normalize(vec3(.5,.55,-.4)));float m=exp(-w*w*14.)*(.6+.4*sin(n.x*9.+sin(n.z*7.)*2.)*sin(n.y*11.+n.x*5.));c+=vec3(.075,.085,.13)*m;
  vec3 e=normalize(vec3(.55,.42,-.72)),a=normalize(cross(vec3(0.,1.,0.),e)),b=cross(e,a);vec2 p=vec2(dot(n,a),dot(n,b))/.17;float l=dot(p,p);
  if(dot(n,e)>0.){if(l<1.){float z=sqrt(1.-l);vec3 N=normalize(a*p.x+b*p.y-e*z);float L=clamp(dot(N,s)*1.3+.35,0.,1.);vec3 u=vec3(dot(N,a),dot(N,b),dot(N,e))*1.7+3.;float t=F(u)+.35*F(u*2.7);vec3 o=mix(vec3(.04,.14,.38),mix(vec3(.16,.28,.12),vec3(.42,.36,.22),F(u*3.+9.)),smoothstep(.70,.78,t));float cl=smoothstep(.5,.74,F(u*vec3(1.6,3.,1.6)+vec3(F(u*2.)*1.6)));o=mix(o,vec3(.88,.92,.96),cl*.85);o+=vec3(.15,.35,.7)*pow(1.-z,2.5);c=o*(L*1.1+.03);}else c+=vec3(.12,.3,.7)*exp(-(sqrt(l)-1.)*14.)*.6;}
  float v=max(dot(n,s),0.);c+=vec3(1.)*smoothstep(.9988,.9993,v)*2.+vec3(.5,.5,.55)*pow(v,220.)*.6;gl_FragColor=vec4(c,1.);return;}
 if(k>3.5){vec3 c=mix(vec3(.70,.80,.88),vec3(.30,.52,.80),smoothstep(0.,.45,h));c=mix(c,vec3(.14,.32,.66),smoothstep(.35,1.,h));vec2 q=n.xz/(h+.28);float b=F(vec3(q*1.6,1.));c=mix(c,vec3(.97),smoothstep(.52,.74,b)*smoothstep(.03,.22,h)*.85);float v=max(dot(n,s),0.);c+=vec3(1.,.95,.8)*smoothstep(.9975,.9992,v);gl_FragColor=vec4(c,1.);return;}
 if(k>2.5){vec3 c=mix(vec3(.46,.26,.36),vec3(.10,.13,.28),smoothstep(0.,.32,h));c=mix(c,vec3(.02,.035,.10),smoothstep(.2,.9,h));vec2 q=n.xz/(h+.3);float b=sin(q.x*1.1+sin(q.y*2.1)*.8)*sin(q.y*3.2+sin(q.x*1.7)*1.1);c+=vec3(.16,.09,.14)*smoothstep(.2,1.,b)*smoothstep(.04,.3,h);gl_FragColor=vec4(c,1.);return;}
 if(k>1.5){float v=max(dot(n,s),0.);vec3 c=mix(vec3(.72,.55,.35),vec3(.47,.55,.58),smoothstep(0.,.22,h));c=mix(c,vec3(.13,.27,.45),smoothstep(.14,.85,h));vec2 q=n.xz/(h+.3);float b=sin(q.x*1.1+sin(q.y*2.1)*.8)*sin(q.y*3.2+sin(q.x*1.7)*1.1)+.4*sin(q.x*3.1+q.y*5.);c=mix(c,vec3(.84,.80,.72),smoothstep(.35,1.1,b)*smoothstep(.04,.3,h)*.5);c+=vec3(.7,.48,.25)*pow(v,7.)*.35+vec3(1.,.9,.7)*smoothstep(.9975,.9992,v);gl_FragColor=vec4(c,1.);return;}
 float a=max(dot(n,s),0.);vec3 c=mix(vec3(.40,.445,.455),vec3(.50,.55,.58),smoothstep(0.,.25,h));c=mix(c,vec3(.30,.36,.42),smoothstep(.2,.9,h));
 vec2 q=n.xz/(h+.22);float b=0.,m=.5;for(int i=0;i<3;i++){b+=m*(sin(q.x*1.7+sin(q.y*1.3+float(i)*1.9)*1.4)*sin(q.y*1.9+sin(q.x*1.1-float(i))*1.3));q=q*1.9+vec2(3.1,1.7);m*=.55;}
 c=mix(c,vec3(.72,.75,.75),smoothstep(-.05,.75,b)*smoothstep(.02,.25,h)*.75);c=mix(c,vec3(.24,.28,.32),smoothstep(.1,.8,-b)*smoothstep(.05,.4,h)*.45);c+=vec3(.42,.38,.30)*pow(a,10.)*.5+vec3(.5,.47,.4)*smoothstep(.997,.9995,a)*.6;
 gl_FragColor=vec4(c,1.);}`
  })
);
scene.add(sky);
const hemi = new T.HemisphereLight('#dbe6ee', '#6f6a60', 2.0);
scene.add(hemi);
const sun = new T.DirectionalLight('#fff0da', 2.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -210, right: 210, top: 210, bottom: -210, near: 10, far: 900 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.5;
scene.add(sun, sun.target);
const flash = new T.PointLight('#ffb060', 0, 180, 1.4);
scene.add(flash);

/* 箱を1つのメッシュにまとめる: [幅,高,奥,x,y,z,色,上のすぼみ,傾きx,傾きz] */
const MAT = new T.MeshLambertMaterial({ vertexColors: true }),
  GHOST = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false });
function boxes(list) {
  const P = [],
    N = [],
    C = [],
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler();
  for (const [w, h, d, x, y, z, c, tp = 1, rx = 0, rz = 0] of list) {
    const g = new T.BoxGeometry(w, h, d).toNonIndexed(),
      p = g.attributes.position,
      k = new T.Color(c);
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) > 0) {
        p.setX(i, p.getX(i) * tp);
        p.setZ(i, p.getZ(i) * tp);
      }
    g.computeVertexNormals();
    g.applyMatrix4(m.compose(V(x, y, z), q.setFromEuler(e.set(rx, 0, rz)), V(1, 1, 1)));
    P.push(...p.array);
    N.push(...g.attributes.normal.array);
    for (let i = 0; i < p.count; i++) C.push(k.r, k.g, k.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  return g;
}
const mesh = (g, m = MAT, sh = true) => {
  const o = new T.Mesh(g, m);
  o.castShadow = sh;
  o.receiveShadow = sh;
  return o;
};
/* 色あせと土ぼこり。虎縞だけは少し残す */
const AGE = (c, k = 0.58) => {
  const q = new T.Color(c);
  if (c === '#ffc83d') return '#' + q.lerp(new T.Color('#7d7460'), 0.42).getHexString();
  return '#' + q.lerp(new T.Color('#7f7a72'), k).multiplyScalar(0.9).getHexString();
};
const canvas = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

const glowTex = canvas(128, 128, g => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.25, '#ffffffaa');
  r.addColorStop(1, '#fff0');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});
const add = (p, g, x = 0, y = 0, z = 0) => {
  g.position.set(x, y, z);
  p.add(g);
  return g;
};
function glow0(c) {
  const p = new T.Sprite(
    new T.SpriteMaterial({ map: glowTex, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true })
  );
  p.scale.setScalar(20);
  return p;
}
