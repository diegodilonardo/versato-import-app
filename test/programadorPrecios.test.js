const {test}=require('node:test'),assert=require('node:assert/strict');
const {crear,validar}=require('../src/services/programadorPrecios');
test('valida horarios de precios',()=>{assert.deepEqual(validar({horarios:'14:00,06:00,06:00'}),{horarios:'06:00, 14:00'});for(const horarios of ['','24:00','6:00','mal'])assert.throws(()=>validar({horarios}));});
test('precios se actualizan en horarios Argentina y reintentan sin borrar copia anterior',async()=>{
 let d,fecha=new Date('2026-12-03T08:00:00Z'),copia={fecha:'2026-12-02T17:00:00Z'},descargas=0,fallar=false;
 const s=crear({ahora:()=>fecha,almacen:{leer:async(k,i)=>d||=i(),cambiar:async(k,i,m)=>d=await m(d||i())},precios:{leerCopia:async()=>copia,actualizarCopia:async()=>{descargas++;if(fallar)throw Error('FTP');copia={fecha:fecha.toISOString()};}}});
 await s.ciclo();assert.equal(descargas,0);fecha=new Date('2026-12-03T09:00:00Z');await s.ciclo();assert.equal(descargas,1);await s.ciclo();assert.equal(descargas,1);
 fecha=new Date('2026-12-03T17:00:00Z');fallar=true;await s.ciclo();assert.equal(d.estado,'Error');assert.equal(copia.fecha,'2026-12-03T09:00:00.000Z');fecha=new Date('2026-12-03T17:05:00Z');await s.ciclo();assert.equal(descargas,2);
 fecha=new Date('2026-12-03T17:10:00Z');fallar=false;await s.ciclo();assert.equal(descargas,3);assert.equal(d.estado,'Actualizado');await s.guardar({horarios:'07:00, 15:00'});assert.equal(d.horarios,'07:00, 15:00');assert.equal((await s.estado()).proxima,'2026-12-03T18:00:00.000Z');
});
