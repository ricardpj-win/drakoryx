// Pterosaurios y otros vecinos del Cretácico, con proporciones tomadas de sus esqueletos:
// tronco pequeño, metacarpo y cuarto dedo larguísimos, tres dedos con garra, membrana hasta el tobillo.
import {ARCH,K} from './gen.js';
const {C,Tb,E,poly,rot,sheet,ARM,DK,HORN,GLOW,SK,V,add,lerp,cl,sst}=K,{sin,cos,PI,min,max,abs}=Math;
const mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],hx=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);
const wv=(x,y)=>{const h=(a,b)=>{const s=sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},X=Math.floor(x),Y=Math.floor(y),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y);return lerp(lerp(h(X,Y),h(X+1,Y),u),lerp(h(X,Y+1),h(X+1,Y+1),u),v)};
/** medidas comunes a la malla y a la caja */
const MP=p=>{const W=p.W??9,f=p.fat??1,nk=p.nk??1,hs=p.hs??1,hl=(p.hl??1)*hs,sh=[.36*f,.34*f,-.62],hb=[0,.34+.34*nk+(nk>1.6?.35:0),-1.15-1.15*nk];return{W,f,nk,hs,hl,sh,hb,tip:[0,hb[1]-.12*hl,hb[2]-3.3*hl],
  el:[W*.15,.52,-.02],wr:[W*.355,.62,-.92],kn:[W*.575,.50,-.98],ft:[W*1.0,.04,W*.175],an:[.55*f+.12,-.06,2.75]}};
ARCH.ptero={box:p=>{const q=MP(p),cr=p.crest==='sail'?2.7*q.hs*(p.cs??1):p.crest==='spar'?3.4*q.hs:p.crest==='blade'?1.75*q.hs*(p.cs??1):.75*q.hs;return[[0,-.95*q.f-.2,q.tip[2]-.2],[q.ft[0]+.25,max(1.05,q.hb[1]+.45*q.hs+cr)+.1,3.75]]},
  detail:p=>{const q=MP(p),cr=p.crest==='sail'?2.7*q.hs*(p.cs??1):p.crest==='spar'?3.4*q.hs:p.crest==='blade'?1.75*q.hs*(p.cs??1):.7*q.hs;return[{lo:[0,q.hb[1]-.75*q.hs-.3*q.hl,q.tip[2]-.12],hi:[.55*q.hs,q.hb[1]+.4*q.hs+cr,q.hb[2]+(p.crest==='blade'?1.9*(p.cs??1):p.crest==='spar'?1.7:.55)*q.hs+.1],k:3.2}]},
  // lomo oscuro, vientre claro, antifaz y barrado en la nuca
  tint(p,x,y,z,nx,ny,nz,c,vn){const q=MP(p),d=hx(p.back||p.cols[2]),u=hx(p.under||'e8dcc8'),n=vn(x*3+7,y*3,z*3,2),up=sst(-.1,.75,ny+.35*(n-.5));for(let i=0;i<3;i++)c[i]=lerp(c[i],d[i],up*.62);const be=sst(-.15,-.85,ny+.3*(n-.5));for(let i=0;i<3;i++)c[i]=lerp(c[i],u[i],be*.85);
    if(z>q.hb[2]+.2&&z<-.5&&abs(x)<.6){const b=sst(.55,.75,sin(z*9+n*2.6)*.5+.5)*.45*up;for(let i=0;i<3;i++)c[i]*=1-b}
    if(z<q.hb[2]+.15&&z>q.hb[2]-1.0*q.hl&&abs(x)<.6){const e=abs(y-(q.hb[1]+.05*q.hs+(z-q.hb[2])*.1)),m=sst(.15*q.hs,.05*q.hs,e+.06*(n-.5));for(let i=0;i<3;i++)c[i]=lerp(c[i],d[i]*.45,m*.8)}
    if(p.mask&&z<q.hb[2]+.4){const m=hx(p.mask),k=sst(q.hb[1]-.05,q.hb[1]+.3*q.hs,y+.2*(n-.5))*.8;for(let i=0;i<3;i++)c[i]=lerp(c[i],m[i],k)}},
  make(F,p){const q=MP(p),{W,f,nk,hs,hl,sh,hb,tip,el,wr,kn,ft,an}=q;
    // tronco: quilla del esternón, notario, cadera estrecha
    Tb(F,[[0,.20*f,-1.0],[0,.10*f,-.35],[0,.10,.45],[0,.10,1.15],[0,.10,1.62]],[.40*f,.56*f,.44*f,.29*f,.10],.16,SK,[1,1.02,1]);
    E(F,[0,-.30*f,-.42],[.36*f,.36*f,.80],.2,SK,rot(.14));E(F,[0,-.46*f,-.62],[.09*f,.14*f,.46],.16,SK);E(F,[.24*f,.06,-.55],[.36*f,.42*f,.55],.2,SK,rot(0,0,-.35));   // pectorales
    E(F,[0,.50*f,-.35],[.17*f,.13*f,.75],.14,SK);for(let i=0;i<9;i++)E(F,[0,.62*f-.05*i*i*.02,-.75+i*.24],[.05,.04,.08],.05,SK);E(F,[0,.10,1.78],[.07,.05,.22],.06,SK);
    // cuello en S con musculatura y garganta
    const n1=[0,lerp(.28,hb[1],.30)+.10*nk,-1.0+(hb[2]+1.0)*.36],n2=[0,lerp(.28,hb[1],.78)+.12*nk,-1.0+(hb[2]+1.0)*.74],thin=nk>1.6?.74:1;Tb(F,[[0,.24*f,-.80],n1,n2,hb],[.40*f,.30*f*thin,.235*hs*thin,.25*hs],.16,SK,[.86,1,1],7);E(F,add(n1,[0,-.18,.05]),[.17*f,.20*f,.42*nk],.16,SK);
    // cráneo largo y ligero: fosa ante la órbita, quilla del pico y mandíbula aparte
    const B=(x,y,z)=>[hb[0]+x*hs,hb[1]+y*hs,hb[2]+z],bz=t=>-.18*hs-3.1*hl*t;
    C(F,B(0,.05,.10),B(0,.04,-.35*hs),.27*hs,.25*hs,.10,SK,[.72,1,1]);Tb(F,[B(0,.02,-.20*hs),B(0,-.02,bz(.22)),B(0,-.10,bz(.5)),B(0,-.17,bz(.8)),B(0,p.up?.02:-.22,bz(1))],[.245*hs,.205*hs,.135*hs,.08*hs,.022],.07,SK,[.62,1,1],8);
    Tb(F,[B(0,.05,bz(.12)),B(0,.0,bz(.4)),B(0,-.09,bz(.72)),B(0,p.up?.03:-.2,bz(1.02))],[.12*hs,.10*hs,.065*hs,.018],.03,HORN,[.66,1,1],8);   // estuche córneo
    const g=p.gape??.10,J=t=>B(0,-.27-.10*t-g*t*1.6,bz(t));Tb(F,[B(0,-.17,.02),J(.12),J(.42),J(.72),B(0,-.30-g*1.7+(p.up?.16:0),bz(.97))],[.13*hs,.115*hs,.085*hs,.055*hs,.016],.05,SK,[.74,1,1],8);Tb(F,[J(.34),J(.62),B(0,-.29-g*1.7+(p.up?.16:0),bz(.98))],[.08*hs,.06*hs,.016],.02,HORN,[.7,1,1],6);
    C(F,B(0,-.17,bz(.05)),B(0,-.26-g*.75,bz(.62)),.026*hs,.02*hs,.02,DK,[4.2,1,1],1);E(F,B(.17,-.13,bz(.02)),[.07*hs,.15*hs,.16*hs],.07,SK);
    E(F,B(.165,.075,-.36*hs),[.03*hs,.12*hs,.20*hs],.06,DK,rot(0,-.06),1);E(F,B(.150,.07,-.34*hs),[.062*hs,.078*hs,.080*hs],.01,GLOW);E(F,B(.200,.07,-.352*hs),[.022*hs,.042*hs,.040*hs],.006,DK);Tb(F,[B(.10,.18,-.62*hs),B(.185,.185,-.36*hs),B(.165,.12,-.06*hs)],[.026*hs,.042*hs,.026*hs],.03,SK);E(F,B(.13,.01,bz(.24)),[.03*hs,.055*hs,.22*hs],.04,DK,0,1);
    if(p.teeth)for(let i=0;i<15;i++){const t=.34+.63*i/14,l=(.09+.10*sin(PI*min(1,(t-.3)*1.35))+(i%2)*.04)*hs*p.teeth,w=lerp(.115,.03,t)*hs;C(F,B(w/hs,-.08-.13*t,bz(t)),B(w/hs*1.5,-.10-.13*t-l/hs,bz(t)-.07*hs),.021*hs,.005,.008,HORN);C(F,B(w/hs*.95,-.30-.1*t-g*t*1.6,bz(t-.02)),B(w/hs*1.4,-.27-.1*t-g*t*1.6+l/hs*.9,bz(t)-.06*hs),.019*hs,.005,.008,HORN)}
    // crestas
    const cs=p.cs??1;if(p.crest==='blade'){Tb(F,[B(0,.12,bz(.28)),B(0,.24,-.35*hs),B(0,.55*cs,.35*hs),B(0,1.05*cs,1.05*hs*cs),B(0,1.42*cs,1.62*hs*cs)],[.06*hs,.20*hs,.24*hs*cs,.16*hs*cs,.03],.07,ARM,[.24,1,1],8)}
    else if(p.crest==='sail'){for(let i=0;i<=22;i++){const t=i/22,h=(2.35*sin(PI*min(1,.10+.72*t))**.8)*cs;C(F,B(0,.05,lerp(-1.35,.15,t)*hs),B(0,.05+h,lerp(-1.15,.95,t)*hs),.08*hs,.07*hs,.06,ARM,[.55,1,1.4])}Tb(F,[B(0,.05,-1.4*hs),B(0,1.2*cs,-1.36*hs),B(0,2.3*cs,-1.0*hs)],[.06*hs,.05*hs,.02],.05,HORN,[.6,1,1],6);Tb(F,[B(0,.15,-.1*hs),B(0,.55,.6*hs),B(0,1.0,1.25*hs)],[.09*hs,.06*hs,.02],.05,HORN,[.5,1,1],6)}
    else if(p.crest==='spar'){Tb(F,[B(0,.15,-.35*hs),B(0,.55,.05*hs),B(0,1.6,.50*hs),B(0,3.2,.95*hs)],[.12*hs,.08*hs,.055*hs,.025],.05,ARM,[.6,1,1],7);Tb(F,[B(0,.62,.12*hs),B(0,.85,.8*hs),B(0,1.05,1.6*hs)],[.07*hs,.05*hs,.02],.05,ARM,[.6,1,1],6)}
    else if(p.crest==='keel'){E(F,B(0,.10,bz(.80)),[.045*hs,.30*hs*cs,.42*hs],.05,ARM);E(F,B(0,-.46-g,bz(.78)),[.04*hs,.24*hs*cs,.36*hs],.05,ARM)}
    else if(p.crest==='low')Tb(F,[B(0,.12,bz(.42)),B(0,.32*cs,-.6*hs),B(0,.42*cs,.15*hs),B(0,.30,.55*hs)],[.04*hs,.12*hs,.11*hs,.02],.06,ARM,[.35,1,1],6);
    // brazo: húmero corto con cresta deltopectoral, antebrazo musculado, metacarpo y dedo alar
    const el0=V(sh,el,.42);Tb(F,[[.12*f,.24*f,-.60],sh,add(el0,[0,.10,0]),el],[.34*f,.31*f,.215*f,.135],.13,SK);E(F,add(V(sh,el,.30),[0,.02,-.17]),[W*.055,.13*f,.20],.12,SK,rot(0,-.3));E(F,add(V(el,wr,.22),[0,.0,.02]),[W*.055,.125,.15],.1,SK,rot(0,.42));
    Tb(F,[el,add(V(el,wr,.5),[0,.02,-.02]),wr],[.135,.098,.092],.06,SK);E(F,wr,[.125,.095,.115],.05,SK);E(F,el,[.15,.115,.13],.06,SK);
    Tb(F,[wr,V(wr,kn,.5),kn],[.085,.066,.085],.04,SK);E(F,kn,[.10,.085,.10],.04,SK);
    Tb(F,[wr,add(wr,[-.35,.10,-.34]),add(wr,[-.95,.06,-.55])],[.055,.04,.014],.03,SK);   // hueso pteroide
    const P=[kn,V(kn,ft,.24),V(kn,ft,.52),V(kn,ft,.80),ft].map((v,i)=>[v[0],lerp(kn[1],ft[1],(i/4)**1.5),v[2]-[0,.42,.55,.34,0][i]*W/9]);Tb(F,P,[.088,.072,.056,.042,.022],.03,SK,0,9);for(const i of[1,2,3])E(F,P[i],[.085-.012*i,.066-.01*i,.075-.01*i],.03,SK);
    for(let i=0;i<3;i++){const a=-.55+i*.42,d=[sin(a)*.8-.1,-.16-.05*i,-cos(a)],m=add(kn,[d[0]*.17,d[1]*.17-.03,d[2]*.17]),e2=add(kn,[d[0]*.36,d[1]*.36-.04,d[2]*.34]);Tb(F,[kn,m,e2],[.045,.036,.028],.02,SK);Tb(F,[e2,add(e2,[d[0]*.07,-.02,-.08]),add(e2,[d[0]*.09,-.13,-.11])],[.032,.024,.004],.01,HORN)}
    // patas estiradas hacia atrás y pies con membrana
    const hp=[.20*f,.04,1.18],kn2=[.46*f+.06,.02,1.88];Tb(F,[hp,V(hp,kn2,.5),kn2],[.19*f,.155*f,.092],.09,SK);Tb(F,[kn2,V(kn2,an,.35),an],[.09,.082,.042],.05,SK);E(F,kn2,[.09,.085,.095],.05,SK);E(F,an,[.05,.045,.06],.03,SK);
    for(let i=0;i<4;i++){const a=(i-1.5)*.17,e2=[an[0]+sin(a)*.50+.03,an[1]-.02-.02*abs(i-1.5),an[2]+.52*cos(a)-.02*abs(i-1.5)];Tb(F,[an,V(an,e2,.55),e2],[.036,.027,.02],.018,SK);C(F,e2,add(e2,[sin(a)*.07,-.05,.09]),.02,.003,.008,HORN)}
    // membranas
    const m0=hx((p.mem||['8a5a3a','d8a878'])[0]),m1=hx((p.mem||['8a5a3a','d8a878'])[1]),lead=poly([[sh[0]*.9,sh[1]-.05,sh[2]+.12],el,wr,kn,...P.slice(1)],10),trail=poly([[an[0]-.04,an[1],an[2]+.02],[W*.17,-.05,2.02],[W*.36,-.03,1.62],[W*.60,-.05,1.52],[W*.82,-.03,1.56],[ft[0]-.02,ft[1]-.01,ft[2]+.05]],10),dk=hx(p.edge||'2a1a12'),sd=p.W*3.1;
    const paint=(u,v)=>{const n=wv(v*22+sd,u*7),n2=wv(v*70,u*19+sd),ve=abs(sin((v*W*2.4+u*1.1+.5*wv(v*9,u*4))*PI)),vn=1-.34*(1-cl(ve*5)),fi=.90+.10*sin(v*W*42+u*9+n*3);let c=mixc(m0,m1,cl(.05+.80*u*(1-.35*v)+.35*(n-.5)));
      const tr=sst(.80,.97,u+.07*(n-.5));c=mixc(c,dk,tr*.72);const tipd=sst(.72,.98,v+.10*(n-.5));c=mixc(c,dk,tipd*.55);const sp=sst(.58,.86,.65*wv(v*26+3,u*7+sd)+.35*wv(v*61,u*17))*(p.spots??.35);c=mixc(c,dk,sp*(1-tr));const ao=.55+.45*cl(u*9);return c.map(q=>q*vn*fi*ao*(.86+.28*n2))};
    const S=(fn,nu,nv,mk)=>{sheet(F,fn,nu,nv,mk);const s=F.sh[F.sh.length-1];s.col=paint;return s};
    S((u,v)=>{const a=lead(v),b=trail(v),t=.015+u*.985,q=V(a,b,t),be=sin(PI*cl(t))**.8;q[1]+=(.30*(1-v*.55)-.10*sin(v*W*1.3))*be*(p.camber??1);q[2]-=.0*be;return q},74,250);
    // propatagio, ante el codo
    const pl=poly([[.26*f,.34,-1.02],[W*.13,.52,-1.12],[W*.26,.62,-1.30],add(wr,[-.02,.02,-.08])],8),pa=poly([[.30*f,.34,-.62],V(sh,el,.6),el,V(el,wr,.55),wr],8);const s2=S((u,v)=>{const q=V(pa(v),pl(v),u);q[1]+=.10*sin(PI*u)*sin(PI*v);return q},12,40);s2.col=(u,v)=>paint(.45-u*.3,v*.3);
    const s3=S((u,v)=>{const z=lerp(1.35,2.62-.42*(1-(1-u)**2)*0-.55*sin(PI*.5*(1-u)),v),xx=lerp(.04,lerp(.30*f,an[0]-.03,cl((z-1.3)/1.4)),u);return[xx,.02-.05*sin(PI*u*.5),z]},12,14);s3.col=(u,v)=>paint(.3+v*.6,.12)}};
/* ---------- amonites ---------- */
ARCH.ammon={box:p=>{const r=p.r??1.4;return[[0,-r*1.15,-r*2.5],[r*.75,r*1.25,r*1.3]]},tint(p,x,y,z,nx,ny,nz,c,vn){const a=Math.atan2(y,z),r=Math.hypot(y,z),b=sst(.45,.7,sin(a*9+r*4+vn(x*3,y*3,z*3,4)*2)*.5+.5),d=hx(p.cols[2]);for(let i=0;i<3;i++)c[i]=lerp(c[i],d[i],b*.65)},
  make(F,p){const R=p.r??1.4,N=88,T=2.952;for(let i=0;i<N;i++){const t=i/N,t2=(i+1)/N,f=t=>{const a=PI*.5+t*T*2*PI,k=R*.16*Math.exp(t*1.62);return[[0,-cos(a)*k*.98,-sin(a)*k*.98],k*.40]},[a,ra]=f(t),[b,rb]=f(t2);C(F,a,b,ra*(1+.10*(i%2)),rb,.012,SK,[.82,1,1])}
    const a=PI*.5+T*2*PI,k=R*.16*Math.exp(1.62),m=[0,-cos(a)*k,-sin(a)*k],dz=[0,sin(a),-cos(a)];E(F,add(m,[0,0,-.05]),[k*.3,k*.34,k*.3],.05,ARM);E(F,add(m,[k*.27,k*.1,-k*.12]),[k*.09,k*.12,k*.12],.01,GLOW);for(let i=0;i<5;i++){const w=(i-2)*.34,L=k*(1.35-.1*abs(i-2));Tb(F,[m,add(m,[.09*k+.10*k*(i%2),sin(w)*L*.4,-L*.6]),add(m,[.10*k+.22*k*(i%3)*.6,sin(w)*L*.75+.08*k,-L*1.05]),add(m,[.08*k+.2*k*(i%2),sin(w)*L*.8+.2*k,-L*1.4])],[k*.10,k*.065,k*.04,.012],.03,ARM,0,6)}}};
