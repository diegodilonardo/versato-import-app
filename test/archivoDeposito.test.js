const {test}=require('node:test'),assert=require('node:assert/strict');const {HOJAS,agruparDeposito}=require('../src/services/archivoDeposito');
const fila=(color,curva,composicion,cajas,pares)=>({'MARCA':'VIZZANO','CODIGO MODELO':'MODELO-1','MODELO':'6409-202-30579','PRODUCTO':'6409.202.30579.'+color,'CODIGO COLOR':color,'COLOR':color==='01'?'NEGRO':'BEIGE','CURVA':curva,'COMPOSICION CURVA':composicion,CAJAS:cajas,PARES:pares});
test('Depósito: tres niveles de agrupación con los mismos totales de cajas y pares',()=>{const r=agruparDeposito([fila('01','1','35:1 36:1',2,4),fila('01','2','37:2',1,2),fila('02','1','35:1 36:1',3,6)],{cajas:6,pares:12});assert.equal(r.bloqueada,false);assert.deepEqual(r.hojas.map(h=>h.filas.length),[1,2,3]);assert.deepEqual(r.hojas.map(h=>h.total),Array(3).fill({cajas:6,pares:12}));assert.deepEqual(r.hojas[0].columnas,['MARCA','MODELO','CAJAS','PARES']);assert.equal(HOJAS[2].nombre,'PRODUCTOS POR COLOR Y CURVA');});
test('Depósito preserva códigos con ceros y composiciones diferentes dentro de una curva',()=>{const r=agruparDeposito([fila('01','99','35:2',1,2),fila('01','99','36:2',1,2)],{cajas:2,pares:4});assert.equal(r.hojas[1].filas[0]['CODIGO COLOR'],'01');assert.equal(r.hojas[2].filas.length,2);assert.equal(r.bloqueada,false);});
test('Depósito bloquea campos ausentes, datos inválidos y totales que no concilian con el correo',()=>{assert(agruparDeposito([fila('01','1','35:2',1,2)],{cajas:2,pares:4}).bloqueada);const f=fila('01','1','35:2',1,2);f.MODELO='';assert(agruparDeposito([f],{cajas:1,pares:2}).bloqueada);assert(agruparDeposito([],{cajas:0,pares:0}).bloqueada);});

const {prepararArchivoDeposito,exportarDeposito}=require('../src/services/archivoDeposito'),XLSX=require('xlsx');
function packingCliente(cliente,cajas,material='30579'){return{fila:2,errores:[],datos:{SHOP:cliente,STYLE:'6409.202',MATERIAL_CODE:material,COLOR_CODE:'01',DESCRIPCION_COLOR:'NEGRO',MARCA:'VIZZANO',SIZE_RUN:'1',TALLE:'35 36',CANTIDAD:'1 1',BOXES:String(cajas),PAIRS:String(cajas*2)}};}
test('CLIENTE ADMINISTRACION separa solo las cantidades de 131600 incluso si comparte modelo con otro cliente',()=>{
 const r={estado:'COMPLETO',facturas:['5130/2026']},p={PACKING_LIST:{registros:[packingCliente('131600',2),packingCliente('13950',10),packingCliente('131600',3),packingCliente('131600',1,'12345')]}};
 const a=prepararArchivoDeposito(r,p,{cajas:16,pares:32});assert.equal(a.bloqueada,false);assert.equal(a.version,4);assert.deepEqual(a.hojas[0].total,{cajas:16,pares:32});
 const h=a.hojas.at(-1);assert.equal(h.nombre,'CLIENTE ADMINISTRACION');assert.deepEqual(h.columnas,a.hojas.find(h=>h.nombre==='CODIGOS_ALFA').columnas);assert.deepEqual(h.total,{cajas:6,pares:12});assert.equal(h.filas.find(f=>f.MODELO==='6409-202-30579').CAJAS,5);
 const wb=XLSX.read(exportarDeposito(a),{type:'buffer',cellFormula:true}),ws=wb.Sheets[h.nombre];assert.equal(ws.J5.v,6);assert.equal(ws.K5.v,12);assert.equal(ws.J5.f,'SUM(J2:J3)');assert.equal(ws['!autofilter'].ref,'A1:K3');assert.equal(wb.SheetNames.length,5);
 const enriquecido=require('../src/services/archivoDeposito').agregarCodigosAlfa(a,r);assert.equal(enriquecido.version,4);assert.equal(enriquecido.hojas.at(-1).nombre,h.nombre);assert.equal(enriquecido.hojas.length,5);
});
test('Administración respeta los cambios de cliente y muestra cero cuando no hay stock asignado a 131600',()=>{
 const r={estado:'COMPLETO',facturas:['5130/2026']},p={PACKING_LIST:{registros:[packingCliente('131600',2),packingCliente('13950',3)]}},corregir=require('../src/services/correccionesClientes').aplicarCorreccionesClientes;
 const efectivos=corregir(p,[{anterior:'131600',nuevo:'907011'}]),a=prepararArchivoDeposito(r,efectivos,{cajas:5,pares:10});assert.equal(a.bloqueada,false);assert.deepEqual(a.hojas.at(-1).filas,[]);assert.deepEqual(a.hojas.at(-1).total,{cajas:0,pares:0});
 const ws=XLSX.read(exportarDeposito(a),{type:'buffer'}).Sheets['CLIENTE ADMINISTRACION'];assert.equal(ws.J3.v,0);assert.equal(ws.J3.f,'SUM(J2:J2)');
 const ingresados=prepararArchivoDeposito(r,corregir(p,[{anterior:'13950',nuevo:'131600'}]),{cajas:5,pares:10});assert.deepEqual(ingresados.hojas.at(-1).total,{cajas:5,pares:10});
 const invalido=structuredClone(p);delete invalido.PACKING_LIST.registros[0].datos.SHOP;assert(prepararArchivoDeposito(r,invalido,{cajas:5,pares:10}).bloqueada);
});
test('Administración conserva el detalle de códigos alfa, color y curva sin mezclar cantidades de otros clientes',()=>{
 const r={estado:'COMPLETO',facturas:['5130/2026'],productos:{asignaciones:[{PRODUCTO:'6409.202.30579.01',SIZE_RUN:'1',estado:'ENCONTRADO',CODIGO:'001234',COD_ALFA:'ALFA-1'},{PRODUCTO:'6409.202.30579.01',SIZE_RUN:'2',estado:'ENCONTRADO',CODIGO:'005678',COD_ALFA:'ALFA-2'}]},comex:{masterData:{filas:[{cod_alfa:'ALFA-1',descripcion:'Detalle de curva 1'},{cod_alfa:'ALFA-2',descripcion:'Detalle de curva 2'}]}}};
 const segunda=packingCliente('131600',3);segunda.datos.SIZE_RUN='2';segunda.datos.TALLE='37';segunda.datos.CANTIDAD='2';
 const p={PACKING_LIST:{registros:[packingCliente('131600',2),packingCliente('13950',10),segunda]}},a=prepararArchivoDeposito(r,p,{cajas:15,pares:30}),h=a.hojas.at(-1);
 assert.equal(h.filas.length,2);assert.deepEqual(h.filas.map(f=>[f['CODIGO INTERNO'],f['CODIGO ALFA'],f.DETALLE,f['CODIGO COLOR'],f.CURVA,f.CAJAS]),[['001234','ALFA-1','Detalle de curva 1','01','1',2],['005678','ALFA-2','Detalle de curva 2','01','2',3]]);
 const ws=XLSX.read(exportarDeposito(a),{type:'buffer'}).Sheets[h.nombre];assert.equal(ws.B2.t,'s');assert.equal(ws.B2.v,'001234');assert.equal(ws.F2.v,'01');assert.equal(ws.J5.v,5);assert.equal(ws.K5.v,10);
});
test('CODIGOS_ALFA conserva cantidades, códigos textuales y códigos propuestos sin inventar internos',()=>{
 const {agregarCodigosAlfa,HOJA_CODIGOS_ALFA}=require('../src/services/archivoDeposito');
 const archivo=agruparDeposito([fila('01','1','35:2',2,4),fila('02','1','35:2',3,6)],{cajas:5,pares:10});
 const resultado={productos:{asignaciones:[{PRODUCTO:'6409.202.30579.01',SIZE_RUN:'1',estado:'ENCONTRADO',CODIGO:'001234',COD_ALFA:'2511VZ533980101'},{PRODUCTO:'6409.202.30579.02',SIZE_RUN:'1',claveBuscada:'clave-nueva',estado:'SIN_COINCIDENCIA'}],modulos:{filas:[{COD_ALFAB1:'clave-nueva',COD_ALFA:'2611V0818281000',DETALLE:'Nuevo módulo',CODIGO:null}]}},comex:{masterData:{filas:[{cod_alfa:'2511VZ533980101',descripcion:'Módulo existente'}]}}};
 const nuevo=agregarCodigosAlfa(archivo,resultado),hoja=nuevo.hojas.at(-1);
 assert.equal(archivo.hojas.length,3);assert.equal(nuevo.hojas.length,4);assert.deepEqual(hoja.columnas,HOJA_CODIGOS_ALFA.columnas);assert.deepEqual(hoja.total,{cajas:5,pares:10});
 assert.equal(hoja.filas[0]['CODIGO INTERNO'],'001234');assert.equal(hoja.filas[0].DETALLE,'Módulo existente');assert.equal(hoja.filas[1]['CODIGO INTERNO'],'');assert.equal(hoja.filas[1]['CODIGO ALFA'],'2611V0818281000');
 const wb=XLSX.read(exportarDeposito(nuevo),{type:'buffer'});assert.equal(wb.Sheets.CODIGOS_ALFA.B2.t,'s');assert.equal(wb.Sheets.CODIGOS_ALFA.B2.v,'001234');assert.equal(agregarCodigosAlfa(nuevo,resultado).hojas.length,4);
});
test('Depósito usa modelo STYLE-MATERIAL, producto completo y curva real de Packing',()=>{
 const resultado={estado:'COMPLETO',facturas:['3391/2025']},previews={PACKING_LIST:{registros:[{fila:2,errores:[],datos:{SHOP:'131600',STYLE:'6409.202',MATERIAL_CODE:'30579',COLOR_CODE:'23146',DESCRIPCION_COLOR:'ORO ROSADO',MARCA:'VIZZANO',SIZE_RUN:'1',TALLE:'35 36 37 38 39 40',CANTIDAD:'1 2 3 3 2 1',BOXES:'14',PAIRS:'168'}}]}};
 const a=prepararArchivoDeposito(resultado,previews,{cajas:14,pares:168});assert.equal(a.bloqueada,false);assert.equal(a.hojas[0].filas[0].MODELO,'6409-202-30579');assert.equal(a.hojas[1].filas[0].PRODUCTO,'6409.202.30579.23146');assert.equal(a.hojas[2].filas[0].CURVA,'1');assert.equal(a.hojas[2].filas[0]['COMPOSICION CURVA'],'35:1 36:2 37:3 38:3 39:2 40:1');
 const libro=XLSX.read(exportarDeposito(a),{type:'buffer',cellFormula:true});assert.deepEqual(libro.SheetNames,[...HOJAS.map(h=>h.nombre),'CODIGOS_ALFA','CLIENTE ADMINISTRACION']);for(const h of a.hojas){const ws=libro.Sheets[h.nombre],filas=XLSX.utils.sheet_to_json(ws,{header:1,defval:null});assert.deepEqual(filas[0],h.columnas);assert.equal(filas.at(-1).at(-2),14);assert.equal(filas.at(-1).at(-1),168);const final=XLSX.utils.encode_cell({r:filas.length-1,c:h.columnas.length-1});assert(ws[final].f.startsWith('SUM('));}
 previews.PACKING_LIST.registros[0].datos.CANTIDAD='1 2 3 3 2';assert(prepararArchivoDeposito(resultado,previews,{cajas:14,pares:168}).bloqueada);
});
