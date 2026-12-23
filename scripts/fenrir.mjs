// Efeitos de City of Mist: correntes, Fenrir, sucesso e falha.
// Só usa os construtores dos próprios dados do Dice So Nice (kitFrom).
import { GLSL } from "./glsl.mjs";
import { kitFrom, planeGeo, shaderMat } from "./three.mjs";
import { ownMaterial, boostMesh } from "./shader.mjs";
import { COBERTA } from "./correntes-tela.mjs";

const u = (value) => ({ value });
export const cl = (x) => Math.min(1, Math.max(0, x));
export const ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
export const jan = (e, a, b, c, d) => ease((e - a) / (b - a)) * (1 - ease((e - c) / (d - c)));
const RUIDO = GLSL.lib.slice(0, GLSL.lib.indexOf("// Estúdio"));
const attr = (K, a, n) => new K.Attribute(a, n);

/* ---------------------------------------------------------------- elos -- */
const EL = { L: .052, R: .044, T: .0185, passo: .138 };
/** Um elo: anel alongado em X, com o plano do anel em XY. */
function elo() {
  const P = [], N = [], I = [], nc = 7, nt = 6, eixo = [];
  for (const lado of [1, -1]) for (let i = 0; i < nc; i++) { const a = (-.5 + i / (nc - 1)) * Math.PI + (lado < 0 ? Math.PI : 0); eixo.push([lado * EL.L + Math.cos(a) * EL.R, Math.sin(a) * EL.R, Math.cos(a), Math.sin(a)]); }
  eixo.forEach(([x, y, nx, ny]) => { for (let j = 0; j < nt; j++) { const b = j / nt * Math.PI * 2, c = Math.cos(b), s = Math.sin(b); P.push([x + nx * c * EL.T, y + ny * c * EL.T, s * EL.T]); N.push([nx * c, ny * c, s]); } });
  const m = eixo.length; for (let i = 0; i < m; i++) for (let j = 0; j < nt; j++) { const a = i * nt + j, b = ((i + 1) % m) * nt + j, c = ((i + 1) % m) * nt + (j + 1) % nt, d = i * nt + (j + 1) % nt; I.push(a, b, c, a, c, d); }
  return { P, N, I };
}
const V = { add: (a, b, k = 1) => a.map((x, i) => x + b[i] * k), dot: (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); } };
let sorte = 7; const rnd = () => (sorte = (sorte * 16807) % 2147483647) / 2147483647;
function montar(K, elos) {
  const E = elo(), n = E.P.length, tot = elos.length * n;
  const pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), cen = new Float32Array(tot * 3), inf = new Float32Array(tot * 4), idx = new Uint32Array(elos.length * E.I.length);
  elos.forEach(({ c, x, y, z, ordem, i }, k) => {
    const s = [ordem, i, rnd(), rnd()];
    for (let v = 0; v < n; v++) { const o = k * n + v, p = E.P[v], m = E.N[v]; for (let a = 0; a < 3; a++) { pos[o * 3 + a] = x[a] * p[0] + y[a] * p[1] + z[a] * p[2]; nor[o * 3 + a] = x[a] * m[0] + y[a] * m[1] + z[a] * m[2]; cen[o * 3 + a] = c[a]; } inf.set(s, o * 4); }
    E.I.forEach((q, j) => { idx[k * E.I.length + j] = q + k * n; });
  });
  const g = new K.Geometry(); g.setAttribute("position", attr(K, pos, 3)); g.setAttribute("normal", attr(K, nor, 3)); g.setAttribute("aCen", attr(K, cen, 3)); g.setAttribute("aInf", attr(K, inf, 4)); g.setIndex(Array.from(idx));
  return g;
}
/**
 * Voltas de corrente em diagonal, sempre com um losango livre no meio de cada face.
 * Simples: 4 voltas (dado de Logos preso). Denso: 12 voltas e 16 laços nas quinas, cobrindo o resto da face.
 */
function elosDoDado(denso) {
  const a = .605 + .050, out = [], voltas = [];
  for (const n of [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]]) {
    if (!denso) { voltas.push([n, 0, 0, 1, 0]); continue; }
    for (const c of [-.153, 0, .153]) voltas.push(c ? [n, c, .030, 1.24, 0] : [n, 0, -.012, .98, .4]);
    for (const s of [1, -1]) for (const [d, alto] of [[.680, -.012], [.800, .030]]) voltas.push([n.map((x) => x * s), a + d * Math.SQRT2, alto, alto > 0 ? 1.24 : .98, alto > 0 ? 0 : .4]);
  }
  let base = 0;
  voltas.forEach(([n, c, alto, esc, fundo], volta) => {
    const q = [];   // onde o plano n·p = c cruza as arestas do cubo
    for (const z of [0, 1, 2]) for (const s1 of [a, -a]) for (const s2 of [a, -a]) { const p = [0, 0, 0]; p[(z + 1) % 3] = s1; p[(z + 2) % 3] = s2; p[z] = (c - V.dot(p, n)) / n[z]; if (Math.abs(p[z]) <= a + 1e-6) q.push(p); }
    const m0 = q.reduce((x, y) => V.add(x, y), [0, 0, 0]).map((x) => x / q.length), k = V.norm(n), e1 = V.norm(V.add(q[0], m0, -1)), e2 = V.cross(k, e1), an = (p) => { const d = V.add(p, m0, -1); return Math.atan2(V.dot(d, e2), V.dot(d, e1)); };
    q.sort((A, B) => an(A) - an(B));
    const lad = q.map((p, i) => Math.hypot(...V.add(q[(i + 1) % q.length], p, -1))), tot = lad.reduce((x, y) => x + y, 0), N = Math.max(6, Math.round(tot / EL.passo / esc / 2) * 2), passo = tot / N;
    const em = (s) => { s = ((s % tot) + tot) % tot; let i = 0; while (i < lad.length - 1 && s > lad[i]) s -= lad[i++]; return V.add(q[i], V.add(q[(i + 1) % q.length], q[i], -1), Math.min(1, s / lad[i])); };
    const face = (p) => V.norm(p.map((x) => Math.pow(Math.abs(x) / a, 14) * Math.sign(x)));
    for (let i = 0; i < N; i++) {
      const s = (i + .5 + volta * .25) * passo, p = V.add(em(s - .03).map((x) => x / 2), em(s + .03).map((x) => x / 2)), x = V.norm(V.add(em(s + passo / 2), em(s - passo / 2), -1));
      let f = face(em(s)); f = V.norm(V.add(f, x, -V.dot(f, x))); const l = V.cross(f, x), ang = (i % 2 ? 1 : -1) * .72 + .1, co = Math.cos(ang), si = Math.sin(ang);
      const bal = denso ? .016 * Math.sin(s * 4.1 + volta * 1.9) + .008 * Math.sin(s * 11 + volta) : 0, g = (w) => w.map((v) => v * esc);
      out.push({ c: V.add(V.add(p, f, .004 + alto), l, bal), x: g(x), y: g(V.add(l.map((v) => v * co), f, si)), z: g(V.add(f.map((v) => v * co), l, -si)), ordem: i / N, i: base + i + fundo });
    }
    base += N;
  });
  return out;
}
const FS_ELO = /* glsl */`precision highp float;
varying vec3 vN; varying vec3 vP; varying vec3 vL; varying float vS; varying float vV; uniform float uT; uniform float uCalor; uniform float uVerde; uniform float uSome;
${RUIDO}
float lampada(vec3 d,vec3 L,float a,float b){return smoothstep(a,b,dot(d,normalize(L)));}
void main(){ if(vV<.02)discard; float ds=n(vL*30.+vS*50.); if(uSome>0.&&ds<uSome*1.1)discard;
vec3 N=normalize(vN),D=normalize(vP-cameraPosition),R=reflect(D,N);float g=-dot(N,D);
float fer=n(vL*70.+vS*31.);vec3 base=mix(vec3(.075,.085,.095),vec3(.14,.085,.05),smoothstep(.52,.75,n(vL*22.+vS*9.))*.8);
float df=max(dot(N,normalize(vec3(-.5,.75,-.45))),0.);vec3 c=base*(.18+1.5*smoothstep(.15,.25,df)*.5+df*.9)*(.7+.6*fer);
c+=vec3(1.,.97,.9)*(lampada(R,vec3(-.62,.66,-.5),.80,.93)*.75+lampada(R,vec3(-.62,.66,-.5),.2,.95)*.10)+vec3(.9,.6,.32)*lampada(R,vec3(.86,.42,.3),.86,.95)*.40;
c+=vec3(.02,.62,.55)*pow(1.-clamp(g,0.,1.),2.)*uVerde*.9;
c*=smoothstep(.02,.26,g)*.94+.06;if(vS>1.5)c=c*vec3(.30,.34,.36)+vec3(.0,.035,.032)*uVerde;
float q=uCalor*(.65+.35*sin(uT*30.+vS*40.));c+=vec3(.05,1.1,.95)*q*(.35+fer*.6)+vec3(1.,1.5,1.4)*q*q*.6;
if(uSome>0.)c+=vec3(.05,1.6,1.35)*smoothstep(.16,.0,ds-uSome*1.1)*1.6;
gl_FragColor=vec4(c,1.);}`;
/** Correntes presas a um dado. rev = quanto já se enrolou; quebra = segundos desde que arrebentou. */
export function correntes(mesh, rev = 1, denso = false) {
  const K = kitFrom(mesh), un = { uT: game.dice3d.uniforms.time, uRev: u(rev), uQ: u(-1), uTreme: u(0), uCalor: u(0), uVerde: u(1), uSome: u(0), uChao: u(-.62), uNasce: u(-100), uCima: u(new K.Vec3(0, 1, 0)) };
  const vs = /* glsl */`attribute vec3 aCen; attribute vec4 aInf; varying vec3 vN; varying vec3 vP; varying vec3 vL; varying float vS; varying float vV;
uniform float uT,uRev,uQ,uTreme,uChao,uNasce; uniform vec3 uCima;
mat3 gira(vec3 a,float g){float c=cos(g),s=sin(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.x*a.z-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.x*a.z+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){vec3 p=position,m=normal,c=aCen;float at=(uRev*1.08-aInf.x)/.08;vV=clamp(at,0.,1.);vS=aInf.z+(fract(aInf.y)>.2?2.:0.);vL=position+aCen;
vec3 fora=normalize(c);c+=fora*(1.-smoothstep(0.,1.,at))*.35;
float tm=uTreme+.55*(1.-smoothstep(.2,1.8,uT-uNasce))*step(uNasce,uT);
c+=tm*(vec3(sin(uT*71.+aInf.y*2.3),sin(uT*83.+aInf.y*1.7),sin(uT*67.+aInf.y*3.1))*.016+fora*.035*abs(sin(uT*24.+aInf.y*.3)));
if(uQ>0.){float k=uQ;vec3 r=vec3(aInf.z,aInf.w,fract(aInf.z*17.+aInf.w*5.))-.5;float grupo=floor(aInf.y/3.);vec3 rg=fract(sin(vec3(grupo*12.9,grupo*78.2,grupo*37.7))*43758.5)-.5;
vec3 v=fora*(2.6+3.4*aInf.w)+rg*2.4+r*.7+uCima*(1.6+rg.x*1.6);float G=9.5;float h0=dot(c,uCima)-uChao,vy=dot(v,uCima);
float tq=(vy+sqrt(max(vy*vy+2.*G*max(h0,.0),0.)))/G;float a=min(k,tq);vec3 pp=c+v*a-uCima*.5*G*a*a;
if(k>tq){float b=k-tq;vec3 hv=(v-uCima*vy)*.35;float vb=1.5+aInf.z;float tb=2.*vb/G;float bb=min(b,tb);pp+=hv*(1.-exp(-b*4.))/4.*1.6+uCima*max(vb*bb-.5*G*bb*bb,0.);a+=min(b,tb)*.5;}
c=pp;mat3 M=gira(normalize(r+.01),a*(9.+aInf.w*12.));p=M*p;m=M*m;}
p*=vV;vec4 w=modelMatrix*vec4(c+p,1.);vP=w.xyz;vN=mat3(modelMatrix)*m;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const m = shaderMat(K, "com-elos", vs, FS_ELO, un, { depthTest: true }); m.depthWrite = true; m.premultipliedAlpha = false;
  const chave = denso ? "denso" : "simples";
  GEO[chave] ??= montar(K, elosDoDado(denso));       // pesada: uma só para todos os dados
  const o = new K.Mesh(GEO[chave], m); o.frustumCulled = false; o.renderOrder = 3; o.raycast = () => {};
  // Encaixa nas faces reais: distância e direção das faces tiradas da geometria do dado.
  const ud = mesh.material.userData, P = ud.drcNp.value >= 6 ? ud.drcPlanes.value.slice(0, 6) : null;
  o.scale.setScalar((P ? P[0].w / .605 : 1) / ud.drcScale.value);
  if (P) {
    const x = new K.Vec3(P[0].x, P[0].y, P[0].z).normalize(), q = P.find((p) => Math.abs(p.x * x.x + p.y * x.y + p.z * x.z) < .2);
    if (q) { const y = new K.Vec3(q.x, q.y, q.z).normalize(), z = x.clone().cross(y).normalize(); y.copy(z).cross(x); o.quaternion.setFromRotationMatrix(new K.Mat4().makeBasis(x, y, z)); }
  }
  mesh.add(o); o.un = un; o.comCorrente = true; return o;
}
const GEO = {};
/** Corrente que sai de um dado, dá a volta no outro e aperta os dois. */
export function cinta(mesh, N = 116) {
  const K = kitFrom(mesh), un = { uT: game.dice3d.uniforms.time, uA: u(new K.Vec3()), uB: u(new K.Vec3()), uS: u(1), uRev: u(0), uRaio: u(.95), uAlto: u(0), uIncl: u(0), uSolta: u(1), uCalor: u(0), uVerde: u(1), uSome: u(0), uFase: u(0) };
  const vs = /* glsl */`attribute vec3 aCen; attribute vec4 aInf; varying vec3 vN; varying vec3 vP; varying vec3 vL; varying float vS; varying float vV;
uniform vec3 uA,uB; uniform float uT,uS,uRev,uRaio,uAlto,uIncl,uSolta,uFase;
float DD; vec3 e1,e2;
vec3 cam(float s){float R=uRaio,pi=3.14159265;vec3 p;float T=2.*DD+2.*pi*R;s=mod(s,T);
if(s<DD)p=e1*s+e2*R;else if(s<DD+pi*R){float a=(s-DD)/R;p=e1*DD+e1*sin(a)*R+e2*cos(a)*R;}else if(s<2.*DD+pi*R)p=e1*(DD-(s-DD-pi*R))-e2*R;else{float a=(s-2.*DD-pi*R)/R;p=-e1*sin(a)*R-e2*cos(a)*R;}
float lat=dot(p,e2)/R;p.y+=uAlto+uIncl*lat+uSolta*(.42*sin(s*1.5-uT*13.+uFase)+.25);p+=e2*uSolta*.16*sin(s*2.3-uT*17.);return p;}
void main(){vec3 d=(uB-uA)/uS;d.y=0.;DD=length(d);e1=d/max(DD,.001);e2=vec3(-e1.z,0.,e1.x);float T=2.*DD+6.2831853*uRaio;
float nl=floor(T/.138+.5);float ps=T/nl;float s=aInf.y*ps;float at=(uRev*(T+.4)-s)/.3;vV=(aInf.y<nl-.5)?clamp(at,0.,1.):0.;
vec3 c=cam(s),x=normalize(cam(s+.06)-cam(s-.06)),l=normalize(cross(vec3(0.,1.,0.),x)),f=cross(x,l);float a=mod(aInf.y,2.)<.5?.72:-.72;vec3 y=l*cos(a)+f*sin(a),z=cross(x,y);
mat3 M=mat3(x,y,z);vec3 p=M*position*vV*1.12;vN=M*normal;vS=aInf.z;vL=position+aInf.y;vP=uA+(c+p)*uS;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
  const elos = Array.from({ length: N }, (_, i) => ({ c: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], ordem: 0, i }));
  const m = shaderMat(K, "com-cinta", vs, FS_ELO, un, { depthTest: true }); m.depthWrite = true; m.premultipliedAlpha = false;
  GEO.cinta ??= montar(K, elos);
  const o = new K.Mesh(GEO.cinta, m); o.raycast = () => {}; o.frustumCulled = false; o.renderOrder = 3; o.un = un; return o;
}

/* --------------------------------------------------------------- Fenrir -- */
/** lobo(uv, abre): textura com a mandíbula articulada (abre 0–1). Cor pré-multiplicada. */
export const LOBO = /* glsl */`
vec2 boca(vec2 p,float ab){vec2 H=vec2(.362,.612);vec2 v=vec2(p.x-H.x,p.y-H.y);float r=length(v),a=atan(v.y,v.x);
float a0=.10,a1=1.62;float d1=mix(.62,a1,ab);if(a>a0){if(a<d1)a=a0+(a-a0)*(a1-a0)/(d1-a0);else a=a1+(a-d1)*(3.14159-a1)/(3.14159-d1);}
return H+r*vec2(cos(a),sin(a));}
vec4 lobo(vec2 p,float ab,float tt){p=mix(p,boca(p,ab),smoothstep(.02,.10,p.x-.12));float cauda=smoothstep(.45,.0,p.x);
p+=cauda*.030*vec2(sin(p.y*17.-tt*5.),sin(p.x*21.+tt*6.));p+=.006*(vec2(n(vec3(p*13.,tt*2.)),n(vec3(p*13.+7.,tt*2.)))-.5);
if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return vec4(0.);vec4 c=texture2D(uLobo,vec2(p.x,1.-p.y));c.rgb=pow(c.rgb,vec3(2.2));
float br=max(c.g-c.r*1.0,0.);c.rgb*=vec3(.75,1.12,1.10);c.rgb+=vec3(.10,1.,.86)*smoothstep(.35,.95,br)*(.7+.5*sin(tt*9.+p.x*14.));return vec4(c.rgb*c.a,c.a);}
float aura(vec2 p,float lod){if(p.x<-.2||p.y<-.2||p.x>1.2||p.y>1.2)return 0.;vec2 b=smoothstep(vec2(-.02),vec2(.10),p)*smoothstep(vec2(1.02),vec2(.90),p);return textureLod(uLobo,vec2(p.x,1.-p.y),lod).a*b.x*b.y;}`;
export function espirito(mesh, textura) {
  const K = kitFrom(mesh), un = { uT: game.dice3d.uniforms.time, uLobo: u(textura), uPos: u(new K.Vec3(0, 0, 0)), uGiro: u(0), uAbre: u(.2), uSome: u(0), uForca: u(0), uLuz: u(0), uUivo: u(-1), uBoca: u(new K.Vec3()) };
  const vs = `varying vec2 vQ; void main(){vQ=position.xy*14.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const fs = /* glsl */`precision highp float; varying vec2 vQ; uniform sampler2D uLobo; uniform float uT,uGiro,uAbre,uSome,uForca,uLuz,uUivo; uniform vec3 uPos,uBoca; float t;
${RUIDO}${LOBO}
void main(){t=uT;vec2 q=vQ;vec3 col=vec3(0.);float a=0.;float L=length(q);
float luz=exp(-L*L*.17)*uLuz;col+=vec3(.0,.17,.15)*luz*.42;
if(uForca>.001){float c=cos(uGiro),s=sin(uGiro);vec2 v=q-uPos.xy;v=vec2(c*v.x+s*v.y,-s*v.x+c*v.y)/uPos.z;vec2 p=vec2(v.x+.05,.50-v.y);
float fr=smoothstep(.60,.86,L);
// fogo frio: a silhueta borrada empurrada pelo ruído
vec2 w=vec2(n(vec3(p*5.+vec2(uT*1.6,0.),uT*1.1)),n(vec3(p*5.+9.+vec2(uT*1.6,0.),uT*1.1)))-.5;vec2 pa=p+w*vec2(.20,.17)+vec2(.05,0.);float au=0.;for(int i=0;i<4;i++){float g=float(i)*1.571+.5;au+=aura(pa+vec2(cos(g),sin(g))*.026,4.4)*.25;}float f2=n(vec3(p*vec2(13.,33.)+w*9.+vec2(uT*6.5,0.),uT*1.3));float f1=n(vec3(p*vec2(6.,13.)+w*5.+vec2(uT*3.4,0.),uT*.8));
float ch=au*smoothstep(.40,.86,f1*.62+f2*.42+au*.12)*(.45+.9*pow(1.-abs(2.*f2-1.),3.));float dz=n(vec3(p*7.,3.))*.55+n(vec3(p*19.,uT*.5))*.25+p.x*.28-.02;float viv=smoothstep(uSome*1.15-.10,uSome*1.15+.02,dz);float brasa=smoothstep(.045,.0,abs(dz-uSome*1.15))*step(.01,uSome);
vec3 cf=mix(vec3(.0,.22,.20),vec3(.10,1.,.86),smoothstep(.35,.85,f1))*ch;float kf=uForca*fr*(1.-smoothstep(.15,.85,uSome));
col+=cf*kf*.85;a=max(a,ch*kf*.55);
vec4 l=lobo(p,uAbre,uT);float m=uForca*fr*viv;col=col*(1.-l.a*m*.92)+l.rgb*m*1.15+vec3(.10,1.2,1.)*brasa*l.a*uForca*fr*1.1;a=max(a,l.a*m*.93);
// fumaça que liga o lobo ao dado
vec2 d=uPos.xy;float al=clamp(dot(q,d)/dot(d,d),0.,1.);}
// Uivo: frentes de som empurrando a névoa
if(uUivo>0.){vec2 v=q-uBoca.xy;float R=length(v),an=atan(v.y,v.x);float dir=smoothstep(1.5,.35,abs(mod(an-uBoca.z+9.42478,6.28318)-3.14159));
for(int i=0;i<5;i++){float k=uUivo-float(i)*.26;if(k<=0.||k>1.3)continue;float r0=k*4.6+.3;float x=R-r0+.10*(n(vec3(an*2.2,float(i)*4.,uT*2.))-.5);float f=(smoothstep(.0,.05,x+.05)*exp(-max(-x,0.)*9.)*step(x,.0)+exp(-abs(x)*26.)*.6)*(1.-k/1.3)*dir;col+=vec3(.10,.95,.82)*f*.42;a=max(a,f*.20);}}
gl_FragColor=vec4(col,clamp(a,0.,1.));}`;
  const m = shaderMat(K, "com-fenrir", vs, fs, un), o = new K.Mesh(planeGeo(K), m); o.frustumCulled = false; o.renderOrder = 9; o.un = un; o.raio = 14; o.raycast = () => {}; return o;
}
/** Faíscas e poeira do tranco das correntes. */
export function tranco(mesh) {
  const K = kitFrom(mesh), un = { uT: game.dice3d.uniforms.time, uE: u(-1), uCor: u(new K.Vec3(1, .62, .22)) };
  const vs = `varying vec2 vQ; void main(){vQ=position.xy*9.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const fs = /* glsl */`precision highp float; varying vec2 vQ; uniform float uT,uE; uniform vec3 uCor; float t;
${RUIDO}
void main(){t=uT;if(uE<0.||uE>1.4)discard;vec2 q=vQ;float L=length(q),k=uE;vec3 c=uCor*exp(-L*L*2.6)*exp(-k*16.)*2.2;float a=0.;
for(int i=0;i<34;i++){vec3 r=h3(vec3(float(i),3.,7.)),r2=h3(vec3(float(i),9.,1.));float vd=.45+.75*r.y;if(k>vd)continue;float an=r.x*6.28318;float v=(2.2+6.*r.z)*(1.-exp(-k*3.4))/3.4;vec2 d=vec2(cos(an),sin(an));vec2 p=d*(v+.25)+vec2(0.,-1.6*k*k*(.4+r2.x));
vec2 vt=normalize(d*(2.+4.*r.z)*exp(-k*3.4)+vec2(0.,-3.2*k*(.4+r2.x))+1e-3);vec2 w=q-p;float x=dot(w,vt),y=dot(w,vec2(-vt.y,vt.x));float cp=.03+.22*exp(-k*4.);c+=mix(uCor,vec3(1.,.95,.8),.5)*exp(-y*y*2600.)*smoothstep(cp,.0,abs(x))*(1.-k/vd)*3.;}
float R=k*3.2+.7;float po=smoothstep(.55,.0,abs(L-R))*smoothstep(.40,.75,n(vec3(q*4.,k*2.5)))*exp(-k*3.2);
gl_FragColor=vec4(c,a);}`;
  const m = shaderMat(K, "com-tranco", vs, fs, un), o = new K.Mesh(planeGeo(K), m); o.frustumCulled = false; o.renderOrder = 10; o.un = un; o.raio = 9; o.raycast = () => {}; return o;
}

/* ------------------------------------------------------------ coreografia */
/** Posição do lobo: a cauda de fumaça nasce no dado. */
function porLobo(S, tam, giro, abre, sx = 0, sy = 0) { const U = S.un; U.uPos.value.x = sx; U.uPos.value.y = sy; U.uPos.value.z = tam; U.uGiro.value = giro; U.uAbre.value = abre; }
export const DUR = { sucesso: 5.0, falha: 4.0 };
const tremor = (e, f, s) => Math.sin(e * f + s) * .6 + Math.sin(e * f * 1.7 + s * 2.1) * .4;

export const QUEBRA = 1.75;
export function sucesso(cx, e) {
  const { fen, my, lo, tr } = cx, s = ease(e / .35), q = e - QUEBRA, some = cl((e - 3.45) / 1.0);
  // Rosna preso, recua para tomar impulso e ataca: a boca abre no instante em que as correntes cedem.
  const recuo = jan(e, .95, 1.45, 1.52, 1.72), bote = ease((e - 1.55) / .22), rug = jan(e, 1.55, 1.74, 2.95, 3.10), morde = jan(e, 2.95, 3.06, 3.16, 3.4), salto = Math.exp(-Math.max(q, 0) * 3.2) * bote;
  const tam = 3.7 * (.35 + .65 * s) * (1 - .10 * recuo + .20 * bote + .10 * salto + .05 * morde);
  const g = .42 - .20 * (1 - s) + .10 * recuo - .09 * bote - .07 * morde + rug * .035 * tremor(e, 47, 0) + (1 - bote) * .012 * tremor(e, 58, 1);
  porLobo(fen, tam, g + (cx.inclina ?? 0), .16 + .10 * (1 - bote) * jan(e, .3, .5, 1.4, 1.5) * (1 + tremor(e, 51, 2)) + .86 * rug + .05 * rug * tremor(e, 60, 1) - .16 * morde);
  const U = fen.un; U.uForca.value = s; U.uSome.value = some; U.uLuz.value = jan(e, 0, .3, 3.3, 4.4) * (1 + 1.4 * jan(e, 1.7, 1.78, 1.9, 2.6)); U.uUivo.value = -1;
  const E = my.el.un; E.uTreme.value = q < 0 ? ease((e - .5) / 1.1) * 1.5 : 0; E.uCalor.value = q < 0 ? Math.pow(cl((e - .7) / 1.05), 2) : Math.exp(-q * 1.6); E.uQ.value = q; E.uSome.value = cl((e - 3.6) / 1.1);
  my.mat.userData.drcCrit.hard.value = q < 0 ? 0 : ease(q / .12); my.mat.userData.drcCrit.long.value = 1.5; if (q >= 0 && !cx.b1) { cx.b1 = true; boostMesh(my.d, 1.5); boostMesh(lo.d, 1.5); }
  tr.un.uE.value = q; tr.un.uCor.value.x = .12; tr.un.uCor.value.y = 1; tr.un.uCor.value.z = .85;
  const k = q > 0 ? Math.exp(-q * 5) * Math.sin(q * 22) : 0, pre = q < 0 ? E.uTreme.value * .010 : 0;
  my.sx = tremor(e, 70, 1) * pre; my.sz = tremor(e, 63, 3) * pre; my.k = 1 + .07 * k; lo.k = 1 + .03 * k;
}
const ANTES = .40;                       // a corrente salta logo que os dados pousam
export const TRANCO = 1.72 - ANTES;
export function falha(cx, e) {
  e += ANTES; const { my, lo, tr, c1, c2 } = cx, GOLPE = TRANCO + ANTES;
  my.el.un.uTreme.value = jan(e, .4, .55, .9, 1.7);
  const ap = Math.pow(cl((e - 1.22) / (GOLPE - 1.22)), 2.4), q = e - GOLPE;
  for (const [c, a] of [[c1, 0], [c2, .10]]) { const U = c.un; U.uRev.value = ease((e - .62 - a) / .62); U.uSolta.value = 1 - ease((e - 1.05 - a) / .55); U.uRaio.value = 1.02 - .145 * ap; c.visible = e > .62; }
  lo.el.visible = e > .95; lo.el.un.uRev.value = ease((e - .95) / .72); lo.el.un.uTreme.value = jan(e, .95, 1.1, 1.6, 1.85);
  const pisca = e > GOLPE + .05 && e < GOLPE + .75 ? (Math.sin(e * 47) > .1 ? .35 : 0) : 0, d = ease(q / .7);
  lo.mat.userData.drcCrit.coat.value = Math.max(0, d - pisca * (1 - d)); my.mat.userData.drcCrit.coat.value = ease(q / .5);
  tr.un.uE.value = q; tr.un.uCor.value.x = 1; tr.un.uCor.value.y = .62; tr.un.uCor.value.z = .22;
  for (const o of [my.el, lo.el, c1, c2]) o.un.uVerde.value = 1 - .75 * ease(q / .8);
  const b = q > 0 ? Math.exp(-q * 9) * Math.sin(q * 30) * .06 : 0; cx.junta = ap - b; cx.giro = ap;
}
/** 1 e 1: a corrente do dado se agita; quando a tela está coberta, os dois já aparecem presos. */
export function azar(cx, e) {
  if (e >= COBERTA) return falha(cx, 3.6);
  cx.my.el.un.uTreme.value = ease(e / .6) * 1.5; cx.junta = cx.giro = 0;
  cx.c1.visible = cx.c2.visible = cx.lo.el.visible = false;
}
/** 6 e 6: antes do rasgo as correntes esquentam e arrebentam. */
export const GARRA = 1.05;
export function critico(cx, e) {
  const { my, lo } = cx, E = my.el.un, q = e - GARRA;
  E.uTreme.value = q < 0 ? ease(e / .9) * 1.6 : 0; E.uCalor.value = q < 0 ? Math.pow(cl(e / GARRA), 2) : Math.exp(-q * 2); E.uQ.value = q; E.uSome.value = cl((e - 3.2) / .8);
  my.mat.userData.drcCrit.hard.value = ease(q / .1);
  if (e > 4.2 && !cx.b2) { cx.b2 = true; boostMesh(my.d, 2); boostMesh(lo.d, 2); }
}
