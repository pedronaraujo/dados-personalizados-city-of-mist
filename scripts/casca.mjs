// Cascas 3D presas aos dados: a mesma ideia das correntes do Fenrir, para qualquer peça.
//
// Uma casca é uma lista de peças (placas, penas, tubos, engrenagens…). Cada peça tem centro, eixo
// e sorte próprios, então ela pode mexer sozinha, tremer, acender e arrebentar (uQ), como os elos.
// Medidas em raios do dado; a face plana fica em A = .605.
import { kitFrom, shaderMat } from "./three.mjs";
import { GLSL } from "./glsl.mjs";

export const A = .605;
const u = (value) => ({ value });
const RUIDO = GLSL.lib.slice(0, GLSL.lib.indexOf("// Estúdio"));
export const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
/** Sorteio com semente: o dado sai igual em todos os navegadores. */
export function sorte(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const { sin, cos, PI, abs, max, min, sign, pow } = Math;

/* ------------------------------------------------------------ onde pôr -- */
export const FACES6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((F) => { const T = abs(F[1]) > .5 ? [1, 0, 0] : [0, 1, 0], B = V.cross(F, T); return { F, T, B, em: (x, y, h = 0) => V.add(V.add(V.mul(F, A + h), T, x), B, y), dir: (x, y, z = 0) => V.add(V.add(V.mul(F, z), T, x), B, y) }; });
export const DIAG = [[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]];
/** Volta em diagonal: onde o plano n·p = c corta o cubo de meia largura a. Deixa um losango livre em cada face. */
export function volta(n, c = 0, a = A + .05) {
  const q = [];
  for (const z of [0, 1, 2]) for (const s1 of [a, -a]) for (const s2 of [a, -a]) { const p = [0, 0, 0]; p[(z + 1) % 3] = s1; p[(z + 2) % 3] = s2; p[z] = (c - V.dot(p, n)) / n[z]; if (abs(p[z]) <= a + 1e-6) q.push(p); }
  const m = V.mul(q.reduce((x, y) => V.add(x, y), [0, 0, 0]), 1 / q.length), k = V.norm(n), e1 = V.norm(V.add(q[0], m, -1)), e2 = V.cross(k, e1), an = (p) => { const d = V.add(p, m, -1); return Math.atan2(V.dot(d, e2), V.dot(d, e1)); };
  q.sort((x, y) => an(x) - an(y));
  const lad = q.map((p, i) => V.len(V.add(q[(i + 1) % q.length], p, -1))), tot = lad.reduce((x, y) => x + y, 0);
  const cru = (s) => { s = ((s % tot) + tot) % tot; let i = 0; while (i < lad.length - 1 && s > lad[i]) s -= lad[i++]; return V.add(q[i], V.add(q[(i + 1) % q.length], q[i], -1), min(1, s / lad[i])); };
  const em = (s) => V.mul(V.add(cru(s - .05), cru(s + .05)), .5), nor = (s) => { const p = cru(s); return V.norm(p.map((x) => pow(abs(x) / a, 9) * sign(x))); };
  return { tot, em, nor };
}
/** As quinas: laços pequenos em volta de cada canto, a uma distância d do centro da face. */
export const quinas = (d, a) => DIAG.flatMap((n) => [1, -1].map((s) => volta(V.mul(n, s), (a ?? A + .05) + d * Math.SQRT2, a)));
/** Curva suave passando pelos pontos. s de 0 a 1. */
export function curva(P) {
  const at = (i) => P[max(0, min(P.length - 1, i))];
  return (s) => { const x = max(0, min(.99999, s)) * (P.length - 1), i = Math.floor(x), t = x - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return [0, 1, 2].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
}

/* --------------------------------------------------------------- peças -- */
export class Casca {
  constructor(semente = 7) { this.L = []; this.rnd = sorte(semente); }
  /** Junta uma malha pronta: x, y, z são os eixos (já com a escala). */
  por(m, c, x, y, z, o = {}) {
    const nx = V.cross(y, z), ny = V.cross(z, x), nz = V.cross(x, y), P = [], N = [];
    for (let i = 0; i < m.P.length; i++) { const p = m.P[i], n = m.N[i]; P.push([0, 1, 2].map((k) => x[k] * p[0] + y[k] * p[1] + z[k] * p[2])); N.push(V.norm([0, 1, 2].map((k) => nx[k] * n[0] + ny[k] * n[1] + nz[k] * n[2]))); }
    this.L.push({ P, N, U: m.U, I: m.I, c, eixo: V.norm(o.eixo ?? z), ordem: o.ordem ?? this.rnd(), tipo: o.tipo ?? 0, s: [this.rnd(), this.rnd()] }); return this;
  }
  /** Tubo (ou fita, com larg ≠ alt) ao longo de em(s), s de 0 a fim, partido em pedaços. */
  tubo({ em, nor, fim = 1, n = 40, m = 8, larg, alt, tipo = 0, pedaco = 4, giro = null }) {
    const f = (g, s) => (typeof g === "function" ? g(s) : g); alt ??= larg;
    const E = []; let up = [.31, .77, .56], comp = 0, ant = null;
    for (let i = 0; i <= n; i++) {
      const s = i / n * fim, h = fim / n * .5, p = em(s), t = V.norm(V.add(em(s + h), em(s - h), -1));
      let F = nor ? nor(s) : up; F = V.norm(V.add(F, t, -V.dot(F, t))); up = F; let L = V.cross(t, F);
      if (giro) { const g = giro(s), c = cos(g), q = sin(g), F2 = V.add(V.mul(F, c), L, q); L = V.cross(t, F2); F = F2; }
      if (ant) comp += V.len(V.add(p, ant, -1)); ant = p;
      const a = f(larg, s / fim), b = f(alt, s / fim); E.push({ p, F, L, a, b, u: comp, t });
    }
    for (let i0 = 0; i0 < n; i0 += pedaco) {
      const i1 = min(n, i0 + pedaco), c = E[Math.floor((i0 + i1) / 2)].p, P = [], N = [], U = [], I = [];
      for (let i = i0; i <= i1; i++) { const e = E[i]; for (let j = 0; j <= m; j++) { const g = j / m * 2 * PI, x = cos(g), y = sin(g); P.push(V.add(V.add(V.add(e.p, c, -1), e.L, x * e.a), e.F, y * e.b)); N.push(V.norm(V.add(V.mul(e.L, x * e.b), e.F, y * e.a))); U.push([e.u, j / m]); } }
      const w = m + 1; for (let i = 0; i < i1 - i0; i++) for (let j = 0; j < m; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
      this.L.push({ P, N, U, I, c, eixo: E[i0].t, ordem: i0 / n, tipo, s: [this.rnd(), this.rnd()] });
    }
    return this;
  }
  geometria(K) {
    const at = (a, n) => new K.Attribute(a, n), tot = this.L.reduce((s, q) => s + q.P.length, 0), nI = this.L.reduce((s, q) => s + q.I.length, 0);
    const pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), cen = new Float32Array(tot * 3), eix = new Float32Array(tot * 3), inf = new Float32Array(tot * 4), uv = new Float32Array(tot * 3), idx = new Array(nI);
    let o = 0, k = 0; this.L.forEach((q, i) => { const b = o; for (let v = 0; v < q.P.length; v++, o++) { pos.set(q.P[v], o * 3); nor.set(q.N[v], o * 3); cen.set(q.c, o * 3); eix.set(q.eixo, o * 3); inf.set([q.ordem, i, q.s[0], q.s[1]], o * 4); uv.set([q.U[v][0], q.U[v][1], q.tipo], o * 3); } for (const x of q.I) idx[k++] = b + x; });
    const g = new K.Geometry(); g.setAttribute("position", at(pos, 3)); g.setAttribute("normal", at(nor, 3)); g.setAttribute("aCen", at(cen, 3)); g.setAttribute("aEixo", at(eix, 3)); g.setAttribute("aInf", at(inf, 4)); g.setAttribute("aUv", at(uv, 3)); g.setIndex(idx); g.nPontos = tot; return g;
  }
}
const M = () => ({ P: [], N: [], U: [], I: [] });
/** Peça torneada: perfil [[raio, z]…] girado em volta de z. */
export function torno(perfil, m = 12) {
  const o = M(), n = perfil.length;
  for (let i = 0; i < n; i++) { const a = perfil[max(0, i - 1)], b = perfil[min(n - 1, i + 1)], dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz) || 1; for (let j = 0; j <= m; j++) { const g = j / m * 2 * PI, x = cos(g), y = sin(g); o.P.push([perfil[i][0] * x, perfil[i][0] * y, perfil[i][1]]); o.N.push([dz / l * x, dz / l * y, -dr / l]); o.U.push([perfil[i][0] * x, perfil[i][0] * y]); } }
  const w = m + 1; for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * w + j; o.I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } return o;
}
export const esfera = (m = 10, n = 7) => torno(Array.from({ length: n }, (_, i) => { const g = -PI / 2 + i / (n - 1) * PI; return [max(cos(g), 1e-3), sin(g)]; }), m);
/** Bloco de cantos arredondados (e: 0 cubo, 1 esfera); ruido amassa a peça. */
export function bloco(e = .25, n = 5, ruido = 0, rnd = Math.random) {
  const o = M(), h = [rnd() * 9, rnd() * 9, rnd() * 9], am = (p) => 1 + ruido * (sin(p[0] * 3.1 + h[0]) * sin(p[1] * 2.7 + h[1]) + .6 * sin(p[2] * 4.3 + h[2] + p[0] * 2.));
  for (const { F, T, B } of FACES6) { const b = o.P.length; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const c = V.add(V.add(F, T, i / n * 2 - 1), B, j / n * 2 - 1), k = c.map((x) => max(-1 + e, min(1 - e, x))), d = V.norm(V.add(c, k, -1)); const q = V.add(k, d, e), a = am(q); o.P.push(V.mul(q, a)); o.N.push(d); o.U.push([i / n - .5, j / n - .5]); } const w = n + 1; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = b + i * w + j; o.I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } } return o;
}
/** Folha, pena ou pétala: y vai da base (0) à ponta (1); larg(v) é a meia largura; alt(x, v) a curvatura. */
export function folha(larg, alt, n = 7, m = 4) {
  const o = M(), pt = (x, v) => [x * larg(v), v, alt(x, v)];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const v = i / n, x = j / m * 2 - 1, e = .01, a = pt(x, min(1, v + e)), b = pt(x, max(0, v - e)), c = pt(x + e, v), d = pt(x - e, v); o.P.push(pt(x, v)); let N = V.norm(V.cross(V.add(c, d, -1), V.add(a, b, -1))); if (!Number.isFinite(N[0]) || V.len(N) < .5) N = [0, 0, 1]; o.N.push(N); o.U.push([x, v]); }
  const w = m + 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * w + j; o.I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } return o;
}
/** Engrenagem de raio 1 com furo; espessura h. */
export function engrenagem(dentes = 12, furo = .3, h = .25, fundo = .82) {
  const o = M(), n = dentes * 4, R = (i) => ((i % 4) < 2 ? 1 : fundo), g = (i) => (i + ((i % 4) === 0 || (i % 4) === 3 ? .18 : -.18)) / n * 2 * PI, pt = (r, i, z) => [r * cos(g(i)), r * sin(g(i)), z];
  const quad = (a, b, c, d) => { const N = V.norm(V.cross(V.add(b, a, -1), V.add(d, a, -1))), k = o.P.length; for (const p of [a, b, c, d]) { o.P.push(p); o.N.push(N); o.U.push([p[0], p[1]]); } o.I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i < n; i++) { const r = R(i), r2 = R(i + 1), b = .05; quad(pt(furo, i, h), pt(r - b, i, h), pt(r2 - b, i + 1, h), pt(furo, i + 1, h)); quad(pt(r - b, i, h), pt(r, i, h - b), pt(r2, i + 1, h - b), pt(r2 - b, i + 1, h)); quad(pt(r, i, h - b), pt(r, i, 0), pt(r2, i + 1, 0), pt(r2, i + 1, h - b)); quad(pt(furo, i + 1, h), pt(furo, i + 1, 0), pt(furo, i, 0), pt(furo, i, h)); } return o;
}

/* ------------------------------------------------------------- material -- */
const VS = (anima) => /* glsl */`attribute vec3 aCen; attribute vec3 aEixo; attribute vec4 aInf; attribute vec3 aUv;
varying vec3 vN; varying vec3 vP; varying vec3 vL; varying vec3 vUvt; varying vec4 vI; varying vec3 vF;
uniform float uT,uRev,uQ,uTreme,uChao,uNasce,uAbre,uCalor; uniform vec3 uCima;
mat3 gira(vec3 a,float g){float c=cos(g),s=sin(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.x*a.z-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.x*a.z+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
float hs(float x){return fract(sin(x*127.1)*43758.5);}
void anima(inout vec3 p,inout vec3 c,inout vec3 m){${anima ?? ""}}
void main(){vec3 p=position,m=normal,c=aCen;vL=position+aCen;vUvt=aUv;vI=aInf;vec3 fora=normalize(aCen+1e-4);
anima(p,c,m);
float ap=clamp((uRev*1.08-aInf.x)/.08,0.,1.);c+=fora*(1.-ap)*.35;
float tm=uTreme+.35*(1.-smoothstep(.2,1.8,uT-uNasce))*step(uNasce,uT);
c+=tm*(vec3(sin(uT*71.+aInf.y*2.3),sin(uT*83.+aInf.y*1.7),sin(uT*67.+aInf.y*3.1))*.012+fora*.022*abs(sin(uT*24.+aInf.y*.3)));c+=fora*uAbre*(.10+.12*aInf.z);
if(uQ>0.){float k=uQ;vec3 r=vec3(aInf.z,aInf.w,fract(aInf.z*17.+aInf.w*5.))-.5;float grupo=floor(aInf.y/3.);vec3 rg=fract(sin(vec3(grupo*12.9,grupo*78.2,grupo*37.7))*43758.5)-.5;
vec3 v=fora*(2.4+3.2*aInf.w)+rg*2.2+r*.7+uCima*(1.6+rg.x*1.6);float G=9.5;float h0=dot(c,uCima)-uChao,vy=dot(v,uCima);float tq=(vy+sqrt(max(vy*vy+2.*G*max(h0,0.),0.)))/G;float a=min(k,tq);vec3 pp=c+v*a-uCima*.5*G*a*a;
if(k>tq){float b=k-tq;vec3 hv=(v-uCima*vy)*.35;float vb=1.5+aInf.z;float tb=2.*vb/G;float bb=min(b,tb);pp+=hv*(1.-exp(-b*4.))/4.*1.6+uCima*max(vb*bb-.5*G*bb*bb,0.);a+=min(b,tb)*.5;}
c=pp;mat3 M=gira(normalize(r+.01),a*(7.+aInf.w*10.));p=M*p;m=M*m;}
p*=ap;vF=fora;vec4 w=modelMatrix*vec4(c+p,1.);vP=w.xyz;vN=mat3(modelMatrix)*m;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = (pele, extra) => /* glsl */`precision highp float;
varying vec3 vN; varying vec3 vP; varying vec3 vL; varying vec3 vUvt; varying vec4 vI; varying vec3 vF; uniform float uT,uCalor,uSome,uDim,uAcende; uniform vec3 uCorCalor; float t;
${RUIDO}
${extra ?? ""}
float lampada(vec3 d,vec3 L,float a,float b){return smoothstep(a,b,dot(d,normalize(L)));}
// c cor · mt metal · br brilho · lu luz própria · h relevo · vis visível
void pele(vec3 L,vec2 q,float tipo,vec2 sd,inout vec3 c,inout float mt,inout float br,inout vec3 lu,inout float h,inout float vis){${pele}}
void main(){t=uT;float ds=n(vL*26.+vI.z*50.);if(uSome>0.&&ds<uSome*1.1)discard;
vec3 c=vec3(.2);float mt=0.,br=.3,h=0.,vis=1.;vec3 lu=vec3(0.);pele(vL,vUvt.xy,vUvt.z,vI.zw,c,mt,br,lu,h,vis);if(vis<.5)discard;
vec3 N=normalize(vN),D=normalize(vP-cameraPosition);if(dot(N,D)>0.)N=-N;
vec3 sx=dFdx(vP),sy=dFdy(vP);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(sy,N),r2=cross(N,sx);float de=dot(sx,r1);float esc=length(sx)/max(length(dFdx(vL)),1e-6);vec3 gr=sign(de)*(hx*r1+hy*r2)*esc;N=normalize(abs(de)*N-gr);
vec3 R=reflect(D,N);float g=clamp(-dot(N,D),0.,1.);float df=max(dot(N,normalize(vec3(-.5,.75,-.45))),0.);
vec3 k=c*(1.-mt*.45)*(.20+.42*smoothstep(.12,.24,df)+df*.72);
float f1=lampada(R,vec3(-.62,.66,-.5),mix(.70,.86,br),mix(.98,.94,br)),f2=lampada(R,vec3(.86,.42,.3),.84,.95),f3=lampada(R,vec3(-.62,.66,-.5),.1,.95);
vec3 fr=mix(vec3(.05+.25*pow(1.-g,4.)),c*1.25+.06,mt);k+=fr*(vec3(1.,.97,.9)*(f1*1.05+f3*.13)+vec3(.9,.65,.4)*f2*.5)*br*(1.+mt*1.4);k+=c*mt*(.10+.35*smoothstep(-.2,.9,R.y));
k*=smoothstep(.02,.28,g)*.92+.08;k*=1.-uDim*.55;
float q=uCalor*(.65+.35*sin(uT*30.+vI.z*40.));k+=lu*(1.-uDim*.9)*(1.+uAcende)+uCorCalor*q*(.35+n(vL*60.)*.6)+vec3(1.)*q*q*.8;
if(uSome>0.)k+=uCorCalor*smoothstep(.16,.0,ds-uSome*1.1)*2.;
gl_FragColor=vec4(k,1.);}`;

const GEO = {};
/** Prende ao dado a casca de um conjunto. receita: { monta(casca), pele, anima, extra, calor }. */
export function vestir(mesh, id, receita) {
  const K = kitFrom(mesh), un = { uT: game.dice3d.uniforms.time, uRev: u(1), uQ: u(-1), uTreme: u(0), uCalor: u(0), uSome: u(0), uChao: u(-.62), uNasce: u(-100), uAbre: u(0), uDim: u(0), uAcende: u(0), uCima: u(new K.Vec3(0, 1, 0)), uCorCalor: u(new K.Vec3(...(receita.calor ?? [1, .6, .2]))) };
  const m = shaderMat(K, `com-casca-${id}`, VS(receita.anima), FS(receita.pele, receita.extra), un, { depthTest: true }); m.depthWrite = true; m.premultipliedAlpha = false;
  if (!GEO[id]) { const c = new Casca(receita.semente ?? 11); receita.monta(c); GEO[id] = c.geometria(K); }
  const o = new K.Mesh(GEO[id], m); o.frustumCulled = false; o.renderOrder = 3; o.raycast = () => {}; encaixar(K, mesh, o); mesh.add(o); o.un = un; o.comCorrente = true; return o;
}
/** Encaixa nas faces reais do dado: distância e direção tiradas da geometria. */
export function encaixar(K, mesh, o) {
  const ud = mesh.material.userData, P = ud.drcNp.value >= 6 ? ud.drcPlanes.value.slice(0, 6) : null;
  o.scale.setScalar((P ? P[0].w / A : 1) / ud.drcScale.value); if (!P) return;
  const x = new K.Vec3(P[0].x, P[0].y, P[0].z).normalize(), q = P.find((p) => abs(p.x * x.x + p.y * x.y + p.z * x.z) < .2); if (!q) return;
  const y = new K.Vec3(q.x, q.y, q.z).normalize(), z = x.clone().cross(y).normalize(); y.copy(z).cross(x); o.quaternion.setFromRotationMatrix(new K.Mat4().makeBasis(x, y, z));
}
