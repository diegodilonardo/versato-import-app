(()=>{
const $=id=>document.getElementById('precios-'+id);
async function pedir(url,opciones){const r=await fetch(url,opciones),d=await r.json();if(!r.ok)throw Error(d.error||d.mensaje||'No se pudo consultar la programacion.');return d;}
let horariosPreciosCargados=false;
async function estadoPrecios(){
 try{
  const d=await pedir('/api/precios/programacion');
  if(!horariosPreciosCargados){$('auto-horarios').value=d.horarios;horariosPreciosCargados=true;}
  const fecha=f=>f?new Date(f).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'}):'Sin copia disponible';
  const bloque=$('auto-estado');bloque.replaceChildren();
  for(const [titulo,valor] of [['\u00daltima actualizaci\u00f3n',fecha(d.actualizado)],['Estado',d.estado||'Programado'],['Pr\u00f3xima actualizaci\u00f3n',fecha(d.proxima)]]){
   const item=document.createElement('div'),etiqueta=document.createElement('span'),dato=document.createElement('strong');
   etiqueta.textContent=titulo;dato.textContent=valor;item.append(etiqueta,dato);bloque.append(item);
  }
  if(d.error){const aviso=document.createElement('p');aviso.className='precios-programados-error';aviso.textContent=d.error;bloque.append(aviso);}
 }catch(e){$('auto-estado').textContent=e.message;}
}
$('auto-guardar').onclick=async()=>{try{await pedir('/api/precios/programacion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({horarios:$('auto-horarios').value})});await estadoPrecios();}catch(e){$('auto-estado').textContent=e.message;}};
estadoPrecios();setInterval(()=>{if(!document.hidden)estadoPrecios();},30000);

})();
