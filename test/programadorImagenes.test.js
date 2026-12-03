const {test}=require('node:test'),assert=require('node:assert/strict');const {crear,validar}=require('../src/services/programadorImagenes');
test('valida frecuencia de imagenes',()=>{assert.deepEqual(validar({activa:true,minutos:60}),{activa:true,minutos:60});for(const minutos of [0,14,1441,2.5])assert.throws(()=>validar({activa:true,minutos}));});
test('sincroniza en backend, espera final y frecuencia, evita duplicar trabajo manual',async()=>{
 let d,j=null,fecha=new Date('2026-12-03T12:00:00Z'),inicios=0;
 const s=crear({ahora:()=>fecha,almacen:{leer:async(k,i)=>d||=i(),cambiar:async(k,i,m)=>d=await m(d||i())},repo:{estado:()=>j,ubicaciones:async()=>({ubicaciones:[{activa:true}]}),iniciar:async()=>{inicios++;return j={id:'a',estado:'EN_CURSO',inicio:fecha.toISOString()};}}});
 await s.ciclo();assert.equal(inicios,1);await s.ciclo();assert.equal(inicios,1);j={...j,estado:'CON_OBSERVACIONES',fin:fecha.toISOString(),errores:3};await s.ciclo();assert.equal(d.resumen.errores,3);assert.equal(d.estado,'CON_OBSERVACIONES');
 fecha=new Date('2026-12-03T12:59:00Z');await s.ciclo();assert.equal(inicios,1);fecha=new Date('2026-12-03T13:01:00Z');await s.ciclo();assert.equal(inicios,2);
 await s.guardar({activa:false,minutos:30});j={...j,estado:'COMPLETA',fin:fecha.toISOString()};await s.ciclo();fecha=new Date('2026-12-04T13:01:00Z');await s.ciclo();assert.equal(inicios,2);
 await s.guardar({activa:true,minutos:30});j={id:'manual',estado:'EN_CURSO'};await s.ciclo();assert.equal(inicios,2);
});
