const cron=require('./cronGrillas');
const clave='programacion-precios-stock';
function validar(datos){
 const horarios=[...new Set(String(datos.horarios||'').split(',').map(s=>s.trim()))].sort();
 if(!horarios.length||horarios.length>6||horarios.some(h=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(h)))throw Object.assign(Error('Indica de uno a seis horarios HH:MM separados por comas.'),{status:422});
 return {horarios:horarios.join(', ')};
}
function crear(opciones={}){
 const almacen=opciones.almacen||require('./documentosAppSQL'),precios=opciones.precios||require('./listaPreseaSQL'),ahora=opciones.ahora||(()=>new Date());let ocupado=false,timer;
 const inicial=()=>({horarios:'06:00, 14:00'});
 const leer=()=>almacen.leer(clave,inicial);
 async function guardar(datos){const configuracion=validar(datos);return almacen.cambiar(clave,inicial,d=>({...d,...configuracion}));}
 function siguiente(d,desde){return Math.min(...d.horarios.split(',').map(h=>{const [hora,minuto]=h.trim().split(':').map(Number);return Date.parse(cron.siguiente(`${minuto} ${hora} * * *`,desde));}));}
 async function estado(){const d=await leer(),copia=await precios.leerCopia();return {...d,actualizado:copia?.fecha,proxima:new Date(siguiente(d,ahora())).toISOString()};}
 async function ciclo(){if(ocupado)return;ocupado=true;try{
 const d=await leer(),fecha=ahora(),copia=await precios.leerCopia();
 if(d.reintentar&&Date.parse(d.reintentar)>fecha.getTime())return;
 if(copia&&!d.reintentar&&siguiente(d,new Date(d.ultimoIntento||copia.fecha))>fecha.getTime())return;
 await almacen.cambiar(clave,inicial,c=>({...c,ultimoIntento:fecha.toISOString(),estado:'Actualizando'}));
 try{await precios.actualizarCopia();await almacen.cambiar(clave,inicial,c=>({...c,estado:'Actualizado',error:null,reintentar:null}));}
 catch(e){await almacen.cambiar(clave,inicial,c=>({...c,estado:'Error',error:e.message,reintentar:new Date(fecha.getTime()+600000).toISOString()}));}
 }finally{ocupado=false;}}
 function iniciar(){timer=setInterval(()=>ciclo().catch(e=>console.error('Precios programados:',e.message)),30000);timer.unref();ciclo().catch(e=>console.error('Precios programados:',e.message));}
 return {estado,guardar,ciclo,iniciar,detener:()=>clearInterval(timer)};
}
module.exports=crear();module.exports.crear=crear;module.exports.validar=validar;
