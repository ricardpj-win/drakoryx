// Banda sonora y efectos sintetizados. Dos buses independientes (música y efectos), estéreo o mono.
let C,master,mus,se,verb,filt,nb,timer,o={bgm:.8,se:.9,mono:false,mute:false},dir=1,tr=0;
const N=m=>440*2**((m-69)/12);
export const TRACKS=[['Obertura',118],['Ruinas sobre el Mar',126],['Desierto Rojo',134],['Valle Tempestuoso',142],['Túneles Subterráneos',120],['Mar de Tormentas',138],['Bosque Petrificado',128],['Selva de Esporas',116],['Cumbres Heladas',124],['Boca del Volcán',146],['Torre Antigua',132],['Jefe',152]];
// tonalidad, progresión (grados en semitonos), escala melódica y carácter
const T=[[50,[[0,3,7],[-4,0,3],[-2,2,5],[-5,-1,2]],0],[50,[[0,3,7],[3,7,10],[-2,2,5],[5,8,12]],1],[52,[[0,1,7],[0,3,7],[-2,1,5],[1,5,8]],2],[48,[[0,3,7],[0,3,8],[-1,2,6],[-5,-1,2]],3],[45,[[0,3,6],[0,1,7],[-1,3,6],[0,3,6]],4],[47,[[0,3,7],[-4,0,3],[-5,-2,2],[-2,2,5]],3],[53,[[0,4,7],[-3,0,4],[2,5,9],[-5,-1,2]],0],[55,[[0,3,7],[0,4,7],[-2,2,5],[0,3,7]],2],[57,[[0,4,7],[-1,2,7],[-3,0,4],[-5,-1,2]],1],[46,[[0,1,7],[-1,3,6],[0,3,8],[1,5,8]],3],[50,[[0,3,7],[-4,0,3],[3,7,10],[-2,2,5]],0],[45,[[0,3,7],[1,5,8],[0,3,7],[-1,3,6]],3]];
const MEL=[[12,0,0,15,0,14,12,0,10,0,0,12,0,0,7,0,8,0,0,12,0,10,8,0,7,0,0,0,11,0,14,0],[7,0,12,0,15,0,0,14,10,0,0,12,0,0,0,0,7,0,10,0,17,0,15,0,12,0,0,9,0,0,0,0],[0,0,0,1,0,0,3,0,1,0,0,0,0,0,-2,0,0,0,3,0,0,5,0,3,1,0,0,0,0,0,0,0],[12,12,0,12,0,13,12,0,8,0,0,7,0,0,0,0,12,12,0,15,0,13,12,0,11,0,0,7,0,8,11,0],[0,0,0,0,6,0,0,0,0,0,0,7,0,0,0,0,0,0,0,0,3,0,0,0,1,0,0,0,0,0,0,0]].map(m=>m);
let track=0,boss=false,tun=0,play=true,kind='',scene=null;
/* ---------- canciones del jugador ---------- */
let ug,uf,want=null,on=null,src=null,sg=null,t0=0,off=0,tok=0,pickF=()=>null,blobF=()=>null;const bufs=new Map(),at=new Map();
export const setLibrary=(p,b)=>{pickF=p;blobF=b;want=undefined;sync()};
export const slotNow=()=>scene!==null&&pickF(scene)?scene:boss?({boss:17,cruiser:17,dark:18,wyrm:18,proto:16,reytirano:31,reyespino:31}[kind]??(kind==='mid'?15:11)):track>10?track+10:track;
export const nowPlaying=()=>on;
function stopUser(f=.7){if(!src)return;const s=src,g=sg,d=s.buffer.duration;at.set(on,(off+C.currentTime-t0)%d);g.gain.cancelScheduledValues(C.currentTime);g.gain.setTargetAtTime(0,C.currentTime,f/3);s.stop(C.currentTime+f*1.6);src=null;on=null}
async function decode(n){if(bufs.has(n)){const b=bufs.get(n);bufs.delete(n);bufs.set(n,b);return b}const f=await blobF(n);if(!f)return null;const b=await C.decodeAudioData(await f.arrayBuffer());bufs.set(n,b);while(bufs.size>2)bufs.delete(bufs.keys().next().value);return b}
async function sync(){const s=slotNow(),n=pickF(s);if(n===want)return;want=n;const k=++tok;if(!C)return;if(!n){stopUser();return}
  try{const b=await decode(n);if(k!==tok||!b)return;stopUser();src=C.createBufferSource();src.buffer=b;src.loop=s!==14;sg=C.createGain();src.connect(sg);sg.connect(ug);off=s>=1&&s<=10?(at.get(n)||0):0;t0=C.currentTime;sg.gain.setValueAtTime(0,t0);sg.gain.linearRampToValueAtTime(1,t0+.6);src.start(t0,off);on=n}catch(e){console.warn('No se puede leer',n,e.message);if(k===tok){want=null;stopUser()}}}
export const setScene=s=>{scene=s;sync()};
export const setTrack=i=>{track=i;sync()},setBoss=(b,k='')=>{boss=b;kind=b?k:'';sync()},setTunnel=k=>{tun=k;if(filt){filt.frequency.setTargetAtTime(k>.5?1500:9000,C.currentTime,.8);uf.frequency.setTargetAtTime(k>.5?3200:20000,C.currentTime,.8)}};
export function start(){if(C){C.resume();return}C=new(window.AudioContext||window.webkitAudioContext)();master=C.createGain();const k=C.createDynamicsCompressor();k.threshold.value=-16;k.ratio.value=5;master.connect(k);k.connect(C.destination);
  mus=C.createGain();se=C.createGain();filt=C.createBiquadFilter();filt.frequency.value=9000;mus.connect(filt);filt.connect(master);se.connect(master);ug=C.createGain();uf=C.createBiquadFilter();uf.frequency.value=20000;ug.connect(uf);uf.connect(master);nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  verb=C.createConvolver();const ir=C.createBuffer(2,C.sampleRate*2.2,C.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**2.6}verb.buffer=ir;const vg=C.createGain();vg.gain.value=.5;verb.connect(vg);vg.connect(filt);opts(o);song();want=undefined;sync()}
export function opts(n){o={...o,...n};if(!C)return;master.gain.value=o.mute?0:.85;mus.gain.value=o.bgm*.5;ug.gain.value=o.bgm*.62;se.gain.value=o.se;for(const g of[mus,ug,se,master]){g.channelCount=o.mono?1:2;g.channelCountMode=o.mono?'explicit':'max'}}
export const suspend=v=>{if(C)v?C.suspend():C.resume()};
function pan(dst,p){if(!p||o.mono||!C.createStereoPanner)return dst;const s=C.createStereoPanner();s.pan.value=Math.max(-1,Math.min(1,p));s.connect(dst);return s}
function env(g,t,a,d,v){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function osc(type,f,t,a,d,v,to,dst=se,cut,p=0,dt=0){const x=C.createOscillator(),g=C.createGain();x.type=type;x.frequency.setValueAtTime(f,t);x.detune.value=dt;if(to)x.frequency.exponentialRampToValueAtTime(to,t+a+d);env(g,t,a,d,v);if(cut){const q=C.createBiquadFilter();q.frequency.setValueAtTime(cut*.5,t);q.frequency.linearRampToValueAtTime(cut,t+a+.02);q.frequency.exponentialRampToValueAtTime(Math.max(cut*.35,60),t+a+d);x.connect(q);q.connect(g)}else x.connect(g);g.connect(pan(dst,p));x.start(t);x.stop(t+a+d+.05);return g}
function noise(t,a,d,v,f0,f1,type='lowpass',dst=se,p=0){const s=C.createBufferSource(),q=C.createBiquadFilter(),g=C.createGain();s.buffer=nb;s.loop=true;q.type=type;q.frequency.setValueAtTime(f0,t);q.frequency.exponentialRampToValueAtTime(f1,t+a+d);env(g,t,a,d,v);s.connect(q);q.connect(g);g.connect(pan(dst,p));s.start(t,Math.random());s.stop(t+a+d+.05)}
const w=f=>(...a)=>{if(C&&C.state==='running')f(C.currentTime,...a)};
export const sfx={
  lock:w((t,i)=>{osc('square',440+i*55,t,.002,.06,.10);osc('sine',880+i*110,t,.002,.05,.08)}),
  fire:w(t=>{osc('sawtooth',1500,t,.01,.55,.13,170);osc('sine',2300,t,.01,.38,.13,380);osc('triangle',90,t,.02,.4,.3,50);noise(t,.01,.35,.13,5200,500,'bandpass')}),
  gun:w((t,p)=>{osc('square',1100,t,.001,.05,.05,240,se,0,p);noise(t,.001,.03,.10,6000,2600,'bandpass',se,p)}),
  boom:w((t,b,p)=>{noise(t,.004,b?2.2:.8,b?.9:.42,b?1500:2400,60,'lowpass',se,p);osc('sine',b?90:130,t,.004,b?1.2:.45,b?.8:.4,28);if(b)noise(t+.12,.05,1.4,.25,500,90,'lowpass',se,-p||0)}),
  hit:w(t=>{noise(t,.003,.3,.5,900,120);osc('sawtooth',160,t,.003,.3,.25,50)}),
  flap:w(t=>noise(t,.12,.28,.08,420,140)),
  alert:w((t,p)=>{osc('square',620,t,.004,.09,.06,0,se,0,p);osc('square',466,t+.12,.004,.12,.06,0,se,0,p)}),
  roar:w((t,k=1)=>{for(const d of[0,7,-9]){const x=C.createOscillator(),g=C.createGain(),q=C.createBiquadFilter(),l=C.createOscillator(),lg=C.createGain();x.type='sawtooth';x.frequency.setValueAtTime((150+d)*k,t);x.frequency.linearRampToValueAtTime((230+d)*k,t+.25);x.frequency.exponentialRampToValueAtTime((70+d)*k,t+1.3);l.frequency.value=31;lg.gain.value=26;l.connect(lg);lg.connect(x.frequency);q.type='bandpass';q.frequency.setValueAtTime(500,t);q.frequency.linearRampToValueAtTime(1100,t+.3);q.frequency.linearRampToValueAtTime(350,t+1.3);q.Q.value=1.3;env(g,t,.12,1.2,.3);x.connect(q);q.connect(g);g.connect(se);x.start(t);l.start(t);x.stop(t+1.5);l.stop(t+1.5)}noise(t,.1,1.1,.15,1600,300,'bandpass')}),
  zap:w(t=>{for(let i=0;i<4;i++)noise(t+i*.05,.002,.09,.35,7000,1200,'highpass');osc('sawtooth',90,t,.004,.3,.3,55)}),
  thunder:w(t=>{noise(t,.01,.25,.7,5000,300);noise(t+.12,.1,2.6,.6,420,50)}),
  flame:w(t=>noise(t,.05,.22,.15,900,300)),beam:w(t=>osc('sawtooth',220,t,.02,.2,.10,180,se,1800)),
  ice:w(t=>[0,4,7,12].forEach((n,i)=>osc('sine',1300*2**(n/12),t+i*.03,.003,.35,.08))),
  pick:w(t=>[0,4,7,12,16].forEach((n,i)=>osc('triangle',523*2**(n/12),t+i*.07,.005,.4,.2))),
  warp:w(t=>{osc('sine',60,t,.1,1.6,.5,220);noise(t,.3,1.2,.2,200,1600)}),dash:w(t=>noise(t,.08,.7,.3,400,3200,'bandpass')),
  splash:w((t,v=.1)=>noise(t,.01,.3,v,3200,700)),roll:w(t=>noise(t,.06,.4,.22,700,2600,'bandpass')),turn:w(t=>osc('triangle',500,t,.005,.12,.1,900)),crack:w(t=>{noise(t,.002,.25,.5,3800,400);osc('square',70,t,.003,.2,.25,40)}),
  // voz en idioma inventado: glotis + dos formantes por sílaba
  voice:w((t,txt,k=1)=>{let at=t;for(const syl of txt.toLowerCase().match(/[^aeiouáéíóú\s]*[aeiouáéíóú]+|\s+/g)||[]){if(!syl.trim()){at+=.09;continue}const v=syl.match(/[aeiou]/)?.[0]||'a',F={a:[760,1250],e:[520,1850],i:[320,2300],o:[520,900],u:[340,760]}[v],L=.13+Math.random()*.07,x=C.createOscillator(),g=C.createGain(),f0=(102+Math.random()*22)*k;x.type='sawtooth';x.frequency.setValueAtTime(f0*1.08,at);x.frequency.linearRampToValueAtTime(f0*.93,at+L);env(g,at,.025,L,.5);for(const[i,f]of F.entries()){const q=C.createBiquadFilter(),h=C.createGain();q.type='bandpass';q.frequency.value=f*(.9+k*.1);q.Q.value=7;h.gain.value=i?.6:1;x.connect(q);q.connect(h);h.connect(g)}g.connect(se);g.connect(verb);x.start(at);x.stop(at+L+.06);if(/^[^aeiou]/.test(syl))noise(at-.015,.004,.045,.10,/[sfxhz]/.test(syl)?6000:2400,/[sfxhz]/.test(syl)?5000:900,'bandpass');at+=L*.92}})
};
function brass(n,t,d,v){for(const x of[-6,5])osc('sawtooth',N(n),t,.05,d,v,0,mus,1500,0,x);osc('sawtooth',N(n),t,.05,d*.8,v*.4,0,verb,1200)}
function strs(n,t,d,v,p){osc('sawtooth',N(n),t,.012,d,v,0,mus,3200,p,4);osc('sawtooth',N(n),t,.012,d,v*.7,0,mus,2600,-p,-7)}
function choir(n,t,d,v){for(const x of[-9,0,8]){osc('triangle',N(n),t,.5,d,v,0,mus,1100,x/12,x);osc('sawtooth',N(n),t,.6,d,v*.18,0,verb,900,0,x)}}
function timp(n,t,v){osc('sine',N(n)*1.5,t,.003,.5,v,N(n),mus);noise(t,.002,.06,v*.3,700,160,'lowpass',mus)}
function song(){let st=0,next=C.currentTime+.1;clearInterval(timer);timer=setInterval(()=>{if(!C||C.state!=='running'||want)return;if(next<C.currentTime)next=C.currentTime+.05;while(next<C.currentTime+.25){
  const id=boss?11:track>10?track-10:track,[key,pr,ch]=T[id],bpm=TRACKS[id][1],q=60/bpm/4,t=next,b=st%16,bar=Math.floor(st/16),c=pr[bar%4],k=key,B=boss,dark=ch===4||tun>.5,full=bar%8>=2;
  if(b===0){choir(k+12+c[0],t,q*15,.05);choir(k+12+c[1],t,q*15,.04);choir(k+12+c[2],t,q*15,.04);osc('sawtooth',N(k-12+c[0]),t,.08,q*14,.16,0,mus,420)}
  if(!dark&&(full||B)){const a=[c[0],c[1],c[2],c[0]+12,c[2],c[1],c[2],c[0]+12];if(ch!==2||b%2===0)strs(k+24+a[st%8],t,q*1.1,B?.05:.036,st%2?.5:-.5)}
  if(dark){if(b%4===0)osc('sine',N(k+36+c[(b/4)%3]),t,.004,.9,.05,0,verb);if([0,7,10].includes(b))osc('triangle',N(k-12+c[0]),t,.01,.5,.3,0,mus);if(b===4||b===13)noise(t,.001,.35,.10,3400,1500,'bandpass',verb)}
  if((B?[0,3,6,8,11,14]:ch===3?[0,3,6,10,12]:[0,8]).includes(b)&&!dark&&full)for(const n of[c[0],c[2]])brass(k+n,t,q*(B?1.6:3),B?.07:.055);
  if(ch===2?[0,3,5,8,10,11,14].includes(b):B?[0,2,4,6,8,10,12,14].includes(b):[0,6,8,14].includes(b))timp(k-12+c[0]+(b===14?7:0),t,(b===0?.6:.34)*(dark?.5:1));
  if(!dark&&(b===4||b===12||(ch!==2&&(b===13||b===15)&&full)))noise(t,.002,b===4||b===12?.16:.05,b===4||b===12?.24:.10,2400,1100,'bandpass',mus,.1);
  if(ch===2&&b%2)noise(t,.001,.05,.10,1800+600*(b%3),900,'bandpass',mus,b%4===1?-.6:.6);
  const m=MEL[ch][(st>>1)%32];if(bar%8>=4&&st%2===0&&m){const n=k+12+m+(B?0:0);brass(n,t,q*3.6,.075);osc('sine',N(n+12),t,.03,q*4,.045,0,verb)}
  if(b===0&&bar%8===0)noise(t,.01,1.6,.16,8000,3000,'highpass',mus);
  st++;next+=q}},60)}
