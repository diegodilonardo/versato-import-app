const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {consolidarInterno}=require('../src/services/listasPrecios');
test('consolidacion informa carpeta inexistente sin guardar',async()=>{await assert.rejects(consolidarInterno({carpeta:path.join(os.tmpdir(),'no-existe-'+require('node:crypto').randomUUID()),guardar:false}),e=>e.status===503&&e.message.includes('leer carpeta')&&e.message.includes('ENOENT'));});
