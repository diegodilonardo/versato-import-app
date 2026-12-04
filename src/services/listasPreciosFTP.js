const DESTINO='/PRECIOS/VERSATO';
async function enviar(salida,lista,opciones={}){
 if(lista!==undefined&&!['03','04','980'].includes(lista))throw Object.assign(Error('Lista no valida.'),{status:422});
 const bloques=[];let bytes=0;for await(const bloque of salida.bloques()){const b=Buffer.isBuffer(bloque)?bloque:Buffer.from(bloque);bytes+=b.length;if(bytes>250*1024*1024)throw Object.assign(Error('El DBI supera 250 MB. Envia por lista o selecciona productos.'),{status:422});bloques.push(b);}
 const archivo={nombre:lista?'PRECIOS_VERSATO_'+lista+'.DBI':'PRECIOS_VERSATO.DBI',buffer:Buffer.concat(bloques,bytes)};
 return (opciones.enviar||require('./enviarFTP').enviarLoteFTP)(null,{destino:DESTINO,individual:true,cantidadEsperada:1,construir:()=>[archivo],mensajeExito:'DBI de precios enviado al FTP. Importalo en Presea y luego actualiza la lista para verificar.'});
}
module.exports={DESTINO,enviar};
