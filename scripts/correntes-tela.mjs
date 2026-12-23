// Falha crítica (1 e 1) do Fenrir: correntes cruzam a tela até não sobrar nada, apertam e se recolhem.
import { GLSL } from "./glsl.mjs";
const RUIDO = GLSL.lib.slice(0, GLSL.lib.indexOf("// Estúdio"));
export const DUR_CORRENTES = 6.0;
/** Momento em que a tela está toda coberta: é quando os dados trocam de lugar por trás. */
export const COBERTA = 2.65;
export const FS_CORRENTES = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 sai; uniform sampler2D uCena; uniform float e, uAsp, uTransp;
float t;
${RUIDO}
const int NC=32;
// Uma corrente: (ângulo, distância do centro, meia largura, instante em que entra)
vec4 fio(int i,out float sg){float f=float(i);vec3 r=h3(vec3(f,3.,7.)),q=h3(vec3(f,11.,2.));sg=q.x<.5?-1.:1.;
if(i<4){// as quatro grossas, que fecham tudo
float k=f-1.5;return vec4((mod(f,2.)<.5?.42:-.50)+(r.x-.5)*.1,k*.62*(mod(f,2.)<.5?1.:-1.),.185,2.05+f*.13);}
float g=f-4.;float fam=mod(g,2.);float n1=floor(g*.5);return vec4((fam<.5?.62:-.66)+(r.x-.5)*.16,(n1-6.5)*.262+(r.y-.5)*.06,.115+.022*r.z,.42+1.62*pow(q.y,.72));}
float estadio(vec2 p,float L){p.x-=clamp(p.x,-L,L);return length(p);}
// Elos: altura (0 a 1) e normal; os pares deitados, os ímpares de lado.
bool elos(vec2 p,float w,out vec3 nn,out float alt,out float id){float ps=w*2.05;float c=p.x/ps;bool ok=false;alt=-1.;nn=vec3(0.,0.,1.);id=0.;
for(int j=-1;j<=1;j++){float k=floor(c+.5)+float(j);vec2 q=vec2(p.x-k*ps,p.y);float par=mod(k,2.);float tb=w*.27;float d,H;vec2 g;
if(par<.5){float L=w*.62,R=w*.72;vec2 b=q;b.x-=clamp(b.x,-L,L);float l=length(b);d=abs(l-R);g=b/max(l,1e-4)*sign(l-R);H=.45;}
else{vec2 b=q;b.x-=clamp(b.x,-w*1.18,w*1.18);d=length(b);g=b/max(d,1e-4);H=.55+.55*cos(clamp(q.x/(w*1.4),-1.57,1.57));}
if(d<tb){float z=sqrt(1.-d*d/(tb*tb));float a=H+z*.45-(par<.5?.55*smoothstep(w*.5,w*1.2,abs(q.x))*.6:0.);if(a>alt){alt=a;nn=normalize(vec3(g*d/tb,z+.05));id=k;ok=true;}}}
return ok;}
void main(){t=e;vec2 p=(vUv*2.-1.)*vec2(uAsp,1.);float tr=0.;for(int i=0;i<4;i++){float x=e-2.17-float(i)*.13;if(x>0.)tr+=exp(-x*10.);}tr+=.25*smoothstep(.4,1.8,e)*step(e,2.1);
vec2 tre=(vec2(n(vec3(e*37.,1.,1.)),n(vec3(e*37.,5.,2.)))-.5)*tr*.075;p+=tre;
vec2 uv=clamp(vUv+tre*.5/vec2(uAsp,1.),0.,1.);vec3 orig=texture(uCena,uv).rgb;vec3 c=uTransp>.5?vec3(0.):orig*orig;
float esc=smoothstep(.0,2.3,e)*(1.-smoothstep(4.5,5.7,e));c*=1.-.92*esc;
// Por trás das correntes: o escuro e os olhos dele, que se fecham
float pre=smoothstep(2.3,2.6,e)*(1.-smoothstep(4.3,4.6,e));vec3 tras=vec3(.0,.010,.011);float fe=1.-smoothstep(3.45,3.85,e);
for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 q=p-vec2(s*.44,.16);q*=mat2(.95,s*-.31,s*.31,.95);float o=length(vec2(q.x*.55,q.y/max(fe,.03)))-.115;tras+=(vec3(.55,1.,.95)*smoothstep(.02,-.03,o)*2.6+vec3(.02,.75,.66)*exp(-max(o,0.)*5.)*.75)*smoothstep(.0,.25,fe);}
c=mix(c,tras,pre);
float som=1.,cob=0.;vec3 L=normalize(vec3(-.5,.65,.62));
for(int i=0;i<NC;i++){float sg;vec4 f=fio(i,sg);float x=e-f.w;if(x<=0.)continue;
float ca=cos(f.x),sa=sin(f.x);vec2 q=vec2(ca*p.x+sa*p.y,-sa*p.x+ca*p.y-f.y)*vec2(sg,1.);if(abs(q.y)>f.z*2.6)continue;
// entra num estalo; na saída escorre pela própria direção, cada uma no seu tempo
float cab=mix(-3.1,3.4,1.-pow(1.-clamp(x/.26,0.,1.),2.2));float vi=x<1.?exp(-x*7.)*sin(x*46.)*.10:0.;q.y-=vi*sin((q.x+3.)*1.1);
float sx=4.15+.75*fract(float(i)*.618);float ds=e>sx?pow(e-sx,2.)*8.5:0.;float cau=-3.4+ds;float s=q.x-min(cab,3.4)-ds;
if(q.x>cab||q.x<cau)continue;
float ten=1.+.03*sin(e*3.+float(i));vec3 nn;float alt,id;
if(elos(vec2(s*ten+float(i)*.37,q.y),f.z,nn,alt,id)){
vec3 N=vec3(ca*nn.x*sg-sa*nn.y,sa*nn.x*sg+ca*nn.y,nn.z);float df=max(dot(N,L),0.);vec3 R=reflect(vec3(0.,0.,-1.),N);float sp=pow(max(dot(R,L),0.),22.);
float fer=n(vec3(s*17.,q.y*17.,float(i)));vec3 b=mix(vec3(.085,.095,.105),vec3(.15,.080,.045),smoothstep(.50,.78,n(vec3(s*5.,q.y*5.,float(i)+9.)))*.85)*(.65+.7*fer);
vec3 k=b*(.16+1.25*smoothstep(.18,.30,df)*.55+df*.95)+vec3(1.,.97,.9)*sp*.62+vec3(.03,.42,.38)*pow(1.-nn.z,2.)*.42*(.4+fe*pre);
k*=smoothstep(.02,.34,nn.z)*.95+.05;k*=mix(.42,1.,smoothstep(.0,.9,alt));k+=vec3(1.,.55,.18)*exp(-x*16.)*.55;
c=k*som;cob=1.;break;}
// sombra da corrente de cima sobre as de baixo
som*=mix(1.,.40,smoothstep(f.z*2.4,f.z*.7,abs(q.y+f.z*.35))*smoothstep(cab,cab-.3,q.x));}
if(cob<.5)c*=mix(1.,som,.9);
c*=1.-.45*smoothstep(.8,2.1,length(p))*esc;
c+=vec3(1.,.72,.40)*tr*.018;c=max(c,0.);c=mix(c,.6+.4*(1.-exp(-(c-.6)/.4)),step(.6,c));vec3 fim=sqrt(c);
float en=smoothstep(0.,.12,e)*(1.-smoothstep(5.7,6.,e));
if(uTransp>.5){float al=clamp(max(max(cob,pre),max(esc*.92,1.-som)),0.,1.)*en;sai=vec4(min(fim*en,vec3(al)),al);}else sai=vec4(mix(texture(uCena,vUv).rgb,fim,en),1.);}`;
