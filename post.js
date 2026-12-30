// Acabado de imagen en pocas pasadas: oclusión ambiental, resplandor, rayos de sol, color, nitidez y reescalado.
import * as T from 'three';
const V='out vec2 vUv;void main(){vUv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(vUv*2.-1.,0.,1.);}';
const H='precision highp float;precision highp sampler2D;in vec2 vUv;out vec4 o;';
const mat=(f,u)=>new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:V,fragmentShader:H+f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
const u=v=>({value:v});
export class Post{
  constructor(R,scene,cam){this.R=R;this.scene=scene;this.cam=cam;this.scale=1;this.q=new T.Mesh(new T.BufferGeometry(),null);this.q.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));this.q.frustumCulled=false;this.oc=new T.OrthographicCamera(-1,1,1,-1,0,1);this.os=new T.Scene();this.os.add(this.q);this.os.matrixWorldAutoUpdate=false;
    this.f=R.extensions.has('EXT_color_buffer_float')?[T.RGBFormat,T.UnsignedInt101111Type]:[T.RGBAFormat,T.HalfFloatType];
    this.u={uS:u(new T.Vector3(.5,.5,0)),uC:u(new T.Color()),uTi:u(new T.Color(1,1,1)),uSat:u(1.08),uRad:u(0),uRet:u(new T.Vector2())};
    // oclusión ambiental a media resolución a partir de la profundidad
    this.ao=mat(`uniform sampler2D tD;uniform vec4 uP;uniform vec2 uPx;uniform float uF;float z(vec2 v){float d=textureLod(tD,v,0.).r*2.-1.;return uP.w/(d+uP.z);}vec3 pos(vec2 v){v=(floor(v/uPx)+.5)*uPx;float k=z(v);return vec3((v*2.-1.)*uP.xy*k,-k);}
      void main(){vec3 p=pos(vUv);float d=-p.z;if(d>uF){o=vec4(1.,0.,0.,1.);return;}vec3 a=pos(vUv+vec2(uPx.x,0.))-p,a2=p-pos(vUv-vec2(uPx.x,0.)),b=pos(vUv+vec2(0.,uPx.y))-p,b2=p-pos(vUv-vec2(0.,uPx.y));vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
        float r=1.1+d*.022,ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,oc=0.;vec2 rs=r/(uP.xy*2.*d);rs=min(rs,vec2(.16));
        for(int i=0;i<NS;i++){float k=(float(i)+.5)/float(NS),g=ph+float(i)*2.39996;vec3 q=pos(vUv+vec2(cos(g),sin(g))*rs*k)-p;float l=dot(q,q);oc+=max(dot(q,n)-.008*d-.03,0.)/(l+.06)*max(0.,1.-l/(r*r*1.6));}
        float v=clamp(1.-oc*2.*r/float(NS),0.,1.);o=vec4(mix(v,1.,smoothstep(uF*.6,uF,d)),clamp(d/300.,0.,1.),0.,1.);}`,{tD:u(null),uP:u(new T.Vector4()),uPx:u(new T.Vector2()),uF:u(190)});this.ao.defines={NS:10};
    this.pre=mat('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec3 s=min(texture(t,vUv+p*vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)).rgb,vec3(24.));float k=1./(1.+max(s.r,max(s.g,s.b)));c+=s*k;w+=k;}c/=w;float b=max(c.r,max(c.g,c.b));o=vec4(c,1.);o.rgb*=smoothstep(.95,2.2,b);}',{t:u(null),p:u(new T.Vector2())});
    this.dn=mat('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture(t,vUv).rgb*4.;c+=texture(t,vUv-p).rgb+texture(t,vUv+p).rgb+texture(t,vUv+vec2(p.x,-p.y)).rgb+texture(t,vUv-vec2(p.x,-p.y)).rgb;o=vec4(c/8.,1.);}',{t:u(null),p:u(new T.Vector2())});
    this.up=mat('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture(t,vUv+vec2(-p.x*2.,0.)).rgb+texture(t,vUv+vec2(p.x*2.,0.)).rgb+texture(t,vUv+vec2(0.,p.y*2.)).rgb+texture(t,vUv-vec2(0.,p.y*2.)).rgb;c+=2.*(texture(t,vUv+p).rgb+texture(t,vUv-p).rgb+texture(t,vUv+vec2(p.x,-p.y)).rgb+texture(t,vUv-vec2(p.x,-p.y)).rgb);o=vec4(c/12.,1.);}',{t:u(null),p:u(new T.Vector2())});this.up.blending=T.CustomBlending;this.up.blendSrc=T.OneFactor;this.up.blendDst=T.OneFactor;this.up.transparent=true;
    this.ray=mat(`uniform sampler2D t;uniform vec3 uS;void main(){vec2 d=(uS.xy-vUv)/20.*.85,p=vUv+d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float a=0.,w=1.;for(int i=0;i<20;i++){a+=clamp(dot(texture(t,clamp(p,0.,1.)).rgb,vec3(.33))-1.,0.,1.6)*w;w*=.94;p+=d;}o=vec4(vec3(a*.0198*uS.z),1.);}`,{t:u(null),uS:this.u.uS});
    this.fin=mat(`uniform sampler2D tC,tA,tB,tR;uniform vec3 uS,uC,uTi;uniform float uSat,uRad,uSh,uEx;uniform vec2 uRet,uPx,uAp;uniform ivec3 uOn;
      float bay(vec2 p){ivec2 i=ivec2(mod(p,4.));int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return(float(m[i.x+i.y*4])+.5)/16.-.5;}
      vec3 RT(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return a/b;}
      vec3 aces(vec3 c){c*=uEx/.6;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=RT(c);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;return clamp(c,0.,1.);}
      vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.002);}
      void main(){vec2 v=vUv;if(uRet.x>0.)v=(floor(vUv*uRet)+.5)/uRet;vec3 c=texture(tC,v).rgb;vec2 q=vUv-.5;
        if(uSh>0.&&uRet.x<=0.){vec3 e=tm(c),a=tm(texture(tC,v+vec2(0.,uPx.y)).rgb),b=tm(texture(tC,v-vec2(0.,uPx.y)).rgb),d=tm(texture(tC,v+vec2(uPx.x,0.)).rgb),f=tm(texture(tC,v-vec2(uPx.x,0.)).rgb);vec3 mn=min(e,min(min(a,b),min(d,f))),mx=max(e,max(max(a,b),max(d,f)));vec3 w=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-4),0.,1.))*(-1./mix(8.,5.,uSh));c=it(clamp((e+(a+b+d+f)*w)/(1.+4.*w),0.,.997));}
        if(uRad>.001){vec3 b=c;for(int i=1;i<7;i++)b+=texture(tC,vUv-q*dot(q,q)*uRad*float(i)/7.).rgb;c=b/7.;}
        if(uOn.x>0){float a=0.,w=0.,z0=texture(tA,v).g;for(int i=0;i<9;i++){vec2 s=texture(tA,v+vec2(float(i%3)-1.,float(i/3)-1.)*uAp*1.35).rg;float k=1./(1.+abs(s.g-z0)*900.);a+=s.r*k;w+=k;}a/=w;float l=dot(c,vec3(.3,.6,.1));c*=mix(a,1.,clamp(l*.55,0.,.8));}
        if(uOn.y>0)c+=texture(tB,vUv).rgb*.085;if(uOn.z>0)c+=uC*texture(tR,vUv).r;
        float l=dot(c,vec3(.25,.6,.15));c=max(mix(vec3(l),c,uSat),0.)*uTi;c*=1.-dot(q,q)*.62;if(uRet.x>0.){vec3 g=pow(c/(1.+c),vec3(.4545));g=clamp(floor(g*24.+bay(vUv*uRet)+.5)/24.,0.,.97);g=pow(g,vec3(2.2));c=g/(1.-g);}
        c=aces(c);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;o=vec4(c,1.);}`,
      {tC:u(null),tA:u(null),tB:u(null),tR:u(null),uSh:u(.35),uEx:u(.92),uPx:u(new T.Vector2()),uAp:u(new T.Vector2()),uOn:u(new T.Vector3()),...this.u});this.fin.uniforms.uOn.value=[0,0,0]}
  rt(w,h,o={}){return new T.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{format:this.f[0],type:this.f[1],depthBuffer:false,...o})}
  size(W,H,o){this.W=W;this.Hh=H;this.o=o;this.build()}
  setScale(s){if(Math.abs(s-this.scale)<.01)return;this.scale=s;if(this.o)this.build()}
  build(){const o=this.o,w=Math.round(this.W*this.scale),h=Math.round(this.Hh*this.scale);this.w=w;this.h=h;for(const k of['main','aoT','rayT'])this[k]?.dispose();this.b?.forEach(x=>x.dispose());
    this.main=this.rt(w,h,{depthBuffer:true,samples:o.msaa||0,depthTexture:o.ao?new T.DepthTexture(w,h,T.UnsignedIntType):null});this.aoT=o.ao?new T.WebGLRenderTarget(w>>1,h>>1,{format:T.RGFormat,type:T.HalfFloatType,depthBuffer:false}):null;
    this.b=[];if(o.bloom||o.ray)for(let i=1;i<=(o.bloom?6:2);i++)this.b.push(this.rt(w>>i,h>>i));this.rayT=o.ray?this.rt(w>>2,h>>2):null}
  pass(m,t){this.q.material=m;this.R.setRenderTarget(t);this.R.render(this.os,this.oc)}
  render(){const R=this.R,o=this.o,F=this.fin.uniforms,c=this.cam,ac=R.autoClear;R.setRenderTarget(this.main);R.clear();R.render(this.scene,c);R.autoClear=false;const sm=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;
    F.uOn.value=[o.ao?1:0,o.bloom?1:0,o.ray&&this.u.uS.value.z>.01?1:0];F.tC.value=this.main.texture;F.uPx.value.set(1/this.w,1/this.h);F.uSh.value=this.scale<.99?.6:o.sharp??.35;
    if(o.ao){const p=c.projectionMatrix.elements,U=this.ao.uniforms;U.tD.value=this.main.depthTexture;U.uP.value.set(1/p[0],1/p[5],p[10],-p[14]);U.uP.value.z=p[10];U.uP.value.w=p[14];U.uPx.value.set(1/this.w,1/this.h);this.pass(this.ao,this.aoT);F.tA.value=this.aoT.texture;F.uAp.value.set(2/this.w,2/this.h)}
    if(this.b.length){const b=this.b;this.pre.uniforms.t.value=this.main.texture;this.pre.uniforms.p.value.set(1/this.w,1/this.h);this.pass(this.pre,b[0]);for(let i=1;i<b.length;i++){this.dn.uniforms.t.value=b[i-1].texture;this.dn.uniforms.p.value.set(.5/b[i].width,.5/b[i].height);this.pass(this.dn,b[i])}
      if(F.uOn.value[2]){this.ray.uniforms.t.value=b[1].texture;this.pass(this.ray,this.rayT);F.tR.value=this.rayT.texture}
      if(o.bloom)for(let i=b.length-1;i>0;i--){this.up.uniforms.t.value=b[i].texture;this.up.uniforms.p.value.set(.5/b[i].width,.5/b[i].height);this.pass(this.up,b[i-1])}F.tB.value=b[0].texture}
    this.pass(this.fin,null);R.autoClear=ac;R.shadowMap.autoUpdate=sm}
}
