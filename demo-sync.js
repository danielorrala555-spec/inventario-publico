/* Solo lectura del archivo público de referencia, nunca de la base privada. */
const demoTables=['negocios','categorias','configuracion','productos','clientes','proveedores','ventas','detalle_ventas','movimientos','eventos','colores_calendario'];
async function demoReference(){
 const response=await fetch('./demo-reference.json',{cache:'no-store',credentials:'omit',redirect:'error'});
 if(!response.ok)throw Error('Referencia no disponible');
 const payload=await response.json();
 if(payload.schema!==1||!payload.data||!demoTables.every(t=>Array.isArray(payload.data[t])))throw Error('Referencia inválida');
 const s=demoSeed(); for(const t of demoTables)s[t]=payload.data[t];
 if(!s.negocios.some(n=>n.tipo==='principal')||!s.negocios.some(n=>n.tipo==='secundario'))throw Error('Negocios incompletos');
 return s;
}
async function demoInitialize(){
 if(localStorage.getItem(DEMO_KEY))return;
 try{const s=await demoReference();if(!localStorage.getItem(DEMO_KEY))demoSave(s);}catch(e){console.warn('Referencia no disponible; usando datos de ejemplo',e);demoRead();}
}
async function demoReset(){
 if(!confirm('Se eliminarán tus cambios locales y se cargarán los datos de referencia más recientes. ¿Continuar?'))return;
 try{const s=await demoReference();demoSave(s);location.reload();}catch(e){alert('No se pudo actualizar la referencia. Tus datos locales se conservaron.');}
}
