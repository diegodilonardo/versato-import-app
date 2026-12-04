const fallo=m=>Object.assign(new Error(m),{status:422});
function fechaValida(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const d=new Date(s+'T12:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;}
function hoy(){const p=new Intl.DateTimeFormat('en',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(t=>p.find(v=>v.type===t).value).join('-');}
function agregarVigencia(config,entrada,marcas){
 const marca=String(entrada?.marca||'').trim();if(!marcas.includes(marca))throw fallo('Elegí una marca del consolidado.');
 if(!fechaValida(entrada.desde))throw fallo('Indicá una fecha de inicio válida.');
 const tipoAjuste=entrada.tipoAjuste??'QUITA';if(!['QUITA','AGREGADO'].includes(tipoAjuste))throw fallo('Elegí Quita o Agregado.');
 if(typeof entrada.quita!=='number'||!Number.isFinite(entrada.quita)||entrada.quita<0||(tipoAjuste==='QUITA'&&entrada.quita>100))throw fallo(tipoAjuste==='QUITA'?'La quita debe estar entre 0 y 100%.':'El porcentaje de agregado debe ser cero o positivo.');
 if(typeof entrada.multiplicador!=='number'||!Number.isFinite(entrada.multiplicador)||entrada.multiplicador<=0)throw fallo('El multiplicador debe ser mayor que cero.');
 const anterior=[...config.historial].reverse().find(v=>v.marca===marca&&v.desde===entrada.desde);
 return {marca,desde:entrada.desde,tipoAjuste,quita:entrada.quita,multiplicador:entrada.multiplicador,version:(anterior?.version|| (anterior?1:0))+1,reemplaza:anterior?.id||null,guardado:new Date().toISOString()};
}
function vigente(historial,marca,fecha){return historial.reduce((actual,v)=>v.activo!==false&&v.marca===marca&&v.desde<=fecha&&(!actual||v.desde>=actual.desde)?v:actual,null);}
function calcularVigencias(filas,config,fecha){if(!fechaValida(fecha))throw fallo('La fecha de cálculo no es válida.');const errores=[];const resultado=filas.map(r=>{const v=r.marcas.length===1?vigente(config.historial,r.marcas[0],fecha):null;let motivo=r.marcas.length!==1?'Modelo asociado a varias marcas':!v?'Sin configuración vigente para '+r.marcas[0]+' al '+fecha:null;if(motivo){errores.push({modelo:r.modelo,motivo});return {...r,precioMayorista:null,precioPublico:null,vigencia:null};}
 const mayorista=r.fobMaximo*(1+(v.tipoAjuste==='AGREGADO'?1:-1)*v.quita/100)*v.multiplicador,publico=mayorista*2;const redondear=n=>Math.round((n+Number.EPSILON)*100)/100;if(!Number.isFinite(publico)||Math.abs(publico*100)>Number.MAX_SAFE_INTEGER){errores.push({modelo:r.modelo,motivo:'El cálculo excede el importe admitido.'});return {...r,precioMayorista:null,precioPublico:null,vigencia:v};}return {...r,precioMayorista:redondear(mayorista),precioPublico:redondear(publico),vigencia:v};});return {filas:resultado,errores};}
function cambiarEstadoVigencia(config,entrada){if(!entrada||typeof entrada.activo!=='boolean'||typeof entrada.marca!=='string'||!fechaValida(entrada.desde))throw fallo('Seleccioná una vigencia y un estado válidos.');if(!config.historial.some(v=>v.marca===entrada.marca&&v.desde===entrada.desde))throw Object.assign(new Error('Vigencia no encontrada.'),{status:404});const fecha=new Date().toISOString();return {...config,historial:config.historial.map(v=>v.marca===entrada.marca&&v.desde===entrada.desde?{...v,activo:entrada.activo,estadoActualizado:fecha}:v),cambiosEstado:[...(config.cambiosEstado||[]),{marca:entrada.marca,desde:entrada.desde,activo:entrada.activo,fecha}]};}
module.exports={cambiarEstadoVigencia,hoy,fechaValida,agregarVigencia,vigente,calcularVigencias};

function cambiarFechaVigencia(config,entrada){
 const {desde,nuevaFecha}=entrada||{};
 if(!fechaValida(desde)||!fechaValida(nuevaFecha)||desde===nuevaFecha)throw fallo('Indica una fecha nueva valida y distinta de la original.');
 if(!config.historial.some(v=>v.desde===desde))throw Object.assign(Error('Vigencia no encontrada.'),{status:404});
 if(config.historial.some(v=>v.desde===nuevaFecha))throw Object.assign(Error('Ya existe una vigencia en esa fecha. No se reemplazo ninguna configuracion.'),{status:409});
 const fecha=new Date().toISOString();
 return {...config,historial:config.historial.map(v=>v.desde===desde?{...v,desde:nuevaFecha}:v),cambiosFecha:[...(config.cambiosFecha||[]),{desde,nuevaFecha,fecha}]};
}
module.exports.cambiarFechaVigencia=cambiarFechaVigencia;
