// Partículas y estelas.
import * as T from 'three';
export const hash=(i,k)=>{let x=Math.imul(i*374761393+k*668265263|0,1274126177);x^=x>>>15;x=Math.imul(x,2246822519);x^=x>>>13;return(x>>>0)/4294967296};
/* ---------- partículas: fuego, humo, chispas y agua ---------- */
function puff(smoke){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),I=g.createImageData(128,128),n=(x,y,s)=>{const h=(a,b)=>hash(a*57+b,s),X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,f=t=>t*t*(3-2*t);return(h(X,Y)*(1-f(u))+h(X+1,Y)*f(u))*(1-f(v))+(h(X,Y+1)*(1-f(u))+h(X+1,Y+1)*f(u))*f(v)};
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){const r=Math.hypot(x-64,y-64)/62,q=n(x/22,y/22,1)*.5+n(x/11,y/11,2)*.3+n(x/5,y/5,3)*.2,a=Math.max(0,Math.min(1,(1-r)*(smoke?1.5:1.1)*(q*1.7)-(smoke?.12:.05))),k=(y*128+x)*4;I.data[k]=I.data[k+1]=I.data[k+2]=150+q*105;I.data[k+3]=a*255}g.putImageData(I,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
export class Particles{
  constructor(scene,n,add){this.n=n;this.i=0;this.p=Array.from({length:n},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,l:0,L:1,s0:0,s1:0,r:0,g:0,b:0,a:0,gr:0,w:0,q:0}));const g=this.g=new T.BufferGeometry();this.P=new Float32Array(n*3);this.C=new Float32Array(n*4);this.S=new Float32Array(n*2);
    g.setAttribute('position',new T.BufferAttribute(this.P,3));g.setAttribute('c',new T.BufferAttribute(this.C,4));g.setAttribute('s',new T.BufferAttribute(this.S,2));
    this.m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{t:{value:puff(!add)},h:{value:800}},
      vertexShader:'attribute vec4 c;attribute vec2 s;varying vec4 vC;varying float vR;uniform float h;void main(){vC=c;vR=s.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(s.x*h/max(-m.z,.5),h*.9);if(c.a<=0.)gl_Position=vec4(9.);}',
      fragmentShader:'uniform sampler2D t;varying vec4 vC;varying float vR;void main(){vec2 q=gl_PointCoord-.5;float a=cos(vR),b=sin(vR);q=vec2(q.x*a-q.y*b,q.x*b+q.y*a)+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)discard;vec4 x=texture2D(t,q);gl_FragColor=vec4(vC.rgb*x.rgb,x.a*vC.a);}'}));
    this.m.frustumCulled=false;this.m.renderOrder=add?6:5;scene.add(this.m)}
  add(x,y,z,vx,vy,vz,l,s0,s1,r,g,b,a=1,gr=0){const p=this.p[this.i=(this.i+1)%this.n];p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.l=p.L=l;p.s0=s0;p.s1=s1;p.r=r;p.g=g;p.b=b;p.a=a;p.gr=gr;p.w=Math.random()*6;p.q=(Math.random()-.5)*1.5}
  step(dt){const f=Math.exp(-1.4*dt);let live=0;for(let i=0;i<this.n;i++){const p=this.p[i];if(p.l<=0){this.C[i*4+3]=0;continue}live++;p.l-=dt;const k=1-Math.max(p.l,0)/p.L;p.vy-=p.gr*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=f;p.vy*=f;p.vz*=f;
      this.P[i*3]=p.x;this.P[i*3+1]=p.y;this.P[i*3+2]=p.z;this.C[i*4]=p.r*(1-k*.6);this.C[i*4+1]=p.g*(1-k*.8);this.C[i*4+2]=p.b*(1-k*.9);this.C[i*4+3]=p.a*Math.min(1,k*12)*(1-k)*(1.3-k*.3);this.S[i*2]=p.s0+(p.s1-p.s0)*Math.sqrt(k);this.S[i*2+1]=p.w+p.q*k}
    this.m.visible=live>0;if(live)for(const k in this.g.attributes)this.g.attributes[k].needsUpdate=true}
}
/* ---------- estelas de láser ---------- */
export class Ribbon{
  constructor(scene,n,w,col){this.n=n;this.w=w;this.h=[];const g=this.g=new T.BufferGeometry();this.P=new Float32Array(n*6);const k=new Float32Array(n*2*2),ix=[];for(let i=0;i<n;i++){k[i*4]=i/(n-1);k[i*4+1]=-1;k[i*4+2]=i/(n-1);k[i*4+3]=1;if(i<n-1)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
    g.setAttribute('position',new T.BufferAttribute(this.P,3));g.setAttribute('k',new T.BufferAttribute(k,2));g.setIndex(ix);
    this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(...col)},f:{value:1}},vertexShader:'attribute vec2 k;varying vec2 v;void main(){v=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;uniform float f;void main(){float e=1.-abs(v.y),t=pow(1.-v.x,1.4);gl_FragColor=vec4((c*pow(e,1.5)*2.5+vec3(3.)*pow(e,6.))*t*f,1.);}'}));this.m.frustumCulled=false;this.m.renderOrder=7;scene.add(this.m);this.scene=scene}
  push(p){this.h.unshift(p.clone());if(this.h.length>this.n)this.h.pop()}
  draw(cam){const a=new T.Vector3(),b=new T.Vector3(),h=this.h;if(!h.length)return;for(let i=0;i<this.n;i++){const p=h[Math.min(i,h.length-1)],q=h[Math.min(i+1,h.length-1)],o=h[Math.max(Math.min(i-1,h.length-1),0)];a.subVectors(o,q);b.subVectors(cam,p).cross(a).normalize().multiplyScalar(this.w*(1-i/this.n*.7));this.P.set([p.x-b.x,p.y-b.y,p.z-b.z,p.x+b.x,p.y+b.y,p.z+b.z],i*6)}this.g.attributes.position.needsUpdate=true}
  dispose(){this.scene.remove(this.m);this.g.dispose();this.m.material.dispose()}
}
