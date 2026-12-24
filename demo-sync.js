/* Transporte remoto exclusivamente para la RPC pública de lectura. */
const DEMO_ORIGIN='d2b1dce8-d697-40c5-a192-a934b514a301';
const DEMO_URL='https://mtxfbuxveyshvgzsbkkm.supabase.co';
const DEMO_PUBLIC_KEY='sb_publishable_8jNVXxQxjuxZP3mMcyfYew_GiaLQRd1';
const demoTables=['negocios','categorias','configuracion','productos','clientes','proveedores','ventas','detalle_ventas','movimientos','devoluciones','eventos','colores_calendario'];
const demoRowKey=(t,r)=>t==='configuracion'?r.negocio_id:r.id;
const demoEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function demoReference(){
 const response=await fetch(DEMO_URL+'/rest/v1/rpc/demo_obtener_datos',{method:'POST',headers:{apikey:DEMO_PUBLIC_KEY,'Content-Type':'application/json'},body:'{}',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok){const detail=await response.text();console.error('RPC demo_obtener_datos:',response.status,detail);throw Error('Supabase: '+response.status);}
 const p=await response.json();
 if(p.version_esquema!==1||!demoTables.every(t=>Array.isArray(p[t]))||p.negocios.length!==1||p.negocios[0].id!==DEMO_ORIGIN||p.negocios[0].tipo!=='principal')throw Error('Referencia inválida');
 for(const t of demoTables){const keys=new Set();for(const r of p[t]){const k=demoRowKey(t,r);if(!k||keys.has(k)||(t!=='negocios'&&r.negocio_id!==DEMO_ORIGIN))throw Error('Referencia fuera de alcance');keys.add(k);}}
 return Object.fromEntries(demoTables.map(t=>[t,p[t]]));
}
function demoMerge(old,local,remote){
 const result={...local};let conflicts=0;
 for(const t of demoTables){
  const before=new Map(old[t].map(r=>[demoRowKey(t,r),r])), mine=new Map(local[t].map(r=>[demoRowKey(t,r),r])), next=new Map(remote[t].map(r=>[demoRowKey(t,r),r]));const rows=[];
  for(const [id,r] of next){const b=before.get(id),l=mine.get(id);if(!b){rows.push(l||r);continue;}if(!l)continue;const merged={...r};for(const k of new Set([...Object.keys(b),...Object.keys(l)])){if(demoEqual(b[k],l[k]))continue;if(t==='productos'&&k==='stock'){const stock=Number(r.stock)+Number(l.stock)-Number(b.stock);if(stock<0){conflicts++;merged.stock=0;}else merged.stock=stock;}else if(k==='version'){merged[k]=Math.max(Number(r[k]||0),Number(l[k]||0));}else{if(!demoEqual(b[k],r[k])&&!demoEqual(l[k],r[k]))conflicts++;if(Object.hasOwn(l,k))merged[k]=l[k];else delete merged[k];}}rows.push(merged);}
  for(const [id,l] of mine){if(next.has(id))continue;const b=before.get(id);if(!b||!demoEqual(b,l)){rows.push(l);if(b)conflicts++;}}
  result[t]=rows;
 }
 result.reference=remote;result.conflicts=conflicts;return result;
}
let demoSyncBusy=false;
function demoStatus(message){const el=document.getElementById('demoSyncStatus');if(el)el.textContent=message;}
async function demoSync(reset=false){
 if(demoSyncBusy)return false;demoSyncBusy=true;
 try{const remote=await demoReference();const raw=localStorage.getItem(DEMO_KEY);const local=raw?JSON.parse(raw):null;
 const state=(!reset&&local?.reference)?demoMerge(local.reference,local,remote):{...demoSeed(),...remote,reference:remote,conflicts:0};
 const changed=!local||!demoEqual(local.reference,remote);demoSave(state);demoStatus('Sincronizado '+new Date().toLocaleTimeString('es-EC')+(state.conflicts?' · Conflictos locales: '+state.conflicts:''));return changed;
 }catch(e){demoStatus('Sin conexión a la referencia. Se conservan los datos locales.');if(!localStorage.getItem(DEMO_KEY)||reset)throw e;return false;}finally{demoSyncBusy=false;}
}
async function demoInitialize(){await demoSync();}
async function demoReset(){if(!confirm('Se eliminarán tus cambios locales y se cargarán los datos más recientes. ¿Continuar?'))return;try{await demoSync(true);for(const k of Object.keys(localStorage))if(k.startsWith('demo-pos-pending-v1:')||k.startsWith('demo-movements-pending-v1:')||k==='inventario-demo-isolated-v1')localStorage.removeItem(k);location.reload();}catch(e){alert('No se pudo restablecer. Tus datos se conservaron.');}}
async function demoRefresh(){if(document.hidden||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select')||demoSyncBusy)return;try{const changed=await demoSync();if(changed&&typeof page!=='undefined'&&page==='Dashboard'&&typeof refreshCategories==='function')await refreshCategories(0);}catch(e){console.warn('Sincronización no disponible',e);}}
