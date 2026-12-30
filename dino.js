// Dinosaurios: anatomía por secciones (tronco, cuello y cola como un único cuerpo elíptico),
// musculatura de patas, cráneo con mandíbula separada, dientes, órbita y narina.
import {ARCH,K} from './gen.js';
const hexc=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);
const {C,Tb,E,sheet,sst,ARM,DK,HORN,GLOW,SK,add,lerp,cl,rot}=K,{sin,cos,PI,min,max,abs,sqrt}=Math;
const cat=(P,n)=>{const Q=[P[0].map((v,i)=>2*v-P[1][i]),...P,P[P.length-1].map((v,i)=>2*v-P[P.length-2][i])],o=[];for(let i=1;i<Q.length-2;i++)for(let j=0;j<n;j++){const t=j/n,[a,b,c,d]=[Q[i-1],Q[i],Q[i+1],Q[i+2]];o.push(b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}o.push(P[P.length-1]);return o};
/** cuerpo de sección elíptica: puntos [x,y,z,medio ancho,medio alto] */
const loft=(F,P,k=.12,m=SK,n=5)=>{const o=cat(P,n);for(const q of o){q[3]=max(q[3],.012);q[4]=max(q[4],.012)}for(let i=0;i<o.length-1;i++){const a=o[i],b=o[i+1];C(F,a,b,a[4],b[4],k,m,[(a[3]+b[3])/(a[4]+b[4]),1,1])}return o};
/** miembro de sección elíptica: puntos [x,y,z,medio grosor en x,medio fondo en z] */
const limb=(F,P,k=.08,m=SK,n=4)=>{const o=cat(P,n);for(const q of o){q[3]=max(q[3],.01);q[4]=max(q[4],.01)}for(let i=0;i<o.length-1;i++){const a=o[i],b=o[i+1];C(F,a,b,a[3],b[3],k,m,[1,1,(a[4]+b[4])/(a[3]+b[3])])}};
const at=(o,z)=>{let i=0;while(i<o.length-2&&!((o[i][2]-z)*(o[i+1][2]-z)<=0))i++;const a=o[i],b=o[i+1],t=cl((z-a[2])/((b[2]-a[2])||1e-6));return a.map((v,k)=>lerp(v,b[k],t))};
const toes=(F,p,s,n,cw=1,m=SK)=>{for(let j=0;j<n;j++){const o=j-(n-1)/2,a=o*.5,l=.5*s*(1-.16*abs(o)),dx=sin(a),dz=-cos(a),q=[p[0]+dx*l,.06*s,p[2]+dz*l],md=[p[0]+dx*l*.5,p[1]*.45+.1*s,p[2]+dz*l*.5];
  Tb(F,[p,md,q],[.12*s,.1*s,.075*s],.05,m);E(F,md,[.1*s,.07*s,.12*s],.04,m);E(F,[q[0],.07*s,q[2]],[.085*s,.065*s,.1*s],.03,m);
  Tb(F,[[q[0]+dx*.05*s,.1*s,q[2]+dz*.05*s],[q[0]+dx*.2*s*cw,.11*s,q[2]+dz*.2*s*cw],[q[0]+dx*.34*s*cw,.015,q[2]+dz*.34*s*cw]],[.062*s,.045*s,.012],.02,HORN)}};
// órbita hundida, globo con pupila vertical y párpados
const eye=(F,c,r)=>{E(F,add(c,[r*.55,0,0]),[r*1.15,r*1.35,r*1.6],.03,SK,0,1);E(F,add(c,[-r*.12,0,0]),[r*.98,r,r*1.06],.006,GLOW);E(F,add(c,[r*.70,0,-r*.08]),[r*.30,r*.74,r*.30],.003,DK);E(F,add(c,[-r*.02,r*.98,r*.02]),[r*1.02,r*.40,r*1.45],.02,SK,rot(.12,0,-.25));E(F,add(c,[-r*.10,-r*1.0,0]),[r*.98,r*.32,r*1.3],.02,SK)};
/** cráneo de carnívoro */
function headC(F,hb,s,sn,hd,o={}){const l=.78*s*(.45+.55*sn),w=.2*s*hd*(o.wd||1),dp=.2*s*hd*(o.deep||1),B=q=>[hb[0]+q[0],hb[1]+q[1],hb[2]+q[2],q[3],q[4]];
  const up=loft(F,[B([0,.02*s,.08*l,w*.8,dp*.85]),B([0,.05*s,-.12*l,w,dp]),B([0,.035*s,-.38*l,w*.84,dp*.96]),B([0,.005*s,-.68*l,w*.64,dp*.82]),B([0,-.03*s,-.93*l,w*.47,dp*.56]),B([0,-.055*s,-1.02*l,w*.3,dp*.3])],.06,SK,6);
  const ed=z=>{const q=at(up,z);return[q[3],q[1]-q[4]]},gp=o.gape??.2,J=[];for(let i=0;i<=5;i++){const t=i/5,z=hb[2]+lerp(.02*l,-.95*l,t),[hw,ey]=ed(z),rh=dp*lerp(.34,.2,t);J.push([0,ey-dp*gp*(.25+.75*t)-rh*.9,z,hw*lerp(.88,.8,t),rh])}loft(F,J,.04,SK,5);
  E(F,add(hb,[0,-dp*1.02,-.5*l]),[w*.5,dp*.14,.4*l],.02,DK);E(F,add(hb,[w*.82,-dp*.55,-.03*l]),[w*.3,dp*.62,l*.17],.08,SK);E(F,add(hb,[w*.55,-dp*1.25,-.12*l]),[w*.3,dp*.3,l*.2],.06,SK);
  if(o.teeth!==0){const n=o.nt||11,tk=o.teeth||1;for(let j=0;j<n;j++){const t=(j+.5)/n,z=hb[2]+lerp(-.2*l,-.99*l,t),[hw,ey]=ed(z),x=hw*.80,rv=.62+.5*abs(sin(j*2.7+1)),tl=dp*(.17+.25*sin(PI*min(t*1.25,1)))*tk*rv;if(x<.02)continue;C(F,[x,ey+.04*s,z],[x*.95,ey-tl,z+.035*l],.025*s*tk*(.75+.3*rv),.004,.006,HORN)}
    for(let j=0;j<n-2;j++){const t=(j+.5)/(n-2),z=hb[2]+lerp(-.24*l,-.93*l,t),q=at(J,z),x=q[3]*.76;C(F,[x,q[1]+q[4]*.7,z],[x*.97,q[1]+q[4]+dp*.13*tk*(.6+.5*abs(sin(j*1.9))),z+.01*l],.02*s*tk,.004,.006,HORN)}
    for(let j=0;j<6;j++){const t=j/5,z=hb[2]+lerp(-.16*l,-.92*l,t),[hw,ey]=ed(z);E(F,[hw*.93,ey+.02*s,z],[.035*s,.035*s,.10*l],.04,SK)}}
  const ez=-.2*l,eq=at(up,hb[2]+ez),er=dp*.17*(o.eye||1);eye(F,[eq[3]*.90,eq[1]+eq[4]*.36,hb[2]+ez],er);E(F,[eq[3]*.86,eq[1]+eq[4]*.78,hb[2]+ez-.03*l],[w*.22,dp*.14,l*.13],.05,SK);
  if(o.brow){E(F,[eq[3]*.80,eq[1]+eq[4]*.98,hb[2]+ez-.10*l],[.06*s,.05*s,.10*l],.05,SK);E(F,[eq[3]*.86,eq[1]+eq[4]*.72,hb[2]+ez+.13*l],[.05*s,.05*s,.08*l],.05,SK)}{const q=at(up,hb[2]-.43*l);E(F,[q[3]*1.12,q[1]+q[4]*.05,hb[2]-.43*l],[q[3]*.24,q[4]*.42,.13*l],.10*s,SK,0,1)}
  {const q=at(up,hb[2]-.9*l);E(F,[q[3]*.72,q[1]+q[4]*.5,hb[2]-.9*l],[.03*s,.022*s,.05*s],.01,DK,0,1);for(let j=0;j<5;j++){const z=hb[2]-(.3+.13*j)*l,r=at(up,z);E(F,[r[3]*.45,r[1]+r[4]*.97,z],[.05*s,.03*s,.06*l],.03,SK)}}
  return{l,w,dp,tip:[0,hb[1]-.05*s,hb[2]-1.02*l]}}
/** cráneo de herbívoro o de pico: bill 0 = pico estrecho, 1 = pico de pato */
function headH(F,hb,s,sn,hd,o={}){const l=.78*s*(.45+.55*sn),w=.19*s*hd,dp=.19*s*hd,bl=o.bill||0,B=q=>[hb[0]+q[0],hb[1]+q[1],hb[2]+q[2],q[3],q[4]];
  const up=loft(F,[B([0,.02*s,.08*l,w*.8,dp*.85]),B([0,.05*s,-.14*l,w,dp]),B([0,.02*s,-.45*l,w*.74,dp*.8]),B([0,-.04*s,-.78*l,w*(.5+.3*bl),dp*.5]),B([0,-.08*s,-.97*l,w*(.36+.72*bl),dp*(.3-.08*bl)]),B([0,-.1*s,-1.03*l,w*(.2+.6*bl),dp*.16])],.06,SK,6);
  const J=[];for(let i=0;i<=4;i++){const t=i/4,z=hb[2]+lerp(.02*l,-.9*l,t),q=at(up,z);J.push([0,q[1]-q[4]-dp*.06-dp*lerp(.26,.15,t),z,q[3]*.86,dp*lerp(.28,.15,t)])}loft(F,J,.04,SK,5);
  {const q=at(up,hb[2]-.93*l);E(F,[0,q[1]-.01*s,hb[2]-.93*l],[q[3]*1.08,q[4]*1.25,.14*l],.03,HORN);E(F,[0,q[1]-q[4]*2.3,hb[2]-.86*l],[q[3]*.9,dp*.12,.1*l],.03,HORN)}
  E(F,add(hb,[w*.8,-dp*.5,-.05*l]),[w*.28,dp*.55,l*.18],.08,SK);const ez=-.22*l,eq=at(up,hb[2]+ez);eye(F,[eq[3]*.94,eq[1]+eq[4]*.3,hb[2]+ez],dp*.14);
  {const q=at(up,hb[2]-.82*l);E(F,[q[3]*.6,q[1]+q[4]*.6,hb[2]-.82*l],[.035*s,.025*s,.06*s],.01,DK,0,1)}return{l,w,dp,up,tip:[0,hb[1]-.1*s,hb[2]-1.03*l]}}
/* ---------- terópodos y ornitópodos bípedos ---------- */
const TP=p=>{const L=p.L??8,H=p.H??3,f=p.fat??1,nk=p.neck??1,hs=p.hs??1,up=p.up||0,RH=.17*H*f,RW=.78*RH,tl=max(L*.2,RH*2.2),z0=L*.05,zs=z0-tl,tail=L*.5,hb=[0,H+.1*H+.12*H*nk+up*1.2,zs-.04*L-(.35+.13*H)*nk],l=.78*hs*(.45+.55*(p.sn??1)),dp=.2*hs*(p.hd??1);return{L,H,f,nk,hs,up,RH,RW,tl,z0,zs,tail,hb,l,dp}};
ARCH.thero={box:p=>{const q=TP(p);return[[0,-.05,q.hb[2]-1.1*q.l-.15],[max(q.RW*1.5+.5*(p.arm??.5),q.RW+.6)+.35,q.hb[1]+q.dp*1.5+max(p.sail||0,p.crest?1.1*q.hs:0,(p.horns||0)*.5*q.hs)+.3,q.z0+q.tail+.2]]},
  detail:p=>{const q=TP(p),cr=p.crest?1.1*q.hs:(p.horns||0)*.6*q.hs;return[{lo:[0,q.hb[1]-q.dp*2.3-.1,q.hb[2]-1.08*q.l-.08],hi:[q.dp*1.5+.12,q.hb[1]+q.dp*1.5+cr+.1,q.hb[2]+(p.crest==='tube'?1.7*q.hs:.3*q.l)+.05],k:3}]},
  make(F,p){const{L,H,f,nk,hs,up,RH,RW,tl,z0,zs,tail,hb}=TP(p),nw=p.nw??1,hd=p.hd??1,nb=[0,H+.15*RH+up*.7,zs-.04*L],dy=hb[1]-nb[1],dz=hb[2]-nb[2],hw=.2*hs*hd;
    const sp=loft(F,[[0,H+.03*H,z0+tail,.03,.03],[0,H+.01*H,z0+tail*.74,RW*.13,RH*.15],[0,H-.02*H,z0+tail*.46,RW*.3,RH*.34],[0,H,z0+tail*.2,RW*.55,RH*.62],[0,H+.05*RH,z0+tail*.04,RW*.84,RH*.9],[0,H+.05*RH,z0-.12*tl,RW,RH],
      [0,H-.13*RH,z0-.5*tl,RW*1.05,RH*1.13],[0,H-.1*RH+up*.35,z0-.86*tl,RW*.9,RH*1.08],[...nb,RW*.6*lerp(1,nw,.5),RH*.72*lerp(1,nw,.5)],
      [0,nb[1]+dy*.4+.06*H*nk,nb[2]+dz*.28+.02*L,max(hw*.95,RW*.4)*nw,max(hw*1.05,RH*.46)*nw],[0,nb[1]+dy*.82+.02*H,nb[2]+dz*.74,hw*.9*lerp(1,nw,.6),hw*1.0*lerp(1,nw,.6)],[0,hb[1]-.08*hs*hd,hb[2]+.06*hs,hw*.82,hw*.9]],.14,SK,6);
    E(F,[0,H-.75*RH,z0-.62*tl],[RW*.7,RH*.5,tl*.36],.22);E(F,[0,H-.95*RH,z0-.12*tl],[RW*.34,RH*.42,tl*.16],.16);   // vientre y pubis
    for(let j=0;j<18;j++){const z=lerp(zs,z0+tail*.8,j/17),q=at(sp,z);E(F,[0,q[1]+q[4]*.98,z],[q[3]*.2+.02,q[4]*.1+.015,tail*.022],.03,SK)}            // línea dorsal
    const hh=p.beak?headH(F,hb,hs,p.sn??1,hd,{bill:cl((p.beak-.75)/.5)}):headC(F,hb,hs,p.sn??1,hd,{deep:cl(.72+.5*(hd-.7),.72,1.25),brow:hd>1.0?.6:0,eye:p.skin==='fea'?1.35:1,wd:p.skin==='fea'?.78:.92,nt:(p.sn??1)>1.4?15:11,teeth:(p.sn??1)>1.4?.7:1});
    if(p.horns)Tb(F,[add(hb,[hh.w*.75,hh.dp*.9,-.2*hh.l]),add(hb,[hh.w*1.25,hh.dp*(1.1+.6*p.horns),-.22*hh.l]),add(hb,[hh.w*1.5,hh.dp*(1.25+1.3*p.horns),-.3*hh.l])],[.11*hs*min(1,p.horns*1.6+.1),.08*hs*min(1,p.horns*1.6+.1),.02],.04,p.horns<.5?SK:HORN);
    if(p.crest==='tube')Tb(F,[add(hb,[0,hh.dp*.7,-.45*hh.l]),add(hb,[0,hh.dp*1.5,.1*hh.l]),add(hb,[0,hh.dp*2.6,.85*hs]),add(hb,[0,hh.dp*3.2,1.5*hs])],[.13*hs,.14*hs,.11*hs,.05*hs],.04,SK,0,6);
    else if(p.crest==='helm')E(F,add(hb,[0,hh.dp*1.9,-.12*hh.l]),[.06*hs,hh.dp*1.5,.36*hh.l],.05,SK);
    else if(p.crest==='dome'){E(F,add(hb,[0,hh.dp*1.0,.0]),[hh.w*1.02,hh.dp*1.05,.3*hh.l],.05,HORN);for(let j=0;j<7;j++){const a=j*.5-.2;C(F,add(hb,[hh.w*cos(a),hh.dp*.2,.2*hh.l+.2*hh.l*sin(a)]),add(hb,[hh.w*1.35*cos(a),hh.dp*.3,.26*hh.l+.3*hh.l*sin(a)]),.045*hs,.012,.01,HORN)}}
    else if(p.crest==='fan')E(F,add(hb,[0,hh.dp*2.0,-.45*hh.l]),[.045*hs,hh.dp*1.6,.4*hh.l],.04,HORN);
    if(p.sail){const z1=zs-.02*L,z2=z0+tail*.2;for(let j=0;j<=12;j++){const t=j/12,z=lerp(z1,z2,t),q=at(sp,z),hgt=.12+p.sail*sin(PI*(.1+.8*t))**.7;C(F,[0,q[1]+q[4]*.8,z],[0,q[1]+q[4]+hgt,z+.08],.06*f,.035*f,.03,SK)}
      for(let j=0;j<12;j++){const t=(j+.5)/12,z=lerp(z1,z2,t),q=at(sp,z),hgt=.1+p.sail*sin(PI*(.1+.8*t))**.7;E(F,[0,q[1]+q[4]+hgt*.5,z],[.035,hgt*.55,(z2-z1)/22],.04,DK)}}
    if(p.spk)for(let j=0;j<14;j++){const z=lerp(zs-.02*L,z0+tail*.5,j/13),q=at(sp,z);C(F,[0,q[1]+q[4]*.9,z],[0,q[1]+q[4]+.28*p.spk*f,z+.12],.07*f,.015,.02,HORN)}
    // patas: muslo, rodilla, pantorrilla, tobillo, metatarso y dedos
    const g=max(.7,f)**.75,hx=RW*.74,k1=[hx+.05*H,H*.56,z0-.19*H],k2=[hx+.03*H,H*.22,z0+.09*H],k3=[hx+.035*H,.075*H,z0-.02*H];
    limb(F,[[hx*.9,H+.02*H,z0+.02*H,.1*H*g,.2*H*g],[hx+.02*H,H*.82,z0-.09*H,.1*H*g,.17*H*g],[...k1,.075*H*g,.095*H*g],[hx+.04*H,H*.42,z0-.07*H,.07*H*g,.125*H*g],[...k2,.047*H*g,.06*H*g],[hx+.032*H,.15*H,z0+.04*H,.042*H*g,.05*H*g],[...k3,.047*H*g,.052*H*g]],.07,SK,5);
    E(F,[hx*.8,H*.93,z0-.01*H],[.12*H*g,.22*H,.28*H*g],.22,SK,rot(.35,0,0));E(F,[hx+.02*H,H*.74,z0-.11*H],[.1*H*g,.19*H,.17*H*g],.14,SK,rot(.5,0,0));
    E(F,[k1[0]+.004*H,k1[1],k1[2]-.012*H],[.058*H*g,.06*H*g,.06*H*g],.05);E(F,[hx+.04*H,H*.44,z0-.005*H],[.065*H*g,.12*H,.085*H*g],.08,SK,rot(-.3,0,0));E(F,k2,[.055*H*g,.058*H*g,.066*H*g],.04);
    const ts=.27*H*g*(p.tk||1);toes(F,[k3[0],.07*H,k3[2]-.02*H],ts,3,1);Tb(F,[[k3[0]-.03*H,.11*H,k3[2]+.02*H],[k3[0]-.07*H,.1*H,k3[2]+.06*H],[k3[0]-.085*H,.03*H,k3[2]+.1*H]],[.022*H*g,.017*H*g,.006],.02,HORN);
    if((p.claw||0)>1.2&&H<2.4)Tb(F,[[k3[0]-.03*H,.09*H,k3[2]-.12*H],[k3[0]-.045*H,.2*H,k3[2]-.2*H],[k3[0]-.04*H,.12*H,k3[2]-.3*H]],[.03*H,.026*H,.006],.02,HORN);
    // brazos
    const a=p.arm??.5,ag=max(.5,min(a+.3,1.2))*g,cq=at(sp,z0-.86*tl),S0=[cq[3]*.82,cq[1]-cq[4]*.35,z0-.9*tl],el=add(S0,[.05*H*a,-.2*H*a,.1*H*a]),hn=add(el,[-.02*H*a,-.12*H*a,-.2*H*a]);
    if(p.feath){const ft=p.feath,c0=hexc(p.cols[0]),c1=hexc(p.cols[2]),c2=hexc(p.under||p.cols[1]),bar=(u,v,k)=>{const b=sst(.45,.6,sin(u*k)*.5+.5),q=c0.map((x,i)=>lerp(lerp(x,c1[i],.35+.65*b),c2[i],sst(.90,1,u)*.7)),w=.72+.28*abs(sin(v*46));return q.map(x=>x*w*(.55+.45*min(u*5,1)))};
      // remeras del brazo
      const L1=.27*H*ft*max(a,.45);sheet(F,(u,v)=>{const b=v<.45?[lerp(S0[0],el[0],v/.45),lerp(S0[1],el[1],v/.45),lerp(S0[2],el[2],v/.45)]:[lerp(el[0],hn[0],(v-.45)/.55),lerp(el[1],hn[1],(v-.45)/.55),lerp(el[2],hn[2],(v-.45)/.55)],l=L1*(.45+.75*v)*(1+.10*abs(sin(v*34)));return[b[0]+.02+u*l*.16,b[1]-u*l*(.55-.25*v),b[2]+u*l*.85]},14,30);F.sh[F.sh.length-1].col=(u,v)=>bar(u,v,12);
      // abanico de la cola
      const zt=z0+tail,L2=.30*H*ft+.25;sheet(F,(u,v)=>{const zz=lerp(zt-tail*.42,zt,v),q=at(sp,zz),l=L2*(.35+.9*v)*(1+.08*abs(sin(v*30)));return[q[3]*.6+u*l*(1-.55*v),q[1]+.02-.04*u,zz+u*l*(.45+.9*v)]},12,26);F.sh[F.sh.length-1].col=(u,v)=>bar(u,v,14);
      for(let j=0;j<9;j++){const q=at(sp,lerp(hb[2]+.25*hs,zs,j/8));C(F,[0,q[1]+q[4]*.85,q[2]],[0,q[1]+q[4]*1.12+.05*hs,q[2]+.16*hs],.07*hs,.02,.05,SK)}}
    limb(F,[[...S0,.05*H*ag,.06*H*ag],[...el,.034*H*ag,.04*H*ag],[...hn,.026*H*ag,.03*H*ag]],.05,SK,4);E(F,S0,[.055*H*ag,.07*H*ag,.07*H*ag],.08);
    {const n=a<.4?2:3,cw=(p.claw||.8),s=.11*H*ag;for(let j=0;j<n;j++){const o=j-(n-1)/2,dx=sin(o*.45)*.5,q=add(hn,[dx*s,-.75*s,-.8*s]);Tb(F,[hn,add(hn,[dx*s*.5,-.3*s,-.5*s]),q],[.2*s,.17*s,.13*s],.03,SK);Tb(F,[q,add(q,[dx*.2*s,-.35*s*cw,-.35*s*cw]),add(q,[dx*.2*s,-.95*s*cw,-.3*s*cw])],[.12*s,.09*s,.015],.015,HORN)}}}};
/* ---------- cuadrúpedos: saurópodos, ceratopsios y anquilosaurios ---------- */
const QP=p=>{const L=p.L??9,H=p.H??2.6,f=p.fat??1,nk=p.nk??.4,nr=p.nr??.1,hs=p.hs??1,ank=p.ank||0,RH=.23*H*f*(ank?.9:1),RW=(ank?1.5:.86)*RH,tors=ank?.3*L:nk>1?.2*L:.27*L,zh=tors*.5,zs=-tors*.5,ysh=ank?H*.84:H*(.93+nr*.12)+.1*RH,NL=L*.26*nk,ang=nr*1.2,
  nb=[0,ysh+.1*RH,zs-.04*L],hb=[0,nb[1]+NL*sin(ang)+(nk<1?-.12*RH:0),nb[2]-NL*cos(ang)-.02*L],tail=L*.42*(p.tl??1);return{L,H,f,nk,nr,hs,ank,RH,RW,tors,zh,zs,ysh,NL,ang,nb,hb,tail}};
const foot=(F,x,z,r,n=4)=>{E(F,[x,.6*r,z],[r,.62*r,r*1.05],.06,SK);E(F,[x,.2*r,z-.1*r],[r*1.04,.22*r,r*1.12],.04,SK);for(let j=0;j<n;j++){const a=(j-(n-1)/2)*.55;E(F,[x+sin(a)*r*.98,.22*r,z-cos(a)*r*1.08],[.16*r,.2*r,.14*r],.02,HORN)}};
function headK(F,hb,s,p){const l=1.15*s,B=q=>[hb[0]+q[0],hb[1]+q[1],hb[2]+q[2],q[3],q[4]],fr=p.fr||0;
  const up=loft(F,[B([0,.02*s,.1*l,.26*s,.27*s]),B([0,0,-.08*l,.31*s,.3*s]),B([0,-.05*s,-.45*l,.24*s,.26*s]),B([0,-.13*s,-.78*l,.13*s,.17*s]),B([0,-.2*s,-.98*l,.06*s,.08*s])],.07,SK,6);
  loft(F,[B([0,-.3*s,-.02*l,.24*s,.09*s]),B([0,-.36*s,-.45*l,.18*s,.08*s]),B([0,-.36*s,-.84*l,.07*s,.06*s])],.05,SK,5);E(F,add(hb,[0,-.19*s,-.94*l]),[.07*s,.13*s,.15*l],.04,HORN);E(F,add(hb,[0,-.37*s,-.86*l]),[.055*s,.06*s,.1*l],.03,HORN);
  E(F,add(hb,[.26*s,-.2*s,-.18*l]),[.1*s,.2*s,.16*l],.08,SK);C(F,add(hb,[.3*s,-.25*s,-.2*l]),add(hb,[.42*s,-.42*s,-.16*l]),.07*s,.02*s,.03,HORN);
  eye(F,add(hb,[.262*s,.08*s,-.3*l]),.05*s);E(F,add(hb,[.24*s,.17*s,-.3*l]),[.08*s,.05*s,.13*l],.05,SK);E(F,add(hb,[.07*s,-.12*s,-.84*l]),[.03*s,.022*s,.04*s],.01,DK,0,1);
  if(p.hb)Tb(F,[add(hb,[.16*s,.2*s,-.3*l]),add(hb,[.2*s,.2*s+.3*s*p.hb,-.3*l-.2*s*p.hb]),add(hb,[.22*s,.2*s+.5*s*p.hb,-.3*l-.5*s*p.hb]),add(hb,[.2*s,.2*s+.58*s*p.hb,-.3*l-.8*s*p.hb])],[.09*s,.07*s,.045*s,.01],.04,HORN,0,6);
  if(p.boss)E(F,add(hb,[0,.08*s,-.62*l]),[.15*s,.13*s,.26*l],.05,HORN);else if(p.hn)Tb(F,[add(hb,[0,-.02*s,-.74*l]),add(hb,[0,.2*s*p.hn+.05*s,-.78*l]),add(hb,[0,.5*s*p.hn+.05*s,-.86*l])],[.085*s,.06*s,.012],.03,HORN);
  if(fr){const c=add(hb,[0,.5*s*fr,.42*s*fr]),R=rot(.95,0,0),rx=.66*s*fr,ry=.7*s*fr;E(F,c,[rx,ry,.06*s],.1,SK,R);E(F,add(hb,[0,.2*s,.15*s]),[.3*s,.3*s,.3*s],.15,SK);E(F,add(c,[.3*rx,.02*s,-.03*s]),[.2*rx,.3*ry,.03*s],.03,DK,R);
    const n=p.frs||0,cs=cos(.95),sn=sin(.95);for(let j=0;j<(n?n/2:6);j++){const a=n?.25+j*.42:.15+j*.33,px=sin(a)*rx,py=cos(a)*ry,q=add(c,[px,py*cs,py*sn]);if(n)Tb(F,[q,add(q,[sin(a)*.5*s,cos(a)*.5*s*cs+.1*s,cos(a)*.5*s*sn+.15*s]),add(q,[sin(a)*1.0*s,cos(a)*1.0*s*cs+.2*s,cos(a)*1.0*s*sn+.2*s])],[.08*s,.06*s,.012],.03,HORN);else E(F,add(q,[sin(a)*.05*s,cos(a)*.05*s,0]),[.07*s,.07*s,.035*s],.02,HORN,R)}}
  return{l,up}}
function headA(F,hb,s){const l=.95*s,B=q=>[hb[0]+q[0],hb[1]+q[1],hb[2]+q[2],q[3],q[4]];const up=loft(F,[B([0,0,.08*l,.24*s,.15*s]),B([0,0,-.1*l,.3*s,.17*s]),B([0,-.02*s,-.5*l,.25*s,.15*s]),B([0,-.05*s,-.85*l,.15*s,.11*s]),B([0,-.07*s,-1.0*l,.09*s,.07*s])],.06,SK,6);
  loft(F,[B([0,-.19*s,0,.22*s,.06*s]),B([0,-.2*s,-.5*l,.18*s,.055*s]),B([0,-.18*s,-.9*l,.08*s,.04*s])],.04,SK,4);E(F,add(hb,[0,-.09*s,-.96*l]),[.1*s,.08*s,.1*l],.03,HORN);
  C(F,add(hb,[.26*s,.1*s,-.05*l]),add(hb,[.42*s,.2*s,.12*l]),.08*s,.02*s,.03,HORN);C(F,add(hb,[.27*s,-.1*s,-.1*l]),add(hb,[.44*s,-.2*s,.02*l]),.08*s,.02*s,.03,HORN);eye(F,add(hb,[.27*s,.03*s,-.3*l]),.03*s);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){const z=hb[2]-(.08+.22*i)*l,q=at(up,z),x=(.12+.3*j)*q[3]*1.1;E(F,[x,q[1]+q[4]*Math.sqrt(max(1-(x/q[3])**2,.05))*.97,z],[.07*s,.03*s,.09*l],.02,ARM)}return{l,up}}
ARCH.quad={box:p=>{const q=QP(p),s=q.hs,fr=p.fr||0,sp=p.frs?1.05*s:0;return[[0,-.05,q.hb[2]-max(1.15,.35+.85*(p.hb||0))*s-.15],[max(q.RW*1.3+.25,fr*.68*s+sp*.9+.1,q.ank*.35+q.RW*1.15)+.2,max(q.hb[1]+max(.35*s,.92*s*fr+sp*.75,.25*s+.8*s*(p.hb||0)),q.H+q.RH*1.3+(p.sail||0)+(p.nsp||0)*.8+(p.plates||0))+.2,q.zh+q.tail+.45*(p.club||0)+.15]]},
  detail:p=>{const q=QP(p),s=q.hs,fr=p.fr||0,sp=p.frs?1.05*s:0;return[{lo:[0,q.hb[1]-.55*s-.06,q.hb[2]-max(1.15,.35+.85*(p.hb||0))*s-.1],hi:[max(.48*s,fr*.68*s+sp*.9)+.1,q.hb[1]+max(.35*s,.92*s*fr+sp*.75,.25*s+.8*s*(p.hb||0))+.1,q.hb[2]+(fr?.95*s*fr+sp*.5:.22*s)+.08],k:q.nk>1?4:3}]},
  make(F,p){const{L,H,f,nk,nr,hs,ank,RH,RW,tors,zh,zs,ysh,NL,ang,nb,hb,tail}=QP(p),nw=p.nw??1,yh=ank?H*.9:H+.18*RH,sau=nk>1,droop=sau?.45:.25,hn=.3*hs*(ank?.55:sau?.62:.95),dy=hb[1]-nb[1],dz=hb[2]-nb[2];
    const S=[[0,yh-H*droop-.02*H,zh+tail,.03,.03],[0,yh-H*droop*.8,zh+tail*.72,RW*.1,RH*.12],[0,yh-H*droop*.45,zh+tail*.45,RW*.24,RH*.27],[0,yh-H*droop*.12,zh+tail*.2,RW*.46,RH*.5],[0,yh,zh+tail*.05,RW*.78,RH*.82],[0,yh,zh-.1*tors,RW,RH],
      [0,(yh+ysh)/2-.12*RH,(zh+zs)/2,RW*1.1,RH*1.12],[0,ysh-.05*RH,zs+.08*tors,RW*.95,RH*1.02],[...nb,RW*.62*lerp(1,nw,.5),RH*.72*lerp(1,nw,.5)]];
    if(nk>.6){S.push([0,nb[1]+dy*.33+.02*NL,nb[2]+dz*.33,lerp(RW*.6,hn,.45)*nw,lerp(RH*.7,hn,.45)*nw],[0,nb[1]+dy*.7+.03*NL,nb[2]+dz*.68,lerp(RW*.6,hn,.8)*nw,lerp(RH*.7,hn,.8)*nw])}S.push([0,hb[1]-.04*hs,hb[2]+.08*hs,hn,hn*1.02]);
    const sp=loft(F,S,.16,SK,6);E(F,[0,(yh+ysh)/2-.7*RH,(zh+zs)/2],[RW*.82,RH*.6,tors*.5],.25);
    if(!ank)for(let j=0;j<22;j++){const z=lerp(nb[2],zh+tail*.85,j/21),q=at(sp,z);E(F,[0,q[1]+q[4]*.98,z],[q[3]*.16+.02,q[4]*.08+.02,L*.012],.03,SK)}
    const hh=ank?headA(F,hb,hs):p.fr||p.hb||p.hn||p.boss?headK(F,hb,hs,p):headH(F,hb,hs*.95,.9,1,{bill:sau?.3:.5});
    // patas delanteras y traseras
    const g=max(.75,f)**.55*(sau?1.12:1)*(ank?.8:1),fx=RW*(ank?.78:.8),fz=zs+.03*L,hx=RW*(ank?.8:.84),ft=.085*H*g;
    limb(F,[[fx*.92,ysh-.25*RH,fz,.095*H*g,.12*H*g],[fx+.01*H,H*.52,fz+.03*H,.07*H*g,.085*H*g],[fx,H*.3,fz+.01*H,.06*H*g,.07*H*g],[fx,.13*H,fz-.005*H,.058*H*g,.065*H*g],[fx,.05*H,fz-.01*H,.062*H*g,.07*H*g]],.08,SK,5);
    E(F,[fx*.9,ysh-.45*RH,fz+.01*H],[.1*H*g,.2*H,.15*H*g],.18,SK,rot(-.15,0,0));E(F,[fx+.012*H,H*.52,fz+.045*H],[.07*H*g,.07*H*g,.08*H*g],.06);foot(F,fx,fz-.012*H,ft*1.15,sau?3:4);
    limb(F,[[hx*.9,H+.03*H,zh,.11*H*g,.16*H*g],[hx+.02*H,H*.72,zh-.06*H,.1*H*g,.14*H*g],[hx+.03*H,H*.5,zh-.09*H,.07*H*g,.085*H*g],[hx+.02*H,H*.32,zh-.02*H,.062*H*g,.09*H*g],[hx,.14*H,zh+.03*H,.055*H*g,.062*H*g],[hx,.05*H,zh+.02*H,.06*H*g,.066*H*g]],.08,SK,5);
    E(F,[hx*.86,H*.9,zh-.01*H],[.12*H*g,.2*H,.22*H*g],.2,SK,rot(.25,0,0));E(F,[hx+.03*H,H*.5,zh-.105*H],[.065*H*g,.065*H*g,.07*H*g],.06);foot(F,hx,zh+.015*H,ft*1.2,sau?3:4);
    const top=(x,z)=>{const q=at(sp,z);return q[1]+q[4]*Math.sqrt(max(1-(x/q[3])**2,.04))};
    if(ank){for(let i=0;i<13;i++)for(let j=0;j<5;j++){const z=lerp(nb[2],zh+tail*.22,i/12),q=at(sp,z),x=(.1+.2*j)*q[3]+((i%2)*.06*q[3]);if(x>q[3]*.95)continue;E(F,[x,top(x,z)*.995,z],[.11*q[3]+.03,.05*RH+.03,L*.026],.025,ARM);if((i+j)%2===0&&j>0&&j<4)C(F,[x,top(x,z),z],[x*1.03,top(x,z)+.1*RH*ank+.05,z+.05],.06*RH+.02,.015,.015,HORN)}
      for(let i=0;i<8;i++){const z=lerp(nb[2]+.02*L,zh+.02*L,i/7),q=at(sp,z);C(F,[q[3]*.92,q[1]-.1*q[4],z],[q[3]+.28*RH*ank+.1,q[1]-.02*q[4],z+.06],.1*RH+.03,.02,.03,HORN)}}
    if(p.club){const z=zh+tail,q=at(sp,z-.02);E(F,[.16*p.club,q[1],z-.05],[.24*p.club,.17*p.club,.3*p.club],.06,HORN);E(F,[0,q[1],z+.1*p.club],[.14*p.club,.14*p.club,.22*p.club],.06,HORN)}
    if(p.tsp)for(let i=0;i<7;i++){const z=lerp(zh+tail*.15,zh+tail*.9,i/6),q=at(sp,z);C(F,[q[3]*.7,q[1]+q[4]*.5,z],[q[3]+.3*p.tsp*(1-i/9),q[1]+q[4]+.35*p.tsp*(1-i/9),z+.1],.07,.015,.02,HORN)}
    if(p.nsp)for(let i=0;i<10;i++){const z=lerp(nb[2],hb[2]+.3*hs,i/9),q=at(sp,z),hg=p.nsp*.75*sin(PI*(.15+.8*i/9));C(F,[q[3]*.3,q[1]+q[4]*.8,z],[q[3]*.35,q[1]+q[4]+hg,z+hg*.5],.05,.012,.02,HORN)}
    if(p.arm2)for(let i=0;i<9;i++)for(let j=0;j<3;j++){const z=lerp(zs,zh+tail*.15,i/8),q=at(sp,z),x=(.15+.3*j)*q[3];E(F,[x,top(x,z),z+(j%2)*.1],[.1*RW,.04*RH+.02,.12*RW],.02,ARM)}
    if(p.sail){for(let j=0;j<=10;j++){const t=j/10,z=lerp(zs,zh+tail*.1,t),q=at(sp,z),hg=.1+p.sail*sin(PI*(.1+.8*t))**.7;C(F,[0,q[1]+q[4]*.8,z],[0,q[1]+q[4]+hg,z+.06],.06*f,.035*f,.03,SK);if(j<10)E(F,[0,q[1]+q[4]+hg*.5,z+(zh-zs)/20],[.035,hg*.55,(zh+tail*.1-zs)/19],.04,DK)}}
    if(p.plates)for(let i=0;i<11;i++){const z=lerp(nb[2],zh+tail*.6,i/10),q=at(sp,z),hg=p.plates*sin(PI*(.12+.8*i/10));E(F,[.08*((i%2)*2-1)+.08,q[1]+q[4]+hg*.45,z],[.04,hg*.6,hg*.42],.03,HORN)}}};
