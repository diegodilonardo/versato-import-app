const clave='programacion-imagenes';
function validar(d){const minutos=Number(d.minutos);if(typeof d.activa!=='boolean'||!Number.isInteger(minutos)||minutos<15||minutos>1440)throw Object.assign(Error('La frecuencia debe ser de 15 a 1440 minutos.'),{status:422});return {activa:d.activa,minutos};}
function crear(opciones={}){
 const almacen=opciones.almacen||require('./documentosAppSQL'),repo=opciones.repo||require('./repositorioImagenes'),ahora=opciones.ahora||(()=>new Date());let ocupado=false,timer;
 const inicial=()=>({activa:true,minutos:60});const leer=()=>almacen.leer(clave,inicial);
 const cambiar=m=>almacen.cambiar(clave,inicial,m);
 async function guardar(d){const v=validar(d);return cambiar(c=>({...c,...v,proxima:null}));}
 async function estado(){const c=await leer(),j=repo.estado();return {...c,trabajo:j?.estado==='EN_CURSO'?j:null};}
 async function ciclo(){if(ocupado)return;ocupado=true;try{
 let c=await leer();const j=repo.estado();
 if(c.trabajoId){
  if(j?.id===c.trabajoId&&j.estado==='EN_CURSO')return;
  c=await cambiar(d=>({...d,trabajoId:null,estado:j?.id===d.trabajoId?j.estado:'Interrumpida',ultima:j?.id===d.trabajoId?j.fin:d.ultima,resumen:j?.id===d.trabajoId?j:d.resumen,proxima:new Date(ahora().getTime()+d.minutos*60000).toISOString()}));
 }
 if(!c.activa||j?.estado==='EN_CURSO'||(c.proxima&&Date.parse(c.proxima)>ahora().getTime()))return;
 const fuentes=await repo.ubicaciones();
 if(!fuentes.ubicaciones.some(u=>u.activa)){await cambiar(d=>({...d,estado:'Sin ubicaciones activas',proxima:new Date(ahora().getTime()+d.minutos*60000).toISOString()}));return;}
 try{const tarea=await repo.iniciar();await cambiar(d=>({...d,trabajoId:tarea.id,estado:'EN_CURSO',inicio:tarea.inicio,error:null}));}
 catch(e){await cambiar(d=>({...d,estado:'Error',error:e.message,proxima:new Date(ahora().getTime()+d.minutos*60000).toISOString()}));}
 }finally{ocupado=false;}}
 function iniciar(){timer=setInterval(()=>ciclo().catch(e=>console.error('Imagenes programadas:',e.message)),30000);timer.unref();ciclo().catch(e=>console.error('Imagenes programadas:',e.message));}
 return {guardar,estado,ciclo,iniciar,detener:()=>clearInterval(timer)};
}
module.exports=crear();module.exports.crear=crear;module.exports.validar=validar;
