// Crítico 6 e 6: o Fenrir rasga a cena. Camada de tela cheia em WebGL2, por cima do Foundry.
// A cena (mapa + dados) entra como textura, e o rasgo empurra a imagem para os lados.
import { GLSL } from "./glsl.mjs";
import { LOBO } from "./fenrir.mjs";
const RUIDO = GLSL.lib.slice(0, GLSL.lib.indexOf("// Estúdio"));
export const DUR_RASGO = 6.4;
const FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 sai; uniform sampler2D uCena, uLobo; uniform float e, uAsp, uTransp;
#define texture2D texture
float t;
${RUIDO}${LOBO}
float jan(float a,float b,float c,float d){return smoothstep(a,b,e)*(1.-smoothstep(c,d,e));}
vec3 cena(vec2 p){if(uTransp>.5)return vec3(0.);vec2 q=vec2(p.x/uAsp,p.y)*.5+.5;q=abs(q);q=1.-abs(1.-q);vec3 c=texture(uCena,q).rgb;return c*c;}
void main(){t=e;vec2 p=(vUv*2.-1.)*vec2(uAsp,1.);
float rug=jan(2.05,2.35,3.55,3.9);float imp=0.;for(int i=0;i<4;i++){float x=e-1.05-float(i)*.13;if(x>0.)imp+=exp(-x*9.);}
vec2 tre=(vec2(n(vec3(e*31.,1.,1.)),n(vec3(e*31.,5.,2.)))-.5)*(imp*.09+rug*.050+smoothstep(.2,1.,e)*(1.-smoothstep(1.,1.1,e))*.02);p+=tre;
// Garras: quatro cortes em diagonal. a = ao longo do corte, y = através.
vec2 dir=normalize(vec2(-.60,-.80)),per=vec2(-dir.y,dir.x);float a=dot(p,dir),y=dot(p,per);
float abre=smoothstep(1.55,2.25,e)*(1.-smoothstep(4.15,5.15,e));float fecha=1.-smoothstep(4.2,5.3,e);
float desl=0.;float vaz=0.;float borda=9.;float lado=0.;float rr=0.;float pon=0.;
for(int i=0;i<4;i++){float fi=float(i);float x=e-1.05-fi*.13;if(x<=0.)continue;float av=1.-pow(1.-clamp(x/.17,0.,1.),2.);float ini=-1.75+.22*abs(fi-1.5),fim=1.75-.25*abs(fi-1.4);float cab=mix(ini,fim,av);
float f=(a-ini)/(fim-ini);float per0=(1.5-fi)*.40*(1.+.10*a);float curva=.13*a*a-.10;float jag=(n(vec3(a*7.,fi*9.,1.))-.5)*.075+(n(vec3(a*27.,fi*5.,2.))-.5)*.026;
float cen=per0+curva+jag*.8;float w=(.060+.020*sin(fi*3.))*fecha;w+=abre*(fi>.5&&fi<2.5?.34:.10);w*=pow(max(sin(clamp(f,0.,1.)*3.14159),0.),.62)*smoothstep(cab,cab-.25,a);
w*=1.+.05*sin(e*40.+fi)*rug;w+=(n(vec3(a*13.,fi*3.+step(cen,y)*20.,7.))-.5)*.05*smoothstep(.0,.05,w);w=max(w,0.);
float d=abs(y-cen)-w;if(d<0.&&w>.002)vaz=1.;float s=sign(y-cen);desl+=s*w*exp(-max(d,0.)*2.6);if(w>.002&&d<borda){borda=d;lado=s;rr=w;pon=smoothstep(.0,.26,f)*smoothstep(1.,.74,f);}}
if(vaz>.5)borda=0.;
// Cena empurrada, escurecida pela presença do lobo
vec2 pc=p-per*desl*.85;float esc=smoothstep(.1,1.0,e)*(1.-smoothstep(4.4,5.6,e));vec3 c=cena(pc);
float cinz=dot(c,vec3(.3,.55,.15));c=mix(c,mix(vec3(cinz),c,.45)*vec3(.35,.62,.62),esc*.75);c*=1.-esc*.35*smoothstep(.4,1.9,length(p));
// Beirada da cena: papel rasgado e enrolado, com sombra
float en=.028+.045*n(vec3(a*9.,lado*3.,4.));en*=smoothstep(.0,.08,rr);if(vaz<.5&&rr>.002){float k=borda/max(en,.001);if(k<1.){vec3 pap=mix(vec3(.62,.66,.62),vec3(.20,.24,.24),smoothstep(0.,1.,k))*(.65+.5*n(vec3(p*40.,1.)))*(.55+.45*lado*-1.*.6+.25);c=mix(pap,c,smoothstep(.75,1.,k)*.0);c+=vec3(.05,.9,.78)*exp(-k*5.)*.9;}else{c*=mix(1.,mix(.25,1.,smoothstep(0.,.16,borda-en)),smoothstep(.0,.08,rr)*pon);c+=vec3(.0,.34,.30)*exp(-(borda-en)*5.5)*(.35+abre*.8)*fecha*smoothstep(.0,.10,rr)*pon;}}
// O outro lado: tempestade de fogo frio
vec2 g=p*1.1+vec2(37.31,61.73);vec3 w=vec3(n(vec3(g*1.6,e*.7)),n(vec3(g*1.6+7.,e*.7)),0.)-.5;float f=n(vec3(g*2.2+w.xy*2.6-vec2(0.,e*2.0),e*.5));float fio=pow(1.-abs(2.*f-1.),7.);float nv=smoothstep(.35,.85,n(vec3(g*1.3+w.yx*2.-vec2(0.,e*1.1),2.)));
vec3 v=vec3(.001,.012,.014)+vec3(.0,.075,.072)*nv+vec3(.03,.75,.66)*fio*.38*nv;float ce=floor(e*8.)+23.7;vec2 zz=(vec2(n(vec3(g*6.,ce)),n(vec3(g*6.+5.,ce)))-.5)*.75+(vec2(n(vec3(g*17.,ce)),n(vec3(g*17.+5.,ce)))-.5)*.30;float rai=pow(1.-abs(2.*n(vec3(g*1.5+zz,ce+.5))-1.),46.)*smoothstep(.45,.65,n(vec3(g*1.2+9.,ce)));v+=vec3(.35,1.1,1.)*rai*exp(-fract(e*8.)*1.8)*step(.45,h(vec3(ce,2.,3.)));
// Lobo
float vem=smoothstep(1.5,2.3,e);float volta=smoothstep(3.65,4.75,e);float Z=mix(1.15,2.25,vem)+.06*sin(e*3.)+rug*.05-volta*.75;float gi=-.02+.05*sin(e*2.1)+rug*.018*sin(e*53.);
vec2 foco=vec2(.56,.52);vec2 pl=p-vec2(.10,-.05);pl=vec2(cos(gi)*pl.x+sin(gi)*pl.y,-sin(gi)*pl.x+cos(gi)*pl.y)/Z;vec2 pu=foco+vec2(pl.x,-pl.y);
float bc=.10+.90*smoothstep(2.0,2.32,e)+.04*rug*sin(e*61.);vec4 l=lobo(pu,min(bc,1.05),e);vec2 aw=w.xy*.16;float au=0.;for(int i=0;i<6;i++){float q=float(i)*1.047;au+=aura(pu+aw+vec2(cos(q),sin(q))*.028,4.2)/6.;}float f2=n(vec3(g*7.+w.xy*7.-vec2(0.,e*4.5),e));au*=smoothstep(.38,.85,f*.6+f2*.5)*(.5+.8*pow(1.-abs(2.*f2-1.),3.));
vec3 vl=v+vec3(.05,.95,.82)*au*.8;vl=vl*(1.-l.a)+l.rgb*1.25;
vl=mix(v,vl,smoothstep(1.35,1.75,e));float some=smoothstep(3.95,4.75,e);
if(vaz>.5)c=mix(vl,v*(1.-.6*some),some)*(fecha*.6+.4);
// No rugido a cabeça passa para o lado de cá da cena
float fora=smoothstep(2.25,2.5,e)*(1.-smoothstep(3.6,3.95,e));float ms=l.a*fora;float sb=aura(pu+vec2(-.012,-.02),4.)*fora;if(vaz<.5)c*=1.-sb*.75;c=mix(c,vl,ms);if(vaz<.5)c+=vec3(.05,.95,.82)*au*fora*.55*(1.-l.a);
// Clarões dos cortes
c+=vec3(.25,1.1,1.)*imp*.045;for(int i=0;i<4;i++){float x=e-1.05-float(i)*.13;if(x>0.&&x<.3){float fi=float(i);float cy=(1.5-fi)*.40*(1.+.10*a)+.13*a*a-.10;c+=vec3(.7,1.3,1.2)*exp(-abs(y-cy)*26.)*exp(-x*16.)*1.6;}}

// Cicatriz em brasa enquanto o rasgo fecha, e cinzas subindo
if(e>4.1){for(int i=0;i<4;i++){float fi=float(i);float ini=-1.75+.22*abs(fi-1.5),fim=1.75-.25*abs(fi-1.4);float ff=clamp((a-ini)/(fim-ini),0.,1.);float cy=(1.5-fi)*.40*(1.+.10*a)+.13*a*a-.10+((n(vec3(a*7.,fi*9.,1.))-.5)*.075+(n(vec3(a*27.,fi*5.,2.))-.5)*.026)*.8;float k=smoothstep(4.6,5.2,e)*(1.-smoothstep(5.4,6.3,e+.5*n(vec3(a*4.,fi,1.))));float dd=abs(y-cy);c+=vec3(.06,1.,.86)*(exp(-dd*120.)*1.4+exp(-dd*17.)*.22)*k*sin(ff*3.14159);}
vec2 gz=(p+vec2(.1*sin(p.y*3.+e),-(e-4.1)*.5))*9.;vec2 id=floor(gz);vec3 r3=h3(vec3(id,5.));if(r3.x<.16){float dd=length(fract(gz)-.5-(r3.yz-.5)*.6);c+=vec3(.1,1.,.86)*smoothstep(.09,.0,dd)*(.5+.5*sin(e*9.+r3.y*40.))*smoothstep(4.2,4.6,e)*(1.-smoothstep(5.2,6.2,e));}}
c=max(c,0.);c=mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c));vec3 fim=sqrt(c);
float ent=1.-smoothstep(6.0,6.4,e);float en2=min(smoothstep(0.,.1,e),ent);
if(uTransp>.5){float papel=(vaz<.5&&rr>.002&&borda<en)?1.:0.;float al=max(max(vaz,papel),max(ms,max(esc*.45,max(fim.r,max(fim.g,fim.b)))));al=clamp(al,0.,1.)*en2;sai=vec4(min(fim*en2,vec3(al)),al);}
else sai=vec4(mix(texture(uCena,vUv).rgb,fim,en2),1.);}`;
export function criarRasgo(w, h, imagemLobo, transparente = false) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("webgl2", { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true });
  if (!g) return null;
  const sh = (tp, s) => { const o = g.createShader(tp); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error("rasgo", g.getShaderInfoLog(o)); return o; };
  const P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, "#version 300 es\nout vec2 vUv;void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*2.;vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}")); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); g.useProgram(P);
  const tex = (un, img, mip) => { const T = g.createTexture(); g.activeTexture(g.TEXTURE0 + un); g.bindTexture(g.TEXTURE_2D, T); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); if (img) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (mip) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); return T; };
  tex(1, imagemLobo, true); tex(0); const L = (n) => g.getUniformLocation(P, n); g.uniform1i(L("uCena"), 0); g.uniform1i(L("uLobo"), 1); g.uniform1f(L("uAsp"), w / h); let transp = transparente;
  return { canvas: cv, get transparente() { return transp; }, set transparente(v) { transp = v; }, soltar() { g.getExtension("WEBGL_lose_context")?.loseContext(); cv.remove(); }, desenhar(e, cena) { g.uniform1f(L("uTransp"), transp ? 1 : 0); g.activeTexture(g.TEXTURE0); if (cena && !transp) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cena); g.uniform1f(L("e"), e); g.viewport(0, 0, w, h); g.drawArrays(g.TRIANGLES, 0, 3); } };
}
