(()=>{
 const el=id=>document.getElementById('foto-auto-'+id);let cargado=false;
 async function pedir(opciones){const r=await fetch('/api/fotos/programacion',{cache:'no-store',...opciones}),d=await r.json();if(!r.ok)throw Error(d.error||'No se pudo consultar la sincronizacion.');return d;}
 const fecha=f=>f?new Date(f).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'}):'Pendiente';
 async function cargar(){try{const d=await pedir();if(!cargado){el('activa').checked=d.activa;el('minutos').value=d.minutos;cargado=true;}el('estado').textContent=(d.activa?'Activa':'Desactivada')+' | '+(d.trabajo?'Sincronizando':d.estado||'Programada')+' | Ultima: '+fecha(d.ultima)+' | Proxima: '+(d.activa?fecha(d.proxima):'Desactivada')+(d.error?' | '+d.error:'');}catch(e){el('estado').textContent=e.message;}}
 el('guardar').onclick=async()=>{el('guardar').disabled=true;try{await pedir({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({activa:el('activa').checked,minutos:Number(el('minutos').value)})});await cargar();}catch(e){el('estado').textContent=e.message;}finally{el('guardar').disabled=false;}};
 cargar();setInterval(()=>{if(!document.hidden)cargar();},10000);
})();
