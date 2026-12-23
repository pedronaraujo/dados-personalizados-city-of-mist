// Efeitos dos conjuntos (GLSL), versão 2.
//
// Tudo é calculado no espaço do objeto, com o dado normalizado para raio ~1, e
// em cor linear. Entradas de cada efeito:
//   P  ponto na superfície      D  direção do olhar (câmera → ponto)
//   N  normal da superfície     C  câmera      U  "para cima" da tela
//   W  "para cima" do mundo
// Os planos das faces (uDrcPl) vêm da geometria real do dado: o raio refrata na
// entrada, atravessa o dado e encontra as faces de trás, como numa gema.

export const GLSL = {
/* ------------------------------------------------------------------ base -- */
lib: /* glsl */`
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 ROT=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm2(vec3 p){return n(p)*.66+n(ROT*p*2.03+3.1)*.34;}
float fbm3(vec3 p){float a=n(p)*.56;p=ROT*p*2.02+3.1;a+=n(p)*.29;p=ROT*p*2.03+1.7;return a+n(p)*.15;}
float sat(float x){return clamp(x,0.,1.);}
float ease2(float x){x=sat(x);return x*x*(3.-2.*x);}
vec3 rainbow(float x){return .5+.5*cos(6.28318*(x+vec3(0.,.33,.67)));}

// Estúdio de luz (direção no mundo): janela difusa, faixa lateral e céu suave.
float lamp(vec3 d,vec3 L,vec2 sz,float soft){vec3 X=normalize(cross(vec3(.02,1.,.05),L)),Y=cross(L,X);float c=dot(d,L);if(c<.05)return 0.;
vec2 q=abs(vec2(dot(d,X),dot(d,Y))/c)-sz;return smoothstep(soft,-soft,max(q.x,q.y));}
vec3 env(vec3 d){
vec3 c=mix(vec3(.006,.007,.010),vec3(.045,.052,.070),smoothstep(-.5,1.,d.y));
vec3 L=normalize(vec3(-.62,.66,-.5));float w=lamp(d,L,vec2(.34,.26),.035);
c+=vec3(3.6,3.7,3.9)*w;
c+=vec3(1.5,1.25,1.)*lamp(d,normalize(vec3(.86,.42,.3)),vec2(.1,.62),.06);
c+=vec3(.5,.62,.9)*lamp(d,normalize(vec3(.1,.3,.95)),vec2(.8,.1),.09);
return c;}
float gloss=1.;
vec3 envO(vec3 d){return env(normalize(drcM*d))*gloss;}
float fres(vec3 D,vec3 N){float c=1.-sat(-dot(D,N));float c2=c*c;return .045+.955*c2*c2*c;}

// Raio dentro do poliedro (planos escalados por s): entrada, saída e normais.
bool slab(vec3 o,vec3 d,float s,out float t0,out float t1,out vec3 n0,out vec3 n1){t0=-9.;t1=9.;n0=-d;n1=d;
if(uDrcNp<3.5){float b=dot(o,d),c=dot(o,o)-.81*s*s,q=b*b-c;if(q<0.)return false;q=sqrt(q);t0=-b-q;t1=-b+q;n0=normalize(o+d*t0);n1=normalize(o+d*t1);return true;}
for(int i=0;i<20;i++){if(float(i)>=uDrcNp)break;vec4 pl=uDrcPl[i];float c=dot(pl.xyz,d),q=(pl.w*s-dot(pl.xyz,o))/(abs(c)<1e-4?1e-4:c);
if(c<0.){if(q>t0){t0=q;n0=pl.xyz;}}else if(q<t1){t1=q;n1=pl.xyz;}}
return t1>t0;}
// Distância da aresta mais próxima, para um ponto numa face.
float edge(vec3 x,vec3 nf,float s){if(uDrcNp<3.5)return 1.;float m=9.;for(int i=0;i<20;i++){if(float(i)>=uDrcNp)break;vec4 pl=uDrcPl[i];if(dot(pl.xyz,nf)>.995)continue;m=min(m,pl.w*s-dot(pl.xyz,x));}return max(m,0.);}
float inr(){if(uDrcNp<3.5)return .9;float m=9.;for(int i=0;i<20;i++){if(float(i)>=uDrcNp)break;m=min(m,uDrcPl[i].w);}return m;}

// Luz que atravessa a gema: um caminho por cor (dispersão), com reflexão interna.
float gemRay(vec3 P,vec3 D,vec3 N,float ior,int ch,out float ed){
vec3 r=refract(D,N,1./ior);float t0,t1;vec3 a,b;slab(P,r,1.,t0,t1,a,b);vec3 x=P+r*max(t1,0.);ed=edge(x,b,1.);
vec3 o=refract(r,-b,ior);if(dot(o,o)<.01){r=reflect(r,-b);slab(x+r*.002,r,1.,t0,t1,a,b);x+=r*max(t1,0.);ed=min(ed,edge(x,b,1.));o=refract(r,-b,ior);if(dot(o,o)<.01)o=reflect(r,-b);}
vec3 e=envO(o);return ch==0?e.r:ch==1?e.g:e.b;}
vec3 gem(vec3 P,vec3 D,vec3 N,float ior,float disp,out vec3 lines){float a,b,c;
vec3 g=vec3(gemRay(P,D,N,ior-disp,0,a),gemRay(P,D,N,ior,1,b),gemRay(P,D,N,ior+disp,2,c));
vec3 e=vec3(a,b,c);lines=smoothstep(vec3(.035),vec3(.0),e)+smoothstep(vec3(.13),vec3(.0),e)*.10;return g;}

// Purpurina: lascas espelhadas que piscam quando a luz bate de frente.
vec4 flakes(vec3 p,vec3 V,float sc,float dens){vec3 g=p*sc,id=floor(g),r=h3(id);if(r.x>dens)return vec4(0.);
vec3 q=fract(g)-(r.yzx*.5+.25);vec3 m=normalize(h3(id+7.3)-.5);float d=length(q)*(1.+.5*abs(dot(normalize(q+1e-4),m)));
float a=abs(dot(m,normalize(V+vec3(.5*sin(t*.9+r.y*6.),.5*cos(t*.7+r.z*6.),.4*sin(t*.5)))));float f=pow(a,18.);
return vec4(r,smoothstep(.24,.06,d)*(.10+3.2*f));}
float stars(vec3 p,float sc,float th,float sp){vec3 g=p*sc,id=floor(g);float r=h(id);if(r<th)return 0.;float d=length(fract(g)-(h3(id+3.)*.6+.2));
float tw=pow(.5+.5*sin(t*sp*(1.+r*2.)+r*60.),3.);return smoothstep(.22,0.,d)*(.25+1.6*tw);}
`,


/* correntes que envolvem o dado: 4 voltas em diagonal, um losango livre em cada face */
correnteLib: /* glsl */`
float volta(vec3 P){float a=abs(dot(P,vec3(.5774))),b=abs(dot(P,vec3(.5774,.5774,-.5774))),c=abs(dot(P,vec3(.5774,-.5774,.5774))),d=abs(dot(P,vec3(-.5774,.5774,.5774)));return min(min(a,b),min(c,d));}
float sombraDensa(vec3 P){vec3 a=abs(P);float q=(a.x+a.y+a.z-max(a.x,max(a.y,a.z)))*.7071;return 1.-.72*smoothstep(.29,.37,q);}
float sombraCorrente(vec3 P,float k){float d=volta(P);return 1.-k*(.80*smoothstep(.10,.03,d)+.35*smoothstep(.24,.06,d));}
`,
/* --------------------------------------------- Logos: a Kombi ------------ */
kombiLib: /* glsl */`
float rb(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float rb2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
const float RX=.60;
float roda(vec3 p){vec3 q=vec3(abs(p.x)-RX,p.y+.33,abs(p.z)-.335);vec2 d=vec2(length(q.xy)-.165,abs(q.z)-.055);return length(max(d,0.))+min(max(d.x,d.y),0.)-.02;}
float corpo(vec3 p){float y=p.y-.07;p.z*=1.+.16*max(y,0.);p.x*=1.+.05*max(y,0.);float d=rb(vec3(p.x,y,p.z),vec3(1.,.40,.40),.17);
float arco=length(vec2(abs(p.x)-RX,p.y+.33))-.215;d=max(d,-max(arco,.25-abs(p.z)));return d;}
float parachoque(vec3 p){return min(rb(vec3(abs(p.x)-1.02,p.y+.245,p.z),vec3(.045,.045,.41),.03),rb(vec3(p.x,p.y+.31,p.z),vec3(.93,.03,.33),.02));}
float espelho(vec3 p){return length(vec3(p.x-.80,(p.y-.20)*.75,abs(p.z)-.47))-.055;}
float mapa(vec3 p){return min(min(corpo(p),roda(p)),min(parachoque(p),espelho(p)));}
float lotus(vec2 p){float m=1.;for(int i=0;i<5;i++){float a=(float(i)-2.)*.52;float c=cos(a),s=sin(a);vec2 q=vec2(c*p.x-s*p.y,s*p.x+c*p.y);q.y-=.5;float w=length(vec2(abs(q.x)+.34,q.y))-.60;m=min(m,abs(w)-.022);}return m;}
vec3 tinta(vec3 p,vec3 nn,out float luz,out float met){luz=0.;met=0.;
if(roda(p)<.012){float r=length(vec2(abs(p.x)-RX,p.y+.33));met=step(r,.105);vec3 c=mix(vec3(.012),vec3(.42,.40,.36),met);c*=1.-.8*smoothstep(.012,.0,abs(r-.108));return c;}
if(parachoque(p)<.012||espelho(p)<.012){met=1.;return vec3(.42,.40,.35);}
bool frente=nn.x>.55,tras=nn.x<-.55;float cinta=.10;if(frente)cinta=.10-.34*(1.-sat(abs(p.z)/.40));
vec3 am=vec3(.93,.47,.018),cr=vec3(.46,.40,.28);vec3 c=mix(am,cr,smoothstep(-.006,.006,p.y-cinta));
c=mix(c,vec3(.9,.82,.6),smoothstep(.018,.010,abs(p.y-cinta)));c*=1.-.7*smoothstep(.008,.0,abs(abs(p.y-cinta)-.020));
float w=1.;
if(frente){float f=length(vec2(abs(p.z)-.27,p.y+.075));if(f<.098){luz=1.;met=step(.078,f);return met>.5?vec3(.5,.47,.4):vec3(1.,.86,.55);}
w=rb2(vec2(abs(p.z)-.165,p.y-.27),vec2(.148,.105),.04);float lt=lotus((p.zy-vec2(0.,-.10))*7.5+vec2(0.,.5));c=mix(c,vec3(.95,.86,.62),smoothstep(.05,.0,lt)*step(abs(p.z),.14));
float s=length(vec2(abs(p.z)-.31,p.y+.19))-.025;if(s<0.){luz=.35;return vec3(1.,.25,.02);}}
else if(tras){w=rb2(vec2(p.z,p.y-.27),vec2(.27,.10),.05);float s=length(vec2(abs(p.z)-.32,(p.y+.08)*.6))-.035;if(s<0.){luz=.7;return vec3(1.,.03,.01);}}
else if(abs(nn.y)<.6){float x=p.x+.02;float ce=clamp(floor((x+.88)/.44),0.,3.)*.44-.66;w=rb2(vec2(x-ce,p.y-.265),vec2(.185,.112),.05);
float porta=min(abs(p.x-.42),abs(p.x+.02));c*=1.-.75*smoothstep(.012,.0,porta)*step(-.26,p.y)*step(p.y,.36);
c=mix(c,vec3(.03,.012,.0),smoothstep(.05,.0,lotus(vec2(p.x+.38,p.y+.21)*vec2(5.2,5.2)))*step(abs(p.x+.38),.24)*.95);c=mix(c,vec3(.03,.012,.0),smoothstep(.008,.0,abs(p.y+.245+.006*sin(p.x*70.)))*step(abs(p.x+.38),.17)*.8);
c=mix(c,vec3(.4,.38,.33),smoothstep(.012,.0,rb2(p.xy-vec2(.50,.03),vec2(.045,.012),.01)));}
if(w<.016){c=mix(vec3(.02,.016,.01),c,smoothstep(.004,.016,w));if(w<0.){luz=.42;met=.5;float cort=smoothstep(.0,.03,abs(fract(p.x*4.5)-.5)-.06);c=mix(vec3(.55,.20,.03),vec3(1.,.55,.13),smoothstep(.16,.36,p.y))*(.6+.4*cort);}}
return c;}
// Morro iluminado à noite, com a igreja no alto (coordenadas de tela, em raios do dado)
float casas(vec2 q,float esc,float sem,out float ac){vec2 g=q*esc;g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),f=fract(g)-.5;vec3 r=h3(vec3(id,sem));f-=(r.xy-.5)*.25;
ac=step(.47,r.z)*smoothstep(.05,.0,rb2(f,vec2(.13,.19),.02))*(.55+.6*r.x)*(.82+.18*sin(t*(1.+r.y*3.)+r.x*40.));return .35+.65*r.y;}
vec3 morro(vec2 q){float x=q.x+t*.012;float hl=.16+.20*exp(-pow((q.x-.08)/.34,2.))+.05*(n(vec3(x*7.,2.,1.))-.5)+.035*floor(n(vec3(floor(x*17.),4.,1.))*3.)/3.;
vec3 ceu=mix(vec3(.050,.030,.022),vec3(.012,.012,.024),smoothstep(.1,.8,q.y));ceu+=vec3(.10,.062,.035)*smoothstep(.45,.8,fbm2(vec3(q*2.6+vec2(t*.03,0.),t*.02)));
vec2 k=(q-vec2(.10,.355))*1.05;float ig=min(rb2(k-vec2(0.,.03),vec2(.085,.055),.0),min(rb2(vec2(abs(k.x)-.105,k.y-.05),vec2(.026,.095),.0),max(abs(k.x)*.9+k.y-.165,-k.y+.05)));ig=min(ig,max((abs(abs(k.x)-.105))*2.6+k.y-.215,-k.y+.12));
vec3 c=mix(ceu+vec3(.34,.16,.04)*exp(-max(ig,0.)*16.)*.5,vec3(.055,.030,.012),smoothstep(.006,.0,ig));c+=vec3(1.4,.75,.2)*(smoothstep(.016,.008,length(k-vec2(0.,.085)))+smoothstep(.010,.004,length(vec2(abs(k.x)-.105,k.y-.095)))+smoothstep(.016,.008,rb2(k-vec2(0.,.0),vec2(.012,.03),.01)));
float a1,a2;float e1=casas(vec2(x,q.y),9.,1.,a1),e2=casas(vec2(x*1.1+3.,q.y),14.,7.,a2);float fr=smoothstep(.004,-.004,q.y-hl);
vec3 m=vec3(.050,.026,.013)*e2+vec3(1.25,.60,.12)*a2*.8;float baixo=smoothstep(.10,.0,q.y-hl*.45);m=mix(m,vec3(.075,.036,.016)*e1+vec3(1.5,.72,.15)*a1,baixo);
return mix(c,m,fr);}
`,
kombi: /* glsl */`
vec3 r=refract(D,N,1./1.22);float t0,t1;vec3 n0,n1;slab(P,r,1.,t0,t1,n0,n1);t1=clamp(t1,.02,2.4);
vec3 Z=normalize(C),Y=normalize(U-Z*dot(U,Z)),X=cross(Y,Z);float dim=uDrcCoat;
// Diorama preso ao olhar, como num giroscópio: a Kombi fica em pé com qualquer face para cima.
float pt=.40;vec3 ku=normalize(Y*cos(pt)+Z*sin(pt)),kf=normalize(Z*cos(pt)-Y*sin(pt));float ps=.62+.38*sin(t*.55)+boost*.25*sin(t*3.);vec3 L=X*cos(ps)+kf*sin(ps),S=cross(L,ku);
float K=.475;vec3 ctr=-Y*.285+Z*.10;float bal=.012*sin(t*9.)*sin(t*2.3)+.02*amp*sin(t*17.);
vec3 o=P-ctr;vec3 ro=vec3(dot(o,L),dot(o,ku)-bal*.5,dot(o,S))/K,rdl=vec3(dot(r,L),dot(r,ku),dot(r,S));float TM=t1/K;
// Fundo: morro à noite e rua molhada
vec3 xf=P+r*t1;vec2 qs=vec2(dot(xf,X),dot(xf,Y));vec3 fundo=morro(qs+vec2(0.,.06))*(1.-dim*.75);float tc=1e3;
float tg=(-.50-ro.y)/min(rdl.y,-1e-3);if(rdl.y<-.01&&tg<TM&&tg>-.05){vec3 g=ro+rdl*tg;vec3 chao=vec3(.030,.020,.016)*(.6+.8*n(vec3(g.xz*vec2(9.,9.)+vec2(t*4.,0.),1.)));
float fx=smoothstep(.05,.03,abs(g.z-.95))*step(.45,fract(g.x*.8+t*.8));chao+=vec3(.55,.36,.10)*fx*.5;float poca=smoothstep(.5,.62,n(vec3(g.xz*2.+vec2(t*.9,0.),8.)));
chao+=vec3(.30,.13,.02)*poca*(.25+.4*n(vec3(g.x*3.,g.z*16.,t)))*(1.-dim*.8);float sb=rb2(g.xz,vec2(.98,.40),.2);chao*=mix(.12,1.,smoothstep(-.05,.30,sb));
float lx=g.x-1.;float fch=smoothstep(.0,.25,lx)*smoothstep(1.9,.2,lx)*smoothstep(.45+lx*.35,.1,abs(g.z));chao+=vec3(1.1,.72,.28)*fch*(.32+boost*.7)*(1.-dim);
float dg=length(g.xz);fundo=mix(chao,fundo,smoothstep(1.25,1.9,dg));tc=tg;}
col=fundo;
// Kombi
float b=dot(ro,rdl),cq=dot(ro,ro)-1.45,hq=b*b-cq;float far=(1.-dim)*(1.+boost*1.6);bool ac=false;float mn=1.;
if(hq>0.){hq=sqrt(hq);float s=max(-b-hq,0.),fim=min(min(-b+hq,TM),tc+.02);
for(int i=0;i<44;i++){vec3 p=ro+rdl*s;float d=mapa(p);if(s>.02)mn=min(mn,d);if(d<.0035){ac=true;break;}s+=d*.9;if(s>fim)break;}
if(ac){vec3 p=ro+rdl*s;vec2 e=vec2(.006,-.006);vec3 nn=normalize(e.xyy*mapa(p+e.xyy)+e.yyx*mapa(p+e.yyx)+e.yxy*mapa(p+e.yxy)+e.xxx*mapa(p+e.xxx));
float lz,mt;vec3 c=tinta(p,nn,lz,mt);
vec3 lp=normalize(vec3(dot(-X*.55+Y*.75+Z*.45,L),dot(-X*.55+Y*.75+Z*.45,ku),dot(-X*.55+Y*.75+Z*.45,S)));float df=dot(nn,lp);float tom=.20+.42*smoothstep(-.02,.06,df)+.55*smoothstep(.50,.60,df);
float su=n(p*vec3(7.,5.,7.));tom*=mix(1.,.78,smoothstep(.55,.7,su)*smoothstep(.1,-.4,p.y));
vec3 rf=reflect(rdl,nn);float br=pow(max(dot(rf,lp),0.),24.);float cu=.5+.5*rf.y;
vec3 q=c*tom*vec3(1.25,1.02,.80)+mt*vec3(.9,.75,.5)*smoothstep(.45,.75,cu)*.35+vec3(1.,.82,.55)*br*(.35+mt*.8);
q+=c*lz*(lz>.9?3.2*(1.-mt)*far:lz*1.6*(1.-dim*.92));
float gz=-dot(nn,rdl);q*=smoothstep(.10,.30,gz)*.92+.08;                       // traço de nanquim no contorno
q+=vec3(1.,.55,.18)*pow(1.-sat(gz),3.)*.0;col=q*(1.-dim*.45);}
else col*=smoothstep(.0,.030,mn);}
// Faróis: halo e facho no ar úmido
for(int i=0;i<2;i++){vec3 f=vec3(1.0,-.075,i==0?.27:-.27);vec3 v=f-ro;float s=max(dot(v,rdl),0.);float d=length(v-rdl*s);float vis=sat(rdl.x*-1.6+.25);
col+=vec3(1.,.70,.30)*(exp(-d*d*160.)*1.8+exp(-d*7.)*.34)*vis*far;
vec3 w=ro-f;float bb=rdl.x,dd=dot(w,rdl),ee=w.x;float den=max(1.-bb*bb,.02);float sc=(bb*ee-dd)/den,tcx=(ee-bb*dd)/den;tcx=clamp(tcx,0.,1.6);sc=max(tcx*bb-dd,0.);float dl=length(ro+rdl*sc-(f+vec3(tcx,0.,0.)));
col+=vec3(1.,.68,.30)*exp(-dl/(.045+tcx*.16)*1.7)*exp(-tcx*1.3)*.24*far*(ac?.45:1.);}
// Névoa quente e poeira na luz
col+=vec3(.20,.09,.02)*smoothstep(.45,.8,fbm2(vec3(qs*2.2-vec2(t*.10,0.),t*.08)))*.16*(1.-dim*.7);
vec4 pz=flakes(P+r*.25-Y*t*.03,D,13.,.10);col+=vec3(1.,.75,.35)*pz.a*.8*(1.-dim);
// Vidro âmbar
vec3 ln;vec3 g=gem(P,D,N,1.45,.02,ln);col+=ln*vec3(1.,.62,.20)*.10*(1.-dim*.6)+g*vec3(.20,.13,.06)*.10;
float ed=edge(P,N,1.);col+=vec3(1.,.55,.14)*(exp(-ed*30.)*.42+exp(-ed*8.)*.03)*(1.-dim*.6);
float F=fres(D,N);col+=envO(reflect(D,N))*(F+.03);
if(dim>0.){col*=1.-dim*.25;col*=sombraCorrente(P,dim);}
return vec4(col,1.);
`,
/* --------------------------------------------- Mythos: Fenrir preso ------ */
fenrir: /* glsl */`
float livre=uDrcHard,pres=uDrcCoat;vec3 r=refract(D,N,1./1.25);float t0,t1;vec3 n0,n1;slab(P,r,.97,t0,t1,n0,n1);t0=max(t0,0.);t1=max(t1,t0+.02);
vec3 Z=normalize(C),Y=normalize(U-Z*dot(U,Z)),X=cross(Y,Z);float fu=.25+boost*.35+livre*.38-pres*.38;
// Espírito: fios de fogo frio girando em volta de um centro escuro
vec3 acc=vec3(0.);float tr=1.;float st=(t1-t0)/18.;float jit=.5;
for(int k=0;k<18;k++){vec3 p=P+r*(t0+st*(float(k)+.1+.8*jit));float R=length(p);float an=t*(.35+boost)+R*2.6;float cs=cos(an),sn=sin(an);vec3 w=vec3(dot(p,X)*cs-dot(p,Y)*sn,dot(p,X)*sn+dot(p,Y)*cs,dot(p,Z));
vec3 wv=vec3(n(w*2.2+t*.35),n(w*2.2+7.-t*.3),n(w*2.2-5.))-.5;float m=n(w*2.+wv*2.6-Y*t*.5);float fio=pow(1.-abs(2.*m-1.),9.);float nev=smoothstep(.45,.85,n(w*1.6+wv*1.5+3.));
float cx=smoothstep(.15,.62,R);vec3 c=vec3(.03,.95,.80)*fio*3.4*(.2+cx)+vec3(.0,.05,.055)*nev*.8;c+=vec3(.55,1.,.95)*pow(fio,3.)*2.2;
acc+=tr*c*st*fu*1.5;tr*=1.-min(st*(1.6+nev*2.6+fio),.9);}
col=acc+vec3(.004,.012,.014);
// Olhos do lobo no escuro, espreitando atrás do número
float pis=smoothstep(.0,.07,abs(fract(t*.19)-.5)-.006);float ab=mix(pis,1.,max(boost,livre))*(1.-pres*.9);vec3 xo=P+r*min(.45,t1*.6);vec2 q=vec2(dot(xo,X)+.03*sin(t*.6),dot(xo,Y)-.13-.015*sin(t*.9));
float lado=q.x<0.?-1.:1.;vec2 e=vec2(abs(q.x)-.27,q.y);e=vec2(e.x*.94+e.y*.34,e.y*.94-e.x*.34);float olho=length(vec2(e.x*.62,e.y/max(ab,.05)))-.050;float pup=smoothstep(.018,.008,abs(e.x+.01*lado))*.0;
col+=(vec3(.75,1.,.97)*smoothstep(.012,-.012,olho)*2.6+vec3(.02,.85,.74)*exp(-max(olho,0.)*17.)*.75)*ab*(1.-pup)*(.8+.35*fu);
// Pedra negra rachada, com o espírito vazando
float ra=1.-abs(2.*n(P*3.4+wrap3(P))-1.);float rc=smoothstep(.955,.995,ra);col+=vec3(.05,1.,.86)*rc*(.35+fu*.75)*(.6+.4*sin(t*2.+P.x*5.));
float ed=edge(P,N,1.);col+=vec3(.03,.72,.64)*(exp(-ed*34.)*.45+exp(-ed*7.)*.06)*fu;
float F=fres(D,N);col+=envO(reflect(D,N))*(F*.7+.012);
col*=mix(uDrcNp>5.5&&uDrcNp<6.5?sombraDensa(P):1.,1.,livre);col*=1.-pres*.30;
return vec4(col,1.);
`,
fenrirLib: /* glsl */`
vec3 wrap3(vec3 p){return vec3(n(p*2.1+3.),n(p*2.1-4.),n(p*2.1+9.))*1.3;}
`,
};
