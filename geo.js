// Decodificación de mallas. v1: deltas por byte. v2: códec meshopt, normales recalculadas
// (solo se guardan las que no coinciden) y tangente como un ángulo sobre el plano de la normal.
import {MeshoptDecoder as MD} from './lib/meshopt_decoder.mjs';
export const ready=MD.ready;
const head=b=>{const hl=new DataView(b.buffer,b.byteOffset).getUint32(0,true);return[JSON.parse(new TextDecoder().decode(b.subarray(4,4+hl))),4+hl]};
export function dec1(b){const[h,o0]=head(b),{n,t}=h;let o=o0;const dz=(c,f)=>{let v=0;for(let i=0;i<c;i++){const e=b[o+i]|b[o+c+i]<<8|b[o+2*c+i]<<16;v+=(e>>>1)^-(e&1);f(i,v)}o+=3*c},ix=new Uint32Array(t),R={n,t,ix,h};dz(t,(i,v)=>{ix[i]=v});
  for(const[k,a,c]of[['p','pos',3],['u','uv',2]]){const A=new Float32Array(n*c),[lo,r]=h[k];for(let q=0;q<c;q++)dz(n,(i,v)=>{A[i*c+q]=lo[q]+v/65535*r[q]});R[a]=A}
  if(h.M){const A=new Int16Array(n*4);for(let q=0;q<3;q++)dz(n,(i,v)=>{A[i*4+q]=v});R.nor=A}
  for(const[k,a,c,U]of[['N','nor',3,0],['T','tan',4,0],['C','col',3,1]])if(h[k]){const A=U?new Uint8Array(n*4).fill(255):new Int8Array(n*4);for(let q=0;q<c;q++){let v=0;for(let i=0;i<n;i++){v=(v+b[o+i])&255;A[i*4+q]=v}o+=n}R[a]=A}
  return R}
/** normales suaves ponderadas por ángulo, soldando los vértices que comparten posición */
export function smooth(n,ix,Q,pos){const id=new Uint32Array(n),M=new Map();let g=0;for(let i=0;i<n;i++){const k=(Q[i*4]*65536+Q[i*4+1])*65536+Q[i*4+2];let j=M.get(k);if(j===undefined){j=g++;M.set(k,j)}id[i]=j}
  const S=new Float64Array(g*3),t=ix.length;for(let f=0;f<t;f+=3){const a=ix[f]*3,b=ix[f+1]*3,c=ix[f+2]*3,ax=pos[a],ay=pos[a+1],az=pos[a+2],bx=pos[b],by=pos[b+1],bz=pos[b+2],cx=pos[c],cy=pos[c+1],cz=pos[c+2];
    let ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,wx=cx-bx,wy=cy-by,wz=cz-bz,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const nl=Math.sqrt(nx*nx+ny*ny+nz*nz);if(!(nl>0))continue;nx/=nl;ny/=nl;nz/=nl;
    const lu=Math.sqrt(ux*ux+uy*uy+uz*uz),lv=Math.sqrt(vx*vx+vy*vy+vz*vz),lw=Math.sqrt(wx*wx+wy*wy+wz*wz),ca=(ux*vx+uy*vy+uz*vz)/(lu*lv),cb=-(ux*wx+uy*wy+uz*wz)/(lu*lw),cc=(vx*wx+vy*wy+vz*wz)/(lv*lw),
      A=Math.acos(ca>1?1:ca<-1?-1:ca),B=Math.acos(cb>1?1:cb<-1?-1:cb),C=Math.acos(cc>1?1:cc<-1?-1:cc);let j=id[ix[f]]*3;S[j]+=nx*A;S[j+1]+=ny*A;S[j+2]+=nz*A;j=id[ix[f+1]]*3;S[j]+=nx*B;S[j+1]+=ny*B;S[j+2]+=nz*B;j=id[ix[f+2]]*3;S[j]+=nx*C;S[j+1]+=ny*C;S[j+2]+=nz*C}
  const N=new Float64Array(n*3);for(let i=0;i<n;i++){const j=id[i]*3,l=Math.sqrt(S[j]*S[j]+S[j+1]*S[j+1]+S[j+2]*S[j+2])||1;N[i*3]=S[j]/l;N[i*3+1]=S[j+1]/l;N[i*3+2]=S[j+2]/l}return N}
export function dec2(b){const[h,o0]=head(b),{n,t}=h;let o=o0,bi=0;const nx=()=>{const l=h.b[bi++],s=b.subarray(o,o+l);o+=l;return s},vb=st=>{const d=new Uint8Array(n*st);MD.decodeVertexBuffer(d,n,st,nx());return d},
    ix=new Uint32Array(t);MD.decodeIndexBuffer(new Uint8Array(ix.buffer),t,4,nx());const R={n,t,ix,h},Q=new Uint16Array(vb(8).buffer),pos=R.pos=new Float32Array(n*3);{const[lo,r]=h.p;for(let i=0;i<n;i++)for(let q=0;q<3;q++)pos[i*3+q]=lo[q]+Q[i*4+q]/65535*r[q]}
  {const U=new Uint16Array(vb(4).buffer),uv=R.uv=new Float32Array(n*2),[lo,r]=h.u;for(let i=0;i<n;i++){uv[i*2]=lo[0]+U[i*2]/65535*r[0];uv[i*2+1]=lo[1]+U[i*2+1]/65535*r[1]}}
  const I16=!!h.M,nor=R.nor=I16?new Int16Array(n*4):new Int8Array(n*4),F=new Float64Array(n*3);
  if(h.nm==='full'){if(I16){const s=new Int16Array(vb(8).buffer);for(let i=0;i<n*4;i++)nor[i]=s[i]*96}else nor.set(new Int8Array(vb(4).buffer));const k=I16?32767:127;for(let i=0;i<n;i++){const x=nor[i*4]/k,y=nor[i*4+1]/k,z=nor[i*4+2]/k,l=Math.sqrt(x*x+y*y+z*z)||1;F[i*3]=x/l;F[i*3+1]=y/l;F[i*3+2]=z/l}}
  else{const N=smooth(n,ix,Q,pos),k=I16?32767:127;F.set(N);for(let i=0;i<n;i++)for(let q=0;q<3;q++)nor[i*4+q]=Math.round(N[i*3+q]*k);
    const ne=h.ne,E=nx(),D=new DataView(E.buffer,E.byteOffset,E.byteLength);let v=0;for(let e=0;e<ne;e++){v+=D.getUint32(e*4,true);let x,y,z;if(I16){x=D.getInt16(ne*4+e*6,true)*96;y=D.getInt16(ne*4+e*6+2,true)*96;z=D.getInt16(ne*4+e*6+4,true)*96}else{x=D.getInt8(ne*4+e*3);y=D.getInt8(ne*4+e*3+1);z=D.getInt8(ne*4+e*3+2)}
      nor[v*4]=x;nor[v*4+1]=y;nor[v*4+2]=z;const l=Math.sqrt(x*x+y*y+z*z)||1;F[v*3]=x/l;F[v*3+1]=y/l;F[v*3+2]=z/l}}
  if(h.T){const s=vb(4),tan=R.tan=new Int8Array(n*4),K=Math.PI/128;for(let i=0;i<n;i++){const x=F[i*3],y=F[i*3+1],z=F[i*3+2],sg=z>=0?1:-1,a=-1/(sg+z),c=x*y*a,th=s[i*4]*K,co=Math.cos(th),si=Math.sin(th);
      tan[i*4]=Math.round((co*(1+sg*x*x*a)+si*c)*127);tan[i*4+1]=Math.round((co*sg*c+si*(sg+y*y*a))*127);tan[i*4+2]=Math.round((-co*sg*x-si*y)*127);tan[i*4+3]=s[i*4+1]?127:-127}}
  if(h.C){const s=vb(4);R.col=s;for(let i=0;i<n;i++)s[i*4+3]=255}
  return R}
export const dec=b=>head(b)[0].v===2?dec2(b):dec1(b);
