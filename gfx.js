// Motor gráfico: cielo, suelos, agua, lava, clima, materiales y escenario por celdas.
import * as T from 'three';
import {hash} from './fx.js';
import {GPU,compress} from './gpu.js';
import {SPEC} from './bestiary.js';
import {dec,ready as geoReady} from './geo.js';
export * from './fx.js';
export const SUN_AZ=-.62,SUN=new T.Vector3(Math.sin(SUN_AZ),.07,-Math.cos(SUN_AZ)).normalize();
const v3=v=>`vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`,C=(r,g,b)=>new T.Color(r,g,b);
// colores de atmósfera compartidos por todos los materiales; cambian con cada mundo
export const ENV={uHA:{value:C(.27,.25,.39)},uHB:{value:C(.8,.38,.22)},uGl:{value:C(1,.5,.2)},uFD:{value:.00125},uRo:{value:0},uSk:{value:1},uMi:{value:new T.Vector2(0,.09)},tNz:{value:null}};
{const d=new Uint8Array(65536);for(let i=0;i<65536;i++)d[i]=hash(i,91)*256;const n=ENV.tNz.value=new T.DataTexture(d,256,256,T.RedFormat);n.wrapS=n.wrapT=T.RepeatWrapping;n.minFilter=n.magFilter=T.LinearFilter;n.needsUpdate=true}
const HAZE=`uniform vec3 uHA,uHB,uGl;uniform float uFD;vec3 hazeCol(vec3 d){float s=max(dot(d,${v3(SUN)}),0.);return mix(uHA,uHB,pow(s,3.)*.9)+uGl*pow(s,18.)*.3;}`;
const SKY_GLSL=`uniform sampler2D tSky;uniform float uRo,uSk;vec3 skyCol(vec3 d,float lod){float a=fract((atan(d.x,-d.z)-(${SUN_AZ.toFixed(3)}))/6.2831853+.5+uRo*smoothstep(.02,.3,d.y));float v=1.-acos(clamp(max(d.y,.004),0.,1.))/1.5707963;
  vec3 c=textureLod(tSky,vec2(a,1.-v),lod).rgb*2.5;c*=uSk;c/=1.+c*.24;float s=max(dot(d,${v3(SUN)}),0.);return c+uGl*(pow(s,900.)*18.+pow(s,60.)*.7+pow(s,8.)*.1);}`;
for(const k of['normal_fragment_maps','normal_fragment_begin'])T.ShaderChunk[k]=T.ShaderChunk[k].replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;','vec3 mapN;mapN.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;mapN.z=sqrt(max(1.-dot(mapN.xy,mapN.xy),.02));');
// antialias especular: donde la normal cambia más rápido que el píxel, el brillo se abre
const SPAA='{vec3 nx=dFdx(normal),ny=dFdy(normal);roughnessFactor=sqrt(min(roughnessFactor*roughnessFactor+min((dot(nx,nx)+dot(ny,ny))*.35,.3),1.));}';
T.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\n varying vec3 vFogV;\n#endif';
T.ShaderChunk.fog_vertex='#ifdef USE_FOG\n vFogV=mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG\n uniform vec3 fogColor;varying vec3 vFogV;uniform float fogDensity;uniform vec2 uMi;\n${HAZE}\n#endif`;
T.ShaderChunk.fog_fragment='#ifdef USE_FOG\n float fd=length(vFogV);vec3 fdir=(vFogV/fd)*mat3(viewMatrix);float ff=1.-exp(-pow(fd*uFD,1.6));if(uMi.x>0.){float dy=fdir.y*fd*uMi.y;ff=1.-(1.-ff)*exp(-uMi.x*fd*exp(-max(cameraPosition.y,0.)*uMi.y)*(abs(dy)<.001?1.:(1.-exp(-dy))/dy));}gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeCol(fdir),ff);\n#endif';

/* ---------- carga por mundo, con liberación de memoria ---------- */
export const A={geo:{},tex:{},max:4096,small:false,R:null,det:null,bytes:0};
// Los modelos viajan comprimidos dentro de un PNG sin pérdida: se descomprime y se deshacen los deltas.
async function pngBytes(url){const b=new Uint8Array(await(await fetch(url)).arrayBuffer()),d=new DataView(b.buffer);let o=8,h=0;const z=[];while(o<b.length){const n=d.getUint32(o),t=String.fromCharCode(...b.subarray(o+4,o+8));if(t==='IHDR')h=d.getUint32(o+12);if(t==='IDAT')z.push(b.subarray(o+8,o+8+n));o+=12+n}
  const raw=new Uint8Array(await new Response(new Blob(z).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),w=3072,out=new Uint8Array(w*h);for(let y=0;y<h;y++)out.set(raw.subarray(y*(w+1)+1,(y+1)*(w+1)),y*w);return out}
const LOOSE=/^(sky|fol)/;
const ENVG=new Set(['arch','bridge','cavern','column','crystal','gate','mesa','monolith','rib','rock','shroom','spire','stump','tower','tree','tunnel']);
// cada criatura es un paquete: geometría + color + relieve + rugosidad/metal/brillo
const TEXO=new Set(['rk','ms','bk','sd','gr','gd','sn','water']);
// h: malla principal y texturas grandes · g: mallas de media y larga distancia · l: texturas ligeras (móvil)
async function pack1(u){const b=await pngBytes(u),hl=new DataView(b.buffer).getUint32(0,true),d=JSON.parse(new TextDecoder().decode(b.subarray(4,4+hl))),o={};for(const k in d)o[k]=b.slice(4+hl+d[k][0],4+hl+d[k][0]+d[k][1]);return o}
async function pack(n){const f=TEXO.has(n)?[A.small?'l/':'h/']:ENVG.has(n)?(A.small?['g/']:['h/','g/']):A.small?['g/','l/']:['h/','g/'],o=Object.assign({},...await Promise.all(f.map(d=>pack1(d+n+'.png'))));return o}
function model(b,cre){const R=dec(b),{t,ix}=R,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(R.pos,3));g.setAttribute('uv',new T.BufferAttribute(R.uv,2));
  if(R.nor)g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(R.nor,4),3,0,true));if(R.tan)g.setAttribute('tangent',new T.BufferAttribute(R.tan,4,true));if(R.col)g.setAttribute(cre?'mk':'color',new T.BufferAttribute(R.col,4,true));
  g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();
  if(cre){let a=0,u=0;const P=g.attributes.position.array,U=g.attributes.uv.array,s=Math.max(3,Math.floor(t/9000)*3);for(let i=0;i<t-2;i+=s){const x=ix[i]*3,y=ix[i+1]*3,z=ix[i+2]*3,p=P[y]-P[x],q=P[y+1]-P[x+1],r=P[y+2]-P[x+2],l=P[z]-P[x],m=P[z+1]-P[x+1],k=P[z+2]-P[x+2];a+=Math.hypot(q*k-r*m,r*l-p*k,p*m-q*l);const c=ix[i]*2,d=ix[i+1]*2,e=ix[i+2]*2;u+=Math.abs((U[d]-U[c])*(U[e+1]-U[c+1])-(U[d+1]-U[c+1])*(U[e]-U[c]))}g.userData.uvs=Math.sqrt(a/Math.max(u,1e-9))}
  return g}
const L=new T.TextureLoader(),fit=(i,m)=>{if(i.width<=m)return i;const c=document.createElement('canvas');c.width=m;c.height=Math.round(i.height*m/i.width);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return c};
const bmp=(b,o)=>createImageBitmap(new Blob([b]),{colorSpaceConversion:'none',premultiplyAlpha:'none',...o});
const nap=()=>new Promise(r=>setTimeout(r,0));
/** convierte una imagen en textura: BC7/BC5 en la gráfica si se puede; si no, normal */
export function texOf(im,k){const n=/_n$/.test(k),al=/_a$/.test(k),c=al||/_c$/.test(k);let t=null;if(GPU.bc&&A.R&&im.width>=256&&im.width%4===0)try{t=compress(A.R,im,n?'n':al?'a':c?'c':'r')}catch(e){GPU.bc=false;console.warn('compresión desactivada',e.message)}
  if(!t){t=new T.Texture(im);t.bytes=im.width*im.height*5.33;t.needsUpdate=true;t.flipY=false}if(c)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(A.lite?2:GPU.tier>=3&&GPU.k!=='modern'?16:6,GPU.aniso||8);t.needsUpdate=true;return t}
async function detail(){if(A.det)return;const L=await Promise.all(['s/detail.webp','s/detail2.webp'].map(async u=>{const im=await bmp(await(await fetch(u)).blob()),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);im.close?.();return x.getImageData(0,0,c.width,c.height)})),w=L[0].width,n=(L[0].height+L[1].height)/w,D=new Uint8Array(w*w*n*4);D.set(L[0].data);D.set(L[1].data,L[0].data.length);const t=new T.DataArrayTexture(D,w,w,n);t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;A.det=t}
const GW={w:[],q:[],k:0,cb:{},ok:true};
function gwork(){if(!GW.ok)return null;try{const w=new Worker(new URL('./genw.js',import.meta.url),{type:'module'});w.onmessage=e=>{const c=GW.cb[e.data.k];delete GW.cb[e.data.k];w.busy=0;e.data.err?c[1](new Error(e.data.err)):c[0](e.data.o);pump()};w.onerror=e=>{GW.ok=false;for(const k in GW.cb){GW.cb[k][1](new Error('worker'));delete GW.cb[k]}for(const j of GW.q.splice(0))j.cb[1](new Error('worker'))};return w}catch(e){GW.ok=false;return null}}
function pump(){while(GW.q.length){let w=GW.w.find(w=>!w.busy);if(!w&&GW.w.length<Math.max(1,Math.min(A.small?2:6,(navigator.hardwareConcurrency||4)-2))){w=gwork();if(w)GW.w.push(w)}if(!w)break;const j=GW.q.shift();w.busy=1;GW.cb[j.k]=j.cb;w.postMessage({id:j.id,res:j.res,k:j.k,keep:!A.small})}}
let genMod=null;
async function sculpt(id,res){if(GW.ok)try{return await new Promise((a,b)=>{GW.q.push({id,res,k:++GW.k,cb:[a,b]});pump();if(!GW.ok)b(new Error('worker'))})}catch(e){if(GW.ok)throw e}
  genMod??=(async()=>{const m=await import('./gen.js');await import('./arch.js');await import('./dino.js');await import('./creta.js');return m})();const m=await genMod,o=[];for(const r of res){o.push(m.build(id,r,res.indexOf(r)));await nap()}return o}
/** resolución de escultura por criatura: grandes y jefes con más detalle */
export const BIG=new Set(['montura']);
export const genRes=id=>{const S=SPEC[id],big=BIG.has(id),k=A.small?.5:GPU.tier>=3?1:GPU.tier>=2?.85:.7,dino=/thero|quad|marine|ptero/.test(S[0]),r=(big?290:dino?235:S[5]<.55?150:210)*k;return[Math.round(r),Math.round(r*.5),Math.round(Math.max(r*.22,26))]};
function genGeo(o){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(o.pos,3));g.setAttribute('normal',new T.BufferAttribute(o.nor,3,true));g.setAttribute('gc',new T.BufferAttribute(o.col,4,true));g.setAttribute('mk',new T.BufferAttribute(o.mk,4,true));g.setIndex(new T.BufferAttribute(o.idx,1));g.computeBoundingSphere();g.computeBoundingBox();g.userData.gen=true;return g}
/** esculpe en segundo plano, por orden de aparición, lo que aún no hace falta */
export const ready=n=>!!A.geo[n];
export function hurry(n){const i=GW.q.findIndex(j=>j.id===n);if(i>0)GW.q.unshift(...GW.q.splice(i,1))}
function putGen(n,o){A.geo[n]=genGeo(o[0]);for(const k of['position','normal','gc','mk'])A.geo[n].attributes[k].onUpload(function(){this.array=null});A.geo[n+'_1']=genGeo(o[1]);A.geo[n+'_2']=genGeo(o[2])}
export const canStream=()=>{if(GW.ok&&!GW.w.length){const w=gwork();if(w)GW.w.push(w)}return GW.ok&&GW.w.length>0};
export async function load(geos,texs,onP=()=>{},later=[]){A.job=(A.job||0)+1;const job=A.job;for(const j of GW.q.splice(0))j.cb[1](new Error('cancelado'));if(!canStream())later=[];
  later=later.filter(n=>SPEC[n]);geos=geos.filter(n=>!later.includes(n)||A.geo[n]);const lset=new Set(later);
  await geoReady;await detail();const g=new Set(geos),x=new Set(texs.filter(k=>!SPEC[k.replace(/_[cnr]$/,'')])),base=k=>k.replace(/_[123lf]$/,''),gens=[...g].filter(n=>SPEC[n]&&!A.geo[n]);for(const n of gens)g.delete(n);for(const n of geos)if(SPEC[n])g.add(n);
  for(const k in A.geo)if(!g.has(base(k))&&!g.has(k)&&!lset.has(base(k))){A.geo[k].dispose();delete A.geo[k]}
  for(const k in A.tex)if(!x.has(k)){A.tex[k].dispose();delete A.tex[k]}
  const names=new Set([...g].map(base).filter(n=>!A.geo[n]&&!SPEC[n]));for(const k of x)if(!A.tex[k]&&!LOOSE.test(k))names.add(k.replace(/_[cnr]$/,''));
  const todo=[...[...names].map(n=>async()=>{const o=await pack(n);for(const k in o){if(/_[cnr]$/.test(k)&&k.startsWith(n+'_')){if(x.has(k)&&!A.tex[k]){const im=fit(await bmp(o[k]),A.max);await nap();A.tex[k]=texOf(im,k);A.th??={};if(/_[cn]$/.test(k)){const c=document.createElement('canvas');c.width=c.height=184;const z=c.getContext('2d');z.imageSmoothingQuality='high';z.drawImage(im,0,0,184,184);A.th[k]=c}if(A.tex[k].isCompressedTexture||im.getContext)im.close?.()}}else if(!A.geo[k]){A.geo[k]=model(o[k],!ENVG.has(n));await nap()}}}),
    ...gens.map(n=>async()=>{putGen(n,await sculpt(n,genRes(n)))}),
    ...[...x].filter(k=>k.startsWith('sky')&&!A.tex[k]).map(k=>async()=>{const im=fit(await bmp(await(await fetch('s/'+k+'.webp')).blob()),Math.min(A.small?4096:8192,GPU.maxTex||4096)),t=A.tex[k]=texOf(im,k+'_c');t.wrapT=T.ClampToEdgeWrapping;if(t.isCompressedTexture||im.getContext)im.close?.()})];
  for(const[k,u]of[['fol_a','s/fol_c.webp'],['fol_n','s/fol_n.webp']])if(x.has(k)&&!A.tex[k])todo.push(async()=>{const im=fit(await bmp(await(await fetch(u)).blob()),A.small?2048:4096);A.tex[k]=texOf(im,k);A.tex[k].wrapS=A.tex[k].wrapT=T.ClampToEdgeWrapping;A.tex[k].flipV=1;if(A.tex[k].isCompressedTexture)im.close?.()});
  let n=0;const tot=todo.length||1,run=async()=>{while(todo.length){await todo.shift()();onP(++n/tot)}};await Promise.all(Array.from({length:A.small?2:6},run));for(const n of g)A.geo[n]??=A.geo[n+'_1']||A.geo[n+'_l'];A.bytes=Object.values(A.tex).reduce((a,t)=>a+(t.bytes||0),0);onP(1);
  for(const n of later)if(!A.geo[n])sculpt(n,genRes(n)).then(o=>{if(A.job===job&&!A.geo[n])putGen(n,o)}).catch(()=>{})}
export const creatureFiles=n=>[[n],[n+'_c',n+'_n',n+'_r']];

/* ---------- cielo ---------- */
export class Sky{
  constructor(r,scene){this.r=r;this.scene=scene;this.u={tSky:{value:null},...ENV,uLow:{value:C(.05,.1,.13)},uHz:{value:.85}};
    const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:this.u,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 vD;uniform vec3 uLow;uniform float uHz;${HAZE}${SKY_GLSL}void main(){vec3 d=normalize(vD);vec3 c=skyCol(d,0.);c=mix(c,hazeCol(d),exp(-max(d.y,0.)*24.)*uHz);if(d.y<0.)c=mix(hazeCol(d),uLow,clamp(-d.y*5.,0.,1.));gl_FragColor=vec4(c,1.);}`});
    this.mesh=new T.Mesh(new T.SphereGeometry(50,64,32),m);this.mesh.frustumCulled=false;this.mesh.renderOrder=10}
  set(tex,low,hz=.85){this.u.tSky.value=tex;this.u.uLow.value.setRGB(...low);this.u.uHz.value=hz;const es=new T.Scene();this.mesh.scale.setScalar(1);this.mesh.position.set(0,0,0);es.add(this.mesh);const pm=new T.PMREMGenerator(this.r);this.rt?.dispose();this.rt=pm.fromScene(es,.008,.1,100);this.scene.environment=this.rt.texture;pm.dispose();this.mesh.scale.setScalar(36);this.scene.add(this.mesh)}
}
const RAILX='float railX(float z){return 70.*sin(-z/330.)+26.*sin(-z/173.);}';
const NOISE='float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';

// en los píxeles el ruido se lee de una textura: una lectura en lugar de cuatro funciones de dispersión
const NOISEF='uniform sampler2D tNz;float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(tNz,(i+f+.5)*.00390625,0.).r;}';
/* ---------- agua y lava ---------- */
export class Water{
  constructor(size){
    this.rt=new T.WebGLRenderTarget(size,size,{type:T.HalfFloatType,format:T.RGBAFormat,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.cam=new T.PerspectiveCamera();this.mat4=new T.Matrix4();this.on=true;this.lava=false;
    this.u={tSky:{value:null},tN:{value:null},tC:{value:null},tR:{value:this.rt.texture},uM:{value:this.mat4},uT:{value:0},uR:{value:1},uL:{value:0},uW:{value:1},uTr:{value:new T.Vector3()},uDeep:{value:C(.012,.055,.075)},uSh:{value:C(.05,.17,.17)},uSp:{value:C(1,.62,.32)},...ENV};
    const g=new T.PlaneGeometry(6000,6000,1,1).rotateX(-Math.PI/2);
    this.mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:this.u,vertexShader:'uniform mat4 uM;varying vec3 vW;varying vec4 vR;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`uniform sampler2D tN,tR,tC;uniform vec3 uTr;uniform float uT,uR,uL,uW;uniform vec3 uDeep,uSh,uSp;varying vec3 vW;varying vec4 vR;${HAZE}${SKY_GLSL}${NOISEF}${RAILX}${TERR3}
      vec3 nm(vec2 p){return texture2D(tN,p).xyz*2.-1.;}
      void main(){vec3 V=cameraPosition-vW;float d=length(V);V/=d;vec2 p=vW.xz;vec3 c;
        if(uL>.5){ // lava: costra que se agrieta y fluye
          vec2 q=p*.028+vec2(vn(p*.012+uT*.03),vn(p*.013+7.-uT*.025))*1.7;float a=abs(vn(q*1.6+uT*.03)-.5)*2.,b=abs(vn(q*4.3-uT*.05)-.5)*2.;float k=1.-smoothstep(.0,.30,a*.75+b*.25),w=smoothstep(.55,.8,vn(p*.011-uT*.02));k=max(k,w*(.55+.45*vn(q*7.)));
          vec3 r=texture2D(tC,p*.045+q*.1).rgb*texture2D(tC,p*.013).rgb*1.4;c=r*vec3(.35,.25,.25)+mix(vec3(.9,.05,.0),vec3(4.5,1.7,.28),k*k)*pow(k,1.7)*1.25;c+=vec3(.5,.06,.01)*(1.-smoothstep(.1,.75,a))*.35;
        }else{
          float cr=1./(1.+d*.0045);vec3 n=nm(p*.021+uT*vec2(.011,.017))+nm(p*.047-uT*vec2(.021,.009))+nm(p.yx*.13+uT*vec2(.03,.041))*.8*cr+nm(p*.0043+uT*.003)*1.1;
          vec3 fN=nm(p*.33+uT*vec2(.05,-.04))*smoothstep(90.,5.,d);n.xy+=fN.xy*.55;
          vec3 N=normalize(vec3(n.x*.34*cr*uW,2.6,n.y*.34*cr*uW));float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);
          vec3 refl=mix(skyCol(normalize(R),2.),hazeCol(R),exp(-R.y*24.)*.8);if(uR>.5){vec2 q=vR.xy/vR.w+N.xz*vec2(.2,.34)*(.25+.75*cr);refl=textureLod(tR,clamp(q,.002,.998),1.2*smoothstep(120.,10.,d)).rgb;}
          vec3 Lg=${v3(new T.Vector3(SUN.x,.2,SUN.z).normalize())},H=normalize(Lg+V);float g=pow(max(dot(normalize(vec3(n.x*.55,2.,n.y*.55)),H),0.),420.);
          float cre=clamp(n.x*n.y*.6+.35,0.,1.);c=mix(mix(uDeep,uSh,cre*max(V.y,0.)),refl,clamp(F*1.15,0.,1.))+uSp*g*5.;
          float fo=smoothstep(.62,.95,vn(p*.09+n.xy*.5+uT*.1)*vn(p*.021-uT*.03)*1.9)*max(uW-1.,0.);c=mix(c,vec3(.75,.8,.82)*(.4+uHA),fo*cr*.8);
          if(uTr.x>.5&&d<420.){float dp=-hg3(p,uTr.y,uTr.z)-(vn(p*.23)-.5)*.34+n.x*.10,sh=1.-smoothstep(.1,3.2,dp);vec3 bed=texture2D(tC,p*.09+N.xz*.25).rgb;c=mix(c,mix(bed*vec3(.42,.36,.20),uSh*1.1,smoothstep(.2,2.6,dp))*(uHA*.6+uHB*.9)*1.15+refl*F,sh*.86*(1.-F));float ed=smoothstep(.55,.0,dp+.22*sin(uT*.8+vn(p*.3)*6.))*smoothstep(.25,.95,vn(p*1.3+uT*.16)*.6+vn(p*3.7-uT*.2)*.5);c=mix(c,vec3(.72,.74,.68)*(uHA*.7+uHB*.8),ed*.42);}}
        c=mix(c,hazeCol(-V),1.-exp(-pow(d*uFD,1.6)));gl_FragColor=vec4(c,1.);
      }`}));this.mesh.frustumCulled=false;this.mesh.renderOrder=4}
  set(o,tr){this.mesh.visible=!!o;this.act=!!o;if(!o)return;this.lava=!!o.lava;this.u.uTr.value.set(tr?1:0,tr?.base??0,tr?.amp??0);this.u.uL.value=o.lava?1:0;this.u.uW.value=o.wave??1;this.u.uDeep.value.setRGB(...(o.deep||[.012,.055,.075]));this.u.uSh.value.setRGB(...(o.shal||[.05,.17,.17]));this.u.uSp.value.setRGB(...(o.spec||[1,.62,.32]));this.u.tN.value=A.tex.water_n;this.u.tC.value=A.tex.rk_c}
  render(r,scene,cam,t,swap){
    this.u.uT.value=t;this.mesh.position.set(cam.position.x,0,cam.position.z);const go=this.on&&this.act&&!this.lava;this.u.uR.value=go?1:0;if(!go)return;
    const c=this.cam,p=cam.position,d=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),u=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);
    c.position.set(p.x,-p.y,p.z);c.up.set(u.x,-u.y,u.z);c.lookAt(p.x+d.x,-(p.y+d.y),p.z+d.z);c.projectionMatrix.copy(cam.projectionMatrix);c.updateMatrixWorld();
    this.mat4.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl=new T.Plane(new T.Vector3(0,1,0),-.05).applyMatrix4(c.matrixWorldInverse),cp=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=c.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;
    this.mesh.visible=false;const old=r.getRenderTarget(),sa=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setRenderTarget(this.rt);r.clear();swap?.(1);r.render(scene,c);swap?.(0);r.setRenderTarget(old);r.shadowMap.autoUpdate=sa;this.mesh.visible=true}
}

/* ---------- terreno: dunas, nieve, selva, roca y mar de nubes ---------- */
const sst=(a,b,x)=>{const t=Math.min(Math.max((x-a)/(b-a),0),1);return t*t*(3-2*t)};
/** altura del valle fluvial (terreno k=3), igual que en el sombreador salvo un rizo de medio palmo */
export const terr3=(x,z,base,amp)=>{const o=x-(70*Math.sin(-z/330)+26*Math.sin(-z/173)),sd=o<0?-1:1,dx=Math.abs(o)+4*Math.sin(z*.037+sd*1.7)+2.3*Math.sin(z*.113+sd*4),a=Math.sin(x*.021+1.7*Math.sin(z*.0131))*Math.sin(z*.0173+1.3*Math.sin(x*.0117))*.5+.5,rs=Math.sin(x*.0072+1.3*Math.sin(z*.0047))*Math.cos(z*.0061+.9*Math.sin(x*.0053)),r=1.09-Math.sqrt(rs*rs+.008);
  return -5+(base+5)*sst(13,30,dx)+(Math.sin(x*.11+z*.07)*Math.sin(z*.093-x*.05)*.55+Math.sin(x*.031-z*.043)*Math.sin(z*.027+x*.05)*1.6*sst(40,64,dx))*sst(28,40,dx)+amp*sst(62,190,dx)*(.25+.75*a)+150*sst(240,620,dx)*r*r};
const TERR3='float hg3(vec2 p,float base,float amp){float o=p.x-railX(p.y),sd=o<0.?-1.:1.,dx=abs(o)+4.*sin(p.y*.037+sd*1.7)+2.3*sin(p.y*.113+sd*4.),a=sin(p.x*.021+1.7*sin(p.y*.0131))*sin(p.y*.0173+1.3*sin(p.x*.0117))*.5+.5,rs=sin(p.x*.0072+1.3*sin(p.y*.0047))*cos(p.y*.0061+.9*sin(p.x*.0053)),r=1.09-sqrt(rs*rs+.008);return -5.+(base+5.)*smoothstep(13.,30.,dx)+(sin(p.x*.11+p.y*.07)*sin(p.y*.093-p.x*.05)*.55+sin(p.x*.031-p.y*.043)*sin(p.y*.027+p.x*.05)*1.6*smoothstep(40.,64.,dx))*smoothstep(28.,40.,dx)+amp*smoothstep(62.,190.,dx)*(.25+.75*a)+150.*smoothstep(240.,620.,dx)*r*r;}';
/** dos mallas: una fina bajo el jugador y otra amplia hasta el horizonte */
export class Terrain{
  constructor(){this.u={uTm:{value:0},uAmp:{value:6},uBase:{value:-1},uK:{value:0},uTx:{value:.06},t2:{value:null},n2:{value:null},t3:{value:null},n3:{value:null},...ENV};this.mesh=new T.Group();this.mesh.visible=false;this.p=[];
    for(const[sz,n,inn]of[[384,256,1],[1560,208,0]]){const g=new T.PlaneGeometry(sz,sz,n,n).rotateX(-Math.PI/2),m=this.make(inn,384/2),q=new T.Mesh(g,m);q.frustumCulled=false;q.receiveShadow=!!inn;q.renderOrder=3;q.cs=sz/n;this.mesh.add(q);this.p.push(q)}}
  make(inn,half){const m=new T.MeshStandardMaterial({roughness:.95,metalness:0,envMapIntensity:.9,map:new T.Texture(),normalMap:new T.Texture()});const uC=this['c'+inn]={value:new T.Vector2()};
    const H=`uniform float uTm,uAmp,uBase,uK,uTx;varying vec3 vWp;${NOISE}${RAILX}${TERR3}
      float hgt(vec2 p){if(uK>2.5)return hg3(p,uBase,uAmp)+(vn(p*.23)-.5)*.34+(vn(p*.71)-.5)*.10;
        float dx=abs(p.x-railX(p.y)),w=.22+.95*smoothstep(14.,130.,dx);
        if(uK>1.5){vec2 q=p*.012+uTm*.012;float a=vn(q)*.6+vn(q*2.3+4.)*.27+vn(q*5.1+9.)*.13;a=1.-abs(a*2.-1.);float b=vn(q*9.)*.12+vn(q*19.)*.05;return uBase+uAmp*(a*(.5+.5*w)+b);}
        float a=vn(p*.011)*.62+vn(p*.027+5.)*.28+vn(p*.071+9.)*.1;if(uK>.5&&uK<1.5){float r=1.-abs(vn(p*.017+vec2(vn(p*.006)*2.,0.))*2.-1.);a=mix(a,r*r,.65);}return uBase+uAmp*a*w+(vn(p*.21)-.5)*uAmp*.028;}`;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u,{uC0:this.c1||uC});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+H)
      .replace('#include <beginnormal_vertex>',`vec3 wp0=(modelMatrix*vec4(position,1.)).xyz;const float ee=${inn?'1.':'3.'};float h0=hgt(wp0.xz),hx=hgt(wp0.xz+vec2(ee,0.)),hz=hgt(wp0.xz+vec2(0.,ee));vec3 objectNormal=normalize(vec3(h0-hx,ee,h0-hz));`)
      .replace('#include <begin_vertex>','vec3 transformed=vec3(position.x,h0,position.z);vWp=vec3(wp0.x,h0,wp0.z);').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vNormalMapUv=(modelMatrix*vec4(position,1.)).xz*uTx*vec2(1.,-1.);');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform float uK,uAmp,uBase,uTm;uniform vec2 uC0;uniform sampler2D t2,n2,t3,n3;varying vec3 vWp;float wetT;vec3 nT;${NOISEF}
        // dos lecturas desplazadas y mezcladas por ruido: rompe la repetición de la baldosa
        vec3 ut(sampler2D t,vec2 u,float k){vec2 dx=dFdx(u),dy=dFdy(u);vec3 a=k<.99?textureGrad(t,u,dx,dy).rgb:vec3(0.);if(k>.01){vec3 b=textureGrad(t,u.yx*vec2(-.93,.93)+.37,dx.yx*vec2(-.93,.93),dy.yx*vec2(-.93,.93)).rgb;a=mix(a,b,k);}return a;}float lu(vec3 c){return dot(c,vec3(.333));}`)
      .replace('#include <map_fragment>',`${inn?'':`{vec2 q=abs(vWp.xz-uC0);if(max(q.x,q.y)<${(half-5).toFixed(1)})discard;}`}wetT=0.;nT=vec3(0.);float mixK=smoothstep(.35,.65,vn(vWp.xz*.045)),cd=length(vViewPosition);
        if(uK>2.5){vec3 gN=normalize(cross(dFdx(vWp),dFdy(vWp)));float sl=1.-abs(gN.y);vec2 u=vMapUv;float nn=vn(vWp.xz*.06),n3_=vn(vWp.xz*.31+7.),mid=smoothstep(140.,30.,cd);
          vec3 A=ut(map,u*1.3,mixK),A2=texture2D(map,u*6.1).rgb,B=ut(t2,u*1.1+.2,mixK),B2=texture2D(t2,u*5.3).rgb,R=ut(t3,u*.8,mixK),R2=texture2D(t3,u*4.7).rgb;
          A*=mix(1.,.45+1.6*lu(A2),mid);B*=mix(1.,.45+1.45*lu(B2),mid);R*=mix(1.,.5+1.3*lu(R2),mid);
          float hb=lu(B)*.6+nn*.75+n3_*.3,wB=smoothstep(.70,1.0,hb+smoothstep(36.,70.,vWp.y+30.)*.12),wR=smoothstep(.20,.42,sl+.12*(lu(R)-.35));
          vec3 A_=A*vec3(.70,1.02,.60)*(.66+.5*n3_),c=mix(A_,B*vec3(.62,.60,.42),wB);c=mix(c,A*vec3(.45,.70,.28),smoothstep(.45,.8,vn(vWp.xz*.019+3.))*.55);c=mix(c,R*vec3(1.0,.98,.86),wR);
          // playa: arena gruesa, barro oscuro y brillo de agua
          float by=vWp.y+(n3_-.5)*.7+(nn-.5)*.8,sand=smoothstep(2.0,1.0,by),mud=smoothstep(.9,.15,by);vec3 S=B*vec3(1.0,.88,.66)*(.75+.5*lu(R2));c=mix(c,S,sand*(1.-wR));c=mix(c,S*vec3(.34,.29,.22),mud);wetT=mud;
          diffuseColor.rgb=c*(.80+.34*vn(vWp.xz*.012));vec3 bA=texture2D(normalMap,u*1.3).xyz*2.-1.,bB=texture2D(n2,u*1.1+.2).xyz*2.-1.,bR=texture2D(n3,u*.8).xyz*2.-1.,bD=mix(texture2D(normalMap,u*6.1).xyz,texture2D(n2,u*5.3).xyz,wB)*2.-1.;
          vec2 g=mix(mix(bA.xy,bB.xy,wB),bR.xy*1.7,wR)+bD.xy*.9*mid;g*=1.-mud*.65;nT=vec3(g.x,0.,-g.y);}
        else if(abs(uK-2.)<.5){float e=clamp((vWp.y-uBase)/uAmp,0.,1.);diffuseColor.rgb*=mix(vec3(.50,.60,.80),vec3(1.12),smoothstep(.1,.85,e));}
        else{vec3 tA=ut(map,vMapUv,mixK),tB=texture2D(map,vMapUv*.21+.37).rgb,tD=texture2D(map,vMapUv*4.7).rgb,tE=texture2D(map,vMapUv.yx*17.3).rgb;float nr=smoothstep(60.,8.,cd);
          diffuseColor.rgb*=tA*(tB/max(lu(tB),.05)*.33+.67*lu(tB)/.42)*(.62+.9*lu(tD))*mix(1.,.55+1.25*lu(tE),nr);diffuseColor.rgb*=.78+.42*vn(vWp.xz*.02);}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.22,wetT);')
      .replace('#include <normal_fragment_maps>',`if(uK>2.5){normal=normalize(normal+(viewMatrix*vec4(nT*.85,0.)).xyz);}
        else if(abs(uK-2.)>.5){vec3 b1=texture2D(normalMap,vNormalMapUv).xyz*2.-1.,b2=texture2D(normalMap,vNormalMapUv*4.7).xyz*2.-1.,b3=(texture2D(normalMap,vNormalMapUv.yx*17.3).xyz*2.-1.)*smoothstep(60.,8.,length(vViewPosition));vec2 rp=uK>.5&&uK<1.5?vec2(0.,cos(vWp.z*2.2+vWp.x*.5+vn(vWp.xz*.12)*9.)*.28):vec2(0.);vec3 g=vec3(b1.x+b2.x*.6+b3.x*.5+rp.x,0.,-(b1.y+b2.y*.6+b3.y*.5)+rp.y);normal=normalize(normal+(viewMatrix*vec4(g*.75,0.)).xyz);}
        else{vec2 q=vWp.xz*.11+uTm*.02;float n0=vn(q)+.5*vn(q*2.7);vec3 g=vec3(n0-vn(q+vec2(.12,0.))-.5*vn((q+vec2(.12,0.))*2.7),0.,n0-vn(q+vec2(0.,.12))-.5*vn((q+vec2(0.,.12))*2.7))*2.;normal=normalize(normal+(viewMatrix*vec4(g,0.)).xyz);}`)
      .replace('#include <emissivemap_fragment>','if(abs(uK-2.)<.5)totalEmissiveRadiance+=diffuseColor.rgb*.16;')};m.customProgramCacheKey=()=>'terr'+inn;return m}
  set(o){this.mesh.visible=!!o;if(!o)return;const u=this.u;u.uK.value=o.k||0;u.uAmp.value=o.amp;u.uBase.value=o.base;u.uTx.value=o.tx||.06;const X=(n,k)=>A.tex[n+k]||A.tex[o.t+k];u.t2.value=X(o.t2,'_c');u.n2.value=X(o.t2,'_n');u.t3.value=X(o.t3,'_c');u.n3.value=X(o.t3,'_n');for(const{material:m}of this.p){m.map=A.tex[o.t+'_c'];m.normalMap=A.tex[o.t+'_n'];m.color.setRGB(...(o.col||[1,1,1]));m.roughness=o.rough??.95}}
  update(c,t){this.u.uTm.value=t;for(const q of this.p){const g=q.cs;q.position.set(Math.round(c.x/g)*g,0,Math.round(c.z/g)*g)}this.c1.value.set(this.p[0].position.x,this.p[0].position.z)}
}

/* ---------- criaturas ---------- */
const DEF=`uniform float uT,uFlap,uX0,uY0,uTail,uNeck,uArc,uFold,uHang,uHy;uniform vec2 uTurn;uniform vec4 uLeg;
void creature(inout vec3 p,inout vec3 n,inout vec3 tg){
  if(uArc>0.){float w=.075,q=p.z*w+uT;float s=sin(q),c=cos(q),sl=uArc*w*c,k=inversesqrt(1.+sl*sl);vec3 N=vec3(0.,k,-sl*k),Z=vec3(0.,sl*k,k),o=vec3(0.,uArc*s,p.z);
    n=vec3(n.x,0.,0.)+N*n.y+Z*n.z;tg=vec3(tg.x,0.,0.)+N*tg.y+Z*tg.z;p=o+vec3(p.x,0.,0.)+N*p.y;return;}
  if(uHang!=0.){float h=max(p.y*sign(uHang)-uHy,0.)*abs(uHang);p.x+=sin(uT+p.y*.55+p.z*.4)*h*.16;p.z+=cos(uT*.8+p.y*.5+p.x*.4)*h*.13;}
  float sg=p.x<0.?-1.:1.,s=abs(p.x)-uX0;
  if(s>0.){float a=(sin(uT)*.42+.10)*uFlap*smoothstep(0.,1.2,s),b=(sin(uT-1.15)*.085-.012)*uFlap;b+=b<0.?-1e-4:1e-4;float th=a+b*s,st=sin(th),ct=cos(th),y=p.y-uY0;
    p.x=sg*(uX0+(st-sin(a))/b-y*st);p.y=uY0+(cos(a)-ct)/b+y*ct;p.z+=s*(.10*cos(uT))*uFlap;vec3 m=n;n.x=sg*(sg*m.x*ct-m.y*st);n.y=sg*m.x*st+m.y*ct;m=tg;tg.x=sg*(sg*m.x*ct-m.y*st);tg.y=sg*m.x*st+m.y*ct;
    if(uFold!=0.){float f=uFold*smoothstep(0.,2.6,s),cf=cos(f),sf=sin(f),x=abs(p.x)-uX0;p.x=sg*(uX0+x*cf-max(p.z+.4,0.)*sf*.55);p.z=p.z*mix(1.,.8,abs(uFold))+x*sf;m=n;n.x=m.x*cf-sg*m.z*sf;n.z=sg*m.x*sf+m.z*cf;}}
  float t=max(p.z-2.,0.)*uTail,h=max(-p.z-1.6,0.)*uNeck;
  p.x+=-uTurn.x*t*t*.022+uTurn.x*h*h*.045+sin(uT*.5-p.z*.42)*t*.05;p.y+=-uTurn.y*t*t*.016+uTurn.y*h*h*.03-sin(uT-.7-p.z*.3)*t*.045+sin(uT+.4)*(h*.03-.10*uFlap);
  if(uLeg.x>0.){float lg=max(uLeg.y-p.y,0.)*(uLeg.w>0.?smoothstep(uLeg.w*.55,uLeg.w,abs(p.x)):1.);if(lg>0.){float ph=uT+(p.x>0.?0.:3.1416)+(p.z>uLeg.z?0.:3.1416);p.z+=sin(ph)*uLeg.x*lg;p.y+=max(cos(ph),0.)*uLeg.x*lg*.32;}else p.y+=sin(uT*2.)*uLeg.x*.06;}
}`;
export function creature(name,o={}){if(!A.geo[name]&&o.fb){const g=A.geo[o.fb];A.geo[name]=g;const m=creature(name,{...o,fb:null});delete A.geo[name];return m}
  const u={uT:{value:Math.random()*6},uFlap:{value:o.flap??1},uX0:{value:o.x0??.6},uY0:{value:o.y0??.3},uTail:{value:o.tail??1},uNeck:{value:o.neck??1},uArc:{value:o.arc??0},uFold:{value:0},uHang:{value:o.hang??0},uHy:{value:o.hy??.5},uLeg:{value:new T.Vector4(...(o.leg||[0,0,0,0]),0,0,0,0).set(...[0,1,2,3].map(i=>(o.leg||[])[i]||0))},uTurn:{value:new T.Vector2()},uHit:{value:0},uIce:{value:0},uGlow:{value:o.glow??5},uDt:{value:A.geo[name].userData.gen?1/(o.dsz||Math.min(Math.max(A.geo[name].boundingSphere.radius*.085,.5),1.3)):(A.geo[name].userData.uvs||20)/(o.dsz||(A.geo[name].boundingSphere.radius*.16))},tD:{value:A.det}};
  if(A.geo[name].userData.gen)return genCreature(name,o,u);
  const rigid=!!o.rigid,det=!A.lite,m=new T.MeshStandardMaterial({map:A.tex[name+'_c'],normalMap:A.tex[name+'_n'],roughnessMap:A.tex[name+'_r'],metalnessMap:A.tex[name+'_r'],metalness:o.metal??1,color:Array.isArray(o.tint)?new T.Color(...o.tint):new T.Color().setScalar(o.tint??1),roughness:1,side:o.ds===false?T.FrontSide:T.DoubleSide,envMapIntensity:o.env??1.15});
  const inj=(sh,depth)=>{Object.assign(sh.uniforms,u,ENV);if(!rigid){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+DEF);
      if(depth)sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;vec3 dn=vec3(0.,1.,0.),dt=vec3(1.,0.,0.);creature(transformed,dn,dt);');
      else sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 cPos=position;\n#ifdef USE_TANGENT\n creature(cPos,objectNormal,objectTangent);\n#else\n vec3 cT=vec3(1.,0.,0.);creature(cPos,objectNormal,cT);\n#endif').replace('#include <begin_vertex>','vec3 transformed=cPos;')}
    if(!depth)sh.vertexShader=sh.vertexShader.replace('#include <common>','attribute vec3 mk;varying vec3 vMk;\n#include <common>').replace('#include <begin_vertex>','#include <begin_vertex>\nvMk=mk;').replace('vec3 transformed=cPos;','vec3 transformed=cPos;vMk=mk;');
    if(!depth)sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uHit,uGlow,uDt,uIce;uniform mediump sampler2DArray tD;varying vec3 vMk;vec3 dtx;')
      .replace('#include <map_fragment>',`#include <map_fragment>\n${det?`{vec2 q=vMapUv*uDt;float w0=clamp(vMk.r,0.,1.),w2=clamp(vMk.g,0.,1.)*(1.-w0),w3=clamp(vMk.b,0.,1.)*(1.-w0)*(1.-w2),w1=max(1.-w0-w2-w3,0.);dtx=vec3(0.);if(w0>.02)dtx+=texture(tD,vec3(q,0.)).xyz*w0;else dtx+=vec3(.5)*w0;if(w1>.02)dtx+=texture(tD,vec3(q,1.)).xyz*w1;else dtx+=vec3(.5)*w1;if(w2>.02)dtx+=texture(tD,vec3(q,2.)).xyz*w2;else dtx+=vec3(.5)*w2;if(w3>.02)dtx+=mix(vec3(.5),texture(tD,vec3(q*1.2,3.)).xyz,.45)*w3;else dtx+=vec3(.5)*w3;diffuseColor.rgb*=mix(1.,.62+dtx.z*.76,.45+.55*clamp(vMk.r+vMk.g+vMk.b,0.,1.));}`:'dtx=vec3(.5);'}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.85,1.),uIce*.7);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(.5-dtx.z)*.34,.06,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${det?'normal=normalize(normal+tbn*vec3((dtx.xy*2.-1.)*mix(.28,.7,clamp(vMk.r+vMk.g*.6+vMk.b,0.,1.)),0.));':''}${SPAA}`)
      .replace('#include <emissivemap_fragment>',`float gl=texture2D(roughnessMap,vRoughnessMapUv).r;totalEmissiveRadiance+=diffuseColor.rgb*gl*uGlow+vec3(1.,.75,.5)*uHit;`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n{float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);reflectedLight.indirectDiffuse+=(uHA*.5+uHB*.3)*rim*(.12+diffuseColor.rgb);}${o.sss?`{vec3 Ld=normalize((viewMatrix*vec4(${v3(SUN)},0.)).xyz);float mem=smoothstep(.12,.35,diffuseColor.r-diffuseColor.b*1.6);reflectedLight.directDiffuse+=diffuseColor.rgb*mem*(.3+pow(max(dot(-normalize(vViewPosition),Ld),0.),2.)*1.8)*(uGl+.25);}`:''}`)
      .replace('uniform float uHit','uniform vec3 uHAx;uniform float uHit').replace('uniform vec3 uHAx;','')};
  m.onBeforeCompile=s=>inj(s);m.customProgramCacheKey=()=>'cr'+rigid+!!o.sss+det;
  const g=new T.Mesh(A.geo[name],m);g.lods=[A.geo[name],A.geo[name+'_1']||A.geo[name],A.geo[name+'_2']||A.geo[name+'_1']||A.geo[name]];g.rad=A.geo[name].boundingSphere.radius;g.castShadow=!!o.shadow;g.receiveShadow=!!o.shadow;g.frustumCulled=!!rigid;g.u=u;g.isCre=true;
  if(o.shadow&&!rigid){const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});d.onBeforeCompile=s=>inj(s,true);d.customProgramCacheKey=()=>'crd';g.customDepthMaterial=d}
  return g;
}

// capas del relieve fino: 0 escama de dragón · 1-2 metal y placa · 3 cuero · 4 piel de dinosaurio · 5 pelo · 6 membrana · 7 plumas
const LAY={peb:[4,3],fur:[5,6],fea:[7,7]};
function genCreature(name,o,u){
  const rigid=!!o.rigid,det=!A.lite,sk=SPEC[name][1].skin,ly=LAY[sk]||[0,3],soft=sk==='fur'||sk==='fea',m=new T.MeshStandardMaterial({metalness:1,roughness:1,side:T.DoubleSide,envMapIntensity:o.env??1.1});if(sk==='fur')u.uDt.value*=1.5;else if(sk==='fea')u.uDt.value*=1.1;else if(sk==='peb')u.uDt.value*=.95;
  const inj=(sh,depth)=>{Object.assign(sh.uniforms,u,ENV);if(!rigid){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+DEF);
      if(depth)sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;vec3 dn=vec3(0.,1.,0.),dt=vec3(1.,0.,0.);creature(transformed,dn,dt);');
      else sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 cPos=position;vec3 cT=vec3(1.,0.,0.);creature(cPos,objectNormal,cT);').replace('#include <begin_vertex>','vec3 transformed=cPos;')}
    if(depth)return;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','attribute vec4 mk;attribute vec4 gc;varying vec4 vMk,vGc;varying vec3 vOp,vOn;\n#include <common>').replace('#include <beginnormal_vertex>','vMk=mk;vGc=gc;vOp=position;vOn=normal;\n#include <beginnormal_vertex>');
    // relieve por proyección en tres ejes: cerca de la arista se mezclan, lejos se lee uno solo
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nuniform float uHit,uGlow,uDt,uIce;uniform mediump sampler2DArray tD;varying vec4 vMk,vGc;varying vec3 vOp,vOn;vec3 dtx;vec2 dq;float mw0,mw3;
      vec3 layer(vec2 q,vec4 w){vec3 r=vec3(0.);if(w.x>.02)r+=texture(tD,vec3(q,${ly[0]}.)).xyz*w.x;else r+=vec3(.5)*w.x;if(w.y>.02)r+=texture(tD,vec3(q,1.)).xyz*w.y;else r+=vec3(.5)*w.y;if(w.z>.02)r+=texture(tD,vec3(q,2.)).xyz*w.z;else r+=vec3(.5)*w.z;if(w.w>.02)r+=mix(vec3(.5),texture(tD,vec3(q*${sk==='fur'?'.8':'1.2'},${ly[1]}.)).xyz,${sk==='fur'?'.8':'.6'})*w.w;else r+=vec3(.5)*w.w;return r;}`)
      .replace('#include <map_fragment>',`diffuseColor.rgb*=vGc.rgb*vGc.rgb;dtx=vec3(.5);{float w0=clamp(vMk.r,0.,1.),w2=clamp(vMk.g,0.,1.)*(1.-w0),w3=clamp(vMk.b,0.,1.)*(1.-w0)*(1.-w2);mw0=w0;mw3=w3;
        ${det?`vec4 lw=vec4(w0,max(1.-w0-w2-w3,0.),w2,w3);vec3 an=pow(abs(normalize(vOn)),vec3(9.));an/=an.x+an.y+an.z;an=max(an-.06,0.);an/=an.x+an.y+an.z;vec2 qx=vOp.yz*uDt,qy=vOp.xz*uDt,qz=vOp.xy*uDt;dq=an.x>an.y&&an.x>an.z?qx:an.y>an.z?qy:qz;dtx=vec3(0.);if(an.x>.0)dtx+=layer(qx,lw)*an.x;if(an.y>.0)dtx+=layer(qy,lw)*an.y;if(an.z>.0)dtx+=layer(qz,lw)*an.z;
          float nr=1.-smoothstep(5.,22.,length(vViewPosition)*uDt);if(nr>.02&&w0+w3>.3){vec3 mi=texture(tD,vec3(dq.yx*4.3+.37,${soft?ly[0]:4}.)).xyz-.5;dtx+=mi*vec3(.55,.55,.5)*nr*(w0+w3);}   // segundo nivel de detalle para los primeros planos en 4K
          diffuseColor.rgb*=${soft?'.42+dtx.z*1.16':'.5+dtx.z*1.0'};`:''}}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.85,1.),uIce*.7);`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(${soft?'mix(vGc.a,.82,mw0)':sk==='peb'?'mix(vGc.a,.62,mw0)':'vGc.a'}+(.5-dtx.z)*.4,.06,1.);`)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(vMk.g,0.,1.);')
      .replace('#include <normal_fragment_maps>',`${det?`{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(dq),s1=dFdy(dq);if(dot(s0,s0)+dot(s1,s1)<.5){vec3 q1p=cross(q1,normal),q0p=cross(normal,q0),Tt=q1p*s0.x+q0p*s1.x,Bt=q1p*s0.y+q0p*s1.y;float dd=max(dot(Tt,Tt),dot(Bt,Bt)),sc=dd==0.?0.:inversesqrt(dd);vec2 d=(dtx.xy*2.-1.)*mix(.5,.95,clamp(vMk.r+vMk.g*.5+vMk.b,0.,1.));normal=normalize(normal+(Tt*d.x+Bt*d.y)*sc);}}`:''}${SPAA}`)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vMk.a*uGlow*1.6+vec3(1.,.75,.5)*uHit;')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n{float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);reflectedLight.indirectDiffuse+=(uHA*.5+uHB*.3)*rim*(.12+diffuseColor.rgb${soft?'*(1.+2.2*mw0)':''});}{vec3 Ld=normalize((viewMatrix*vec4(${v3(SUN)},0.)).xyz);float mem=clamp(vMk.b,0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*mem*(${sk==='fur'?'.06':'.3'}+pow(max(dot(-normalize(vViewPosition),Ld),0.),2.)*${sk==='fur'?'.75':'1.8'})*(uGl+.25);}`)};
  m.onBeforeCompile=s=>inj(s);m.customProgramCacheKey=()=>'gcr'+rigid+det+(sk||'');
  const G0=A.geo[name],g=new T.Mesh(G0,m);g.lods=[G0,A.geo[name+'_1']||G0,A.geo[name+'_2']||A.geo[name+'_1']||G0];g.rad=G0.boundingSphere.radius;g.castShadow=!!o.shadow;g.receiveShadow=!!o.shadow;g.frustumCulled=!!rigid;g.u=u;g.isCre=true;
  if(o.shadow&&!rigid){const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});d.onBeforeCompile=s=>inj(s,true);d.customProgramCacheKey=()=>'crd';g.customDepthMaterial=d}
  return g}

/* ---------- escenario infinito por celdas ---------- */
export const BIOMES={
  ruins:{use:['column','stump','gate','tower','rock','mesa'],rock:['rk',[1.45,1.33,1.22]],ruin:['rk',[2.15,1.95,1.68]],moss:'ms',mr:[.62,1.02]},
  canyon:{use:['mesa','arch','spire','rock','stump','bridge','gate'],rock:['rk',[1.75,1.28,1.0]],ruin:['rk',[1.9,1.6,1.25]],moss:'ms',mr:[.85,1.2]},
  sea:{use:['spire','arch','rock','gate','column','monolith'],rock:['rk',[.95,1.02,1.1]],ruin:['rk',[1.35,1.42,1.45]],moss:'ms',mr:[.72,1.1]},
  desert:{use:['rib','mesa','spire','stump','column','rock','arch'],rock:['sd',[1.1,.95,.85]],ruin:['sd',[1.15,1.05,.95]]},
  jungle:{use:['tree','shroom','rock','stump','gate','spire'],rock:['ms',[1.2,1.4,1.0]],ruin:['ms',[1.3,1.45,1.05]]},
  cave:{use:['cavern','crystal','rock'],rock:['rk',[.62,.62,.85]],ruin:['ms',[1,1,1]],cry:[.10,.42,.62]},
  ice:{use:['mesa','spire','arch','crystal','rock'],rock:['sn',[.72,.84,1.0]],ruin:['sn',[1,1,1]],cry:[.12,.3,.42]},
  sky:{use:['tower','monolith','gate','spire','arch'],rock:['gr',[1.4,1.4,1.3]],ruin:['sd',[1.25,1.2,1.15]]},
  volcano:{use:['spire','mesa','arch','rock','stump'],rock:['rk',[.42,.34,.33]],ruin:['rk',[.6,.5,.48]]},
  petri:{use:['tree','monolith','spire','gate','stump'],rock:['rk',[1.5,1.2,.9]],ruin:['sd',[1.1,.95,.75]],bark:['rk',[1.9,1.55,1.15]]},
  tunnel:{use:['tunnel','rib','rock','crystal'],rock:['rk',[1.1,1.15,1.2]],ruin:['rk',[1.15,1.2,1.25]],cry:[.05,.55,.28]},
  creta:{lay:[[['rock',.6,17,27,.5,1.2,-1.5],['rock',.3,34,60,.35,.8,2.4]]],use:['rock'],rock:['ms',[1.15,1.25,.85]],ruin:['rk',[1.5,1.3,1.0]]},
  city:{lay:[[['tower',.6,60,150,1,2,-6],['column',.7,32,34,1,1,0],['monolith',.4,46,80,1,1.5,-4],['stump',.3,30,60,1,1,0]],[['gate',6,2,1.5,0],['bridge',8,5,1.12,22]]],use:['tower','column','gate','monolith','bridge','stump'],rock:['gr',[1.2,1.15,1.1]],ruin:['gr',[1.75,1.6,1.4]]},
  swamp:{lay:[[['tree',.85,30,70,.7,1.2,-2],['tree',.6,80,160,.9,1.6,-2],['stump',.3,26,50,.8,1,-3],['shroom',.5,22,40,.3,.9,-1],['rock',.5,18,40,.5,1.2,-1.5],['rib',.15,40,90,.5,1,-3]],[['arch',11,6,1.5,-2]]],use:['tree','stump','shroom','rock','rib','arch'],rock:['ms',[.8,.95,.7]],ruin:['ms',[.9,1.0,.75]],bark:['ms',[.95,.9,.7]],moss:'ms',mr:[.4,.9]},
  wreck:{lay:[[['rib',.5,40,120,.7,1.5,-4],['tower',.25,70,150,1,1.8,-10],['mesa',.4,100,170,1,1.7,-6],['rock',.6,22,70,.6,1.8,-2]],[['rib',5,0,1.15,-3],['bridge',9,4,1.1,24],['gate',13,7,1.5,-3]]],use:['rib','bridge','tower','mesa','rock','gate'],rock:['sd',[1.0,.8,.65]],ruin:['rk',[1.2,.85,.6]]},
  reef:{lay:[[['crystal',.7,20,60,.5,1.4,-1],['spire',.6,40,150,.7,1.8,0],['shroom',.5,24,50,.5,1.3,-1],['column',.25,40,70,1,1,0],['rock',.6,22,70,.7,2,-1.5]],[['arch',7,3,1.6,0]]],use:['crystal','spire','arch','rock','shroom','column'],rock:['rk',[.75,1.1,1.2]],ruin:['rk',[1.2,1.5,1.6]],cry:[.1,.55,.6],moss:'ms',mr:[.8,1.2]},
  glacier:{lay:[[['spire',.7,34,70,.6,1.4,-2],['crystal',.7,20,50,.5,1.3,-1],['rock',.5,18,40,.6,1.6,-1.5],['mesa',.6,85,120,1.1,2,-4]],[['arch',8,3,1.6,0]]],use:['crystal','spire','arch','rock','mesa'],rock:['sn',[.6,.78,1.0]],ruin:['sn',[.9,1,1.1]],cry:[.2,.45,.7]},
  isles:{lay:[[['mesa',.5,70,160,.8,1.6,-22],['tree',.5,50,120,.9,1.5,-10],['tower',.2,60,150,1,2,-18],['monolith',.2,44,70,1,1.5,-14],['rock',.5,30,80,1,2.5,-8]],[['arch',9,4,1.7,-12]]],use:['mesa','tree','arch','tower','monolith','rock'],rock:['gr',[1.3,1.35,1.2]],ruin:['sd',[1.3,1.25,1.15]],bark:['rk',[1.6,1.4,1.1]],moss:'ms',mr:[.5,1.0]},
  forge:{lay:[[['tower',.5,60,130,1.1,2,-6],['spire',.6,34,60,.5,1.2,-2],['monolith',.35,44,80,1,1.5,-4],['rib',.2,60,110,.7,1.3,-4]],[['bridge',6,2,1.12,23],['gate',10,7,1.5,0]]],use:['tower','monolith','rib','spire','gate','bridge'],rock:['rk',[.38,.32,.32]],ruin:['rk',[.7,.5,.42]]},
  nest:{lay:[[['spire',.8,34,70,.8,1.8,-2],['mesa',.8,66,90,1.1,1.7,-3],['rib',.35,40,100,.6,1.3,-3],['rock',.7,18,40,.8,1.8,-1.5]],[['arch',6,2,1.55,0]]],use:['spire','rib','arch','mesa','rock','stump'],rock:['rk',[1.2,.85,.7]],ruin:['sd',[1.2,1.0,.8]]},
  heart:{lay:[[['crystal',.9,20,60,.6,1.6,-2],['monolith',.5,44,90,1,1.8,-6],['column',.5,32,34,1,1,0],['spire',.4,50,140,.8,1.8,-8]],[['gate',7,3,1.6,-2]]],use:['crystal','monolith','gate','spire','column'],rock:['rk',[.7,.6,1.0]],ruin:['rk',[1.3,1.2,1.9]],cry:[.5,.2,.7]},
  tower:{use:['monolith','gate','column','tower','stump','crystal'],rock:['rk',[.9,.9,1.1]],ruin:['rk',[1.5,1.55,1.85]],cry:[.2,.25,.75]}};
const OWN={column:'ruin',stump:'ruin',gate:'ruin',tower:'ruin',monolith:'ruin',rib:'bone',tree:'bark',shroom:'shroom',tunnel:'tun',cavern:'tun',bridge:'wood'};
const useOf=(b,tm)=>{const u=[...BIOMES[b].use];if(tm){u.push(tm);if(!u.includes('crystal'))u.push('crystal')}return[...new Set(u)]};
export const biomeFiles=(b,tm)=>{const B=BIOMES[b],t=new Set([B.rock[0],B.ruin[0]]);t.add('bk');if(B.moss)t.add(B.moss);return[useOf(b,tm).map(n=>n),[...t].flatMap(x=>[x+'_c',x+'_n'])]};
export class World{
  constructor(scene,rail){this.rail=rail;this.g=new T.Group();scene.add(this.g);this.im={};this.items=new Map();this.cell=null}
  set(b,o={}){this.b=b;this.tm=o.tm||(b==='tunnel'?'tunnel':o.tun&&'tunnel');this.tun=b==='tunnel'?[-9,1e9]:[1e9,1e9];const B={...BIOMES[b]};B.use=useOf(b,this.tm);if(o.ruin)B.ruin=[B.ruin[0],o.ruin];B.cry??=o.cry||[.1,.42,.5];for(const k in this.im){this.g.remove(this.im[k]);this.im[k].dispose()}this.im={};this.items.clear();this.cell=null;(this.ms||[]).forEach(m=>m.dispose());const M={};
    const mk=(t,c,ns,ex={},ex2={})=>{const m=new T.MeshStandardMaterial({map:A.tex[t+'_c'],normalMap:A.tex[t+'_n'],vertexColors:true,roughness:.9,metalness:0,envMapIntensity:1,normalScale:new T.Vector2(ns,ns),color:new T.Color(...c),...ex});
      const mu={tM:{value:A.tex[ex2.moss?ex2.moss+'_c':t+'_c']},tMN:{value:A.tex[ex2.moss?ex2.moss+'_n':t+'_n']},uMo:{value:new T.Vector4(ex2.moss?1:0,ex2.wet??0,...(ex2.mr||[.35,1.2]))}};m.onBeforeCompile=s=>{Object.assign(s.uniforms,ENV,mu);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWq;varying vec3 vWn;').replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 qn=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;qn=mat3(instanceMatrix)*qn;\n#endif\nvWq=q.xyz;vWn=qn;}');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWq;varying vec3 vWn;uniform sampler2D tM,tMN;uniform vec4 uMo;float mk_,wt_;'+NOISEF).replace('#include <map_fragment>',`vec3 tA=texture2D(map,vMapUv).rgb,tB=texture2D(map,vMapUv*.23+.31).rgb,tD=texture2D(map,vMapUv*4.3).rgb;float lB=dot(tB,vec3(.333)),lA=dot(tA,vec3(.333)),lD=dot(tD,vec3(.333));
        vec3 wn=normalize(vWn);float n1=vn(vWq.xz*.11+vWq.y*.07),n2=vn(vWq.zy*.43+vWq.x*.31);
        vec3 st=tA*(.55+.45*lB/max(lA*.5+lB*.5,.03))*(.66+1.15*lD);st*=mix(vec3(.80,.86,.95),vec3(1.16,1.04,.88),n1);
        float drip=vn(vec2((vWq.x+vWq.z)*.9,vWq.y*.06));st*=1.-.38*smoothstep(.52,.85,drip)*(1.-abs(wn.y));                                    // chorretones
        mk_=0.;if(uMo.x>.5){vec3 mo=texture2D(tM,vMapUv*1.37).rgb*(.75+.75*lD);mk_=smoothstep(uMo.z,uMo.w,wn.y*.62+n1*.55+n2*.3+(1.-lA)*.35-.12);st=mix(st,mo*1.25,mk_);}
        wt_=0.;if(uMo.y>0.){float h=vWq.y+(n2-.5)*2.2;wt_=1.-smoothstep(1.2,4.6,h);float sal=smoothstep(3.6,4.7,h)*(1.-smoothstep(4.9,6.2,h))*smoothstep(.35,.7,n2);st=mix(st,st*vec3(.34,.40,.36),wt_)+vec3(.5,.5,.46)*sal*.35;}
        diffuseColor.rgb*=st;`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(clamp(roughness-(lD-.4)*.5,.5,1.),.24,wt_*.9);')
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nvec3 dN=vec3(texture2D(normalMap,vNormalMapUv*4.3).xy*2.-1.,0.);if(mk_>.02){vec2 mN=texture2D(tMN,vNormalMapUv*1.37).xy*2.-1.;dN.xy=mix(dN.xy,mN*1.6,mk_);}normal=normalize(normal+tbn*vec3(dN.xy*.8*(1.-wt_*.5),0.));${SPAA}`)};m.customProgramCacheKey=()=>'wd';return m};
    const MO=B.moss?{moss:B.moss,mr:B.mr}:{};MO.wet=o.wet?1:0;M.rock=mk(...B.rock,1.6,{},MO);M.ruin=mk(...B.ruin,1.4,{},MO);M.bone=mk(B.rock[0],b==='desert'?[1.0,.98,.95]:[1.5,1.5,1.45],.8);M.tun=mk('rk',o.tc||[1.05,1.1,1.15],1.8);M.wood=mk('bk',[1.7,1.4,1.1],1.2);if(B.use.includes('tree')){M.bark=mk(...(B.bark||['bk',[1.5,1.5,1.3]]),1.7);if(B.use.includes('shroom'))M.shroom=mk('ms',[1.9,1.8,1.8],.6)}
    if(B.cry){M.cry=new T.MeshStandardMaterial({color:new T.Color(...B.cry).multiplyScalar(1.6),normalMap:A.tex[B.rock[0]+'_n'],normalScale:new T.Vector2(.35,.35),roughness:.08,metalness:.15,envMapIntensity:1.8,vertexColors:true,emissive:new T.Color(...B.cry),emissiveIntensity:b==='ice'?.35:1.5,flatShading:true});M.cry.onBeforeCompile=s=>{Object.assign(s.uniforms,ENV);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=.25+1.6*vColor.r*pow(1.-abs(dot(normal,normalize(vViewPosition))),1.5);')};M.cry.customProgramCacheKey=()=>'cry'}
    this.ms=Object.values(M);for(const n of B.use)for(const l of['','_l','_f']){const I=new T.InstancedMesh(A.geo[n+l]||A.geo[n+'_l']||A.geo[n],n==='crystal'?M.cry:M[OWN[n]||'rock'],l==='_f'?140:70);I.instanceMatrix.setUsage(T.DynamicDrawUsage);I.min=A.geo[n+'_f']||A.geo[n+'_l']||A.geo[n];I.low=A.geo[n+(l?'_f':'_l')]||A.geo[n+'_l']||A.geo[n];I.frustumCulled=false;I.count=0;I.castShadow=l!=='_f';I.receiveShadow=l!=='_f';this.im[n+l]=I;this.g.add(I)}}
  gen(i){
    const o=[],r=k=>hash(i,k),R=(k,a,b)=>a+(b-a)*r(k),b=this.b,add=(n,x,dz,sc,ry,y=0,ys=1)=>{if(!this.im[n])return;const f=this.rail.at(i*50+dz),c=Math.cos(f.yaw),s=Math.sin(f.yaw);o.push({n,sc:sc*Math.max(1,ys),x:f.x+x*c,z:f.z-x*s,m:new T.Matrix4().compose(new T.Vector3(f.x+x*c,y,f.z-x*s),new T.Quaternion().setFromEuler(new T.Euler(0,ry+f.yaw,0)),new T.Vector3(sc,sc*ys,sc))})};
    if(i<-3)return o;const S=[-1,1],yT=dz=>this.rail.H(i*50+dz);
    if(i>=this.tun[0]&&i<this.tun[1]){const cv=this.tm==='cavern';for(let j=0;j<2;j++)add(this.tm,0,j*25,cv?1.1:1.0,j&&cv?Math.PI:0,cv?yT(j*25)-16:yT(j*25)-1);const fl=cv?-17:-19;for(const s of S){if(r(s+13)<.45)add('crystal',s*(cv?R(s+15,17,24):R(s+15,8,14)),R(s+17,0,50),R(s+19,.22,.5),r(s+21)*6,yT(25)+fl);if(r(s+23)<.6)add('rock',s*(cv?R(s+25,15,24):R(s+25,4,13)),R(s+27,0,50),R(s+29,.25,.6),r(s+31)*6,yT(25)+fl)}if(this.b==='tunnel'&&r(41)<.4)add('rib',R(43,-5,5),R(45,0,50),.42,R(47,-.5,.5),yT(25)-19);return o}
    if(i===this.tun[0]-1||i===this.tun[1]){const z=i===this.tun[1]?-6:52;add('gate',0,z,1.6,0,yT(z)-24);for(const s of S)add('mesa',s*72,z,1.25,0,-6)}
    if(b==='ruins'||b==='tower'){const t=b==='tower';for(const s of S){add(r(s+3)<.72?'column':'stump',s*32,0,1,0);add(r(s+5)<.5?'column':'stump',s*32,25,1,0);if(r(s+7)<.6)add(t?'monolith':r(s+9)<.4?'tower':r(s+9)<.7?'column':'gate',s*R(s+11,62,150),R(s+13,0,50),R(s+15,.9,1.7),R(s+17,-.6,.6));if(r(s+19)<.55)add(t?'crystal':'rock',s*R(s+21,20,70),R(s+23,0,50),t?R(s+25,.4,1):R(s+25,.6,1.4),r(s+27)*6,-1.5)}if(i%8===4)add('gate',0,10,1.45,0);if(i%9===2)add('tower',(r(31)<.5?-1:1)*R(33,52,66),20,1.25,r(35)*6);if(t&&i%5===1)for(const s of S)add('monolith',s*48,25,1.5,s*.3)}
    else if(b==='canyon'){for(const s of S){add('mesa',s*R(s+3,66,80),R(s+5,0,20),R(s+7,1.15,1.6),Math.PI/2*s+R(s+9,-.25,.25),-3);if(r(s+11)<.45)add('spire',s*R(s+13,34,44),R(s+15,0,50),R(s+17,.6,1),r(s+19)*6);if(r(s+21)<.7)add('rock',s*R(s+23,18,40),R(s+25,0,50),R(s+27,.8,1.8),r(s+29)*6,-1.5)}if(i%6===2)add('arch',R(31,-3,3),20,1.55,R(33,-.15,.15));if(i%6===5)add('bridge',0,20,1.12,R(33,-.1,.1),R(34,20,27));if(i%10===7)add('gate',0,30,1.45,0);if(r(35)<.25)add('stump',(r(37)<.5?-1:1)*30,30,1,.2)}
    else if(b==='sea'){for(const s of S){if(r(s+3)<.65)add('spire',s*R(s+5,46,170),R(s+7,0,50),R(s+9,.8,2.1),r(s+11)*6);if(r(s+13)<.3)add('column',s*R(s+15,40,70),R(s+17,0,50),1,0);if(r(s+19)<.7)add('rock',s*R(s+21,24,80),R(s+23,0,50),R(s+25,.8,2.4),r(s+27)*6,-1.5);if(i%7===s+3)add('arch',s*110,0,1.9,r(29)*3);if(i%6===s+2)add('monolith',s*58,20,1.2,s*.4)}if(i%11===6)add('arch',0,10,1.6,0)}
    else if(b==='desert'){for(const s of S){if(r(s+3)<.4)add('mesa',s*R(s+5,100,170),R(s+7,0,50),R(s+9,1,1.7),r(s+11)*6,-6);if(r(s+13)<.35)add('spire',s*R(s+15,42,100),R(s+17,0,50),R(s+19,.5,1.1),r(s+21)*6,-4);if(r(s+23)<.6)add('rock',s*R(s+25,22,70),R(s+27,0,50),R(s+29,.6,1.8),r(s+31)*6,-2);if(r(s+33)<.22)add(r(s+35)<.5?'column':'stump',s*34,R(s+37,0,50),1,r(s+39)*.3,-5);if(r(s+41)<.25)add('rib',s*R(s+43,70,130),R(s+45,0,50),R(s+47,.6,1.4),R(s+49,-1,1),-5)}if(i%9>5)for(let j=0;j<2;j++)add('rib',0,j*25,1.12+.1*Math.sin(j+i),0,-3);if(i%13===3)add('arch',0,10,1.6,0,-3)}
    else if(b==='jungle'){for(const s of S){for(let j=0;j<2;j++){if(r(s+3+j*7)<.85)add('tree',s*R(s+4+j*7,34,64),j*25+R(s+5+j*7,0,18),R(s+6+j*7,.7,1.2),r(s+8+j*7)*6,-1);if(r(s+61+j*7)<.6)add('tree',s*R(s+62+j*7,75,150),j*25+R(s+63+j*7,0,18),R(s+64+j*7,.9,1.5),r(s+65+j*7)*6,-1)}if(r(s+23)<.6)add('shroom',s*R(s+25,22,44),R(s+27,0,50),R(s+29,.4,1.25),r(s+31)*6,-1);if(r(s+33)<.4)add('shroom',s*R(s+35,20,34),R(s+37,0,50),R(s+39,.2,.5),r(s+41)*6);if(r(s+43)<.6)add('rock',s*R(s+45,18,40),R(s+47,0,50),R(s+49,.5,1.3),r(s+51)*6,-1.5)}if(i%9===4)add('gate',0,10,1.4,0)}
    else if(b==='petri'){for(const s of S){for(let j=0;j<2;j++){if(r(s+3+j*7)<.8)add('tree',s*R(s+4+j*7,34,70),j*25+R(s+5+j*7,0,18),R(s+6+j*7,.7,1.3),r(s+8+j*7)*6,-14);if(r(s+61+j*7)<.6)add('tree',s*R(s+62+j*7,80,170),j*25+R(s+63+j*7,0,18),R(s+64+j*7,.9,1.8),r(s+65+j*7)*6,-14)}if(r(s+23)<.2)add('monolith',s*R(s+25,46,80),R(s+27,0,50),1.1,s*.4,-12)}if(i%11===5)add('gate',0,10,1.6,0,-12)}
    else if(b==='cave'){for(let j=0;j<2;j++)add('cavern',R(3+j,-3,3),j*25,1.06+.05*Math.sin(i+j),R(5+j,-.05,.05)+(j?Math.PI:0),-1);for(const s of S){if(r(s+13)<.85)add('crystal',s*R(s+15,17,25),R(s+17,0,50),R(s+19,.3,.75),r(s+21)*6,-1);if(r(s+23)<.5)add('rock',s*R(s+25,16,25),R(s+27,0,50),R(s+29,.4,1),r(s+31)*6,-1.5)}return o}
    else if(b==='ice'){for(const s of S){if(r(s+3)<.75)add('mesa',s*R(s+5,85,120),R(s+7,0,30),R(s+9,1.1,2),Math.PI/2*s+R(s+11,-.4,.4),-4);if(r(s+13)<.6)add('spire',s*R(s+15,34,66),R(s+17,0,50),R(s+19,.6,1.3),r(s+21)*6,-2);if(r(s+23)<.6)add('crystal',s*R(s+25,20,50),R(s+27,0,50),R(s+29,.4,1.2),r(s+31)*6,-1);if(r(s+33)<.5)add('rock',s*R(s+35,18,40),R(s+37,0,50),R(s+39,.6,1.6),r(s+41)*6,-1.5)}if(i%8===3)add('arch',0,10,1.6,.1)}
    else if(b==='sky'){for(const s of S){if(r(s+3)<.3)add('tower',s*R(s+5,60,150),R(s+7,0,50),R(s+9,1,2),r(s+11)*6,-18);if(r(s+13)<.35)add('spire',s*R(s+15,50,150),R(s+17,0,50),R(s+19,.9,1.8),r(s+21)*6,-20);if(r(s+23)<.18)add('monolith',s*R(s+25,44,70),R(s+27,0,50),R(s+29,1,1.5),s*.4,-14);if(r(s+31)<.12)add('arch',s*R(s+33,90,140),R(s+35,0,50),1.8,r(s+37)*3,-14)}if(i%12===7)add('gate',0,10,1.6,0,-16)}
    else if(b==='volcano'){for(const s of S){if(r(s+3)<.7)add('mesa',s*R(s+5,85,130),R(s+7,0,30),R(s+9,1.1,1.9),Math.PI/2*s+R(s+11,-.4,.4),-4);if(r(s+13)<.7)add('spire',s*R(s+15,34,60),R(s+17,0,50),R(s+19,.5,1.3),r(s+21)*6,-2);if(r(s+23)<.8)add('rock',s*R(s+25,18,45),R(s+27,0,50),R(s+29,.7,2),r(s+31)*6,-1.5);if(r(s+33)<.2)add('stump',s*32,R(s+35,0,50),1,.2)}if(i%7===3)add('arch',R(41,-3,3),10,1.55,R(43,-.2,.2))}
    {const LY=BIOMES[b].lay;if(LY){LY[0].forEach(([n,p,x0,x1,s0,s1,y],k)=>{for(const s of S)if(r(s+100+k*11)<p)add(n,s*R(s+101+k*11,x0,x1),R(s+102+k*11,0,50),R(s+103+k*11,s0,s1),n==='column'||n==='stump'?0:r(s+104+k*11)*6,y)});(LY[1]||[]).forEach(([n,per,ph,sc,y])=>{if(i%per===ph)add(n,0,10,sc,0,y)})}}
    if(b==='tower'&&i%4===2)for(const s of S)add('tower',s*R(s+71,70,120),0,2.4,r(s+73)*6,-10);if(b!=='sky'&&b!=='jungle'&&b!=='petri'&&b!=='isles'&&b!=='creta'&&b!=='swamp')for(const s of S)if(r(s+51)<.5&&i%2)add('mesa',s*R(s+53,330,560),0,R(s+55,2,3.6),r(s+57)*6,-6);
    return o}
  setTun(on,s){const c=Math.floor(s/50)+9;if(on)this.tun=[c,1e9];else this.tun[1]=c;for(const k of this.items.keys())if(k>=c-1)this.items.delete(k);for(let i=c-1;i<=Math.floor(s/50)+17;i++)this.items.set(i,this.gen(i));this.near=0}
  update(s,cam){const c=Math.floor(s/50);
    if(c!==this.cell){this.cell=c;for(const k of this.items.keys())if(k<c-4||k>c+17)this.items.delete(k);for(let i=c-4;i<=c+17;i++)if(!this.items.has(i))this.items.set(i,this.gen(i));this.near=0}
    for(const k in this.im)this.im[k].count=0;const ld=(this.lod||190)*(this.b==='cave'||this.b==='jungle'||this.b==='petri'?.55:1),e=cam.matrixWorld.elements,fx=-e[8],fz=-e[10],fl=Math.hypot(fx,fz)||1,f=this.far||1e9;
    for(const l of this.items.values())for(const o of l){const x=o.x-cam.position.x,z=o.z-cam.position.z,d=Math.hypot(x,z),r=(o.R??=(A.geo[o.n].boundingSphere.radius+A.geo[o.n].boundingSphere.center.length())*o.sc)+6,a=(x*fx+z*fz)/fl;
      if(a<-r)continue;const s=Math.abs(x*fz-z*fx)/fl;if(s-r*1.25>Math.max(a+r,0)*(cam.aspect*.72))continue;const q=d-r*.5,I=this.im[o.n+(q<ld*.2?'':q<ld*.8?'_l':'_f')];if(I.count<I.instanceMatrix.count)I.setMatrixAt(I.count++,o.m)}
    for(const k in this.im){const I=this.im[k];I.visible=I.count>0;if(I.count){I.instanceMatrix.clearUpdateRanges();I.instanceMatrix.addUpdateRange(0,I.count*16);I.instanceMatrix.needsUpdate=true}}}
  /* ---------- colisiones: campo de distancias con signo de cada pieza, sacado de su malla ---------- */
  field(n){const C=this.fd??={};if(C[n])return C[n];const g=A.geo[n+'_f']||A.geo[n+'_l']||A.geo[n];g.boundingBox||g.computeBoundingBox();const b=g.boundingBox,sz=b.max.clone().sub(b.min),h=Math.max(Math.max(sz.x,sz.y,sz.z)/46,.5),nx=Math.ceil(sz.x/h)+5,ny=Math.ceil(sz.y/h)+5,nz=Math.ceil(sz.z/h)+5,ox=b.min.x-2*h,oy=b.min.y-2*h,oz=b.min.z-2*h,N=nx*ny*nz,d=new Float32Array(N).fill(1e4),P=g.attributes.position.array,I=g.index.array,ix=(x,y,z)=>x+nx*(y+ny*z);
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,bb=I[t+1]*3,c=I[t+2]*3,ax=P[a],ay=P[a+1],az=P[a+2],ux=P[bb]-ax,uy=P[bb+1]-ay,uz=P[bb+2]-az,vx=P[c]-ax,vy=P[c+1]-ay,vz=P[c+2]-az,k=Math.max(1,Math.ceil(Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz))/(h*.6)));
      for(let i=0;i<=k;i++)for(let j=0;j<=k-i;j++){const u=i/k,v=j/k;d[ix(Math.floor((ax+ux*u+vx*v-ox)/h),Math.floor((ay+uy*u+vy*v-oy)/h),Math.floor((az+uz*u+vz*v-oz)/h))]=0}}
    const pass=s=>{for(let q=s>0?0:N-1;q>=0&&q<N;q+=s){const x=q%nx,y=Math.floor(q/nx)%ny,z=Math.floor(q/(nx*ny));let m=d[q];for(let c=-1;c<=1;c++)for(let b2=-1;b2<=1;b2++)for(let a=-1;a<=1;a++){const o=a+nx*(b2+ny*c);if(o*s>=0)continue;const X=x+a,Y=y+b2,Z=z+c;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;const w=d[q+o]+h*Math.hypot(a,b2,c);if(w<m)m=w}d[q]=m}};pass(1);pass(-1);
    // lo que no se alcanza desde fuera es interior macizo
    if(!/tunnel|cavern/.test(n)){const out=new Uint8Array(N),st=[0];out[0]=1;while(st.length){const q=st.pop(),x=q%nx,y=Math.floor(q/nx)%ny,z=Math.floor(q/(nx*ny));for(const[a,b2,c]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const X=x+a,Y=y+b2,Z=z+c;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;const o=ix(X,Y,Z);if(!out[o]&&d[o]>h*.8){out[o]=1;st.push(o)}}}
    for(let q=0;q<N;q++)if(!out[q])d[q]=-d[q]-h*.8;}
    const at=(x,y,z)=>{x=(x-ox)/h-.5;y=(y-oy)/h-.5;z=(z-oz)/h-.5;if(x<0||y<0||z<0||x>=nx-1||y>=ny-1||z>=nz-1)return 1e3;const X=x|0,Y=y|0,Z=z|0,fx=x-X,fy=y-Y,fz=z-Z,q=ix(X,Y,Z),l=(a,b2,f)=>a+(b2-a)*f;return l(l(l(d[q],d[q+1],fx),l(d[q+nx],d[q+nx+1],fx),fy),l(l(d[q+nx*ny],d[q+nx*ny+1],fx),l(d[q+nx*ny+nx],d[q+nx*ny+nx+1],fx),fy),fz)};
    return C[n]={at,h}}
  /** empuje que saca una esfera (centro p en mundo, radio r) de la piedra; devuelve la penetración */
  hit(p,r,out){let pen=0;const c=Math.floor(-p.z/50),q=World.q??=new T.Vector3(),g=World.g2??=new T.Vector3();out.set(0,0,0);
    for(let i=c-2;i<=c+2;i++)for(const o of this.items.get(i)||[]){const R=o.R??1e3;if(Math.abs(o.x-p.x)>R+r+8||Math.abs(o.z-p.z)>R+r+8)continue;const f=this.field(o.n);o.inv??=o.m.clone().invert();q.copy(p).applyMatrix4(o.inv);const s=o.sc,d=f.at(q.x,q.y,q.z)*s;if(d>=r)continue;const e=f.h;
        g.set(f.at(q.x+e,q.y,q.z)-f.at(q.x-e,q.y,q.z),f.at(q.x,q.y+e,q.z)-f.at(q.x,q.y-e,q.z),f.at(q.x,q.y,q.z+e)-f.at(q.x,q.y,q.z-e));if(g.lengthSq()<1e-8)continue;g.transformDirection(o.m);const k=r-d;if(k>pen)pen=k;out.addScaledVector(g,k)}
    return pen}
  swap(on,far){for(const k in this.im){const I=this.im[k];if(on){I.hi??=I.geometry;I.geometry=far?I.min:I.low}else if(I.hi){I.geometry=I.hi;I.hi=null}}}
}

/* ---------- clima ---------- */
export class Weather{
  constructor(scene){const n=1500,b=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const x=Math.random(),y=Math.random(),z=Math.random();b.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}
    this.u={uC:{value:new T.Vector3()},uV:{value:new T.Vector3()},uT:{value:0},uCol:{value:new T.Color()},uA:{value:.5},uS:{value:1},uL:{value:.05},uH:{value:800}};
    const vs=k=>`attribute float e;uniform vec3 uC,uV;uniform float uT,uS,uL,uH;varying float vA;void main(){vec3 B=vec3(110.,70.,130.),p=position*B+uV*uT;${k?'':'p+=vec3(sin(uT*.9+position.y*40.),cos(uT*.7+position.x*30.)*.5,0.)*1.5;'}p=mod(p-uC+B*.5,B)-B*.5+uC;p-=uV*uL*e*${k?'1.':'0.'};vec4 m=viewMatrix*vec4(p,1.);vA=smoothstep(65.,20.,-m.z)*smoothstep(1.,5.,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=uS*uH/max(-m.z,1.)*(.5+position.x);}`;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(b,3));g.setAttribute('e',new T.BufferAttribute(e,1));const o={uniforms:this.u,transparent:true,depthWrite:false};
    this.l=new T.LineSegments(g,new T.ShaderMaterial({...o,vertexShader:vs(1),fragmentShader:'uniform vec3 uCol;uniform float uA;varying float vA;void main(){gl_FragColor=vec4(uCol,uA*vA);}'}));
    this.p=new T.Points(g,new T.ShaderMaterial({...o,vertexShader:vs(0),fragmentShader:'uniform vec3 uCol;uniform float uA;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uCol,uA*vA*smoothstep(1.,.2,r));}'}));
    for(const m of[this.l,this.p]){m.frustumCulled=false;m.visible=false;m.renderOrder=8;scene.add(m)}}
  set(w){this.l.visible=!!w?.rain;this.p.visible=!!w&&!w.rain;if(!w)return;this.u.uV.value.set(...w.v);this.u.uCol.value.setRGB(...w.c);this.u.uA.value=w.a;this.u.uS.value=w.s||.05}
  update(c,t,h){this.u.uC.value.copy(c);this.u.uT.value=t;this.u.uH.value=h}
}

/* ---------- volcán humeante en el horizonte ---------- */
export class Volcano{
  constructor(scene){const N=96,M=30,p=[],ix=[],H=(a,k)=>{let v=0;for(const[f,w]of[[5,.5],[11,.28],[23,.15],[47,.08]])v+=w*Math.sin(a*f+hash(f,1)*6+k*3.1*Math.sin(a*3+f));return v};
    for(let j=0;j<=M;j++)for(let i=0;i<N;i++){const t=j/M,a=i/N*Math.PI*2,r=(1-t)**1.75*560+62,g=H(a,t),y=t*330+g*16*(1-t)+(j===M?12*H(a*1.3,2):0);p.push(Math.cos(a)*(r+g*34*(1-t*.6)),y,Math.sin(a)*(r+g*34*(1-t*.6)))}
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;ix.push(a,a+N,b,b,a+N,b+N)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g.computeVertexNormals();this.g=new T.Group();this.g.visible=false;this.u={uT:{value:0},...ENV};
    const c=new T.Mesh(g,new T.ShaderMaterial({uniforms:this.u,vertexShader:'varying vec3 n,p,w;void main(){n=normal;p=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader:`varying vec3 n,p,w;uniform float uT;${HAZE}${NOISEF}void main(){vec3 N=normalize(n);float k=vn(p.xz*.06+p.y*.03)*.5+vn(p.xz*.17)*.3+vn(p.xz*.5)*.2,gu=smoothstep(.45,.6,vn(vec2(atan(p.z,p.x)*13.,p.y*.012)));vec3 c=mix(vec3(.10,.095,.10),vec3(.21,.17,.15),k);c=mix(c,vec3(.07,.12,.05),smoothstep(120.,30.,p.y+k*60.));c*=.65+.35*gu;c*=max(dot(N,${v3(SUN)}),0.)*2.2+.55+.35*N.y;float lv=smoothstep(.62,.70,vn(vec2(atan(p.z,p.x)*7.,p.y*.008+3.)))*smoothstep(215.,320.,p.y);c+=vec3(1.9,.42,.06)*lv*(.6+.4*vn(p.xz*.1+uT*.3));
        vec3 d=normalize(w-cameraPosition);c=mix(c,hazeCol(d),mix(.80,.50,smoothstep(0.,260.,p.y)));gl_FragColor=vec4(c,1.);}`}));
    const s=new T.Mesh(new T.PlaneGeometry(900,760).translate(170,380+318,0),new T.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader:`varying vec2 v;varying vec3 w;uniform float uT;${HAZE}${NOISEF}float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.26+vn(p*4.3+7.)*.14+vn(p*8.9)*.1;}void main(){float h=v.y;vec2 q=v*vec2(9.,7.6);float cx=.311+.42*pow(h,1.7),wd=.045+.30*pow(h,.85);vec2 f=vec2(q.x-uT*.10*h,q.y-uT*.16);float n=fb(f*1.3+fb(f*.8)*1.6),d=abs(v.x-cx)/wd;float a=smoothstep(1.,.15,d+(.5-n)*1.5)*smoothstep(1.,.55,h)*smoothstep(0.,.02,h);float li=smoothstep(.25,.8,fb(f*1.3+vec2(-.25,.18))-n+.55);vec3 c=mix(vec3(.13,.12,.12),vec3(.62,.55,.46)*(uHB+.25),li);c+=vec3(1.4,.35,.05)*smoothstep(.12,0.,h)*n;vec3 dr=normalize(w-cameraPosition);c=mix(c,hazeCol(dr),.38+.3*h);gl_FragColor=vec4(c,a*.92);}`}));
    c.renderOrder=6;s.renderOrder=-1;for(const m of[c,s]){m.frustumCulled=false;this.g.add(m)}scene.add(this.g)}
  set(on){this.g.visible=!!on;this.o=on}
  update(c,t){if(!this.o)return;this.u.uT.value=t;this.g.position.set(c.x*.96+this.o[0],-14,c.z-this.o[1])}
}
