// Obrero de escultura. Lo ya esculpido se guarda en el navegador: la segunda visita a un mundo es casi inmediata.
import {build} from './gen.js';import './arch.js';import './dino.js';import './creta.js';
const VER=6;let db=null;const rq=r=>new Promise((a,b)=>{r.onsuccess=()=>a(r.result);r.onerror=()=>b(r.error)});
const open=(async()=>{try{const o=indexedDB.open('drakoryx-mallas',VER);o.onupgradeneeded=()=>{const d=o.result;if(d.objectStoreNames.contains('m'))d.deleteObjectStore('m');d.createObjectStore('m')};db=await rq(o)}catch{db=null}})();
const KS=['pos','nor','col','mk','idx'];
self.onmessage=async e=>{const{id,res,k,keep}=e.data,key=id+':'+res.join();try{await open;let o=null;if(db&&keep)try{o=await rq(db.transaction('m').objectStore('m').get(key))}catch{o=null}
  const hit=!!o;if(!o)o=res.map((r,i)=>build(id,r,i));
  if(!hit&&db&&keep)try{await new Promise((a,b)=>{const t=db.transaction('m','readwrite');t.oncomplete=a;t.onerror=t.onabort=()=>b(t.error);t.objectStore('m').put(o,key)})}catch{db=null}   // sin espacio: se sigue sin guardar
  self.postMessage({k,o},o.flatMap(g=>KS.map(n=>g[n].buffer)))}catch(x){self.postMessage({k,err:String(x&&x.stack||x)})}};
