// Escultor en tiempo de ejecución: cada criatura se modela con campos de distancia, se malla y se pinta en el navegador.
import {SPEC} from './bestiary.js';
const {sin,cos,PI,min,max,abs,floor,ceil,sqrt,atan2}=Math,Z4=[0,0,0,0],ARM=[255,0,0,0],DK=[0,255,0,0],HORN=[0,0,255,0],GLOW=[0,0,0,255],SK=Z4;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sst=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},V=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const h3=(x,y,z,s)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647)^Math.imul(s,1274126177);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const vn3=(x,y,z,s)=>{const X=floor(x),Y=floor(y),Z=floor(z);let u=x-X,v=y-Y,w=z-Z;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const a=(i,j,k)=>h3(X+i,Y+j,Z+k,s);
  return lerp(lerp(lerp(a(0,0,0),a(1,0,0),u),lerp(a(0,1,0),a(1,1,0),u),v),lerp(lerp(a(0,0,1),a(1,0,1),u),lerp(a(0,1,1),a(1,1,1),u),v),w)};
const rot=(rx=0,ry=0,rz=0)=>{const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);return[c*e,-c*f,d,b*d*e+a*f,-b*d*f+a*e,-b*c,-a*d*e+b*f,a*d*f+b*e,a*c]}; // R = Rx·Ry·Rz
class Field{
  constructor(lo,hi,h,sym){this.h=h;this.sym=sym;this.lo=lo=[sym?-2*h:lo[0],lo[1],lo[2]];this.n=[0,1,2].map(i=>ceil((hi[i]-lo[i])/h)+2);this.N=this.n[0]*this.n[1]*this.n[2];this.d=new Float32Array(this.N).fill(9);this.m=new Uint8Array(this.N*4);this.sh=[]}
  add(f,lo,hi,k=.05,M=Z4,sub=0){const{n,h,d,m}=this,L=this.lo,p=k*1.5+3*h,a=[],b=[];for(let i=0;i<3;i++){a[i]=max(0,floor((lo[i]-p-L[i])/h));b[i]=min(n[i]-1,ceil((hi[i]+p-L[i])/h));if(a[i]>b[i])return}k=max(k,1e-4);
    for(let z=a[2];z<=b[2];z++){const pz=L[2]+z*h;for(let y=a[1];y<=b[1];y++){const py=L[1]+y*h;let q=a[0]+n[0]*(y+n[1]*z);for(let x=a[0];x<=b[0];x++,q++){const d2=f(L[0]+x*h,py,pz),d1=d[q];
      if(sub){if(-d2<=d1-k)continue;const t=cl(.5-.5*(d1+d2)/k);d[q]=d1*(1-t)-d2*t+k*t*(1-t);if(M!==Z4&&t>.5){const o=q*4;m[o]=M[0];m[o+1]=M[1];m[o+2]=M[2];m[o+3]=M[3]}}
      else{if(d2>=d1+k)continue;const t=cl(.5+.5*(d2-d1)/k);d[q]=d2*(1-t)+d1*t-k*t*(1-t);const o=q*4,u=1-t;m[o]=M[0]*u+m[o]*t;m[o+1]=M[1]*u+m[o+1]*t;m[o+2]=M[2]*u+m[o+2]*t;m[o+3]=M[3]*u+m[o+3]*t}}}}}
  noise(amp,sc,s=1){const{n,h,d}=this,L=this.lo,b=4*h;let q=0;for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++,q++){const v=d[q];if(v>b||v<-b)continue;const X=(L[0]+x*h)/sc,Y=(L[1]+y*h)/sc,Zz=(L[2]+z*h)/sc;d[q]=v+amp*(vn3(X,Y,Zz,s)+.5*vn3(X*2.1,Y*2.1,Zz*2.1,s+7)-.75)}}
  at(x,y,z){const{n,h,d}=this,L=this.lo;x=(x-L[0])/h;y=(y-L[1])/h;z=(z-L[2])/h;const X=cl(floor(x),0,n[0]-2),Y=cl(floor(y),0,n[1]-2),Zz=cl(floor(z),0,n[2]-2),u=cl(x-X),v=cl(y-Y),w=cl(z-Zz),q=X+n[0]*(Y+n[1]*Zz),a=n[0],c=n[0]*n[1];
    return lerp(lerp(lerp(d[q],d[q+1],u),lerp(d[q+a],d[q+a+1],u),v),lerp(lerp(d[q+c],d[q+c+1],u),lerp(d[q+c+a],d[q+c+a+1],u),v),w)}
}
/* ---------- primitivas ---------- */
const C=(F,a,b,ra,rb,k,m,sc,sub)=>{const s=sc||[1,1,1],ex=(b[0]-a[0])/s[0],ey=(b[1]-a[1])/s[1],ez=(b[2]-a[2])/s[2],ee=max(ex*ex+ey*ey+ez*ez,1e-9),sm=min(s[0],s[1],s[2]),R=max(ra,rb),a0=a[0],a1=a[1],a2=a[2],s0=s[0],s1=s[1],s2=s[2],dr=rb-ra;
  F.add((x,y,z)=>{const px=(x-a0)/s0,py=(y-a1)/s1,pz=(z-a2)/s2;let t=(px*ex+py*ey+pz*ez)/ee;t=t<0?0:t>1?1:t;const qx=px-t*ex,qy=py-t*ey,qz=pz-t*ez;return(sqrt(qx*qx+qy*qy+qz*qz)-(ra+dr*t))*sm},[0,1,2].map(i=>min(a[i],b[i])-R*s[i]),[0,1,2].map(i=>max(a[i],b[i])+R*s[i]),k,m,sub)};
const curve=(pts,rad,n=4)=>{const P=pts.map((p,i)=>[p[0],p[1],p[2],rad[i]??rad[rad.length-1]]),Q=[P[0].map((v,i)=>2*v-P[1][i]),...P,P[P.length-1].map((v,i)=>2*v-P[P.length-2][i])],o=[];
  for(let i=1;i<Q.length-2;i++)for(let j=0;j<n;j++){const t=j/n,[a,b,c,d]=[Q[i-1],Q[i],Q[i+1],Q[i+2]];o.push(b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}o.push(P[P.length-1]);o.forEach(p=>p[3]=max(p[3],.004));return o};
const Tb=(F,pts,rad,k=.05,m,sc,n=4)=>{const p=curve(pts,rad,n);for(let i=0;i<p.length-1;i++)C(F,p[i],p[i+1],p[i][3],p[i+1][3],k,m,sc)};
const E=(F,c,r,k=.08,m,R,sub)=>{const c0=c[0],c1=c[1],c2=c[2],r0=r[0],r1=r[1],r2=r[2],e=R?max(r0,r1,r2):0,i0=1/(r0*r0),i1=1/(r1*r1),i2=1/(r2*r2);
  F.add(R?(x,y,z)=>{x-=c0;y-=c1;z-=c2;const a=x*R[0]+y*R[3]+z*R[6],b=x*R[1]+y*R[4]+z*R[7],g=x*R[2]+y*R[5]+z*R[8],k0=sqrt(a*a*i0+b*b*i1+g*g*i2),k1=sqrt(a*a*i0*i0+b*b*i1*i1+g*g*i2*i2);return k0*(k0-1)/max(k1,1e-5)}
    :(x,y,z)=>{x-=c0;y-=c1;z-=c2;const k0=sqrt(x*x*i0+y*y*i1+z*z*i2),k1=sqrt(x*x*i0*i0+y*y*i1*i1+z*z*i2*i2);return k0*(k0-1)/max(k1,1e-5)},R?[c0-e,c1-e,c2-e]:[c0-r0,c1-r1,c2-r2],R?[c0+e,c1+e,c2+e]:[c0+r0,c1+r1,c2+r2],k,m,sub)};
const Bx=(F,c,r,rd=.05,k=.03,m,R,sub)=>{const c0=c[0],c1=c[1],c2=c[2],e=R?sqrt(r[0]*r[0]+r[1]*r[1]+r[2]*r[2]):0;
  F.add((x,y,z)=>{x-=c0;y-=c1;z-=c2;let a=x,b=y,g=z;if(R){a=x*R[0]+y*R[3]+z*R[6];b=x*R[1]+y*R[4]+z*R[7];g=x*R[2]+y*R[5]+z*R[8]}a=abs(a)-r[0]+rd;b=abs(b)-r[1]+rd;g=abs(g)-r[2]+rd;const ax=max(a,0),bx=max(b,0),gx=max(g,0);return sqrt(ax*ax+bx*bx+gx*gx)+min(max(a,b,g),0)-rd},R?[c0-e,c1-e,c2-e]:[c0-r[0],c1-r[1],c2-r[2]],R?[c0+e,c1+e,c2+e]:[c0+r[0],c1+r[1],c2+r[2]],k,m,sub)};
const Cy=(F,c,r,hh,ax=1,rd=.03,k=.03,m,sub,hole=0)=>{const o=[0,1,2].filter(i=>i!==ax),e=[r,r,r];e[ax]=hh;
  F.add((x,y,z)=>{const q=[x-c[0],y-c[1],z-c[2]],w=sqrt(q[o[0]]*q[o[0]]+q[o[1]]*q[o[1]]),a=(hole?abs(w-(r+hole)/2)-(r-hole)/2:w-r)+rd,b=abs(q[ax])-hh+rd,ax_=max(a,0),bx=max(b,0);return min(max(a,b),0)+sqrt(ax_*ax_+bx*bx)-rd},c.map((v,i)=>v-e[i]),c.map((v,i)=>v+e[i]),k,m,sub)};
const poly=(pts,n=6)=>{const p=curve(pts,[1],n),L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1],p[i][2]-p[i-1][2]));const T=L[L.length-1];return t=>{t=cl(t)*T;let i=1;while(i<L.length-1&&L[i]<t)i++;return V(p[i-1],p[i],(t-L[i-1])/max(L[i]-L[i-1],1e-9))}};
// lámina entre dos curvas (membranas, velas, aletas)
const fan=(F,a,b,sc=.15,bl=.2,nu=40,nv=20,mk=1)=>{const A=poly(a),B=poly(b);F.sh.push({nu,nv,mk,f:(u,v)=>{const t=.02+u*(.985-sc*sin(PI*v)**.8),p=V(A(t),B(t),v);p[1]+=bl*sin(PI*v)*sin(PI*cl(t));return p}})};
const sheet=(F,f,nu=24,nv=12,mk=1)=>F.sh.push({nu,nv,mk,f});
/* ---------- mallado: redes de superficie, con simetría especular ---------- */
function mesh(F){const[nx,ny,nz]=F.n,d=F.d,h=F.h,L=F.lo,sym=F.sym,A=nx,B=nx*ny;
  if(sym)for(let z=0;z<nz;z++)for(let y=0;y<ny;y++){const q=nx*(y+ny*z);d[q]=d[q+4];d[q+1]=d[q+3];for(let c=0;c<4;c++){F.m[q*4+c]=F.m[(q+4)*4+c];F.m[(q+1)*4+c]=F.m[(q+3)*4+c]}}
  const id=new Int32Array(F.N).fill(-1);let P=new Float32Array(3e5),nv=0;const I=[],I2=[],x0=sym?1:0,OF=[0,1,A,A+1,B,B+1,B+A,B+A+1],ED=[0,1,2,3,4,5,6,7,0,2,1,3,4,6,5,7,0,4,1,5,2,6,3,7],c=new Float32Array(8);
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++){let q=x0+nx*(y+ny*z);for(let x=x0;x<nx-1;x++,q++){let mk=0;for(let i=0;i<8;i++){c[i]=d[q+OF[i]];if(c[i]<0)mk|=1<<i}if(mk===0||mk===255)continue;let sx=0,sy=0,sz=0,n=0;
      for(let e=0;e<24;e+=2){const a=ED[e],b=ED[e+1];if((mk>>a&1)===(mk>>b&1))continue;const t=c[a]/(c[a]-c[b]);sx+=(a&1)+((b&1)-(a&1))*t;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;sz+=(a>>2)+((b>>2)-(a>>2))*t;n++}
      if(nv*3+3>P.length){const Q=new Float32Array(P.length*2);Q.set(P);P=Q}P[nv*3]=L[0]+(x+sx/n)*h;P[nv*3+1]=L[1]+(y+sy/n)*h;P[nv*3+2]=L[2]+(z+sz/n)*h;id[q]=nv++}}
  const quad=(a,b,c2,e,fl,two)=>{if(a<0||b<0||c2<0||e<0)return;if(fl)I.push(a,b,c2,a,c2,e);else I.push(a,c2,b,a,e,c2);if(two){if(fl)I2.push(a,c2,b,a,e,c2);else I2.push(a,b,c2,a,c2,e)}};
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++){let q=x0+1+nx*(y+ny*z);for(let x=x0+1;x<nx-1;x++,q++){const s=d[q]<0;
      if(s!==(d[q+1]<0))quad(id[q-A-B],id[q-B],id[q],id[q-A],s,sym&&x>=2);
      if(s!==(d[q+A]<0)&&(!sym||x>=2))quad(id[q-1-B],id[q-1],id[q],id[q-B],s,sym&&x>=3);
      if(s!==(d[q+B]<0)&&(!sym||x>=2))quad(id[q-1-A],id[q-A],id[q],id[q-1],s,sym&&x>=3)}}
  return{P:P.subarray(0,nv*3),nv,I,I2}}
const hex=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);
/** construye la malla final de una criatura a la resolución pedida (celdas en el eje largo) */
/** esculpe un campo y pinta sus vértices; devuelve la mitad x>=0 (o todo si no es simétrico) */
function part(A,p,S,lo,hi,h,sym,R,res,Fm){const F=new Field(lo,hi,h,sym);F.q=res;A.make(F,p);if(p.rough!==0&&!(p.scale===0&&p.rough===undefined))F.noise((p.rough??.07)*R*.05,R*.022,S[2].length);const Fa=Fm||F,M=mesh(F),n0=M.nv,pos=M.P,nor=new Int8Array(n0*3),col=new Uint8ClampedArray(n0*4),mk=new Uint8ClampedArray(n0*4);
  const pal=(p.cols||['6a7a5a','d8d0b8','2a2a30','c8b890']).map(hex),und=p.under?hex(p.under):null,glw=p.glow?hex(p.glow):[1,.6,.15],ro=p.ro||[.6,.35,.5,.35],me=p.me||[0,.1,0,0],st=p.st,e=h,ge=p.ge??1,dors=p.dorsal||0,spot=p.spot,fine=p.fine??0;
  for(let i=0;i<n0;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let gx=F.at(x+e,y,z)-F.at(x-e,y,z),gy=F.at(x,y+e,z)-F.at(x,y-e,z),gz=F.at(x,y,z+e)-F.at(x,y,z-e);const gl=sqrt(gx*gx+gy*gy+gz*gz)||1;gx/=gl;gy/=gl;gz/=gl;nor[i*3]=gx*127;nor[i*3+1]=gy*127;nor[i*3+2]=gz*127;
    let ao=0,w=0;for(let j=1;j<=5;j++){const t=R*.004*2**j,k=.75**j;ao+=k*cl((t-Fa.at(x+gx*t,y+gy*t,z+gz*t))/t);w+=k}ao=1-ao/w;ao=.22+.78*ao*ao;
    const X=cl(Math.round((x-F.lo[0])/h),0,F.n[0]-1),Y=cl(Math.round((y-F.lo[1])/h),0,F.n[1]-1),Zz=cl(Math.round((z-F.lo[2])/h),0,F.n[2]-1),q=(X+F.n[0]*(Y+F.n[1]*Zz))*4,m=F.m,wa=m[q]/255,wd=m[q+1]/255,wh=m[q+2]/255,wg=m[q+3]/255,wb=max(1-wa-wd-wh,0),ws=wb+wa+wd+wh||1;
    let r=0,g=0,b=0;const bs=[...pal[0]];if(und){const k=sst(.3,-.6,gy+.25*(vn3(x/R*9,y/R*9,z/R*9,2)-.5));bs[0]=lerp(bs[0],und[0],k);bs[1]=lerp(bs[1],und[1],k);bs[2]=lerp(bs[2],und[2],k)}
    if(A.tint)A.tint(p,x,y,z,gx,gy,gz,bs,vn3);
    if(dors){const k=1-dors*sst(.15,.95,gy)*(.7+.3*vn3(x/R*20,y/R*20,z/R*20,9));for(let c2=0;c2<3;c2++)bs[c2]*=k}
    if(st){const v=st[2]===1?vn3(x/R*st[0]*3,y/R*st[0]*3,z/R*st[0]*3,5):.5+.5*sin(z/R*st[0]*20+sin(y/R*17+x/R*9)*1.5+2.5*vn3(x/R*6,y/R*6,z/R*6,4)),k=sst(.52,.7,v)*st[1]*sst(-.45,.25,gy);for(let c2=0;c2<3;c2++)bs[c2]*=1-k}
    if(spot){const v=vn3(x/R*spot[0]*6,y/R*spot[0]*6,z/R*spot[0]*6,11),k=sst(.6,.72,v)*spot[1]*sst(-.3,.3,gy);for(let c2=0;c2<3;c2++)bs[c2]=lerp(bs[c2],pal[1][c2],k)}
    const mo=(.8+.4*vn3(x/R*14,y/R*14,z/R*14,3))*(1-fine*.5+fine*vn3(x/R*90,y/R*90,z/R*90,6));r=(bs[0]*wb*mo+pal[1][0]*wa+pal[2][0]*wd+pal[3][0]*wh)/ws;g=(bs[1]*wb*mo+pal[1][1]*wa+pal[2][1]*wd+pal[3][1]*wh)/ws;b=(bs[2]*wb*mo+pal[1][2]*wa+pal[2][2]*wd+pal[3][2]*wh)/ws;
    const o=i*4;col[o]=lerp(r*ao,glw[0],wg)*255;col[o+1]=lerp(g*ao,glw[1],wg)*255;col[o+2]=lerp(b*ao,glw[2],wg)*255;col[o+3]=lerp((ro[0]*wb+ro[1]*wa+ro[2]*wd+ro[3]*wh)/ws,.12,wg*(1-ge))*255;
    mk[o]=cl(wb+wd*.4-wg)*255*(p.scale??1);mk[o+1]=cl((me[0]*wb+me[1]*wa+me[2]*wd+me[3]*wh)/ws)*255;mk[o+2]=0;mk[o+3]=wg*255*ge}
  return{F,pos,nor,col,mk,I:M.I,I2:M.I2,n:n0}}
/** se queda con los triángulos que pasan el filtro y compacta los vértices */
function keep(P,ok){const{pos,I,I2}=P,use=new Int32Array(P.n).fill(-1),nI=[],nI2=[];let nv=0;const tk=(L,O)=>{for(let i=0;i<L.length;i+=3){const a=L[i],b=L[i+1],c=L[i+2];if(!ok(pos[a*3],pos[a*3+1],pos[a*3+2],pos[b*3],pos[b*3+1],pos[b*3+2],pos[c*3],pos[c*3+1],pos[c*3+2]))continue;for(const v of[a,b,c]){if(use[v]<0)use[v]=nv++;O.push(use[v])}}};tk(I,nI);tk(I2,nI2);
  const o={n:nv,pos:new Float32Array(nv*3),nor:new Int8Array(nv*3),col:new Uint8ClampedArray(nv*4),mk:new Uint8ClampedArray(nv*4),I:nI,I2:nI2};for(let v=0;v<P.n;v++){const u=use[v];if(u<0)continue;for(let k=0;k<3;k++){o.pos[u*3+k]=P.pos[v*3+k];o.nor[u*3+k]=P.nor[v*3+k]}for(let k=0;k<4;k++){o.col[u*4+k]=P.col[v*4+k];o.mk[u*4+k]=P.mk[v*4+k]}}return o}
const DENS={};
export function build(id,res,lod=0){const S=SPEC[id],p=S[1],A=ARCH[S[0]],bb=A.box(p),ext=[0,1,2].map(i=>bb[1][i]-bb[0][i]),sym=!p.asym,R=max(...ext);
  // las formas alargadas gastan pocas celdas: se compensa para que todas las criaturas tengan una densidad parecida
  if(!(id in DENS)){const h0=R/40,q=part(A,{...p,rough:0},S,bb[0].map(v=>v-3*h0),bb[1].map(v=>v+3*h0),h0,sym,R,40);DENS[id]=cl(sqrt(.82/max(q.I.length/3/1600*(sym?1:.5),.05)),.8,2.1)}
  res=Math.round(res*DENS[id]);const h=R/res;
  let P0=part(A,p,S,bb[0].map(v=>v-3*h),bb[1].map(v=>v+3*h),h,sym,R,res);const F=P0.F,parts=[],det=(lod<2&&A.detail?A.detail(p):[]).map(d=>({...d,hd:max(h/(d.k||2.5),max(d.hi[0]-d.lo[0],d.hi[1]-d.lo[1],d.hi[2]-d.lo[2])/(lod?100:210))})).filter(d=>d.hd<=h*.85);
  if(det.length){const m=2.2*h,ins=(x,y,z,d,s)=>abs(x)<d.hi[0]-s&&x>d.lo[0]+s-1e9*(sym?1:0)&&y>d.lo[1]+s&&y<d.hi[1]-s&&z>d.lo[2]+s&&z<d.hi[2]-s;
    P0=keep(P0,(ax,ay,az,bx,by,bz,cx,cy,cz)=>!det.some(d=>ins(ax,ay,az,d,m)&&ins(bx,by,bz,d,m)&&ins(cx,cy,cz,d,m)));
    for(const d of det){const hd=d.hd,Pd=part(A,p,S,d.lo,d.hi,hd,sym,R,res,F),s=1.1*h;parts.push(keep(Pd,(ax,ay,az,bx,by,bz,cx,cy,cz)=>ins(ax,ay,az,d,s)&&ins(bx,by,bz,d,s)&&ins(cx,cy,cz,d,s)))}}
  parts.unshift(P0);const n0=parts.reduce((a,q)=>a+q.n,0);
  // láminas
  const shP=[],shI=[],shM=[];let sv=0;for(const s of F.sh){const nu=max(4,Math.round(s.nu*res/150)),nw=max(3,Math.round(s.nv*res/150));for(let i=0;i<nu;i++)for(let j=0;j<nw;j++){const q=s.f(i/(nu-1),j/(nw-1));shP.push(q[0],q[1],q[2]);shM.push(s.mk)}
    for(let i=0;i<nu-1;i++)for(let j=0;j<nw-1;j++){const a=sv+i*nw+j;shI.push(a,a+1,a+nw,a+1,a+nw+1,a+nw)}sv+=nu*nw}
  const one=n0+sv,tot=sym?one*2:one,pos=new Float32Array(tot*3),nor=new Int8Array(tot*3),col=new Uint8ClampedArray(tot*4),mk=new Uint8ClampedArray(tot*4),MI=[],MI2=[];{let o=0;for(const q of parts){pos.set(q.pos,o*3);nor.set(q.nor,o*3);col.set(q.col,o*4);mk.set(q.mk,o*4);for(const v of q.I)MI.push(v+o);for(const v of q.I2)MI2.push(v+o);o+=q.n}}pos.set(shP,n0*3);
  const pal=(p.cols||['6a7a5a','d8d0b8','2a2a30','c8b890']).map(hex),mem=(p.mem||['8a3a2a','3a2a5a']).map(hex);const M={I:MI,I2:MI2};
  // normales y color de las láminas
  {let o=n0;for(const s of F.sh){const nu=max(4,Math.round(s.nu*res/150)),nw=max(3,Math.round(s.nv*res/150));for(let i=0;i<nu;i++)for(let j=0;j<nw;j++,o++){const a=o+(i<nu-1?nw:0),b=o-(i>0?nw:0),c2=o+(j<nw-1?1:0),e2=o-(j>0?1:0),ux=pos[a*3]-pos[b*3],uy=pos[a*3+1]-pos[b*3+1],uz=pos[a*3+2]-pos[b*3+2],vx=pos[c2*3]-pos[e2*3],vy=pos[c2*3+1]-pos[e2*3+1],vz=pos[c2*3+2]-pos[e2*3+2];let x=uz*vy-uy*vz,y=ux*vz-uz*vx,z=uy*vx-ux*vy;const l=sqrt(x*x+y*y+z*z)||1;nor[o*3]=x/l*127;nor[o*3+1]=y/l*127;nor[o*3+2]=z/l*127;
      const u=i/(nu-1),v=j/(nw-1),ve=.55+.45*cl(abs(sin(v*PI*(s.rib||7)))*3)*(.75+.25*cl(abs(sin(u*23))*2)),t=sst(.15,.95,u),k=s.mk===2?pal[3]:null,q=o*4,sc3=s.col?s.col(u,v):null;for(let c3=0;c3<3;c3++)col[q+c3]=sc3?sc3[c3]*255:(k?k[c3]*(.6+.4*ve):lerp(mem[0][c3],mem[1][c3],t)*ve)*255;col[q+3]=s.col?205:140;mk[q]=0;mk[q+1]=0;mk[q+2]=255;mk[q+3]=0}}}
  const idx=new Uint32Array(M.I.length+shI.length+(sym?M.I2.length+shI.length:0));idx.set(M.I);for(let i=0;i<shI.length;i++)idx[M.I.length+i]=shI[i]+n0;
  if(sym){for(let i=0;i<one;i++){pos[(one+i)*3]=-pos[i*3];pos[(one+i)*3+1]=pos[i*3+1];pos[(one+i)*3+2]=pos[i*3+2];nor[(one+i)*3]=-nor[i*3];nor[(one+i)*3+1]=nor[i*3+1];nor[(one+i)*3+2]=nor[i*3+2]}col.copyWithin(one*4,0,one*4);mk.copyWithin(one*4,0,one*4);
    let o=M.I.length+shI.length;for(let i=0;i<M.I2.length;i++)idx[o++]=M.I2[i]+one;for(let i=0;i<shI.length;i+=3){idx[o++]=shI[i]+n0+one;idx[o++]=shI[i+2]+n0+one;idx[o++]=shI[i+1]+n0+one}}
  let rad=0;for(let i=0;i<tot*3;i+=3)rad=max(rad,pos[i]*pos[i]+pos[i+1]*pos[i+1]+pos[i+2]*pos[i+2]);return{pos,nor,col:new Uint8Array(col.buffer),mk:new Uint8Array(mk.buffer),idx,rad:sqrt(rad)}}
export const ARCH={};export const K={C,Tb,E,Bx,Cy,fan,sheet,poly,rot,ARM,DK,HORN,GLOW,SK,V,add,lerp,cl,sst,curve};
