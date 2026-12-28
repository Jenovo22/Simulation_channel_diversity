const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const Importacion = require('./importacion-acuatica');

const metadata = {
  source: 'synthetic analytic fixture', sourceVersion: '1', license: 'not applicable (synthetic)',
  provenance: 'Analytic identity/echo test; not a measurement', frequencyHz: 20000, bandHz: [19000, 21000],
  sampleRateHz: 1000, amplitudeUnit: 'normalized-pressure', delayUnit: 's',
  phaseConvention: 'Re{P exp(+jωt)}; outgoing exp(-jkr)', position: 'synthetic one-dimensional link',
  condition: 'static analytic channel', measurementTime: 'not applicable', calibration: 'not calibrated',
  method: 'closed-form fixture', responseSemantics: 'complete-complex-amplitude',
  includes: {spreading: true, absorption: true, reflection: true, otherGain: true}
};
const fixture = routes => ({schema:'acoustic-route-set',version:'1.0.0',metadata,routes});
const identity = fixture([{id:'direct',delaySeconds:0,re:1,im:0}]);
const echo = fixture([{id:'direct',delaySeconds:0,re:1,im:0},{id:'echo',delaySeconds:.001,re:.5,im:0}]);

test('JSON identity imports and applies without changing complex samples', () => {
  const parsed = Importacion.importarJSON(JSON.stringify(identity));
  assert.equal(parsed.ok,true);
  assert.deepEqual(Importacion.aplicar(parsed.value,[[1,0],[0,1]],{frequencyHz:20000,sampleRateHz:1000}).samples,
    [[1,0],[0,1]]);
});

test('known echo sums complex amplitude at its delayed sample and preserves preincluded phase', () => {
  const parsed = Importacion.importarJSON(JSON.stringify(echo));
  const out = Importacion.aplicar(parsed.value,[[1,0],[0,0]],{frequencyHz:20000,sampleRateHz:1000});
  assert.deepEqual(out.samples,[[1,0],[.5,0],[0,0]]);
  const phase = fixture([{id:'direct',delaySeconds:0,re:0,im:-1}]);
  assert.deepEqual(Importacion.aplicar(Importacion.validar(phase).value,[[1,0]],
    {frequencyHz:20000,sampleRateHz:1000}).samples,[[0,-1]]);
});

test('JSON and CSV exports round-trip the complete synthetic contract', () => {
  const valid = Importacion.validar(echo); assert.equal(valid.ok,true);
  for (const [serialize,parse] of [[Importacion.exportarJSON,Importacion.importarJSON],[Importacion.exportarCSV,Importacion.importarCSV]]) {
    const text = serialize(valid.value); assert.equal(text.ok,true);
    assert.deepEqual(parse(text.text),{ok:true,value:valid.value});
  }
});

test('CSV rejects absent metadata, bad shape, duplicate IDs and malformed quoting atomically', () => {
  const csv = Importacion.exportarCSV(echo).text;
  assert.equal(Importacion.importarCSV(csv.replace(/^#.*\n/,'')).ok,false);
  assert.equal(Importacion.importarCSV(csv.replace('id,delaySeconds,re,im','id,delaySeconds,re')).ok,false);
  assert.equal(Importacion.importarCSV(csv.replace('echo,0.001','direct,0.001')).ok,false);
  assert.equal(Importacion.importarCSV(csv.replace('direct,0,1,0','"direct,0,1,0')).ok,false);
});

test('all required metadata and explicit inclusion flags are required', () => {
  for (const mutate of [v=>delete v.metadata.amplitudeUnit,v=>delete v.metadata.bandHz,
    v=>delete v.metadata.phaseConvention,v=>delete v.metadata.position,v=>delete v.metadata.calibration,
    v=>delete v.metadata.includes.absorption,v=>delete v.metadata.responseSemantics]) {
    const bad=structuredClone(identity); mutate(bad); assert.equal(Importacion.validar(bad).ok,false);
  }
});

test('rejects malformed, non-finite, negative-delay, duplicate and out-of-band values', () => {
  assert.equal(Importacion.importarJSON('{').ok,false);
  for (const routes of [[{id:'x',delaySeconds:0,re:Infinity,im:0}],
    [{id:'x',delaySeconds:-1,re:1,im:0}],
    [{id:'x',delaySeconds:0,re:1,im:0},{id:'x',delaySeconds:0,re:1,im:0}]])
    assert.equal(Importacion.validar(fixture(routes)).ok,false);
  const value=Importacion.validar(identity).value;
  assert.equal(Importacion.aplicar(value,[[1,0]],{frequencyHz:22000,sampleRateHz:1000}).ok,false);
  assert.equal(Importacion.aplicar(value,[[1,0]],{frequencyHz:20000,sampleRateHz:2000}).ok,false);
});

test('rejects oversized input/routes/output rather than allocating partial results', () => {
  assert.equal(Importacion.importarJSON(' '.repeat(2*1024*1024+1)).ok,false);
  assert.equal(Importacion.validar(fixture(Array.from({length:129},(_,i)=>({id:`r${i}`,delaySeconds:0,re:1,im:0})))).ok,false);
  const slow=fixture([{id:'slow',delaySeconds:8,re:1,im:0}]); slow.metadata.sampleRateHz=10000;
  assert.equal(Importacion.aplicar(Importacion.validar(slow).value,[[1,0]],{frequencyHz:20000,sampleRateHz:10000}).ok,false);
});

test('includes flags remain provenance only and are exported intact', () => {
  const value=Importacion.validar(echo).value;
  assert.deepEqual(value.metadata.includes,{spreading:true,absorption:true,reflection:true,otherGain:true});
});

test('classic script exposes the same API without CommonJS or external dependencies', () => {
  const context={}; vm.runInNewContext(fs.readFileSync(require.resolve('./importacion-acuatica.js'),'utf8'),context);
  assert.equal(typeof context.ImportacionAcuatica.importarJSON,'function');
  assert.equal(context.ImportacionAcuatica.importarJSON(JSON.stringify(identity)).ok,true);
});

test('static coefficients reject unsupported phase and frequency extrapolation',()=>{
  const bad=structuredClone(identity);bad.metadata.phaseConvention='unknown';
  assert.equal(Importacion.validar(bad).ok,false);
  assert.equal(Importacion.aplicar(identity,[[1,0]],{frequencyHz:19999,sampleRateHz:1000}).ok,false);
});

test('CSV roundtrip domain and UTF-8 byte limits are explicit',()=>{
  const bad=structuredClone(identity);bad.routes[0].id='"quoted"';
  assert.equal(Importacion.validar(bad).ok,false);
  const csv=Importacion.exportarCSV(identity).text.replace('direct,0,1,0','direct, ,1,0');
  assert.equal(Importacion.importarCSV(csv).ok,false);
  const large=structuredClone(identity);large.metadata.provenance='é'.repeat(1024*1024);
  assert.equal(Importacion.importarJSON(JSON.stringify(large)).ok,false);
});
