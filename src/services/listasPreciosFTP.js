const fs=require('node:fs/promises'),{createWriteStream}=require('node:fs'),os=require('node:os'),path=require('node:path'),{Readable}=require('node:stream'),{pipeline}=require('node:stream/promises');
const DESTINO='/PRECIOS/VERSATO';
async function enviar(salida,lista,opciones={}){
 if(lista!==undefined&&!['03','04','980'].includes(lista))throw Object.assign(Error('Lista no valida.'),{status:422});
 const carpeta=await fs.mkdtemp(path.join(os.tmpdir(),'versato-precios-'));
 const rutaLocal=path.join(carpeta,'precios.dbi');
 try{
  await pipeline(Readable.from(salida.bloques()),createWriteStream(rutaLocal,{flags:'wx'}));
  const {size:bytes}=await fs.stat(rutaLocal);
  const archivo={nombre:lista?'PRECIOS_VERSATO_'+lista+'.DBI':'PRECIOS_VERSATO.DBI',rutaLocal,bytes};
  return await (opciones.enviar||require('./enviarFTP').enviarLoteFTP)(null,{destino:DESTINO,individual:true,cantidadEsperada:1,tiempoLimite:1800000,tiempoInactividad:60000,construir:()=>[archivo],mensajeExito:'DBI de precios enviado al FTP. Importalo en Presea y luego actualiza la lista para verificar.'});
 }finally{await fs.rm(rutaLocal,{force:true});await fs.rmdir(carpeta);}
}
module.exports={DESTINO,enviar};
