// Detección de la gráfica, perfil automático, medición real en GPU y compresión de texturas a formato nativo (BC7/BC5).
import * as T from 'three';
export const GPU={name:'',maker:'',kind:'',tier:2,soft:false,alt:null};
const KIND={soft:'sin aceleración',mobile:'móvil',basic:'integrada básica',modern:'integrada moderna',ded:'dedicada',ded2:'dedicada de gama alta',unk:'no identificada'};
export function detect(R,touch){
  const g=R.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');let raw='';try{raw=String((x&&g.getParameter(x.UNMASKED_RENDERER_WEBGL))||g.getParameter(g.RENDERER)||'')}catch{}
  // «ANGLE (Intel, Intel(R) Arc(TM) 140V GPU (16GB) (0x000064A0) Direct3D11 …)» → «Intel Arc 140V GPU»
  let n=raw.replace(/^ANGLE \((.*)\)$/,'$1'),p=n.split(', ');if(p.length>1)n=p[1];n=n.replace(/\((R|TM|C)\)/gi,'').replace(/ANGLE Metal Renderer: /,'').replace(/\(0x[0-9a-f]+\)/gi,'').replace(/(Direct3D|OpenGL|Vulkan|D3D|vs_|\/PCIe|\/SSE).*$/i,'').replace(/\s+/g,' ').trim();
  const s=n+' '+raw;let k='unk';
  if(/swiftshader|llvmpipe|softpipe|basic render|software/i.test(s))k='soft';
  else if(/adreno|mali|powervr|immortalis|xclipse|apple gpu|videocore/i.test(s))k=touch?'mobile':/apple gpu/i.test(s)?'modern':'mobile';
  else if(/apple m\d/i.test(s))k=/max|ultra/i.test(s)?'ded':'modern';
  else if(/(rtx|gtx|quadro|tesla|titan|geforce)/i.test(s)){const m=/(?:rtx|gtx)\D{0,8}(\d{3,4})/i.exec(s),v=m?+m[1]:0;k=/geforce (mx|gt )/i.test(s)?'modern':(v>=5000||(v>=3000&&v%100>=70)||(v>=4000&&v%100>=60))?'ded2':'ded'}
  else if(/radeon.*(rx \d|pro w|pro v|vii)/i.test(s))k=/rx (6[89]|7[789]|9)\d\d\d?/i.test(s)?'ded2':'ded';
  else if(/arc.* [ab]\d{3}/i.test(s))k='ded';
  else if(/\barc\b|iris.*xe|radeon.*\d{3}m\b|radeon.*graphics|core ultra/i.test(s))k='modern';
  else if(/intel|uhd|hd graphics|vega|iris/i.test(s))k='basic';
  Object.assign(GPU,{raw,name:n||'gráfica no identificada',k,kind:KIND[k],soft:k==='soft',tier:{soft:0,mobile:2,basic:1,modern:3,ded:3,ded2:4,unk:touch?2:3}[k]});
  GPU.maker=/nvidia|geforce/i.test(s)?'nvidia':/amd|radeon/i.test(s)?'amd':/intel/i.test(s)?'intel':/apple/i.test(s)?'apple':'';
  const e=q=>!!g.getExtension(q);GPU.bc=e('EXT_texture_compression_bptc')&&e('EXT_texture_compression_rgtc');GPU.maxTex=g.getParameter(g.MAX_TEXTURE_SIZE);GPU.aniso=R.capabilities.getMaxAnisotropy();return GPU}
// ¿Hay otra gráfica más potente que el sistema no nos ha dado? WebGPU permite preguntar por el adaptador de alto rendimiento.
export async function other(){try{const a=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'}),v=(a?.info?.vendor||'').toLowerCase();if(v&&GPU.maker&&!v.includes(GPU.maker)&&/nvidia|amd/.test(v))GPU.alt=v.includes('nvidia')?'NVIDIA':'AMD'}catch{}return GPU.alt}

/* ---------- compresor BC7 (modo 6) y BC5 en la propia gráfica ---------- */
const VS='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp usampler2D;uniform sampler2D t;uniform int l;uniform bool sr;out uvec4 o;vec4 tx(ivec2 b,int i,ivec2 s){vec4 c=texelFetch(t,min(b+ivec2(i&3,i>>2),s-1),l);if(sr)c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c.rgb));return c;}';
const BC7=HEAD+`void main(){ivec2 s=textureSize(t,l),b=ivec2(gl_FragCoord.xy)*4;vec3 c[16],m=vec3(0.);for(int i=0;i<16;i++){c[i]=tx(b,i,s).rgb;m+=c[i];}m/=16.;
  vec3 A=vec3(0.),B=vec3(0.);for(int i=0;i<16;i++){vec3 d=c[i]-m;A+=d*d;B+=d.xxy*d.yzz;}vec3 v=vec3(.577);v=A.x>A.y?(A.x>A.z?vec3(1.,.01,.01):vec3(.01,.01,1.)):(A.y>A.z?vec3(.01,1.,.01):vec3(.01,.01,1.));
  for(int i=0;i<5;i++){v=vec3(dot(vec3(A.x,B.x,B.y),v),dot(vec3(B.x,A.y,B.z),v),dot(vec3(B.y,B.z,A.z),v));v/=max(length(v),1e-9);}
  float lo=1e3,hi=-1e3;for(int i=0;i<16;i++){float d=dot(c[i]-m,v);lo=min(lo,d);hi=max(hi,d);}
  uvec3 e0=uvec3(clamp(floor(((m+v*lo)*255.-1.)*.5+.5),0.,127.)),e1=uvec3(clamp(floor(((m+v*hi)*255.-1.)*.5+.5),0.,127.));vec3 a=vec3(e0*2u+1u)/255.,z=vec3(e1*2u+1u)/255.,d=z-a;float q=max(dot(d,d),1e-9);
  uint ix[16];for(int i=0;i<16;i++)ix[i]=uint(clamp(floor(dot(c[i]-a,d)/q*15.+.5),0.,15.));if(ix[0]>7u){uvec3 w=e0;e0=e1;e1=w;for(int i=0;i<16;i++)ix[i]=15u-ix[i];}
  o.x=64u|e0.r<<7|e1.r<<14|e0.g<<21|(e1.g&15u)<<28;o.y=e1.g>>4|e0.b<<3|e1.b<<10|127u<<17|127u<<24|1u<<31;uint w=1u|ix[0]<<1;for(int i=1;i<8;i++)w|=ix[i]<<(i*4);o.z=w;w=0u;for(int i=0;i<8;i++)w|=ix[i+8]<<(i*4);o.w=w;}`;
// igual, con transparencia (hojas)
const BC7A=HEAD+`void main(){ivec2 s=textureSize(t,l),b=ivec2(gl_FragCoord.xy)*4;vec4 c[16],m=vec4(0.);for(int i=0;i<16;i++){c[i]=tx(b,i,s);m+=c[i];}m/=16.;
  vec4 v=vec4(.3,.4,.3,1.);{vec4 mn=vec4(9.),mx=vec4(-9.);for(int i=0;i<16;i++){mn=min(mn,c[i]);mx=max(mx,c[i]);}v=mx-mn+1e-4;}for(int k=0;k<4;k++){vec4 n=vec4(0.);for(int i=0;i<16;i++){vec4 d=c[i]-m;n+=d*dot(d,v);}v=n/max(length(n),1e-9);}
  float lo=1e3,hi=-1e3;for(int i=0;i<16;i++){float d=dot(c[i]-m,v);lo=min(lo,d);hi=max(hi,d);}
  uvec4 e0=uvec4(clamp(floor(((m+v*lo)*255.)*.5+.5),0.,127.)),e1=uvec4(clamp(floor(((m+v*hi)*255.)*.5+.5),0.,127.));vec4 a=vec4(e0*2u)/255.,z=vec4(e1*2u)/255.,d=z-a;uint P=0u;if(min(m.a+v.a*lo,m.a+v.a*hi)>.97){P=1u;a+=1./255.;z+=1./255.;}float q=max(dot(d,d),1e-9);
  uint ix[16];for(int i=0;i<16;i++)ix[i]=uint(clamp(floor(dot(c[i]-a,d)/q*15.+.5),0.,15.));if(ix[0]>7u){uvec4 w=e0;e0=e1;e1=w;for(int i=0;i<16;i++)ix[i]=15u-ix[i];}
  o.x=64u|e0.r<<7|e1.r<<14|e0.g<<21|(e1.g&15u)<<28;o.y=e1.g>>4|e0.b<<3|e1.b<<10|e0.a<<17|e1.a<<24|P<<31;uint w=P|ix[0]<<1;for(int i=1;i<8;i++)w|=ix[i]<<(i*4);o.z=w;w=0u;for(int i=0;i<8;i++)w|=ix[i+8]<<(i*4);o.w=w;}`;
const BC5=HEAD+`uvec2 ch(float v[16]){float a=0.,b=1.;for(int i=0;i<16;i++){a=max(a,v[i]);b=min(b,v[i]);}uint A=uint(a*255.+.5),B=uint(b*255.+.5);if(A==B)return uvec2(A|B<<8,0u);uvec2 r=uvec2(A|B<<8,0u);float k=7./(float(A)-float(B));
  for(int i=0;i<16;i++){uint q=uint(clamp((float(A)-v[i]*255.)*k+.5,0.,7.));q=q==0u?0u:q==7u?1u:q+1u;int p=16+i*3;if(p<32){r.x|=q<<p;if(p>29)r.y|=q>>(32-p);}else r.y|=q<<(p-32);}return r;}
  void main(){ivec2 s=textureSize(t,l),b=ivec2(gl_FragCoord.xy)*4;float x[16],y[16];for(int i=0;i<16;i++){vec4 c=tx(b,i,s);x[i]=c.r;y[i]=c.g;}o=uvec4(ch(x),ch(y));}`;
let K=null;
function kit(g){if(K)return K;const mk=fs=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(h));g.attachShader(p,h)}g.linkProgram(p);return{p,l:g.getUniformLocation(p,'l'),sr:g.getUniformLocation(p,'sr'),t:g.getUniformLocation(p,'t')}};
  return K={c:mk(BC7),a:mk(BC7A),n:mk(BC5),fb:g.createFramebuffer(),va:g.createVertexArray()}}
/** imagen → textura comprimida con todos sus mipmaps; ocupa 4 veces menos y se lee más deprisa */
export function compress(R,img,kind){
  const g=R.getContext(),k=kit(g),W=img.width,H=img.height,sr=kind==='c'||kind==='a',pr=kind==='n'?k.n:kind==='a'?k.a:k.c,mips=[],lv=Math.floor(Math.log2(Math.max(W,H)))+1;R.resetState();
  const src=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,src);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.pixelStorei(g.UNPACK_ALIGNMENT,4);
  g.texStorage2D(g.TEXTURE_2D,lv,sr?g.SRGB8_ALPHA8:g.RGBA8,W,H);g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,img);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST_MIPMAP_NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
  const rb=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,rb);g.renderbufferStorage(g.RENDERBUFFER,g.RGBA32UI,(W+3)>>2,(H+3)>>2);g.bindFramebuffer(g.FRAMEBUFFER,k.fb);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,rb);
  g.useProgram(pr.p);g.uniform1i(pr.t,0);g.uniform1i(pr.sr,sr?1:0);g.bindVertexArray(k.va);g.disable(g.BLEND);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.disable(g.SCISSOR_TEST);g.colorMask(true,true,true,true);
  for(let i=0;i<lv;i++){const w=Math.max(1,W>>i),h=Math.max(1,H>>i),bw=(w+3)>>2,bh=(h+3)>>2,d=new Uint32Array(bw*bh*4);g.uniform1i(pr.l,i);g.viewport(0,0,bw,bh);g.drawArrays(g.TRIANGLES,0,3);g.readPixels(0,0,bw,bh,g.RGBA_INTEGER,g.UNSIGNED_INT,d);mips.push({data:new Uint8Array(d.buffer),width:w,height:h})}
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteRenderbuffer(rb);g.deleteTexture(src);g.bindVertexArray(null);R.resetState();
  const t=new T.CompressedTexture(mips,W,H,kind==='n'?T.RED_GREEN_RGTC2_Format:T.RGBA_BPTC_Format,T.UnsignedByteType);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.bytes=mips.reduce((a,m)=>a+m.data.length,0);t.onUpdate=()=>{for(const m of mips)m.data=null;t.onUpdate=null};return t}
