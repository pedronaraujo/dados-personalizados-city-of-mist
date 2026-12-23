// Do que é feito cada dado da Mesa Alta. Nada de cena dentro do vidro: a matéria é o próprio dado.
//
// mat(p, q, id, m): p ponto no dado; q posição na face (−.6 a .6); id qual face.
//   m.c cor · m.h relevo · m.br brilho · m.mt metal · m.e luz própria
// Globais: gR (raio que entra), gT (profundidade até sair), W3 (para cima no mundo), t, boost, dm (apagado), lv (livre).
const COMUM = /* glsl */`
struct Ma{vec3 c;float h;float br;float mt;vec3 e;};
vec3 gR,W3;float gT,dm=0.,lv=0.;
float rb2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float cap2(vec2 p,vec2 a,vec2 b){vec2 q=p-a,k=b-a;return length(q-k*clamp(dot(q,k)/dot(k,k),0.,1.));}
float lin(float d,float w){return smoothstep(w,w*.35,abs(d));}
mat2 gir(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// Janela do número: 0 no centro da face, 1 fora dela (losango, círculo e quadrado)
float jl(vec2 q){return smoothstep(.27,.36,(abs(q.x)+abs(q.y))*.7071);}
float jc(vec2 q){return smoothstep(.27,.36,length(q));}
float jq(vec2 q){return smoothstep(.29,.35,max(abs(q.x),abs(q.y)));}
// Células: x = distância até a borda, yz = identidade
vec3 cel(vec2 g,float s){vec2 i=floor(g),u=fract(g);float a=9.,b=9.;vec2 ia=i;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec3 r=h3(vec3(i+o,s));vec2 k=o+r.xy*.8+.1-u;float d=dot(k,k);if(d<a){b=a;a=d;ia=i+o;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),ia);}
`;
const CORPO = /* glsl */`
dm=uDrcCoat;lv=uDrcHard;W3=W;gR=refract(D,N,1./1.35);{float a0,b0;vec3 a1,b1;slab(P,gR,.98,a0,b0,a1,b1);gT=clamp(b0,.05,2.2);}
vec3 an=abs(N);vec3 F=an.x>an.y&&an.x>an.z?vec3(sign(N.x),0.,0.):an.y>an.z?vec3(0.,sign(N.y),0.):vec3(0.,0.,sign(N.z));vec3 T=abs(F.y)>.5?vec3(1.,0.,0.):vec3(0.,1.,0.);vec3 B=cross(F,T);
float id=dot(F,vec3(1.,2.,3.))+4.;vec2 q=vec2(dot(P,T),dot(P,B));Ma m,x1,y1;mat(P,q,id,m);float e=.007;mat(P+T*e,q+vec2(e,0.),id,x1);mat(P+B*e,q+vec2(0.,e),id,y1);
vec3 Nn=normalize(N-(T*(x1.h-m.h)+B*(y1.h-m.h))/e);if(dot(Nn,D)>0.)Nn=normalize(Nn-D*dot(Nn,D)*1.05);
vec3 Nw=normalize(drcM*Nn);float df=max(dot(Nw,normalize(vec3(-.5,.75,-.45))),0.);float g=sat(-dot(Nn,D));
vec3 k=m.c*(1.-m.mt*.45)*(.18+.40*smoothstep(.12,.26,df)+df*.70);vec3 f0=mix(vec3(.045),m.c*1.15+.05,m.mt);float F5=pow(1.-g,5.);
k+=(f0+(1.-f0)*F5*.55)*envO(reflect(D,Nn))*m.br*(1.+m.mt*.6)+m.c*m.mt*.12;
k*=1.-dm*.45;k+=m.e*(1.-dm*.88)*(1.+boost*.7+lv*.35);
col=k;return vec4(col,1.);`;
const mat = (glsl) => ({ lib: COMUM + glsl, body: CORPO });

export const MATERIAS = {
// ---- Jess
borracha: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float j=jq(q);float a=q.y+.55*abs(q.x);float s=abs(fract(a*6.5)-.5)*2.;float bl=smoothstep(.22,.38,s);bl*=smoothstep(.02,.05,abs(q.x))*smoothstep(.015,.04,abs(abs(q.x)-.44));
m.h=j*bl*.045+.004*n(p*60.);m.c=vec3(.020,.020,.023)*(.6+.8*n(p*24.))*(mix(1.,.45+.75*bl,j));m.c=mix(m.c,vec3(.050,.045,.040),smoothstep(.6,.85,n(p*7.))*.6);m.br=.35;m.mt=0.;
// risco de luz de freio dentro dos sulcos
float v=fract(a*.5-t*.55);m.e=vec3(1.,.045,.015)*j*(1.-bl)*(.10+1.7*pow(v,7.));float an=lin(length(q)-.315,.010);m.e+=vec3(1.,.10,.03)*an*(.5+.5*sin(atan(q.y,q.x)*2.-t*5.))*1.1;}`),
pomo: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float f=n(p*vec3(3.,3.,3.));float ve=pow(1.-abs(2.*n(p*4.+vec3(0.,t*.12,0.))-1.),5.);m.h=.006*n(p*30.);m.c=mix(vec3(.010,.050,.018),vec3(.030,.130,.030),f);m.br=1.1;m.mt=0.;
vec3 a=vec3(0.);for(int i=1;i<6;i++){vec3 x=p+gR*gT*float(i)*.13;float w=n(vec3(x.x*3.+t*1.1,x.y*9.,x.z*3.));a+=vec3(.50,1.,.18)*smoothstep(.70,.92,w)*.16;}m.e=a+vec3(.55,.80,.12)*ve*.16+vec3(1.,.72,.16)*.10*jl(q);}`),
// ---- Tião
ferrugem: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float r=fbm3(p*4.+2.),r2=n(p*19.);float k=smoothstep(.36,.62,r+.2*(r2-.5));m.h=-.018*k*r2+.010*r;m.c=mix(vec3(.17,.175,.185),mix(vec3(.30,.085,.022),vec3(.12,.034,.016),r2),k);vec2 u=abs(q)-.46;float rv=length(u);m.h+=.03*smoothstep(.055,.03,rv);m.c*=1.-.6*smoothstep(.085,.055,rv)*step(.055,rv);m.mt=.85*(1.-k*.85);m.br=mix(.9,.18,k);m.e=vec3(0.);}`),
lava: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){vec3 w=p*2.6+vec3(0.,0.,t*.10);float a=fbm3(w+1.6*vec3(n(w+t*.08),n(w+4.),n(w-3.)));float cr=smoothstep(.40,.58,a);float j=1.-jl(q);cr=mix(cr,1.,j*.72);m.h=.03*cr;m.c=vec3(.030,.022,.022)*(.6+.8*n(p*22.));m.br=.5*cr;m.mt=.3;float q1=1.-cr;m.e=mix(vec3(1.,.09,.004),vec3(1.,.50,.08),q1*q1)*q1*1.35*(.85+.15*sin(t*2.+a*20.))+vec3(1.,.12,.01)*.10;m.e=mix(m.e,m.e*.35+vec3(.9,.10,.01)*.05,j);}`),
// ---- Nanci
espelhos: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float K=8.;vec2 g=q*K+.5*mod(K,2.);vec2 i=floor(g),u=fract(g)-.5;vec3 r=h3(vec3(i,id));float d=max(abs(u.x),abs(u.y));float bo=smoothstep(.485,.44,d);float j=jq(q);m.h=bo*(.012+dot(u,(r.xy-.5))*.085);float at=sin(t*1.3+r.x*40.+r.y*9.);vec3 co=r.z<.5?vec3(1.,.30,.62):r.z<.8?vec3(1.,.72,.30):vec3(.45,.50,1.);
m.c=mix(vec3(.02),mix(vec3(.62,.60,.66),co,.22)*(.55+.6*r.y),bo);m.mt=bo;m.br=1.25*bo;m.c*=mix(.20,1.,j);m.br*=mix(.35,1.,j);m.e=co*bo*pow(max(at,0.),14.)*1.8*j+vec3(1.)*bo*pow(max(sin(t*2.1+r.y*60.),0.),40.)*1.5*j;}`),
seda: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float f=0.;for(int i=0;i<5;i++){float fi=float(i);vec2 u=q*gir(fi*.63+id*.4+.25*sin(fi*7.+id));float y=u.y+.02*sin(u.x*5.+fi*3.);float w=abs(fract(y*(17.+fi*3.)+fi*.3)-.5);f=max(f,smoothstep(.30,.10,w)*(.55+.45*h(vec3(floor(y*(17.+fi*3.)+fi*.3),fi,id))));}float j=jc(q);m.h=f*.016;m.c=mix(vec3(.018,.010,.020),vec3(.42,.27,.085),f*(.25+.75*j));m.mt=.35*f;m.br=.75;float pu=fract(length(q)*1.2-t*.35);m.e=vec3(1.,.60,.10)*f*(.05+.55*pow(pu,10.))*(.3+.7*j);}`),
// ---- Miro
jornal: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){bool topo=abs(id-4.)>1.5&&abs(id-4.)<2.5;float j=jc(q);vec3 pa=vec3(.62,.54,.40)*(.80+.25*n(p*6.))*(.92+.1*n(p*50.));m.e=vec3(0.);m.mt=0.;m.br=.10;
if(!topo){// folhas empilhadas
float y=p.y*46.;float i=floor(y),u=fract(y);float rc=h(vec3(i,id,1.));m.h=(.010*rc+.010*smoothstep(.0,.3,u)*smoothstep(1.,.7,u))*mix(.4,1.,j);pa*=.55+.5*rc;pa*=.55+.45*smoothstep(.0,.22,u);float tx=abs(id-4.)<1.5?p.z:p.x;pa*=1.-.35*step(.6,n(vec3(tx*30.,i*3.,id)))*step(.7,rc);}
else{vec2 g=q;float li=g.y*34.;float co=g.x*3.4+.5;float mg=step(.07,fract(co))*step(fract(co),.93);float w=n(vec3(g.x*58.,floor(li)*5.,id));float tt=step(.42,w)*step(.28,fract(li))*step(fract(li),.78)*mg;float mc=step(.36,g.y)*step(g.y,.50)*step(.35,n(vec3(g.x*15.,2.,id)))*step(abs(g.x),.52);float ft=step(rb2(g-vec2(.30,-.36),vec2(.20,.14),0.),0.);pa=mix(pa,vec3(.045,.038,.032),max(tt*.75*(1.-step(.33,g.y))*(1.-ft),mc));pa=mix(pa,vec3(.10,.09,.075)*(.4+1.6*n(vec3(g*11.,id))),ft);m.h=.004*n(p*12.);}
m.c=mix(pa*.42,pa,mix(.55,1.,j));}`),
runas: mat(/* glsl */`float runa(vec2 u,vec3 r){float d=cap2(u,vec2(0.,-.5),vec2(0.,.5));float a=r.x<.33?.5:r.x<.66?.2:0.;d=min(d,cap2(u,vec2(0.,a),vec2(.30,a-.28)));if(r.y>.4)d=min(d,cap2(u,vec2(0.,a-.35),vec2(.30,a-.63)));if(r.z>.6)d=min(d,cap2(u,vec2(0.,a),vec2(-.30,a-.28)));return d;}
void mat(vec3 p,vec2 q,float id,out Ma m){float r=length(q),a=atan(q.y,q.x);float ag=smoothstep(.335,.315,r);float pe=n(p*9.)*.6+n(p*27.)*.4;m.c=mix(vec3(.055,.068,.085),vec3(.120,.140,.160),pe)*(.7+.4*n(p*3.));m.h=.020*pe-.05*ag+.018*lin(r-.352,.022);m.br=.25;m.mt=0.;m.e=vec3(0.);
float N=14.;float s=a/6.28318*N;float i=floor(s);vec2 u=vec2((fract(s)-.5)*6.28318/N*r,r-.46)/.082;float ru=runa(u,h3(vec3(i,id,3.)));float gl=smoothstep(.17,.07,ru)*step(abs(u.y),.62);float on=.35+.65*pow(.5+.5*sin(t*1.1-i*.9+id),3.);m.h-=.02*gl;m.e+=vec3(.12,.58,1.)*(gl*1.7*on+exp(-ru*5.)*.10*on*step(.34,r));
if(ag>.0){float on2=0.;for(int k=0;k<2;k++){float f=fract(t*.22+float(k)*.5+id*.17);on2+=sin((r-f*.45)*95.)*exp(-abs(r-f*.45)*26.)*(1.-f);}vec3 b=vec3(0.);for(int k=1;k<7;k++){float fk=float(k);vec3 x=p+gR*fk*.10;vec2 u2=vec2(dot(x,abs(id-4.)>1.5&&abs(id-4.)<2.5?vec3(1.,0.,0.):vec3(0.,1.,0.)),x.x+x.z);float ca=pow(1.-abs(2.*n(x*5.+vec3(t*.25,on2*.6,-t*.2))-1.),7.);b+=vec3(.06,.42,.85)*ca*exp(-fk*.42)*.75;}m.e=mix(m.e,b+vec3(.004,.030,.065),ag);m.c=mix(m.c,vec3(.004,.016,.030),ag);m.h+=ag*on2*.010;m.br=mix(m.br,1.3,ag);}}`),
// ---- Orlando
grade: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){vec2 g=q*gir(.7854)*13.;vec2 i=floor(g),u=fract(g)-.5;float par=mod(i.x+i.y,2.);float f1=sqrt(max(0.,1.-pow(u.x/.30,2.))),f2=sqrt(max(0.,1.-pow(u.y/.30,2.)));float z1=f1*(par<.5?1.:.55),z2=f2*(par<.5?.55:1.);float z=max(z1,z2);float fu=smoothstep(.02,.16,z);float j=jc(q);m.h=z*.020;m.c=mix(vec3(.012,.004,.003),vec3(.60,.58,.56),fu)*mix(.30,1.,j);m.mt=fu;m.br=fu*mix(.5,1.2,j);
float vo=.45+.35*sin(t*2.3)*sin(t*5.1)+.25*sin(t*9.7+sin(t*3.));float on=exp(-abs(length(q)-fract(t*.55)*.9)*9.);m.e=vec3(1.,.34,.07)*(1.-fu)*(.22+.75*max(vo,0.)+on*.8+boost)*mix(.35,1.,j);}`),
abismo: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float ve=pow(1.-abs(2.*fbm2(p*3.2+vec3(n(p*2.),n(p*2.+4.),0.)*1.6)-1.),9.);m.h=0.;m.c=mix(vec3(.010,.010,.034),vec3(.22,.20,.42),ve*.6);m.br=1.2;m.mt=0.;vec3 a=vec3(0.);for(int i=1;i<9;i++){vec3 x=p+gR*gT*float(i)*.11;vec3 y=x*2.6-W3*t*.35;float w=n(y+.9*vec3(n(y*1.7),n(y*1.7+5.),n(y*1.7+9.)));a+=mix(vec3(.12,.20,1.),vec3(.55,.62,1.),smoothstep(.6,.9,w))*smoothstep(.56,.86,w)*.13;}m.e=a;}`),
// ---- Bríd
esmalte: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float a=n(p*5.);float ls=smoothstep(.72,.80,n(p*vec3(9.,9.,9.)+3.));m.c=mix(vec3(.018,.026,.026),vec3(.16,.15,.14),ls*.5);m.h=.003*n(p*40.)-.006*ls;m.br=.95;m.mt=ls*.5;m.e=vec3(0.);float r=max(abs(q.x),abs(q.y));m.h+=.012*lin(r-.335,.02);m.c=mix(m.c,vec3(.50,.36,.12),lin(r-.335,.018));m.mt=max(m.mt,lin(r-.335,.018));}`),
brasa: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){m.h=0.;m.c=vec3(.020,.004,.006);m.br=.5;m.mt=0.;vec3 a=vec3(0.);for(int i=0;i<8;i++){vec3 x=p+gR*gT*float(i)*.11;vec3 y=x*2.3+vec3(t*.12,-t*.10,t*.05);float w=fbm2(y+1.2*vec3(n(y*1.6+t*.1),n(y*1.6+5.),0.));a+=vec3(1.,.035,.025)*smoothstep(.45,.80,w)*.17*exp(-float(i)*.12);}m.e=a*(1.+.25*sin(t*1.7))*mix(.65,1.3,jc(q));}`),
// ---- Yin
porcelana: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float b=fract(t*1.05);float pu=exp(-b*7.)+.65*exp(-abs(b-.26)*11.)*step(.16,b);m.h=0.;float cr=0.;{vec3 c=cel(q*3.+id,2.);cr=lin(c.x,.018)*smoothstep(.55,.8,n(p*2.+id));}m.c=mix(vec3(.62,.63,.62),vec3(.35,.38,.40),cr*.7);m.br=1.0;m.mt=0.;
float r=length(q);vec3 a=vec3(1.,.030,.035)*(exp(-dot(p+gR*.45,p+gR*.45)*5.5)*(.18+1.15*pu));m.c=mix(m.c,m.c*vec3(1.,.55,.52),.35*pu*exp(-r*2.5));m.e=a*.55;
// batimento que dá a volta no dado
float an=(abs(id-4.)>1.5&&abs(id-4.)<2.5)?9.:atan(p.z,p.x)/6.28318;if(an<5.){float x=an*4.;float k=fract(x)*1.;float w=k-.5;float y=.05*exp(-pow((w+.22)/.04,2.))-.05*exp(-pow((w+.07)/.018,2.))+.20*exp(-pow(w/.022,2.))-.09*exp(-pow((w-.055)/.02,2.))+.045*exp(-pow((w-.24)/.05,2.));float fr=fract(an-t*.26);float gl=pow(fr,3.);float d=abs(p.y+.44-y*.62);m.e+=vec3(1.,.05,.05)*(smoothstep(.016,.005,d)*1.7+exp(-d*38.)*.35)*gl;m.c=mix(m.c,vec3(.45,.05,.05),smoothstep(.014,.007,d)*.35);}}`),
jade: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float v=fbm3(p*2.6+1.4*vec3(n(p*2.),n(p*2.+3.),n(p*2.+7.)));m.c=mix(vec3(.045,.26,.15),vec3(.36,.62,.44),smoothstep(.35,.7,v));m.h=.004*v;m.br=1.05;m.mt=0.;float g=pow(1.-abs(2.*v-1.),10.);m.e=vec3(1.,.78,.32)*g*.45*(.7+.3*sin(t*1.2))+vec3(.12,.50,.28)*.16+vec3(1.,.86,.45)*exp(-dot(p+gR*.6,p+gR*.6)*4.)*(.16+.06*sin(t*.9));}`),
// ---- Raquel
circuito: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float K=11.;vec2 g=(q+3.)*K;vec2 i=floor(g),u=fract(g)-.5;vec3 r=h3(vec3(i,id));float d=9.;float o=r.x;if(o<.38)d=abs(u.x);else if(o<.76)d=abs(u.y);else if(o<.88)d=abs(abs(u.x+u.y)-.5)*.7;else d=abs(abs(u.x-u.y)-.5)*.7;float tr=smoothstep(.13,.08,d);float vi=length(u);float ve=step(.80,r.y);float an=ve*smoothstep(.27,.22,vi)*smoothstep(.09,.13,vi);float j=jq(q);m.c=mix(vec3(.006,.045,.030),vec3(.012,.105,.060),tr);m.c=mix(m.c,vec3(.75,.50,.16),an);m.mt=an;m.br=.7;m.h=.010*max(tr,an)-.012*ve*smoothstep(.10,.07,vi);
float ph=o<.38?q.y:q.x;float li=o<.38?i.x:i.y;float pu=fract(ph*1.1*(h(vec3(li,o<.38?1.:2.,id))<.5?1.:-1.)-t*.7+h(vec3(li,id,4.))*5.);m.e=vec3(.10,1.,.55)*tr*pow(pu,14.)*2.2*mix(.35,1.,j)+vec3(1.,.55,.12)*ve*step(.93,r.z)*step(.5,fract(t*1.4+r.x*7.))*smoothstep(.10,.07,vi)*2.;}`),
nucleo: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float w=n(p*5.+vec3(0.,t*.2,0.));float cr=pow(1.-abs(2.*fbm2(p*3.+1.3*n(p*2.))-1.),10.);float j=jq(q);m.h=.012*n(p*14.);m.c=vec3(.13,.058,.028)*(.6+.8*n(p*17.));m.br=.12;m.mt=0.;m.e=vec3(1.,.42,.06)*(j*(.50+.35*w+.12*sin(t*1.6))+cr*1.1*(1.-j)*.7);}`),
// ---- Zé
muro: mat(/* glsl */`vec3 tin(float k){return k<.2?vec3(.90,.02,.06):k<.4?vec3(.02,.62,.75):k<.6?vec3(1.,.62,.02):k<.8?vec3(.62,.05,.70):vec3(.85,.85,.80);}
void mat(vec3 p,vec2 q,float id,out Ma m){float po=n(p*32.)*.5+n(p*11.)*.5;m.c=vec3(.23,.225,.22)*(.55+.7*po);float bu=smoothstep(.70,.78,n(p*13.+5.));m.h=.012*po-.03*bu;m.c*=1.-.6*bu;m.br=.12;m.mt=0.;m.e=vec3(0.);float j=jc(q);
for(int i=0;i<5;i++){float fi=float(i);vec3 r=h3(vec3(fi,id,2.));vec2 c=(r.xy-.5)*.85;float a=r.z*6.28;vec2 u=(q-c)*gir(a);float s=u.y-.13*sin(u.x*6.+fi*2.)-.05*sin(u.x*15.+fi);float w=.050+.030*r.x;float ne=abs(s)-w;float co=smoothstep(.55,.40,abs(u.x));float ti=smoothstep(.022,-.012,ne+.020*(n(p*45.)-.5))*co;float nv=smoothstep(.11,.0,ne)*step(.52,n(p*85.))*co*.7;vec3 k=tin(fract(r.x*3.1+fi*.23));float on=max(ti,nv);m.c=mix(m.c,k*(.75+.3*po),on);m.br=mix(m.br,.55,ti);m.e=mix(m.e,k*.10,on);
float ct=smoothstep(.012,.004,abs(abs(ne)-.004))*co;m.c=mix(m.c,vec3(.01),ct*step(2.5,fi)*.9);}m.c*=mix(.34,1.,j);m.e*=j;}`),
la: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){vec2 g=q*vec2(13.,15.);float x=fract(g.x)-.5;float y=g.y+abs(x)*1.3;float v=fract(y)-.5;float fi=sqrt(max(0.,1.-pow(abs(x)*2.,2.)))*(.45+.55*smoothstep(.5,.1,abs(v)));float tr=.5+.5*sin((y*2.+x*3.*sign(x))*14.);m.h=.026*fi+.004*tr;float pe=n(p*70.);m.c=vec3(.62,.012,.012)*(.30+.85*fi)*(.75+.35*tr)*(.8+.4*pe);m.c=mix(m.c,vec3(.80,.10,.08),smoothstep(.75,.95,pe)*.4);m.br=.05;m.mt=0.;float vt=n(vec3(q.x*2.-t*2.4,q.y*7.,id));m.e=vec3(1.,.05,.03)*smoothstep(.74,.95,vt)*.22*jc(q)+vec3(.05,.0,.0);}`),
// ---- Dona Bárbara
bordado: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float K=27.;vec2 g=q*K;vec2 i=floor(g),u=fract(g)-.5;vec2 s=abs(i+.5);float tx=.5+.5*sin(q.x*340.),ty=.5+.5*sin(q.y*340.);m.c=vec3(.66,.60,.48)*(.80+.12*tx+.12*ty);m.h=.003*(tx+ty);m.br=.06;m.mt=0.;m.e=vec3(0.);float a=max(s.x,s.y),b=min(s.x,s.y);float r=0.;
if(a>14.9)r=mod(floor(a)+floor(b),3.)<1.?2.:1.;else if(a>9.){float z=mod(b,6.)-3.;float w=a-12.;float d=abs(z)+abs(w);if(d<1.2)r=2.;else if(d<2.6)r=0.;else if(d<3.7)r=1.;else if(mod(floor(b),2.)<1.&&abs(w)>2.2)r=2.;}else if(a>8.)r=mod(floor(b),2.)<1.?1.:0.;
if(a>9.&&b>9.){float d=abs(a-12.2)+abs(b-12.2);r=d<1.3?2.:d<3.3?1.:mod(floor(a+b),2.)<1.?2.:0.;}
float x1=abs(u.x-u.y)*.7071,x2=abs(u.x+u.y)*.7071;float f1=smoothstep(.17,.06,x1)*step(length(u),.62),f2=smoothstep(.17,.06,x2)*step(length(u),.62);float f=max(f1*.8,f2);if(r>.5){vec3 k=r<1.5?vec3(.66,.022,.030):vec3(.030,.022,.026);float br=k.x*.0+smoothstep(.0,1.,f);m.c=mix(m.c*.7,k*(.65+.6*f2+.3*sin((u.x-u.y)*40.)),br);m.h+=.017*f;m.br=.25;float on=pow(max(0.,sin(t*.9-length(q)*7.)),18.);if(r<1.5)m.e=vec3(1.,.08,.05)*f*on*.55;}}`),
casca_velha: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float g=n(vec3(q.x*5.+.9*n(p*3.),q.y*1.6,id))*.6+n(vec3(q.x*17.+n(p*6.),q.y*3.,id))*.4;float cr=pow(1.-abs(2.*g-1.),4.);float j=jc(q);m.h=.055*(1.-cr)*mix(.3,1.,j);m.c=mix(vec3(.016,.013,.010),vec3(.085,.062,.040),1.-cr)*(.6+.7*n(p*26.));m.br=.12;m.mt=0.;float fo=.65+.35*sin(t*6.+q.y*5.)*sin(t*4.3+id);m.e=vec3(.30,1.,.10)*pow(cr,3.)*smoothstep(.35,.75,n(p*2.2+vec3(0.,-t*.35,0.)))*1.6*fo+vec3(.22,.85,.08)*(1.-j)*.05*fo;}`),
// ---- Mano
container: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){float x=q.x*9.5;float c=abs(fract(x)-.5)*2.;float on=smoothstep(.30,.55,c);float j=jq(q);float bo=smoothstep(.50,.53,max(abs(q.x),abs(q.y)));m.h=on*.060*(1.-bo)*mix(.35,1.,j)+bo*.055;float fe=fbm3(p*5.);float k=smoothstep(.56,.72,fe+.12*bo+.10*smoothstep(.2,-.5,q.y));vec3 ti=vec3(.018,.215,.260);m.c=mix(ti*(.75+.4*n(p*20.)),mix(vec3(.30,.085,.025),vec3(.10,.03,.015),n(p*30.)),k);float es=smoothstep(.70,.78,n(vec3(q.x*40.,q.y*2.5,id)));m.c=mix(m.c,vec3(.30,.32,.32),es*.35);m.mt=.35*(1.-k);m.br=mix(.65,.10,k);m.c*=mix(.45,1.,j);m.e=vec3(0.);}`),
mare: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){vec3 y=p*3.2;float w=n(y+vec3(t*.7,0.,t*.4))*.6+n(y*2.3-vec3(t*.9,t*.5,0.))*.4;m.h=.075*w;m.c=mix(vec3(.004,.070,.095),vec3(.020,.24,.28),smoothstep(.35,.75,w));m.br=1.5;m.mt=0.;float es=smoothstep(.66,.80,w+.12*n(p*26.+t));m.c=mix(m.c,vec3(.72,.88,.88),es*.75*jl(q));vec3 a=vec3(0.);for(int i=1;i<7;i++){vec3 x=p+gR*gT*float(i)*.13;float ca=pow(1.-abs(2.*n(x*4.2+vec3(t*.45,-t*.3,w))-1.),7.);a+=vec3(.06,.80,.85)*ca*.24*exp(-float(i)*.18);}m.e=a+vec3(1.,.72,.25)*exp(-dot(p+gR*.6,p+gR*.6)*5.)*.20;}`),
// ---- Dona Wa
latao: mat(/* glsl */`void mat(vec3 p,vec2 q,float id,out Ma m){vec2 g=q*8.;g.x+=.5*mod(floor(g.y),2.);vec2 u=fract(g)-.5;float r=length(u);float an=.5+.5*sin(r*55.);m.h=.004*an*step(r,.52);m.c=vec3(.150,.095,.036)*(.65+.35*an)*(.7+.5*n(p*4.));m.mt=.9;m.br=.45;m.e=vec3(1.,.45,.10)*.025;float a=max(abs(q.x),abs(q.y));m.c*=mix(.45,1.,smoothstep(.25,.4,a));}`),
ceu: mat(/* glsl */`vec3 cor5(float i){return i<.5?vec3(1.,.06,.04):i<1.5?vec3(1.,.62,.05):i<2.5?vec3(.05,.80,.25):i<3.5?vec3(.06,.30,1.):vec3(.95,.92,.85);}
void mat(vec3 p,vec2 q,float id,out Ma m){vec2 w=q+.05*vec2(n(p*7.),n(p*7.+4.));vec3 c=cel(w*3.3+id*7.,5.);float ti=h(vec3(c.yz,id));vec2 di=vec2(h(vec3(c.yz,1.)),h(vec3(c.yz,2.)))-.5;float ju=smoothstep(.10,.035,c.x);m.h=(1.-ju)*(.030+dot(q,di)*.16);m.c=mix(vec3(.018,.022,.060),vec3(.060,.070,.150),ti)*(.8+.4*n(p*12.));m.c=mix(m.c,vec3(.30,.27,.22),ju);m.br=.95;m.mt=ju*.6;vec2 g=q*24.;vec3 s=h3(vec3(floor(g),id));float es=smoothstep(.20,.0,length(fract(g)-.5-(s.xy-.5)*.5))*step(.90,s.z);float k=floor(h(vec3(c.yz,id+3.))*4.99);float on=.55+.45*sin(t*1.4+k*1.3+ti*9.);m.e=vec3(.8,.85,1.)*es*(1.-ju)*(.5+.5*sin(t*3.+s.x*30.))+cor5(k)*(smoothstep(.060,.010,c.x)*1.35+exp(-c.x*22.)*.16)*on*mix(.55,1.,jc(q));}`),
};
