// Dados da Mesa Alta: cada um é uma pequena cena (diorama) dentro do vidro.
//
// diorama() monta o shader comum: refração, objeto esculpido em SDF, traço de nanquim, luz em
// degraus, chão, fundo e vidro. Cada dado só descreve a própria cena:
//   mapa(p)                  distância até o objeto (x para a direita, y para cima, z para quem olha)
//   tinta(p, nn, lz, mt)     cor do objeto; lz = luz própria, mt = metal
//   fundo(q)                 paisagem atrás, em coordenadas de tela (raios do dado)
//   brilho(ro, rd, q)        luzes somadas por cima (faróis, fumaça, fagulhas)
// Globais: t (tempo), boost (destaque), dm (0 a 1: a cena se apaga na falha).

const COMUM = /* glsl */`
float dm=0.;
float rb(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float rb2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,k=b-a;return length(q-k*clamp(dot(q,k)/dot(k,k),0.,1.))-r;}
float cap2(vec2 p,vec2 a,vec2 b){vec2 q=p-a,k=b-a;return length(q-k*clamp(dot(q,k)/dot(k,k),0.,1.));}
float cil(vec3 p,float r,float h,float k){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+k;return length(max(d,0.))+min(max(d.x,d.y),0.)-k;}
float eli(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,.001);}
float tor(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float smi(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 gir(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float lin(float d,float w){return smoothstep(w,w*.35,abs(d));}
float bokeh(vec2 q,float e,float s,float lim){vec2 g=q*e,i=floor(g);vec3 r=h3(vec3(i,s));return step(lim,r.z)*smoothstep(.30+.12*r.x,.22,length(fract(g)-.5-(r.xy-.5)*.4))*(.6+.4*sin(t*(1.+2.*r.y)+r.x*40.));}
// Linha de prédios com janelas acesas: x = cobertura, y = janela
vec2 predios(vec2 q,float e,float s,float alt){float i=floor(q.x*e);float a=alt*(.35+.65*h(vec3(i,s,1.)));float c=step(q.y,a);vec2 g=vec2(q.x*e*3.,q.y*e*3.4);vec3 r=h3(vec3(floor(g),s));vec2 f=abs(fract(g)-.5);return vec2(c,c*step(.58,r.z)*step(f.x,.26)*step(f.y,.30)*(.5+.5*r.x));}
`;

const v3 = (a) => `vec3(${a.map((x) => Number(x).toFixed(4)).join(",")})`;
const f = (x) => Number(x).toFixed(4);

/** Corpo do shader. As opções são números ou expressões GLSL. */
function corpo(o) {
  const { K = .5, ctr = "-Y*.22+Z*.08", pt = .36, ps = ".30*sin(t*.5)", raio = 1.25, passos = 40, luz = [1, .82, .55], vidro = [1, .55, .14], chao = null, nevoa = [.20, .09, .02], sombra = [.9, .4], po = [1, .75, .35] } = o;
  return /* glsl */`
dm=uDrcCoat;vec3 r=refract(D,N,1./1.22);float t0,t1;vec3 n0,n1;slab(P,r,1.,t0,t1,n0,n1);t1=clamp(t1,.02,2.4);
vec3 Z=normalize(C),Y=normalize(U-Z*dot(U,Z)),X=cross(Y,Z);
float pt=${f(pt)};vec3 ku=normalize(Y*cos(pt)+Z*sin(pt)),kf=normalize(Z*cos(pt)-Y*sin(pt));float ps=${ps};vec3 L=X*cos(ps)+kf*sin(ps),S=cross(L,ku);
float K=${f(K)};vec3 o=P-(${ctr});vec3 ro=vec3(dot(o,L),dot(o,ku),dot(o,S))/K,rdl=vec3(dot(r,L),dot(r,ku),dot(r,S));float TM=t1/K;
vec3 xf=P+r*t1;vec2 qs=vec2(dot(xf,X),dot(xf,Y));col=fundo(qs)*(1.-dm*.75);float tc=1e3;
${chao ? /* glsl */`float tg=(${f(chao.y)}-ro.y)/min(rdl.y,-1e-3);if(rdl.y<-.01&&tg<TM&&tg>-.05){vec3 g=ro+rdl*tg;vec3 c=chao(g.xz);float sb=rb2(g.xz,vec2(${f(sombra[0])},${f(sombra[1])}),.2);c*=mix(.15,1.,smoothstep(-.05,.30,sb));col=mix(c*(1.-dm*.75),col,smoothstep(1.25,1.9,length(g.xz)));tc=tg;}` : ""}
vec3 lp=normalize(-X*.55+Y*.75+Z*.45);lp=vec3(dot(lp,L),dot(lp,ku),dot(lp,S));vec3 lc=${v3(luz)};
float b=dot(ro,rdl),hq=b*b-dot(ro,ro)+${f(raio * raio)};float mn=1.;
if(hq>0.){hq=sqrt(hq);float s=max(-b-hq,0.),fm=min(min(-b+hq,TM),tc+.02);bool ac=false;
for(int i=0;i<${passos};i++){vec3 p=ro+rdl*s;float d=mapa(p);if(s>.02)mn=min(mn,d);if(d<.004){ac=true;break;}s+=d*.88;if(s>fm)break;}
if(ac){vec3 p=ro+rdl*s;vec2 e=vec2(.007,-.007);vec3 nn=normalize(e.xyy*mapa(p+e.xyy)+e.yyx*mapa(p+e.yyx)+e.yxy*mapa(p+e.yxy)+e.xxx*mapa(p+e.xxx));
float lz=0.,mt=0.;vec3 c=tinta(p,nn,lz,mt);float df=dot(nn,lp);float tom=.20+.42*smoothstep(-.02,.06,df)+.55*smoothstep(.50,.60,df);
vec3 rf=reflect(rdl,nn);float br=pow(max(dot(rf,lp),0.),24.);float gz=-dot(nn,rdl);
vec3 q=c*tom*(lc*.5+.62)+mt*lc*smoothstep(.45,.75,.5+.5*rf.y)*.35+lc*br*(.28+mt*.8);q+=c*lz*1.7*(1.-dm*.92)*(1.+boost*.7);q*=smoothstep(.10,.30,gz)*.90+.10;col=q*(1.-dm*.45);}
else col*=smoothstep(.0,.032,mn);}
col+=brilho(ro,rdl,qs)*(1.-dm*.85);
col+=${v3(nevoa)}*smoothstep(.45,.8,fbm2(vec3(qs*2.2-vec2(t*.10,0.),t*.08)))*.22*(1.-dm*.7);
vec4 pz=flakes(P+r*.25-Y*t*.03,D,13.,.10);col+=${v3(po)}*pz.a*.8*(1.-dm);
vec3 ln;vec3 g=gem(P,D,N,1.45,.02,ln);vec3 vd=${v3(vidro)};col+=ln*vd*.06*(1.-dm*.6)+g*vd*.018;
float ed=edge(P,N,1.);col+=vd*(exp(-ed*30.)*.42+exp(-ed*8.)*.04)*(1.-dm*.6);
float F=fres(D,N);col+=envO(reflect(D,N))*(F+.03);if(dm>0.)col*=1.-dm*.25;
return vec4(col,1.);`;
}
const NADA = "vec3 brilho(vec3 ro,vec3 rd,vec2 q){return vec3(0.);}\n";
const dio = (o) => ({ lib: COMUM + o.glsl + (/vec3 brilho\(/.test(o.glsl) ? "" : NADA), body: corpo(o) });

export const DIORAMAS = {
/* ================================================================ Logos == */
// Jess: a moto de entrega na avenida, à noite
moto: dio({ K: .52, ps: ".42+.22*sin(t*.6)", chao: { y: -.47 }, sombra: [.85, .22], vidro: [1, .32, .10], luz: [1, .80, .58], nevoa: [.16, .05, .04], glsl: /* glsl */`
float roda(vec3 p){vec3 q=vec3(abs(p.x)-.56,p.y+.24,p.z);return tor(q,.18,.055);}
float bau(vec3 p){return rb(p-vec3(-.56,.33,0.),vec3(.25,.22,.21),.04);}
float mapa(vec3 p){p.y-=.012*sin(t*31.);float d=min(roda(p),bau(p));vec3 q=vec3(abs(p.x)-.56,p.y+.24,p.z);d=min(d,cil(q.xzy,.06,.05,.01));
d=min(d,smi(eli(p-vec3(.12,.17,0.),vec3(.27,.13,.12)),rb(p-vec3(-.25,.10,0.),vec3(.30,.05,.10),.04),.10));d=min(d,rb(p-vec3(0.,-.12,0.),vec3(.20,.14,.11),.05));
d=min(d,cap(vec3(p.x,p.y,abs(p.z)),vec3(.56,-.24,.08),vec3(.36,.30,.07),.026));d=min(d,cap(vec3(p.x,p.y,abs(p.z)),vec3(.36,.34,.0),vec3(.27,.40,.26),.022));d=min(d,cap(p,vec3(-.10,-.25,.13),vec3(-.70,-.16,.15),.040));
d=min(d,cap(p,vec3(-.05,-.10,0.),vec3(-.56,-.24,.07),.03));d=min(d,length(p-vec3(.47,.27,0.))-.085);return min(d,cap(vec3(p.x,p.y,abs(p.z)),vec3(.36,.36,.10),vec3(.40,.50,.20),.014));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=0.;p.y-=.012*sin(t*31.);if(roda(p)<.012)return vec3(.014);
if(bau(p)<.012){vec3 c=vec3(.85,.075,.02);vec2 u=abs(nn.z)>.5?vec2(p.x+.56,p.y-.33):vec2(p.z,p.y-.33);float ra=min(cap2(u,vec2(.05,.12),vec2(-.05,.0)),min(cap2(u,vec2(-.05,.0),vec2(.05,.01)),cap2(u,vec2(.05,.01),vec2(-.04,-.13))));c=mix(c,vec3(1.,.82,.45),smoothstep(.030,.020,ra)*step(abs(nn.y),.5));return c;}
if(length(p-vec3(.47,.27,0.))<.10&&p.x>.47){lz=2.2;return vec3(1.,.82,.5);}if(p.y>.03&&p.x<.40&&p.y<.33&&abs(p.z)<.14&&p.x>-.56){if(p.x<-.08)return vec3(.03,.022,.02);return vec3(.80,.07,.02);}mt=1.;return vec3(.20,.19,.18);}
vec3 chao(vec2 g){float v=t*3.4;vec3 c=vec3(.028,.022,.026)*(.6+.8*n(vec3(g*vec2(3.,12.)+vec2(v*3.,0.),1.)));c+=vec3(.70,.50,.16)*lin(abs(g.y)-.62,.05)*step(.4,fract(g.x*.7+v*.7));float lx=g.x-.6;return c+vec3(1.1,.75,.35)*smoothstep(0.,.3,lx)*smoothstep(1.8,.3,lx)*smoothstep(.40+lx*.3,.05,abs(g.y))*.4;}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.10,.035,.03),vec3(.012,.012,.03),smoothstep(-.1,.7,q.y));vec2 a=predios(vec2(q.x+t*.10,q.y+.1),4.,3.,.75),b=predios(vec2(q.x+t*.26,q.y+.16),2.6,9.,.55);c=mix(c,vec3(.035,.018,.022),a.x)+vec3(1.1,.60,.20)*a.y*.55;c=mix(c,vec3(.014,.008,.012),b.x)+vec3(1.2,.70,.25)*b.y*.9;
float ln=n(vec3(q.x*1.2+t*5.,q.y*34.,2.));return c+vec3(1.,.28,.10)*smoothstep(.76,.95,ln)*smoothstep(.35,-.1,abs(q.y+.05))*.9;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 v=vec3(.53,.27,0.)-ro;float d=length(v-rd*max(dot(v,rd),0.));return vec3(1.,.74,.36)*(exp(-d*d*120.)*1.2+exp(-d*6.)*.28)*(1.+boost);}` }),

// Tião: a luva de vale-tudo pendurada no ferro-velho
luva: dio({ K: .66, ctr: "-Y*.10+Z*.08", ps: "-.35+.35*sin(t*.55)", vidro: [1, .42, .12], luz: [1, .74, .46], nevoa: [.22, .08, .02], glsl: /* glsl */`
float mao(vec3 p){float d=smi(eli(p-vec3(0.,-.18,.02),vec3(.40,.36,.33)),eli(p-vec3(-.02,-.02,.12),vec3(.36,.27,.26)),.12);d=smi(d,cap(p,vec3(.34,.12,.10),vec3(.27,-.22,.24),.115),.05);return smi(d,cil(p-vec3(0.,.28,0.),.215,.12,.04),.10);}
float mapa(vec3 p){p.xy*=gir(.10*sin(t*1.5));float d=mao(p);d=min(d,cil(p-vec3(0.,.47,0.),.245,.115,.05));return min(d,cap(p,vec3(0.,.55,0.),vec3(0.,1.2,0.),.018));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){p.xy*=gir(.10*sin(t*1.5));lz=0.;mt=0.;if(p.y>.62){mt=1.;return vec3(.16,.14,.12);}
if(p.y>.355){vec3 c=vec3(.66,.58,.42);c*=1.-.6*smoothstep(.02,.0,abs(p.y-.47));float x=atan(p.x,p.z);c=mix(c,vec3(.03,.02,.015),lin(abs(p.y-.47)-.05,.014)*step(.5,fract(x*4.)));return c*(.75+.4*n(p*14.));}
vec3 c=vec3(.62,.032,.012)*(.70+.5*n(p*6.));c*=1.-.55*smoothstep(.55,.8,n(p*vec3(9.,22.,9.)));float cs=abs(p.y+.02+.05*sin(p.x*6.));c*=1.-.7*smoothstep(.016,.004,cs)*step(.05,p.z);mt=.25;return c;}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.20,.075,.02),vec3(.014,.014,.022),smoothstep(-.35,.75,q.y+.12*n(vec3(q*3.,t*.1))));
for(int k=0;k<2;k++){float fk=float(k);vec2 g=vec2(q.x*(1.55+fk*.6)+fk*.4,(q.y+.62)*(3.3+fk*.7));vec2 i=floor(g);float al=1.+floor(2.9*h(vec3(i.x,fk,3.)));if(i.y<al&&i.y>=0.){vec2 u=fract(g)-.5;float cr=min(rb2(u+vec2(0.,.18),vec2(.47,.20),.1),rb2(u-vec2(.02,.12),vec2(.26,.22),.12));vec3 r3=h3(vec3(i,fk+5.));float jan=rb2(u-vec2(.02,.14),vec2(.18,.10),.05);vec3 cc=mix(vec3(.10,.035,.015),vec3(.045,.05,.055),r3.x)*(.35+.45*fk)*(1.-.8*smoothstep(.02,-.02,jan));c=mix(c,cc,smoothstep(.03,-.01,cr));}}
return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 a=vec3(0.);vec2 g=(q+vec2(.1*sin(q.y*4.+t),-t*.22))*7.;vec3 r=h3(vec3(floor(g),4.));if(r.x<.16)a+=vec3(1.,.42,.08)*smoothstep(.09,0.,length(fract(g)-.5-(r.yz-.5)*.6))*(.4+.8*sin(t*5.+r.y*30.));return max(a,0.);}` }),

// Nanci: a taça de champanhe no meio da festa
taca: dio({ K: .60, ctr: "-Y*.08+Z*.06", ps: ".2*sin(t*.4)", vidro: [1, .66, .22], luz: [1, .86, .60], nevoa: [.24, .13, .03], po: [1, .8, .35], chao: { y: -.72 }, sombra: [.1, .1], glsl: /* glsl */`
float bojo(vec3 p){vec3 q=p-vec3(0.,.42,0.);float d=eli(q,vec3(.52,.40,.52));return max(d,q.y);}
float mapa(vec3 p){float d=bojo(p);d=min(d,cap(p,vec3(0.,.0,0.),vec3(0.,-.62,0.),.030+.03*smoothstep(-.35,-.62,p.y)));d=min(d,length(p-vec3(0.,-.06,0.))-.055);return min(d,cil(p-vec3(0.,-.68,0.),.33,.018,.015));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){mt=.8;lz=.12;if(p.y>.405){lz=.75;float a=length(p.xz);return mix(vec3(1.,.66,.16),vec3(1.,.90,.55),smoothstep(.40,.50,a)+.5*smoothstep(.6,.8,n(vec3(p.xz*16.,t*2.))));}
if(p.y>.03){float al=smoothstep(.05,.40,p.y);lz=.42;vec3 c=mix(vec3(.72,.30,.03),vec3(1.,.62,.13),al);vec3 g=vec3(p.xz*9.,p.y*9.-t*2.2);vec3 r=h3(floor(g));if(r.x<.3)c+=vec3(1.,.85,.5)*smoothstep(.22,.05,length(fract(g)-.5))*1.4;return c;}return vec3(.62,.56,.48);}
vec3 chao(vec2 g){return vec3(.05,.022,.012)+vec3(.9,.5,.12)*exp(-dot(g,g)*2.2)*.35+vec3(.35,.20,.08)*smoothstep(.6,.9,n(vec3(g*vec2(3.,14.),t*.3)));}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.075,.018,.030),vec3(.020,.008,.025),smoothstep(-.4,.7,q.y));c+=vec3(1.,.62,.18)*bokeh(q+vec2(t*.01,0.),3.2,1.,.55)*.55+vec3(.95,.18,.38)*bokeh(q-vec2(t*.013,.2),4.1,5.,.70)*.55+vec3(.35,.30,.95)*bokeh(q+vec2(.3,t*.01),5.3,8.,.80)*.5;
float px=q.x*3.2,i=floor(px);float hh=-.28+.16*h(vec3(i,2.,2.));vec2 u=vec2(fract(px)-.5,(q.y-hh)*3.2);u.x+=.06*sin(t*1.5+i*2.);float ps=min(length(u)-.17,max(rb2(u+vec2(0.,1.2),vec2(.34,.95),.25),-u.y-3.));return mix(c,vec3(.010,.004,.009),smoothstep(.03,-.01,ps)*.92);}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec2 g=(q+vec2(.05*sin(t+q.y*5.),t*.13))*9.;vec3 r=h3(vec3(floor(g),2.));float s=abs(sin(t*3.*r.y+r.x*30.));vec2 u=fract(g)-.5-(r.xy-.5)*.5;return step(.84,r.z)*mix(vec3(1.,.75,.2),vec3(1.,.95,.8),r.x)*step(abs(u.x),.13*s)*step(abs(u.y),.09)*1.1;}` }),

// Miro: o fichário do arquivo, com a luminária verde acesa
arquivo: dio({ K: .56, ctr: "-Y*.14+Z*.06", ps: "-.42+.16*sin(t*.45)", vidro: [.55, .80, .38], luz: [1, .86, .58], nevoa: [.10, .10, .03], po: [1, .9, .55], chao: { y: -.80 }, sombra: [.5, .4], glsl: /* glsl */`
float abre(){return .24+.05*sin(t*.7);}
float gav(vec3 p,float y,float a){return rb(p-vec3(0.,y,a*.5+.02),vec3(.43,.165,.36+a*.5),.02);}
float lampada(vec3 p){p-=vec3(.10,.72,.12);return max(eli(p,vec3(.30,.15,.15)),-p.y-.02);}
float papel(vec3 p){float d=9.;for(int i=0;i<4;i++){float fi=float(i);vec3 q=p-vec3(-.02+.05*sin(fi*7.),.21+.02*sin(fi*5.),.42+fi*.05*abre()*3.);d=min(d,rb(q,vec3(.34,.11,.006),.004));}return d;}
float mapa(vec3 p){float d=rb(p-vec3(0.,-.25,0.),vec3(.47,.56,.36),.03);d=min(d,gav(p,.10,abre()*1.6));d=min(d,papel(p));d=min(d,lampada(p));d=min(d,cap(p,vec3(-.22,.32,0.),vec3(-.22,.74,.02),.024));d=min(d,cap(p,vec3(-.22,.74,.02),vec3(.02,.80,.10),.022));return min(d,cil(p-vec3(-.22,.335,0.),.13,.022,.01));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=0.;if(lampada(p)<.012){lz=.75;return p.y<.715?vec3(1.,.9,.6)*1.4:vec3(.035,.42,.13);}if(papel(p)<.012)return vec3(.80,.66,.42)*(.8+.2*step(.5,fract(p.y*30.)));
if(p.y>.32){mt=1.;return vec3(.55,.36,.10);}vec3 c=vec3(.115,.150,.105)*(.75+.4*n(p*vec3(5.,11.,5.)));if(nn.z>.5){float gy=mod(p.y+.80,.36)-.18;c*=1.-.8*smoothstep(.016,.004,abs(abs(gy)-.172));float pl=rb2(vec2(p.x,gy-.055),vec2(.13,.045),.01);c=mix(c,vec3(.72,.60,.40),smoothstep(.008,.0,pl));c*=1.-.6*smoothstep(.01,.0,abs(gy-.055))*step(pl,-.015);float px=rb2(vec2(p.x,gy+.05),vec2(.11,.018),.015);if(px<.0){mt=1.;c=vec3(.55,.42,.20);}}return c;}
vec3 chao(vec2 g){return vec3(.055,.038,.022)*(.6+.5*step(.05,fract(g.x*2.2)))*(.6+.6*n(vec3(g*vec2(2.,14.),1.)));}
vec3 fundo(vec2 q){vec2 g=vec2(q.x*3.4+t*.0,(q.y+.08)*3.);vec2 i=floor(g),u=fract(g);vec3 c=vec3(.016,.013,.010);float nl=floor(g.x*2.);vec3 r=h3(vec3(floor(g.x*2.+i.y*3.),i.y,2.));float cx=fract(g.x*2.+i.y*3.);float al=.45+.38*r.x;if(u.y>.08&&u.y<al&&cx>.06&&cx<.94&&r.z>.12){c=mix(vec3(.13,.080,.038),vec3(.075,.070,.050),r.y);c*=.7+.5*smoothstep(.0,.3,cx)*smoothstep(1.,.7,cx);c=mix(c,vec3(.32,.26,.16),step(abs(u.y-.28),.05)*step(abs(cx-.5),.25));}
if(u.y<.08)c=vec3(.050,.034,.020);return c*(.45+1.5*exp(-dot(q-vec2(.05,.25),q-vec2(.05,.25))*3.));}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 v=vec3(.10,.66,.14)-ro;float d=length(v-rd*max(dot(v,rd),0.));return vec3(1.,.84,.46)*(exp(-d*d*26.)*.42+exp(-d*4.)*.16)*(1.+boost);}` }),

// Orlando: o microfone antigo sob o refletor
microfone: dio({ K: .60, ctr: "-Y*.10+Z*.08", ps: ".45*sin(t*.5)", vidro: [1, .34, .24], luz: [1, .90, .72], nevoa: [.22, .06, .05], po: [1, .85, .6], chao: { y: -.80 }, sombra: [.2, .2], glsl: /* glsl */`
float cab(vec3 p){vec3 q=p-vec3(0.,.24,0.);q.yz*=gir(-.22);return rb(q,vec3(.27,.40,.20),.20);}
float mapa(vec3 p){vec3 q=p-vec3(0.,.24,0.);q.yz*=gir(-.22);float d=cab(p);d=max(d,-(abs(fract(q.x*7.5+.5)-.5)/7.5-.018)*step(abs(q.y-.10),.24)*step(.1,q.z)-.0);float g=min(rb(q-vec3(0.,.03,0.),vec3(.30,.025,.225),.02),rb(vec3(q.x,q.y-.10,q.z),vec3(.032,.34,.228),.02));d=min(d,g);d=min(d,rb(q+vec3(0.,.36,0.),vec3(.16,.08,.13),.04));d=min(d,cap(p,vec3(0.,-.16,0.),vec3(0.,-.78,0.),.030));return min(d,cil(p-vec3(0.,-.77,0.),.28,.025,.02));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=1.;vec3 q=p-vec3(0.,.24,0.);q.yz*=gir(-.22);if(rb(q-vec3(0.,.03,0.),vec3(.30,.025,.225),.02)<.01){lz=.25;return vec3(.80,.50,.13);}float ra=abs(fract(q.x*7.5+.5)-.5)/7.5;if(abs(q.y-.10)<.27&&q.z>.05&&ra<.024){mt=0.;return vec3(.05,.012,.010);}return vec3(.50,.48,.46);}
vec3 chao(vec2 g){float l=exp(-dot(g,g)*1.5);return vec3(.045,.020,.012)*(.6+.5*step(.05,fract(g.y*2.4)))+vec3(.95,.70,.42)*l*.42;}
vec3 fundo(vec2 q){float x=q.x*9.+.5*sin(q.y*2.+t*.4);float dob=.5+.5*sin(x+.8*sin(x*.5));vec3 c=mix(vec3(.040,.002,.004),vec3(.36,.018,.020),dob*dob);c*=.22+1.1*exp(-q.x*q.x*4.)*smoothstep(-.7,.7,q.y+.2);return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){float w=.05+(.75-q.y)*.30;float f=smoothstep(w,w*.25,abs(q.x-.02*sin(t*.5)))*smoothstep(-.75,.75,q.y)*.30;f*=.75+.5*n(vec3(q*4.+vec2(t*.15,-t*.1),t*.1));return vec3(1.,.86,.62)*f*(1.+boost*.8);}` }),

// Bríd: a máquina de escrever, com a luz da viatura entrando pela persiana
maquina: dio({ K: .60, ctr: "-Y*.24+Z*.10", pt: .48, ps: "-.28+.22*sin(t*.45)", vidro: [.90, .18, .20], luz: [1, .88, .74], nevoa: [.10, .03, .06], po: [.9, .8, .8], chao: { y: -.40 }, sombra: [.75, .5], glsl: /* glsl */`
float base(vec3 p){float d=rb(p-vec3(0.,-.16,0.),vec3(.66,.20,.50),.09);return max(d,dot(p-vec3(0.,.02,.0),normalize(vec3(0.,1.,.62)))-.05);}
float folha(vec3 p){vec3 q=p-vec3(-.05,.50,-.30);q.yz*=gir(.16);return rb(q,vec3(.34,.42,.007),.005);}
float teclas(vec3 p){vec2 g=vec2(p.x/.115,(p.z-.02)/.125);vec2 i=clamp(floor(g+.5),vec2(-4.,0.),vec2(4.,3.));float dn=.022*step(.80,fract(h(vec3(i,1.))*9.+t*1.3));vec3 q=p-vec3(i.x*.115,.055-i.y*.070-dn,i.y*.125+.02);return cil(q,.043,.022,.01);}
float mapa(vec3 p){float d=min(base(p),teclas(p));d=min(d,cil((p-vec3(0.,.12,-.30)).yxz,.095,.62,.02));d=min(d,cil((p-vec3(0.,.12,-.30)).yxz,.115,.70,.01)+step(abs(p.x),.62)*.03);d=min(d,rb(p-vec3(0.,.02,-.22),vec3(.52,.10,.16),.05));return min(d,folha(p));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=.35;if(folha(p)<.01){mt=0.;lz=.12;vec3 c=vec3(.80,.74,.62);float y=(p.y-.18)*15.;float li=floor(y);float w=n(vec3(p.x*26.,li*7.,1.));float fim=.24-.22*h(vec3(li,3.,3.));if(li>1.&&p.x<fim&&p.x>-.33)c=mix(c,vec3(.05,.03,.03),step(.25,abs(fract(y)-.5)*-1.+.6)*step(.40,w));return c;}
if(teclas(p)<.012){mt=0.;return nn.y>.6?vec3(.72,.66,.54):vec3(.10,.09,.09);}if(p.y>.08&&p.z<-.18){return abs(p.x)>.63?vec3(.45,.44,.42):vec3(.022,.020,.022);}return vec3(.060,.085,.080)*(.8+.4*n(p*9.));}
vec3 chao(vec2 g){return vec3(.050,.028,.018)*(.6+.8*n(vec3(g*vec2(2.,16.),1.)));}
vec3 fundo(vec2 q){float s=fract(q.y*7.+.12*q.x);float ps=.5+.5*sin(t*6.);vec3 pol=mix(vec3(1.,.02,.03),vec3(.03,.10,1.),smoothstep(.35,.65,ps));vec3 rua=mix(vec3(.06,.05,.08),vec3(.02,.02,.035),smoothstep(-.2,.6,q.y))+pol*(.10+.45*exp(-abs(q.x-.35)*2.6))*(.6+.4*abs(ps*2.-1.));vec3 c=mix(rua,vec3(.018,.014,.015),smoothstep(.52,.60,s));c*=1.-.8*lin(abs(q.x)-.42,.012);return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){float ps=.5+.5*sin(t*6.);float s=smoothstep(.60,.40,fract(q.y*7.+q.x*3.))*exp(-dot(q-vec2(.3,.1),q-vec2(.3,.1))*2.);return mix(vec3(1.,.03,.04),vec3(.04,.12,1.),smoothstep(.35,.65,ps))*s*.13;}` }),

// Yin: a ambulância na chuva
ambulancia: dio({ K: .49, ctr: "-Y*.27+Z*.10", ps: ".55+.30*sin(t*.5)", chao: { y: -.50 }, sombra: [.98, .40], vidro: [.45, .85, .95], luz: [.86, .95, 1], nevoa: [.05, .09, .12], po: [.7, .9, 1], glsl: /* glsl */`
float roda(vec3 p){vec3 q=vec3(abs(p.x-.02)-.58,p.y+.33,abs(p.z)-.335);return cil(q.xzy,.17,.06,.03);}
float mapa(vec3 p){float d=rb(p-vec3(-.28,.10,0.),vec3(.70,.44,.42),.07);float c=rb(p-vec3(.62,-.10,0.),vec3(.40,.24,.38),.10);c=smi(c,max(rb(p-vec3(.46,.14,0.),vec3(.30,.26,.36),.08),dot(p-vec3(.70,.14,0.),normalize(vec3(1.,.75,0.)))),.05);d=min(d,c);d=max(d,-max(length(vec2(abs(p.x-.02)-.58,p.y+.33))-.215,.25-abs(p.z)));d=min(d,roda(p));d=min(d,rb(p-vec3(.30,.60,0.),vec3(.10,.05,.30),.03));return min(d,rb(p-vec3(1.01,-.26,0.),vec3(.04,.05,.38),.03));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=0.;if(roda(p)<.012){float r=length(vec2(abs(p.x-.02)-.58,p.y+.33));mt=step(r,.10);return mix(vec3(.012),vec3(.45),mt);}if(p.y>.55&&abs(p.x-.30)<.14){float s=step(0.,sin(t*7.))*2.-1.;bool on=p.z*s>0.;lz=on?2.4:.1;return p.z>0.?vec3(1.,.03,.02):vec3(.05,.20,1.);}
if(p.x>.97&&p.y<-.18){mt=1.;return vec3(.4);}vec3 c=vec3(.74,.77,.78);c=mix(c,vec3(.82,.025,.020),step(abs(p.y+.06),.055)*step(abs(nn.y),.7));if(nn.x>.45){float f=length(vec2(abs(p.z)-.26,p.y+.10));if(f<.085){lz=1.9;return vec3(1.,.93,.75);}}
if(abs(nn.z)>.6){vec2 u=vec2(p.x+.36,p.y-.24);float cz=min(rb2(u,vec2(.155,.048),.0),rb2(u,vec2(.048,.155),.0));c=mix(c,vec3(.85,.02,.02),smoothstep(.008,.0,cz));float jn=rb2(p.xy-vec2(.52,.20),vec2(.15,.10),.04);if(jn<0.){mt=.6;lz=.15;return vec3(.10,.22,.28);}c*=1.-.7*smoothstep(.012,.0,min(abs(p.x-.31),abs(p.x-.76)))*step(-.3,p.y);}
if(nn.x>.35&&p.y>.06&&p.x>.4&&abs(p.z)<.30){mt=.7;lz=.12;return vec3(.08,.20,.26);}return c;}
vec3 chao(vec2 g){float s=step(0.,sin(t*7.));vec3 c=vec3(.020,.026,.034);float m=n(vec3(g.x*3.,g.y*14.,t*.8));c+=mix(vec3(.05,.15,1.),vec3(1.,.04,.03),s)*smoothstep(.45,.8,m)*.35*exp(-dot(g,g)*.5);vec2 k=g*6.;vec3 r=h3(vec3(floor(k),floor(t*3.)));float d=length(fract(k)-.5);return c+vec3(.5,.7,.8)*lin(d-fract(t*3.)*.4,.05)*step(.75,r.x)*(1.-fract(t*3.))*.5;}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.030,.060,.080),vec3(.008,.012,.024),smoothstep(-.2,.7,q.y));vec2 a=predios(q+vec2(.2,.12),3.4,5.,.80);c=mix(c,vec3(.014,.022,.030),a.x)+vec3(.55,.85,.95)*a.y*.42;return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){float ch=0.;for(int i=0;i<2;i++){float fi=float(i);vec2 g=vec2((q.x+q.y*.12)*(17.+fi*9.),q.y*2.2+t*(4.5+fi)+7.*h(vec3(floor((q.x+q.y*.12)*(17.+fi*9.)),fi,1.)));ch+=lin(fract(g.x)-.5,.10)*smoothstep(.72,1.,fract(g.y))*.32;}float s=sin(t*7.);vec3 v=vec3(.30,.62,.2*sign(s))-ro;float d=length(v-rd*max(dot(v,rd),0.));return vec3(.6,.8,.9)*ch+(s>0.?vec3(1.,.06,.04):vec3(.06,.20,1.))*(exp(-d*4.5)*.75)*(1.+boost);}` }),

// Raquel: o robô de carga na oficina
robo: dio({ K: .56, ctr: "-Y*.16+Z*.08", ps: ".30+.35*sin(t*.5)", vidro: [1, .60, .14], luz: [1, .84, .58], nevoa: [.18, .09, .03], chao: { y: -.72 }, sombra: [.4, .4], glsl: /* glsl */`
float cabe(vec3 p){vec3 q=p-vec3(0.,.52+.015*sin(t*2.),.03);q.xz*=gir(.35*sin(t*.9));return rb(q,vec3(.23,.155,.19),.07);}
float braco(vec3 p){p.x=abs(p.x);float a=.10*sin(t*1.4);float d=length(p-vec3(.47,.20,0.))-.115;d=min(d,cap(p,vec3(.47,.20,0.),vec3(.56,-.12+a,.10),.065));d=min(d,cap(p,vec3(.56,-.12+a,.10),vec3(.48,-.16+a,.42),.055));d=min(d,rb(vec3(abs(p.x-.48)-.07,p.y+.16-a,p.z-.52),vec3(.022,.05,.10),.015));return d;}
float mapa(vec3 p){float d=rb(p-vec3(0.,.05,0.),vec3(.36,.29,.25),.09);d=min(d,cabe(p));d=min(d,cil(p-vec3(0.,.36,0.),.09,.07,.01));d=min(d,braco(p));vec3 q=vec3(abs(p.x)-.27,p.y+.50,p.z);d=min(d,rb(q,vec3(.12,.21,.36),.17));d=min(d,rb(p-vec3(0.,-.30,0.),vec3(.18,.12,.16),.03));return min(d,cap(p,vec3(.12,.64,0.),vec3(.15,.86,0.),.013));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=.3;if(p.y>.80){lz=1.8;return vec3(1.,.10,.03);}if(cabe(p)<.012){vec3 q=p-vec3(0.,.52+.015*sin(t*2.),.03);q.xz*=gir(.35*sin(t*.9));if(q.z>.12){float vi=rb2(q.xy-vec2(0.,.01),vec2(.165,.075),.06);if(vi<0.){float pis=step(.06,fract(t*.23));float ol=rb2(vec2(abs(q.x)-.075,q.y-.01),vec2(.032,.045*pis+.004),.02);if(ol<0.){lz=2.;return vec3(.25,.95,1.);}return vec3(.010,.018,.022);}}return vec3(.80,.42,.045)*(.75+.4*n(p*8.));}
if(p.y<-.28&&abs(p.x)>.14){float tr=step(.5,fract(atan(p.y+.50,p.z)*4.+t*1.2));return mix(vec3(.018),vec3(.06,.055,.05),tr);}if(braco(p)<.012){mt=.9;return vec3(.24,.23,.22);}
vec3 c=vec3(.80,.42,.045)*(.70+.5*n(p*6.));if(nn.z>.5){float fx=rb2(p.xy-vec2(0.,-.13),vec2(.27,.050),.01);c=mix(c,mix(vec3(.02),vec3(.95,.62,.05),step(.5,fract((p.x+p.y)*7.))),step(fx,0.));float pn=rb2(p.xy-vec2(0.,.10),vec2(.17,.10),.02);if(pn<0.){c=vec3(.03,.035,.04);float ld=length(vec2(fract(p.x*10.)-.5,(p.y-.13)*10.));if(ld<.25&&abs(p.x)<.15){lz=1.3*step(.4,sin(t*3.+floor(p.x*10.)*2.)+.6);c=vec3(.2,1.,.45);}}}return c;}
vec3 chao(vec2 g){vec3 c=vec3(.040,.034,.030)*(.6+.8*n(vec3(g*5.,2.)));return mix(c,vec3(.55,.34,.03),lin(abs(g.x)-1.0,.05)*.6);}
vec3 fundo(vec2 q){vec3 c=vec3(.034,.024,.016);vec2 g=fract(q*11.)-.5;c*=1.-.55*smoothstep(.16,.10,length(g));
float a=min(abs(q.x+.42+.05*sin(q.y*6.)),abs(q.x-.38+.07*sin(q.y*5.+1.)));c=mix(c,vec3(.35,.035,.015),smoothstep(.020,.010,abs(q.x+.47+.05*sin(q.y*6.))));c=mix(c,vec3(.02,.20,.28),smoothstep(.020,.010,abs(q.x-.50+.06*sin(q.y*5.+1.))));
vec2 u=q-vec2(-.24,.36);float ch=min(cap2(u,vec2(-.02,-.14),vec2(.02,.08))-.018,abs(length(u-vec2(.025,.12))-.04)-.016);u=q-vec2(.26,.36);ch=min(ch,min(cap2(u,vec2(0.,-.14),vec2(0.,.06))-.016,rb2(u-vec2(0.,.10),vec2(.085,.035),.01)));c=mix(c,vec3(.15,.13,.11),smoothstep(.008,.0,ch));return c*(.5+1.4*exp(-dot(q-vec2(-.1,.4),q-vec2(-.1,.4))*2.));}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){float k=fract(t*.37);vec2 s=vec2(.42,-.10);vec3 a=vec3(0.);for(int i=0;i<9;i++){vec3 r=h3(vec3(float(i),floor(t*.37),3.));float e=k*2.7;if(e>.7)break;vec2 v=(r.xy-vec2(.5,.2))*1.1;vec2 p=s+v*e+vec2(0.,-.9*e*e);a+=vec3(1.,.65,.2)*smoothstep(.018,.0,length(q-p))*(1.-e/.7)*2.;}return a+vec3(.6,.75,1.)*exp(-length(q-s)*9.)*smoothstep(.12,.0,k)*1.2;}` }),

// Zé: a lata de spray no telhado
spray: dio({ K: .58, ctr: "-Y*.10+Z*.08", ps: ".5*sin(t*.45)", vidro: [.95, .16, .14], luz: [.92, .92, 1], nevoa: [.14, .04, .09], po: [1, .4, .4], chao: { y: -.74 }, sombra: [.2, .2], glsl: /* glsl */`
vec3 inc(vec3 p){p.xy*=gir(-.16+.04*sin(t*2.2));return p;}
float mapa(vec3 p){p=inc(p);float d=cil(p-vec3(0.,-.18,0.),.265,.50,.03);d=min(d,cil(p-vec3(0.,.33,0.),.275,.018,.012));d=smi(d,cil(p-vec3(0.,.38,0.),.19,.07,.05),.06);d=min(d,cil(p-vec3(0.,.52,0.),.075,.07,.02));d=min(d,cil(p-vec3(0.,.63,0.),.10,.055,.03));return min(d,cil(p-vec3(0.,-.68,0.),.275,.018,.012));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){p=inc(p);lz=0.;mt=.9;if(p.y>.56){mt=0.;if(p.z>.07&&length(p.xy-vec2(0.,.63))<.022)return vec3(.01);return vec3(.85,.030,.025);}if(p.y>.31||p.y<-.655)return vec3(.42);mt=.45;float a=atan(p.x,p.z);vec3 c=vec3(.045,.042,.050);
float on=.10*sin(a*3.+1.)+.05*sin(a*7.);c=mix(c,vec3(.85,.035,.030),smoothstep(.01,-.01,p.y+.34-on));vec2 u=vec2(a*.30,p.y+.05);float s=min(cap2(u,vec2(.13,.17),vec2(-.13,.17)),min(cap2(u,vec2(.13,.17),vec2(-.13,-.10)),cap2(u,vec2(-.13,-.10),vec2(.15,-.10))));c=mix(c,vec3(.95,.90,.80),smoothstep(.040,.030,s));float pg=min(cap2(u,vec2(.10,-.10),vec2(.10,-.22)),cap2(u,vec2(-.05,-.10),vec2(-.05,-.17)));return mix(c,vec3(.95,.90,.80),smoothstep(.018,.010,pg));}
vec3 chao(vec2 g){vec2 k=g*vec2(2.4,3.2);k.x+=.5*mod(floor(k.y),2.);vec2 u=abs(fract(k)-.5);return vec3(.075,.034,.028)*(.6+.6*h(vec3(floor(k),1.)))*smoothstep(.49,.45,max(u.x,u.y));}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.11,.035,.075),vec3(.012,.012,.035),smoothstep(-.25,.65,q.y));vec2 l=q-vec2(.34,.40);c+=vec3(.95,.88,.72)*smoothstep(.135,.125,length(l))*(.75+.3*n(vec3(l*14.,1.)))+vec3(.40,.26,.30)*exp(-length(l)*5.)*.5;vec2 a=predios(q+vec2(.13,.18),4.4,7.,.72),b=predios(q+vec2(.5,.30),2.8,2.,.62);c=mix(c,vec3(.040,.018,.040),a.x)+vec3(1.,.65,.30)*a.y*.35;c=mix(c,vec3(.014,.008,.018),b.x)+vec3(1.,.70,.32)*b.y*.55;return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){float k=.5+.5*sin(t*.8);vec2 u=q-vec2(-.12,.27);u*=gir(-.1);float x=-u.x;float m=smoothstep(0.,.08,x)*smoothstep(.75,.1,x)*smoothstep(.05+x*.42,.0,abs(u.y-.04))*n(vec3(u*13.+vec2(t*4.,0.),t));return vec3(1.,.05,.045)*m*.75*smoothstep(.4,.8,k+boost);}` }),

// Dona Bárbara: o sobrado torto da pensão
sobrado: dio({ K: .56, ctr: "-Y*.20+Z*.06", ps: "-.55+.22*sin(t*.4)", vidro: [.62, .78, .24], luz: [.90, .95, .74], nevoa: [.07, .09, .03], po: [.9, 1, .5], chao: { y: -.62 }, sombra: [.5, .45], glsl: /* glsl */`
vec3 torto(vec3 p){float k=p.y+.62;p.x-=.13*sin(k*1.7+.25*sin(t*.7))*k*.7;p.xz*=gir(.20*k);return p;}
float telha(vec3 p){vec3 q=p-vec3(.0,.62,0.);float d=max(dot(vec2(abs(q.z),q.y),normalize(vec2(.62,.62)))-.30,abs(q.x)-.50);return max(d,-q.y-.02);}
float mapa(vec3 p){p=torto(p);float d=rb(p-vec3(0.,-.32,0.),vec3(.40,.31,.34),.02);d=min(d,rb(p-vec3(.03,.28,.02),vec3(.45,.33,.40),.02));d=min(d,telha(p)*.8);d=min(d,rb(p-vec3(.26,.92,-.10),vec3(.075,.20,.075),.01));d=min(d,rb(p-vec3(-.12,-.60,.42),vec3(.17,.035,.11),.01));return min(d,rb(p-vec3(.03,-.03,.02),vec3(.47,.025,.42),.01))*.82;}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){p=torto(p);lz=0.;mt=0.;if(p.y>.62&&telha(p)<.03){float k=p.z*sign(p.z);return vec3(.115,.040,.028)*(.55+.6*step(.12,fract(k*9.)))*(.7+.6*h(vec3(floor(p.x*9.),floor(k*9.),1.)));}if(p.y>.66)return vec3(.13,.07,.05);
bool cima=p.y>-.03;vec3 c=cima?vec3(.20,.17,.085):vec3(.090,.110,.070);c*=.65+.5*n(vec3(p.x*3.,p.y*22.,p.z*3.));c*=1.-.45*smoothstep(.03,.0,abs(fract(p.y*8.)-.5));float u=abs(nn.z)>.6?p.x-.03:p.z;if(abs(nn.y)<.5){float jx=abs(abs(u)-.20);float jy=cima?p.y-.29:p.y+.24;if(!cima&&nn.z>.5){float pt=rb2(vec2(p.x+.12,p.y+.38),vec2(.115,.20),.09);if(pt<.018){if(pt<0.){lz=.10;return vec3(.30,.045,.030)*(.7+.4*step(.1,fract(p.x*14.)));}return vec3(.03,.03,.015);}jx=abs(p.x-.20);}
float w=rb2(vec2(jx,jy),vec2(.085,.125),.02);if(w<.018){if(w<0.){float vl=.75+.25*sin(t*5.+floor(u*3.)*3.)*sin(t*3.1);float cz=min(abs(jx),abs(jy));lz=(cz<.012?.0:1.05)*vl;return cz<.012?vec3(.03):vec3(.95,.74,.16);}return vec3(.035,.032,.018);}}return c;}
vec3 chao(vec2 g){vec2 k=g*5.;k.x+=.5*mod(floor(k.y),2.);vec2 u=abs(fract(k)-.5);return vec3(.040,.044,.034)*(.5+.8*h(vec3(floor(k),2.)))*smoothstep(.5,.38,length(u));}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.085,.090,.050),vec3(.012,.018,.020),smoothstep(-.2,.7,q.y));vec2 l=q-vec2(-.34,.38);c+=vec3(.86,.90,.60)*smoothstep(.16,.15,length(l))*(.7+.35*n(vec3(l*11.,2.)))+vec3(.24,.27,.12)*exp(-length(l)*3.6)*.6;for(int k=0;k<2;k++){float fk=float(k);float x=q.x*(2.6-fk*.7)+fk*.4,i=floor(x),u=fract(x)-.5;float a=-.10+.20*h(vec3(i,fk,5.))-fk*.14;float d=max(q.y-a-max(.18-abs(u)*.55,0.),-1.);vec2 w=vec2(abs(u)-.18,q.y-a+.12);c=mix(c,vec3(.022,.026,.018)*(1.-.45*fk),smoothstep(.006,-.004,d));c+=vec3(.95,.70,.20)*step(rb2(w,vec2(.06,.035),.0),0.)*step(.5,h(vec3(i,fk,sign(u))))*.45;}return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec2 u=q-vec2(.10,.42);u.x-=.10*sin(u.y*5.-t*.8)*u.y*2.;float m=smoothstep(.02,.14,u.y)*smoothstep(.40,.1,u.y)*smoothstep(.05+u.y*.35,.0,abs(u.x))*n(vec3(u*8.-vec2(0.,t*1.1),t*.3));return vec3(.40,.44,.30)*m*.55;}` }),

// Mano: o guindaste e os contêineres do porto
porto: dio({ K: .56, ctr: "-Y*.20+Z*.06", ps: ".42+.22*sin(t*.4)", vidro: [.16, .68, .82], luz: [1, .86, .62], nevoa: [.04, .09, .11], po: [.6, .95, 1], chao: { y: -.66 }, sombra: [.8, .4], glsl: /* glsl */`
float cx(){return -.10+.28*sin(t*.55);}
vec3 cg(vec3 p){vec3 q=p-vec3(cx(),.78,0.);q.xy*=gir(.12*sin(t*1.1));return q-vec3(0.,-.64,0.);}
float cont(vec3 p,vec3 b){float d=rb(p,b,.012);return d+.006*sin(p.x*60.)*step(abs(p.x),b.x-.02);}
float pilha(vec3 p){float d=cont(p-vec3(-.52,-.52,.10),vec3(.34,.135,.15));d=min(d,cont(p-vec3(.24,-.52,.12),vec3(.34,.135,.15)));return min(d,cont(p-vec3(-.46,-.24,.10),vec3(.34,.135,.15)));}
float gui(vec3 p){vec3 q=vec3(p.x,p.y,abs(p.z)-.36);float d=rb(vec3(abs(q.x-.62)-.16,q.y-.05,q.z),vec3(.026,.72,.026),.005);d=min(d,rb(q-vec3(.62,.22,0.),vec3(.18,.024,.022),.005));d=min(d,rb(vec3(p.x+.05,p.y-.79,abs(p.z)-.12),vec3(1.0,.038,.020),.005));d=min(d,rb(p-vec3(.62,.70,0.),vec3(.20,.03,.38),.005));d=min(d,cap(p,vec3(.62,1.12,0.),vec3(-.85,.80,0.),.013));d=min(d,cap(p,vec3(.62,.78,0.),vec3(.62,1.12,0.),.022));return min(d,rb(p-vec3(cx(),.74,0.),vec3(.09,.06,.10),.01));}
float mapa(vec3 p){float d=min(pilha(p),gui(p));vec3 q=cg(p);d=min(d,cont(q,vec3(.26,.105,.12)));return min(d,cap(vec3(q.x,q.y,q.z),vec3(0.,.10,0.),vec3(0.,.62,0.),.010));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=.15;vec3 q=cg(p);if(cont(q,vec3(.26,.105,.12))<.02)return vec3(.95,.50,.03)*(.75+.35*n(p*12.));if(gui(p)<.012){mt=.4;if(p.y>1.10){lz=2.*step(.5,fract(t*.8));return vec3(1.,.05,.03);}return vec3(.78,.055,.028);}
vec3 c=p.y>-.385?vec3(.02,.34,.42):(p.x>-.15?vec3(.62,.60,.54):vec3(.60,.060,.030));c*=.62+.38*step(.35,fract(p.x*9.5));return c*(.65+.6*n(p*vec3(7.,3.,7.)));}
vec3 chao(vec2 g){vec3 c=vec3(.045,.046,.046)*(.6+.8*n(vec3(g*4.,2.)));c=mix(c,vec3(.62,.44,.05),lin(g.y-.62,.05)*.7);return c;}
vec3 fundo(vec2 q){float hz=-.06;vec3 c=mix(vec3(.13,.085,.055),vec3(.010,.022,.045),smoothstep(hz,.62,q.y));c+=vec3(.55,.30,.12)*exp(-abs(q.y-hz)*9.)*.35;vec2 a=predios(q+vec2(.3,-hz),6.,4.,.17);c=mix(c,vec3(.016,.022,.032),a.x*step(hz,q.y))+vec3(1.,.70,.35)*a.y*.8*step(hz,q.y);
if(q.y<hz){float w=(hz-q.y);float m=n(vec3(q.x*5./(.25+w),1.5/(w+.06)+t*.5,t*.4));c=mix(vec3(.010,.050,.070),vec3(.004,.018,.030),w*2.)+vec3(1.,.62,.28)*smoothstep(.62,.85,m)*exp(-w*4.)*.7;}return c;}` }),

// Dona Wa: o rádio antigo na bancada
radio: dio({ K: .58, ctr: "-Y*.16+Z*.08", ps: "-.25+.30*sin(t*.45)", vidro: [1, .62, .30], luz: [1, .86, .64], nevoa: [.15, .09, .05], chao: { y: -.44 }, sombra: [.75, .3], glsl: /* glsl */`
float caixa(vec3 p){return rb(p,vec3(.70,.40,.25),.10);}
float botoes(vec3 p){p-=vec3(0.,-.25,.26);p.x=abs(p.x-.31)-.17;return cil(p.xzy,.065,.045,.015);}
float mapa(vec3 p){float d=caixa(p);d=min(d,botoes(p));d=min(d,cap(p,vec3(.50,.38,-.12),vec3(.80,1.02,-.16),.013));d=min(d,length(p-vec3(.80,1.02,-.16))-.030);d=min(d,rb(vec3(abs(p.x)-.52,p.y+.42,p.z),vec3(.06,.03,.16),.01));return d;}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=0.;if(botoes(p)<.012){mt=.9;return vec3(.62,.46,.20);}if(p.y>.42){mt=1.;return vec3(.5);}
float v=n(vec3(p.x*3.,p.y*26.+2.*n(p*3.),p.z*3.));vec3 c=mix(vec3(.26,.085,.028),vec3(.10,.030,.012),v);mt=.2;if(nn.z>.6){float mo=rb2(p.xy,vec2(.62,.32),.06);c=mix(vec3(.62,.50,.32),c,smoothstep(.0,.012,mo));if(mo<0.){vec2 u=p.xy-vec2(-.30,0.);float g=length(u);if(g<.255){c=mix(vec3(.33,.24,.13),vec3(.045,.028,.016),smoothstep(.16,.24,length(fract(vec2(u.x*17.,u.y*17.))-.5)*-1.+.55));c*=1.-.35*boost*sin(g*50.-t*20.);}else if(g<.275){mt=1.;c=vec3(.60,.44,.18);}
float ds=rb2(p.xy-vec2(.31,.12),vec2(.245,.135),.03);if(ds<0.){lz=.85;c=vec3(1.,.58,.15)*(.75+.25*sin(t*1.3));vec2 w=p.xy-vec2(.31,.12);float tk=step(abs(fract(w.x*24.)-.5),.14)*step(abs(w.y-.055),.020+.018*step(.5,fract(w.x*4.8)));c*=1.-.85*tk;float ag=w.x-.17*sin(t*.5);c=mix(c,vec3(1.,.04,.02),smoothstep(.010,.005,abs(ag)));c*=1.-.7*lin(w.y+.05,.006);}}}return c;}
vec3 chao(vec2 g){return vec3(.105,.058,.030)*(.55+.8*n(vec3(g*vec2(2.,15.),3.)));}
vec3 fundo(vec2 q){vec3 c=vec3(.030,.022,.018);vec2 g=vec2(q.x*4.2,(q.y+.05)*3.4);vec2 i=floor(g),u=fract(g)-.5;vec3 r=h3(vec3(i,6.));float d=r.z<.35?length(u+vec2(0.,.08))-.27:r.z<.7?rb2(u+vec2(0.,.10),vec2(.33,.26),.05):rb2(u+vec2(0.,.05),vec2(.17,.33),.09);vec3 k=mix(vec3(.10,.050,.028),vec3(.045,.065,.065),r.x);c=mix(c,k,smoothstep(.02,.0,d));if(r.z<.35){c=mix(c,vec3(.26,.22,.15),smoothstep(.02,.0,length(u+vec2(0.,.08))-.20));c=mix(c,vec3(.02),smoothstep(.03,.02,min(cap2(u+vec2(0.,.08),vec2(0.),.15*vec2(sin(r.x*6.),cos(r.x*6.))),cap2(u+vec2(0.,.08),vec2(0.),.10*vec2(sin(r.y*6.),cos(r.y*6.))))));}c=mix(c,vec3(.075,.042,.022),step(.44,abs(u.y))*step(u.y,0.));return c*(.5+1.2*exp(-dot(q,q)*1.6));}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 a=vec3(0.);for(int i=0;i<5;i++){float fi=float(i);vec2 p=vec2(-.44+fi*.22,.52+.02*sin(t+fi));vec3 k=i==0?vec3(1.,.10,.06):i==1?vec3(1.,.80,.12):i==2?vec3(.12,.95,.35):i==3?vec3(.15,.45,1.):vec3(.95,.92,.85);float d=length(q-p);a+=k*(smoothstep(.034,.020,d)*1.1+exp(-d*11.)*.28)*(.8+.2*sin(t*2.+fi*1.7));}return a;}` }),

/* =============================================================== Mythos == */
// Atalanta: a maçã dourada no vento da floresta
maca: dio({ K: .56, ctr: "-Y*.04+Z*.08", ps: "t*.5", pt: .25, vidro: [.55, .85, .22], luz: [1, .92, .60], nevoa: [.05, .12, .03], po: [1, .85, .3], glsl: /* glsl */`
float mapa(vec3 p){float r=length(p.xz);float d=length(vec2(max(r-.13,0.),p.y*.90))-.42+.05*smoothstep(0.,-.5,p.y);d=smi(d,length(p)-.44,.12);d=max(d,-(length(vec3(p.x,p.y-.55,p.z))-.17));vec3 q=p-vec3(.17,.60,.0);q.xy*=gir(-.5);d=min(d,max(length(q-vec3(0.,0.,.14))-.21,length(q+vec3(0.,0.,.14))-.21));return min(d,cap(p,vec3(0.,.34,0.),vec3(.05,.66,.02),.024))*.85;}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){mt=0.;lz=0.;if(p.y>.42&&p.x>.07)return vec3(.10,.42,.06);if(p.y>.40)return vec3(.16,.075,.02);mt=.8;lz=.14;float a=atan(p.x,p.z);vec3 c=mix(vec3(.95,.36,.015),vec3(1.,.66,.10),smoothstep(-.4,.4,p.y));c*=.82+.3*n(vec3(a*7.,p.y*2.,1.));return c;}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.020,.060,.022),vec3(.006,.020,.014),smoothstep(-.4,.6,q.y))+vec3(.45,.60,.18)*exp(-dot(q-vec2(.1,.15),q-vec2(.1,.15))*3.5)*.32;for(int k=0;k<3;k++){float fk=float(k);float x=q.x*(5.5-fk*1.5)+t*(.06+fk*.05)+fk*3.,i=floor(x);float w=.10+.12*h(vec3(i,fk,1.));float u=fract(x)-.5+.05*sin(q.y*5.+i*3.)+.03*sin(q.y*13.);float ga=cap2(vec2(u,q.y-.2*h(vec3(i,2.,fk))),vec2(0.),vec2(.35*sign(sin(i*5.)),.32));c=mix(c,vec3(.014,.030,.014)*(1.3-fk*.45),max(smoothstep(w,w-.05,abs(u)),smoothstep(.05,.02,ga)));}return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 a=vec3(0.);for(int i=0;i<4;i++){float fi=float(i);float y=-.40+fi*.26+.10*sin(q.x*3.5+t*1.4+fi*2.);float k=fract(q.x*.35-t*(.55+.08*fi)+fi*.37);a+=vec3(.75,1.,.55)*smoothstep(.016,.0,abs(q.y-y))*smoothstep(.0,.65,k)*smoothstep(1.,.92,k)*.6;}
vec2 g=(q+vec2(-t*.35,.08*sin(q.x*5.+t*2.)))*vec2(5.,6.);vec3 r=h3(vec3(floor(g),7.));vec2 u=(fract(g)-.5-(r.xy-.5)*.4)*gir(t*2.*(r.x-.5)+r.y*6.);a+=step(.80,r.z)*vec3(.40,.75,.12)*smoothstep(.02,.0,length(vec2(u.x,abs(u.y)+.10))-.17)*.8;return a+vec3(1.,.70,.18)*exp(-dot(q,q)*6.)*(.10+boost*.35);}` }),

// Ogum: o facão em brasa na forja
facao: dio({ K: .60, ctr: "Y*.02+Z*.08", ps: "-.25+.45*sin(t*.5)", pt: .20, vidro: [.22, .46, 1], luz: [1, .72, .42], nevoa: [.22, .06, .01], po: [1, .5, .12], glsl: /* glsl */`
vec3 inc(vec3 p){p.xy*=gir(.62);return p;}
float lam(vec3 p){float x=p.x+.06*sin((p.y+.2)*2.);float w=.095+.075*smoothstep(-.3,.55,p.y);w*=smoothstep(.96,.70,p.y+.5*max(x,0.));return max(rb(vec3(x,p.y-.26,p.z),vec3(max(w,.01),.62,.030),.01),abs(p.z)-.030*smoothstep(-w-.01,w*.2,-x)-.004);}
float mapa(vec3 p){p=inc(p);float d=lam(p)*.8;d=min(d,cap(p,vec3(0.,-.42,0.),vec3(.03,-.80,0.),.062));d=min(d,rb(p-vec3(0.,-.38,0.),vec3(.15,.030,.060),.02));return min(d,length(p-vec3(.035,-.86,0.))-.080);}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){p=inc(p);lz=0.;mt=.5;if(p.y<-.34){if(p.y>-.42||p.y<-.79){mt=1.;return vec3(.30,.34,.42);}return vec3(.028,.060,.20)*(.6+.8*step(.4,fract(p.y*17.+p.x*3.)));}
float fi=smoothstep(-.02,.13,p.x+.06*sin((p.y+.2)*2.));float q=smoothstep(.35,.95,fi*.75+.45*n(vec3(p.xy*7.,t*.7)));lz=q*2.;vec3 c=mix(vec3(.085,.090,.105)*(.6+.7*n(p*vec3(22.,6.,9.))),mix(vec3(1.,.10,.01),vec3(1.,.62,.16),q),q);return c;}
vec3 fundo(vec2 q){vec3 c=vec3(.012,.012,.018);vec2 g=q*3.6;vec2 i=floor(g),u=fract(g);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec3 r=h3(vec3(i+o,3.));vec2 k=o+r.xy*.8+.1-u;float d=dot(k,k);if(d<a){b=a;a=d;}else if(d<b)b=d;}float e=sqrt(b)-sqrt(a);float br=smoothstep(.65,-.75,q.y);vec3 cv=vec3(.035,.030,.034)*(.4+e*1.4);cv+=mix(vec3(1.,.08,.005),vec3(1.,.45,.08),smoothstep(.12,.0,e))*exp(-e*13.)*(.25+1.1*br)*(.65+.35*sin(t*1.6+a*9.+i.x));return cv+vec3(.03,.07,.30)*smoothstep(.1,.8,q.y)*.35;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 a=vec3(0.);for(int k=0;k<2;k++){float fk=float(k);vec2 g=(q+vec2(.08*sin(q.y*5.+t*1.3+fk),-t*(.28+.16*fk)))*(6.+fk*3.);vec3 r=h3(vec3(floor(g),4.+fk));if(r.x<.17)a+=vec3(1.,.42,.07)*smoothstep(.10,0.,length((fract(g)-.5-(r.yz-.5)*.6)*vec2(1.,.6)))*(.7+.5*sin(t*7.+r.y*30.))*1.2;}return a*(1.+boost);}` }),

// Anansi: a aranha na teia de ouro
teia: dio({ K: .52, ctr: "Y*(.02+.05*sin(t*.8))+Z*.14", ps: ".35*sin(t*.6)", pt: .15, raio: 1.35, passos: 46, vidro: [1, .66, .14], luz: [1, .80, .42], nevoa: [.16, .07, .12], po: [1, .8, .3], glsl: /* glsl */`
float pernas(vec3 p){float s=sign(p.x);p.x=abs(p.x);float d=9.;for(int i=0;i<4;i++){float fi=float(i);float m=.05*sin(t*2.4+fi*1.7+s*.9);float a=(1.5-fi)*.52;vec3 j=vec3(.50,.10+a*.62+m,.22),k=vec3(.78+.10*abs(1.5-fi)*-.6,-.12+a*1.18+m*1.6,-.05);d=min(d,cap(p,vec3(.10,.10+a*.10,.0),j,.026));d=min(d,cap(p,j,k,.018));}return d;}
float mapa(vec3 p){float d=eli(p-vec3(0.,-.20,.0),vec3(.27,.34,.25));d=smi(d,eli(p-vec3(0.,.18,.04),vec3(.17,.17,.15)),.06);d=min(d,pernas(p));return min(d,cap(vec3(abs(p.x),p.yz),vec3(.05,.30,.08),vec3(.035,.42,.10),.022));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=.45;if(pernas(p)<.01){float r=length(p.xy);float an=step(.72,fract(r*5.5));lz=an*.5;return mix(vec3(.022,.014,.020),vec3(1.,.62,.10),an);}if(p.y>.02&&p.z>.10){vec2 u=vec2(abs(p.x),p.y);float o=min(length(u-vec2(.045,.25))-.026,min(length(u-vec2(.10,.23))-.018,min(length(u-vec2(.035,.30))-.014,length(u-vec2(.09,.28))-.012)));if(o<0.){lz=2.;return vec3(1.,.72,.20);}}
vec3 c=vec3(.030,.018,.028)*(.6+.8*n(p*18.));vec2 u=vec2(abs(p.x),p.y+.20);float am=min(abs(u.x+abs(u.y)*.9-.17),abs(u.x-abs(u.y)*.85-.035)+step(.18,abs(u.y)));am=min(am,abs(length(u*vec2(1.,.8))-.235));float k=smoothstep(.020,.008,am)*step(0.,p.z)*step(p.y,.06);lz=k*.9;return mix(c,vec3(1.,.60,.09),k);}
vec3 fundo(vec2 q){vec2 u=q-vec2(.04,.05);u*=1.+.012*sin(t*1.7);float r=length(u),a=atan(u.y,u.x);float N=14.;float s=a/6.28318*N;float fs=fract(s)-.5;float ra=abs(fs)*6.28318/N*r;float cv=r*(1.+.10*cos(fs*6.28318));float an=abs(fract(cv*8.5)-.5)/8.5;float f=smoothstep(.0085,.002,ra)+smoothstep(.0085,.002,an)*step(.05,r);float pul=smoothstep(.10,.0,abs(r-fract(t*.35)*1.1))*(.4+boost);vec3 c=mix(vec3(.060,.018,.050),vec3(.010,.006,.016),smoothstep(.1,.85,r));return c+vec3(1.,.64,.16)*f*(.42+pul*1.4)+vec3(1.,.95,.75)*step(.86,h(vec3(floor(s*1.),floor(cv*8.5),2.)))*smoothstep(.016,.0,length(vec2(ra,an)))*1.6;}` }),

// Mímir: o poço, com um olho no fundo
poco: dio({ K: .5, passos: 2, ps: "0.", vidro: [.24, .55, .95], nevoa: [.02, .07, .12], po: [.6, .85, 1], glsl: /* glsl */`
float mapa(vec3 p){return 9.;}vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=0.;return vec3(0.);}
vec3 fundo(vec2 q){float on=0.;for(int i=0;i<2;i++){float k=fract(t*.24+float(i)*.5);on+=sin((length(q-vec2(.10*float(i),.05))-k*1.2)*46.)*exp(-abs(length(q-vec2(.10*float(i),.05))-k*1.2)*9.)*(1.-k);}
vec2 u=q+normalize(q+.001)*on*.018;u+=.020*vec2(sin(u.y*9.+t*1.4),cos(u.x*8.+t*1.1));float r=length(u),a=atan(u.y,u.x);float z=.30/max(r,.05);float an=z*2.6;float i=floor(an);float s=a/6.28318*14.+.5*mod(i,2.);vec2 f=vec2(fract(s),fract(an));float pd=smoothstep(.0,.10,f.x)*smoothstep(1.,.90,f.x)*smoothstep(.0,.14,f.y)*smoothstep(1.,.86,f.y);vec3 rr=h3(vec3(floor(s),i,3.));
float pr=smoothstep(.16,.62,r);vec3 c=vec3(.050,.085,.130)*(.35+.9*rr.x)*pd*pr*(1.4+.5*n(vec3(u*20.,1.)));c+=vec3(.02,.12,.24)*exp(-r*2.4);float ca=pow(1.-abs(2.*n(vec3(u*6.,t*.6))-1.),7.);c+=vec3(.10,.45,.75)*ca*.35*(1.-pr*.6);
// o olho no fundo
vec2 e=u-.03*vec2(sin(t*.5),cos(t*.37));float pis=smoothstep(.0,.08,abs(fract(t*.13)-.5)-.015);float ab=mix(.02,.150,max(pis,boost));float fo=ab*(1.-pow(abs(e.x)/.31,2.));float ol=abs(e.y)-max(fo,0.);if(abs(e.x)<.31&&ol<0.){float R=length(e);float ir=smoothstep(.140,.130,R);float fb=n(vec3(atan(e.y,e.x)*8.,R*20.,1.));vec3 k=mix(vec3(.55,.70,.78),mix(vec3(.05,.55,.95),vec3(.55,.92,1.),fb)*(.55+.9*fb),ir);k*=1.-smoothstep(.062,.050,R)*.97;k+=vec3(1.)*smoothstep(.022,.012,length(e-vec2(-.045,.045)));c=mix(c,k*1.15,smoothstep(.0,-.012,ol));}
c*=1.-.75*smoothstep(.022,.004,abs(ol))*step(abs(e.x),.32);c+=vec3(.25,.75,1.)*exp(-max(ol,0.)*12.)*exp(-abs(e.x)*3.)*.32*(1.+boost);
float ba=0.;for(int k=0;k<5;k++){float fk=float(k);float x=e.x+.02*sin(e.y*11.+fk+t);ba+=smoothstep(.010,.002,abs(x-(fk-2.)*.075*(1.+(-e.y-.2)*1.3)))*smoothstep(-.20,-.30,e.y)*smoothstep(-.75,-.35,e.y);}return c+vec3(.18,.50,.72)*ba*.5;}` }),

// Orfeu: a lira com cordas de luz
lira: dio({ K: .60, ctr: "Y*.01+Z*.08", ps: ".45*sin(t*.5)", pt: .18, vidro: [.52, .46, 1], luz: [.95, .86, .70], nevoa: [.05, .05, .16], po: [.7, .8, 1], glsl: /* glsl */`
float arm(vec3 p){p.x=abs(p.x);float y=clamp(p.y,-.42,.62);float k=(y+.42)/1.04;float x=.30+.17*sin(k*3.6-.3)+.10*k*k;float d=length(vec2(p.x-x,p.z))-.050+.012*k;d=max(d,abs(p.y-.10)-.54);vec3 q=p-vec3(.30+.17*sin(3.3)+.10+.055,.63,0.);return min(d*.72,max(tor(q,.055,.036),-1.));}
float mapa(vec3 p){float d=arm(p);d=min(d,smi(eli(p-vec3(0.,-.50,0.),vec3(.40,.21,.13)),rb(p-vec3(0.,-.68,0.),vec3(.20,.04,.10),.02),.05));return min(d,cil((p-vec3(0.,.48,0.)).yxz,.032,.47,.01));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=.10;mt=1.;vec3 c=vec3(.72,.45,.13);if(p.y<-.32&&p.z>.0&&abs(p.x)<.36){float r=length(p.xy-vec2(0.,-.48));c=mix(c,vec3(.05,.03,.06),smoothstep(.07,.06,r));lz+=.9*lin(r-.095,.012);}c*=.75+.4*n(p*vec3(9.,5.,9.));return c;}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.010,.014,.050),vec3(.028,.016,.060),smoothstep(-.6,.6,q.y));float y=q.y+.75;for(int i=0;i<5;i++){float fi=float(i);float w=.12+fi*.13;float yy=-.62+fi*.12;float d=max(abs(q.x-.05*sin(fi))-(.62-fi*.10),abs(q.y-yy)-.055);c=mix(c,vec3(.040,.042,.105)*(1.25-fi*.18),smoothstep(.006,-.004,d));c+=vec3(.30,.34,.85)*lin(q.y-yy-.055,.008)*step(abs(q.x-.05*sin(fi)),.62-fi*.10)*.35;}
return c+vec3(.35,.45,1.)*exp(-dot(q-vec2(0.,.12),q-vec2(0.,.12))*9.)*.35;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 a=vec3(0.);for(int i=0;i<5;i++){float fi=float(i)-2.;float to=pow(max(sin(t*1.5-fi*.9),0.),12.)+boost*.6;vec3 A=vec3(fi*.095,.47,0.),B=vec3(fi*.075,-.40,.12);vec3 u=B-A,w=ro-A;float bb=dot(u,rd),cc=dot(u,u),dd=dot(rd,w),ee=dot(u,w);float s=clamp((ee-bb*dd)/max(cc-bb*bb,.01),0.,1.);float tt=max(dot(A+u*s-ro,rd),0.);vec3 pp=ro+rd*tt;float vib=.030*to*sin(s*3.14159)*sin(t*70.+fi);float d=length(pp-(A+u*s)-vec3(vib,0.,0.));a+=mix(vec3(.55,.68,1.),vec3(1.,.90,.65),to)*(smoothstep(.016,.005,d)*(.75+to)+exp(-d*24.)*(.10+.55*to));}
for(int i=0;i<4;i++){float fi=float(i);float k=fract(t*.09+fi*.27);vec2 p=vec2(-.48+fi*.33+.06*sin(t*.8+fi*2.),-.65+k*1.2);float d=length((q-p)*vec2(1.,.55));a+=vec3(.35,.55,1.)*exp(-d*22.)*sin(k*3.14159)*.55;}return a;}` }),

// Morrígan: o corvo na névoa vermelha
corvo: dio({ K: .66, ctr: "Y*.13-X*.07+Z*.06", ps: "-.45+.30*sin(t*.7)+.12*step(.7,sin(t*1.3))", pt: .15, vidro: [1, .10, .14], luz: [.62, .64, .78], nevoa: [.40, .02, .03], po: [1, .2, .2], glsl: /* glsl */`
float bico(vec3 p){vec3 q=p-vec3(.30,.26,0.);float k=clamp(q.x/.52,0.,1.);q.y+=.17*k*k;float ab=.015+.030*step(.86,sin(t*1.1));float r=mix(.125,.008,k);float d=length(vec2(q.y*1.0,q.z*1.5))-r;d=max(d,max(-q.x-.05,q.x-.53));return max(d*.75,-max(abs(q.y+.035)-ab*(.3+k),.05-q.x));}
float mapa(vec3 p){float d=eli(p-vec3(.06,.30,0.),vec3(.31,.26,.235));d=smi(d,eli(p-vec3(-.14,-.18,0.),vec3(.34,.50,.30)),.22);d=smi(d,eli(p-vec3(-.22,-.60,0.),vec3(.52,.40,.42)),.18);float pe=n(vec3(p.x*7.,p.y*5.+abs(p.z)*5.,p.z*7.));d+=.030*smoothstep(.20,-.2,p.y)*(pe-.5);return min(d*.85,bico(p));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=.05;if(bico(p)<.012){mt=.12;return vec3(.12,.115,.13);}vec2 o=p.xy-vec2(.185,.335);float r=length(o);if(r<.050&&abs(p.z)>.08){lz=2.4;mt=0.;return r<.018?vec3(.02,0.,0.):vec3(1.,.05,.035);}if(r<.075&&abs(p.z)>.08)return vec3(.012);vec2 g=vec2(atan(p.z,p.x+.2)*5.5,p.y*7.+p.x*2.);g.x+=.5*mod(floor(g.y),2.);vec2 u=fract(g)-vec2(.5,.0);float fe=smoothstep(.50,.30,length(u*vec2(1.,.62)));vec3 c=mix(vec3(.007,.007,.010),vec3(.060,.062,.085),fe*smoothstep(.0,.8,u.y));lz=.0;c+=vec3(.55,.012,.02)*(1.-fe)*.30*smoothstep(.1,-.5,p.y);return c;}
float penas(vec2 q){float s=0.;for(int k=0;k<2;k++){float fk=float(k);vec2 g=(q+vec2(.10*sin(q.y*3.+t+fk*2.),t*(.13+.05*fk)))*(2.7+fk*1.3);vec2 i=floor(g);vec3 r=h3(vec3(i,9.+fk));if(r.z>.50){vec2 u=fract(g)-.5-(r.xy-.5)*.35;u*=gir(1.2*sin(t*1.2+r.x*9.)+r.y*6.);float w=.075*(1.-pow(abs(u.y)/.27,2.));float d=abs(u.x-.10*u.y*u.y*3.)-max(w,0.);s=max(s,smoothstep(.012,-.006,d)*step(abs(u.y),.27)*(1.-.6*smoothstep(.010,.004,abs(u.x))));}}return s;}
vec3 fundo(vec2 q){float m=fbm3(vec3(q*2.1+vec2(t*.10,-t*.05),t*.09));float m2=n(vec3(q*4.+m*2.-vec2(0.,t*.16),2.));vec3 c=mix(vec3(.018,.002,.006),vec3(.52,.018,.026),smoothstep(.32,.80,m*.75+m2*.3+.12*(-q.y)));float g=0.;for(int i=0;i<3;i++){float fi=float(i);float x=q.x*(1.6+fi*.5)+fi*1.3;float y=q.y+.55;float w=.035*(1.+y*-.4);g=max(g,smoothstep(w,w*.5,abs(fract(x+.05*sin(y*4.+fi))-.5))*smoothstep(.60+.25*sin(floor(x)*3.+fi),.0,y));}c+=vec3(.9,.08,.06)*exp(-dot(q-vec2(.25,.32),q-vec2(.25,.32))*7.)*.30;return mix(c,vec3(.010,.003,.006),penas(q));}
` }),

// Guanyin: o lótus branco com o halo de mil braços
lotus: dio({ K: .60, ctr: "-Y*.22+Z*.10", ps: "t*.18", pt: .55, raio: 1.2, passos: 46, vidro: [.55, 1, .78], luz: [1, .95, .84], nevoa: [.08, .13, .09], po: [1, .95, .7], chao: { y: -.26 }, sombra: [.45, .45], glsl: /* glsl */`
float petala(vec3 p,float N,float of,float inc,float R,vec3 e){float a=atan(p.z,p.x)+of;float s=6.28318/N;a=mod(a+s*.5,s)-s*.5;float r=length(p.xz);vec3 q=vec3(r*cos(a),p.y,r*sin(a));q-=vec3(.10,-.06,0.);q.xy*=gir(-inc);q.x-=R;q.y-=.55*q.x*q.x-.10*abs(q.z);return eli(q,e)*.62;}
float ab(){return .06*sin(t*.8)-boost*.22;}
float mapa(vec3 p){float d=petala(p,8.,0.,.18+ab(),.36,vec3(.36,.040,.17));d=min(d,petala(p,8.,.39,.62+ab(),.32,vec3(.33,.038,.15)));d=min(d,petala(p,6.,.2,1.05+ab()*.7,.27,vec3(.27,.034,.13)));return min(d,cil(p-vec3(0.,.06,0.),.095,.055,.03));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){mt=.1;float r=length(p.xz);if(r<.13&&p.y<.14&&p.y>.0){lz=1.3;return vec3(1.,.74,.18);}lz=.22;vec3 c=mix(vec3(1.,.93,.80),vec3(.95,.52,.58),smoothstep(.40,.78,length(p)));float a=atan(p.z,p.x);return c*(.86+.18*sin(a*60.)*.5);}
vec3 chao(vec2 g){float r=length(g);vec3 c=vec3(.012,.055,.045);float o=sin(r*20.-t*2.2)*exp(-r*1.5);c+=vec3(.45,.75,.55)*smoothstep(.45,.95,o)*.55;c+=vec3(.75,.90,.60)*exp(-r*r*2.)*.18;vec2 k=g*1.7+vec2(.3,.2);vec2 u=fract(k)-.5;float fl=smoothstep(.36,.34,length(u))*step(.10,length(u-vec2(.12,.0))*step(abs(u.y),u.x*.5+.0)+step(u.x*.5,abs(u.y)));return mix(c,vec3(.020,.13,.055),fl*step(.9,r));}
vec3 fundo(vec2 q){vec2 u=q-vec2(0.,.10);float r=length(u),a=atan(u.y,u.x);vec3 c=mix(vec3(.050,.105,.080),vec3(.008,.024,.026),smoothstep(.1,.8,r));for(int k=0;k<3;k++){float fk=float(k);float N=20.+fk*8.;float s=(a+t*(.05-.035*fk)+fk*.1)/6.28318*N;float i=floor(s);float w=(fract(s)-.5)*6.28318/N*r;float R0=.13+fk*.06,R1=.36+fk*.145+.018*sin(t*1.5+i*2.);w+=.010*sin(r*16.+i);
float br=smoothstep(.013,.007,abs(w))*step(R0,r)*step(r,R1);float mo=length(vec2(w,r-R1-.018))-.024;float de=9.;for(int d=0;d<4;d++){float fd=(float(d)-1.5);de=min(de,cap2(vec2(w,r-R1-.03),vec2(fd*.009,0.),vec2(fd*.020,.045-.006*abs(fd)))-.0045);}float bk=max(br,max(smoothstep(.004,-.002,mo),smoothstep(.004,-.001,de)));c=mix(c,mix(vec3(1.,.80,.42),vec3(.72,.82,.58),fk*.5)*(.85-fk*.22),bk*(.95-fk*.15));}
return c+vec3(1.,.90,.55)*exp(-r*r*14.)*.55+vec3(1.,.80,.35)*lin(r-.80,.012)*.35;}` }),

// Golem: o barro rachado com a palavra acesa na testa
golem: dio({ K: .74, ctr: "Y*.06+Z*.02", ps: ".20*sin(t*.45)", pt: .12, passos: 46, vidro: [1, .50, .16], luz: [1, .80, .56], nevoa: [.16, .07, .02], po: [1, .6, .2], glsl: /* glsl */`
float racha(vec3 p){float a=1.-abs(2.*n(p*3.1+1.7*vec3(n(p*2.3),n(p*2.3+5.),n(p*2.3+9.)))-1.);return smoothstep(.945,.995,a);}
float mapa(vec3 p){float d=rb(p-vec3(0.,.18,0.),vec3(.40,.47,.34),.17);d=smi(d,rb(p-vec3(0.,.17,.31),vec3(.37,.055,.08),.05),.07);d=smi(d,rb(p-vec3(0.,.02,.36),vec3(.075,.13,.07),.05),.05);d=smi(d,rb(p-vec3(0.,-.30,.24),vec3(.27,.13,.14),.08),.08);d=max(d,-(length((vec3(abs(p.x)-.185,p.y-.055,p.z-.40))*vec3(1.,1.4,1.))-.085));d=max(d,-rb(p-vec3(0.,-.215,.42),vec3(.17,.018,.07),.01));d=smi(d,rb(p-vec3(0.,-.72,-.05),vec3(.80,.26,.34),.18),.10);d=min(d,rb(vec3(abs(p.x)-.45,p.y-.12,p.z),vec3(.06,.12,.10),.03));return (d+.018*(n(p*7.)-.5)+.014*racha(p))*.82;}
float letra(vec2 u){// a palavra é lida da direita para a esquerda: álef, mem, tav
vec2 a=u-vec2(.155,0.);float d=min(cap2(a,vec2(-.050,.070),vec2(.050,-.070)),min(cap2(a,vec2(.045,.070),vec2(.018,.010)),cap2(a,vec2(-.045,-.070),vec2(-.018,-.008))));
vec2 m=u;d=min(d,min(cap2(m,vec2(.046,.060),vec2(.046,-.066)),min(cap2(m,vec2(.046,.060),vec2(-.020,.060)),min(cap2(m,vec2(.046,-.066),vec2(.000,-.066)),min(cap2(m,vec2(-.020,.060),vec2(-.046,-.066)),cap2(m,vec2(-.020,.060),vec2(-.050,.075)))))));
vec2 v=u+vec2(.155,0.);return min(d,min(cap2(v,vec2(-.050,.062),vec2(.046,.062)),min(cap2(v,vec2(.046,.062),vec2(.046,-.070)),min(cap2(v,vec2(-.030,.062),vec2(-.032,-.066)),cap2(v,vec2(-.032,-.066),vec2(-.056,-.070))))));}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=0.;float pu=.8+.2*sin(t*2.)+boost*.6;if(p.z>.20){float o=length((vec2(abs(p.x)-.185,p.y-.055))*vec2(1.,1.3));if(o<.052&&p.z<.42){lz=2.2*pu;return vec3(1.,.60,.14);}if(p.y>.24&&p.y<.60){float l=letra((p.xy-vec2(0.,.42))*.92);float k=smoothstep(.022,.010,l);if(k>.02){lz=2.3*k*pu;return mix(vec3(.30,.13,.05),vec3(1.,.72,.24),k);}}}
if(abs(p.x)>.47&&p.y>-.05){mt=1.;return vec3(.20,.19,.18);}vec3 c=mix(vec3(.30,.135,.060),vec3(.165,.075,.038),n(p*5.))*(.7+.6*n(p*17.));float r=racha(p);lz=r*1.3*pu;return mix(c,vec3(1.,.36,.05),r);}
vec3 fundo(vec2 q){vec3 c=vec3(.020,.012,.010);vec2 g=vec2(q.x*2.6,q.y*4.6);g.x+=.5*mod(floor(g.y),2.);vec2 u=abs(fract(g)-.5);c+=vec3(.050,.028,.018)*(.5+.8*h(vec3(floor(g),1.)))*smoothstep(.49,.44,max(u.x,u.y));float x=floor(q.x*26.);float k=fract(h(vec3(x,1.,1.))*7.-t*.18*(1.+h(vec3(x,2.,2.))));float bi=step(.5,h(vec3(x,floor(q.y*20.),floor(t*3.))));c+=vec3(1.,.50,.12)*bi*smoothstep(.30,.0,fract(q.y*.6-k))*step(.72,h(vec3(x,5.,1.)))*step(abs(fract(q.x*26.)-.5),.22)*step(abs(fract(q.y*20.)-.5),.32)*.45;return c+vec3(.55,.24,.06)*exp(-dot(q,q)*2.4)*.25;}` }),

// Saci: o redemoinho com o gorro vermelho
redemoinho: dio({ K: .52, ctr: "Y*(.31+.03*sin(t*2.1))+X*.03*sin(t*1.7)+Z*.08", ps: "t*1.1", pt: .22, vidro: [.95, .30, .12], luz: [1, .90, .66], nevoa: [.17, .11, .04], po: [1, .8, .4], glsl: /* glsl */`
float gorro(vec3 p){float k=clamp((p.y+.18)/.72,0.,1.);vec3 q=p;q.x-=.34*k*k*k+.02*sin(t*3.)*k;q.y+=.16*k*k*k;float r=mix(.39,.05,pow(k,.85));float d=length(q.xz)-r;d=max(d,abs(p.y-.16)-.36);return d*.70;}
float mapa(vec3 p){float d=smi(gorro(p),eli(p-vec3(0.,-.12,0.),vec3(.39,.15,.39)),.06);d=max(d,-eli(p-vec3(0.,-.34,0.),vec3(.34,.20,.34)));return min(d,length(vec2(length(p.xz)-.385,p.y+.18))-.062)*.95;}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){mt=0.;lz=.22;float a=atan(p.z,p.x);vec3 c=vec3(.88,.022,.014)*(.72+.45*n(vec3(a*3.,p.y*8.,1.)));if(p.y<-.12)c=vec3(.52,.010,.010)*(.7+.5*step(.4,fract(a*7.)));return c;}
float fun(vec2 q,float fk,out float z){float y=q.y+.78;float w=.045+.30*pow(clamp(y/1.05,0.,1.),1.35);float x=(q.x-.05*sin(y*5.-t*3.))/w;z=sqrt(max(1.-x*x,0.));return x;}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.080,.045,.020),vec3(.016,.022,.022),smoothstep(-.5,.6,q.y));vec2 l=q-vec2(-.36,.40);c+=vec3(.80,.74,.52)*smoothstep(.105,.095,length(l));for(int i=0;i<2;i++){float fi=float(i);float x=q.x*(4.+fi*2.)+fi;float tp=-.30-.05*fi+.10*n(vec3(floor(x*3.),fi,1.))+.09*n(vec3(x*2.,fi,2.));c=mix(c,vec3(.022,.028,.014)*(1.-.4*fi),smoothstep(.006,-.004,q.y-tp));}float z;float x=fun(q,0.,z);if(abs(x)<1.){float a=asin(clamp(x,-1.,1.));float s=n(vec3((a-t*4.+q.y*5.)*1.6,q.y*8.,3.));float s2=n(vec3((-a-t*4.4+q.y*5.)*1.6,q.y*8.,8.));c=mix(c,vec3(.17,.10,.045),.55*smoothstep(1.,.7,abs(x)));c+=vec3(.75,.52,.26)*(smoothstep(.40,.80,s)*1.05+smoothstep(.6,.9,s2)*.25)*smoothstep(1.,.80,abs(x));}return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 a=vec3(0.);float y=q.y+.78;for(int i=0;i<3;i++){float fi=float(i);float yy=.30+fi*.27+.03*sin(t*2.+fi);float w=.045+.30*pow(yy/1.05,1.35);vec2 u=vec2((q.x-.05*sin(yy*5.-t*3.))/w,(y-yy)/(w*.26));float r=length(u);float an=atan(u.y,u.x)+t*(5.-fi);a+=vec3(.95,.72,.40)*smoothstep(.16,.0,abs(r-1.05))*step(u.y,.0)*(.25+.75*smoothstep(.2,1.,sin(an)))*.5;}
for(int i=0;i<7;i++){float fi=float(i);float an=t*(3.+.4*fi)+fi*2.1;float yy=.15+.13*fi;float w=.09+.40*pow(yy/1.05,1.2);vec2 p=vec2(cos(an)*w,yy-.78+sin(an)*w*.25);vec2 u=(q-p)*gir(an*2.);a+=mix(vec3(.55,.62,.12),vec3(.85,.42,.10),fract(fi*.37))*smoothstep(.006,.0,length(vec2(u.x,abs(u.y)+.018))-.028)*(.45+.45*step(sin(an),0.));}return a*(1.+boost*.6);}` }),

// Baba Yaga: a casa sobre pés de galinha, na floresta
isba: dio({ K: .54, ctr: "-Y*.10+Z*.08", ps: ".42+.28*sin(t*.5)", pt: .22, raio: 1.35, passos: 48, vidro: [.42, .95, .30], luz: [.74, .92, .78], nevoa: [.04, .13, .05], po: [.5, 1, .4], chao: { y: -.86 }, sombra: [.35, .25], glsl: /* glsl */`
float bal(){return .035*sin(t*2.6);}
vec3 cs(vec3 p){p.y-=bal();p.xy*=gir(.05*sin(t*1.3));return p;}
float telha(vec3 p){vec3 q=p-vec3(0.,.58,0.);return max(max(dot(vec2(abs(q.x),q.y),normalize(vec2(.80,.55)))-.265,abs(q.z)-.44),-q.y-.05);}
float perna(vec3 p,float s){float f=t*1.3+s*1.57;float lv=max(sin(f),0.)*.13;vec3 a=vec3(s*.17,-.10+bal(),0.),j=vec3(s*.23,-.40+lv*.8,-.17),b=vec3(s*.20,-.78+lv,.02);float d=smi(cap(p,a,j,.068),cap(p,j,b,.036),.05);for(int i=0;i<3;i++){float g=(float(i)-1.)*.65;d=min(d,cap(p,b,b+vec3(sin(g)*.17,-.055,cos(g)*.19),.024));}return min(d,cap(p,b,b+vec3(0.,-.05,-.13),.022));}
float mapa(vec3 p){vec3 q=cs(p);float d=rb(q-vec3(0.,.24,0.),vec3(.36,.30,.33),.02);d-=.012*abs(sin(q.y*31.))*step(q.y,.52);d=min(d,telha(q)*.85);d=min(d,rb(q-vec3(.19,.90,-.10),vec3(.055,.13,.055),.01));d=min(d,rb(q-vec3(0.,-.06,.0),vec3(.42,.030,.42),.01));return min(d,min(perna(p,1.),perna(p,-1.)))*.86;}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){lz=0.;mt=0.;vec3 q=cs(p);if(min(perna(p,1.),perna(p,-1.))<.015&&q.y<-.08){float e=step(.45,fract(p.y*17.));return vec3(.62,.36,.055)*(.65+.45*e);}if(q.y>.55){if(q.y>.95&&abs(q.x-.19)<.08)return vec3(.08,.07,.065);return vec3(.060,.075,.038)*(.55+.9*n(vec3(q.x*6.,q.y*9.,q.z*22.)));}
vec3 c=vec3(.150,.090,.046)*(.6+.7*n(vec3(q.x*4.,q.y*22.,q.z*4.)))*(1.-.6*smoothstep(.2,.0,abs(sin(q.y*31.))));if(q.y<-.02)return c*.6;if(nn.z>.5){float pt=rb2(q.xy-vec2(0.,.12),vec2(.095,.165),.09);if(pt<.02){return pt<0.?vec3(.055,.028,.016)*(.7+.5*step(.12,fract(q.x*17.))):vec3(.24,.17,.07);}vec2 u=vec2(abs(q.x)-.225,q.y-.33);float w=length(u*vec2(1.,1.1))-.080;if(w<.018){if(w<0.){float cz=length(vec2(u.x*2.4,u.y));lz=1.5*(.8+.2*sin(t*6.)*sin(t*4.1));return cz<.045?vec3(.02,.05,.0):vec3(.55,1.,.16);}return vec3(.03);}}
else if(abs(nn.x)>.5){float w=rb2(vec2(q.z,q.y-.30),vec2(.10,.09),.02);if(w<0.){lz=1.2;return vec3(.55,1.,.16);}}return c;}
vec3 chao(vec2 g){return vec3(.020,.034,.018)*(.5+1.1*n(vec3(g*7.,1.)))+vec3(.25,.55,.12)*exp(-dot(g,g)*1.6)*.10;}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.028,.075,.038),vec3(.006,.018,.016),smoothstep(-.3,.6,q.y))+vec3(.30,.55,.24)*exp(-dot(q-vec2(0.,.05),q-vec2(0.,.05))*3.)*.28;for(int k=0;k<3;k++){float fk=float(k);float x=q.x*(6.5-fk*1.8)+fk*2.3,i=floor(x);float u=fract(x)-.5+.06*sin(q.y*4.+i*2.);float w=.07+.09*h(vec3(i,fk,1.));float g=9.;for(int j=0;j<3;j++){float fj=float(j);float sg=sign(sin(i*3.+fj*4.));g=min(g,cap2(vec2(u,q.y-(-.1+fj*.22)),vec2(0.),vec2(.42*sg,.13)));}c=mix(c,vec3(.010,.022,.013)*(1.4-.5*fk),max(smoothstep(w,w-.04,abs(u)),smoothstep(.035,.012,g)));}
for(int i=0;i<2;i++){vec2 u=q-vec2(i==0?-.46:.47,-.08+.07*float(i));float cr=length(u*vec2(1.,.95))-.062;cr=min(cr,rb2(u+vec2(0.,.062),vec2(.034,.030),.01));float ol=length(vec2(abs(u.x)-.024,u.y-.002))-.018;c=mix(c,vec3(.010,.014,.008),step(abs(u.x),.009)*step(u.y,-.05));c=mix(c,vec3(.52,.55,.36),smoothstep(.004,-.002,cr));c=mix(c,vec3(.70,1.,.20)*1.7,smoothstep(.004,-.002,ol));c+=vec3(.40,.95,.12)*exp(-length(u)*9.)*.38*(.8+.2*sin(t*7.+float(i)*2.));}return c;}` }),

// Maui: o anzol encantado no mar, com o sol lá em cima
anzol: dio({ K: .60, ctr: "Y*.02+X*.02+Z*.08", ps: ".55*sin(t*.55)", pt: .10, vidro: [.12, .78, .92], luz: [1, .92, .70], nevoa: [.02, .12, .16], po: [.8, 1, 1], glsl: /* glsl */`
float arco(vec3 p){vec3 q=p-vec3(.05,-.28,0.);float a=atan(q.y,q.x);float d=tor(q,.36,.105-.035*smoothstep(-1.6,.5,a));return max(d,q.y-.02);}
float mapa(vec3 p){p.xy*=gir(.06*sin(t*.9));float d=smi(arco(p),cap(p,vec3(-.31,-.28,0.),vec3(-.27,.52,0.),.092),.05);d=smi(d,eli(p-vec3(-.25,.60,0.),vec3(.14,.12,.11)),.06);d=smi(d,cap(p,vec3(.41,-.28,0.),vec3(.45,.10,0.),.066-.055*smoothstep(-.28,.12,p.y)),.04);d=min(d,cap(p,vec3(.44,.02,0.),vec3(.29,-.08,0.),.040-.028*smoothstep(.42,.28,p.x)));for(int i=0;i<3;i++)d=min(d,length(vec2(length(p.xz-vec2(-.275,0.))-.100,p.y-.36-float(i)*.052))-.024);return min(d,cap(p,vec3(-.25,.66,0.),vec3(-.05+.05*sin(t),1.4,0.),.016))*.9;}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){p.xy*=gir(.06*sin(t*.9));lz=.06;mt=.15;if(p.y>.33&&p.y<.50&&abs(length(p.xz-vec2(-.275,0.))-.100)<.03)return vec3(.46,.12,.035);if(p.y>.70)return vec3(.42,.30,.14);vec3 c=vec3(.88,.80,.60)*(.8+.3*n(p*7.));
float s;vec2 q=p.xy-vec2(.05,-.28);float v;if(p.y>-.28&&p.x<0.){s=p.y*7.;v=(p.x+.29)*6.;}else{s=atan(q.y,q.x)*2.6;v=(length(q)-.36)*6.;}float tri=abs(fract(s)-.5)*2.;float d=tri*.55-.05-abs(v);float k=smoothstep(.03,.08,d)*step(p.y,.30);k=max(k,smoothstep(.06,.03,abs(abs(v)-.44))*step(p.y,.30)*.8);lz+=k*(.55+.35*sin(t*2.-s)+boost);return mix(c,vec3(.02,.42,.50),k*.92);}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.004,.030,.060),vec3(.015,.20,.26),smoothstep(-.6,.6,q.y));vec2 l=q-vec2(.18,.55);float r=length(l),a=atan(l.y,l.x);c+=vec3(1.,.72,.24)*(smoothstep(.17,.15,r)*.95+exp(-r*4.)*.42);float ri=pow(.5+.5*sin(a*13.+sin(t*.4)*2.),4.)*.5+pow(.5+.5*sin(a*7.-t*.3),5.)*.5;c+=vec3(.65,.85,.55)*ri*exp(-r*1.9)*.36*step(q.y,.6);float ca=pow(1.-abs(2.*n(vec3(q*vec2(4.,7.)+vec2(t*.2,0.),t*.5))-1.),6.);c+=vec3(.12,.55,.60)*ca*.22*smoothstep(-.5,.5,q.y);
float y=q.y+.53;float x=q.x*8.;float tr=abs(fract(x)-.5)*2.;c=mix(c,vec3(.004,.020,.032),smoothstep(.01,-.01,abs(y)-.14)*.8);c+=vec3(.10,.70,.75)*(smoothstep(.02,-.01,y*9.+.9-tr*1.4)*step(-.10,y)*.45+lin(abs(y)-.125,.010)*.8);return c;}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){vec3 a=vec3(0.);for(int i=0;i<8;i++){float fi=float(i);float k=fract(t*(.13+.02*fi)+fi*.37);vec2 p=vec2(-.5+fract(fi*.61)*1.05+.03*sin(t*3.+fi*2.),-.6+k*1.25);float R=.014+.016*fract(fi*.43);float d=length(q-p);a+=vec3(.55,.92,1.)*(lin(d-R,.007)*.75+smoothstep(.006,.0,length(q-p-vec2(-.35,.35)*R))*.9);}return a;}` }),

// Nüwa: o céu rachado e as cinco pedras
ceu: dio({ K: .56, ctr: "Y*.02+Z*.08", ps: "0.", pt: .62, passos: 40, vidro: [.82, .80, 1], luz: [1, .95, .88], nevoa: [.06, .06, .13], po: [1, .9, .7], glsl: /* glsl */`
vec3 cor5(float i){return i<.5?vec3(1.,.075,.05):i<1.5?vec3(1.,.70,.07):i<2.5?vec3(.06,.80,.28):i<3.5?vec3(.08,.32,1.):vec3(.92,.90,.84);}
float qual(vec3 p,out vec3 q){float a=atan(p.z,p.x)-t*.45;float s=6.28318/5.;float i=floor(a/s+.5);a-=i*s;float r=length(p.xz);q=vec3(r*cos(a)-.60,p.y-.05*sin(t*1.6+i*1.3),r*sin(a));q.xz*=gir(t*.7+i);q.xy*=gir(.5);return mod(i+5.,5.);}
float mapa(vec3 p){vec3 q;float i=qual(p,q);q=abs(q);float d=(q.x*.85+q.y*.62+q.z*.85)-.165;d=max(d,max(q.x,q.z)-.150);d=max(d,q.y-.20);return max(d,length(q)-.215)*.72;}
vec3 tinta(vec3 p,vec3 nn,out float lz,out float mt){vec3 q;float i=qual(p,q);lz=.55+.25*sin(t*2.+i*1.4);mt=.6;return cor5(i)*(.75+.4*n(q*9.));}
vec3 fundo(vec2 q){vec3 c=mix(vec3(.020,.028,.085),vec3(.055,.075,.17),smoothstep(-.6,.6,q.y));c+=vec3(.10,.09,.20)*smoothstep(.4,.8,fbm2(vec3(q*2.2+t*.03,1.)));vec2 g=q*2.3+.35*vec2(n(vec3(q*4.,1.)),n(vec3(q*4.,6.)));vec2 i=floor(g),u=fract(g);float a=9.,b=9.;vec2 ia=i,ib=i;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec3 r=h3(vec3(i+o,5.));vec2 k=o+r.xy*.85+.07-u;float d=dot(k,k);if(d<a){b=a;ib=ia;a=d;ia=i+o;}else if(d<b){b=d;ib=i+o;}}float e=sqrt(b)-sqrt(a);
c*=.70+.65*h(vec3(ia,2.));float st=h(vec3(floor(q*46.),1.));c+=vec3(.9,.92,1.)*step(.985,st)*.7;float k=floor(h(vec3(ia+ib,4.))*4.99);vec3 so=cor5(k);float pu=.7+.3*sin(t*1.7+k*2.);c=mix(c,vec3(.004,.004,.012),smoothstep(.075,.045,e)*.8);return c+so*(smoothstep(.042,.012,e)*1.05+exp(-e*15.)*.30)*pu*(1.+boost*.8);}
vec3 brilho(vec3 ro,vec3 rd,vec2 q){float d=length(q);return vec3(1.,.90,.72)*(exp(-d*d*26.)*.45+exp(-d*5.)*.10)*(.85+.15*sin(t*2.3));}` }),
};
