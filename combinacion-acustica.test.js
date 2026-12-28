const test=require('node:test'),assert=require('node:assert/strict');
const C=require('./combinacion-acustica.js'),Enlace=require('./enlace-acustico-muestras.js');
const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-10));
const drain=g=>{let s;do{s=g.next();}while(!s.done);return s.value;};
test('SC EGC MRC recover a flat complex symbol, skip null gains and reject ambiguity',()=>{
  for(const metodo of ['sc','egc','mrc']){
    near(C.combinarPlano({metodo,plano:true,observaciones:[[1,2],[-2,1],[99,99]],ganancias:[[1,0],[0,1],[0,0]],varianzas:[1,1,1]}).simbolo,[1,2]);
    near(C.combinarPlano({metodo,plano:true,observaciones:[[1,2]],ganancias:[[1,0]],varianzas:[0]}).simbolo,[1,2]);
    assert.equal(C.combinarPlano({metodo,plano:false,observaciones:[[1,2]],ganancias:[[1,0]],varianzas:[1]}).ok,false);
    assert.equal(C.combinarPlano({metodo,plano:true,observaciones:[[1,2]],ganancias:[[0,0]],varianzas:[1]}).ok,false);
  }
});
test('joint LS solves selective channels without seeing transmitted payload; MMSE is explicit',()=>{
  const H=[[[1,0],[0,0]],[[.5,0],[1,0]]],y=[[1,0],[2.5,0]];
  const r=drain(C.resolverConjunto([{H,y,R:null}]));assert.equal(r.ok,true);near(r.simbolos[0],[1,0]);near(r.simbolos[1],[2,0]);
  near(drain(C.resolverConjunto([{H:[[[1,0]]],y:[[2,0]],R:[[[1,0]]]}],true)).simbolos[0],[1,0]);
  assert.equal(drain(C.resolverConjunto([{H:[[[0,0]]],y:[[1,0]],R:null}])).ok,false);
});
test('P5 comparison preserves SISO waveform and recovers a shared selective packet',()=>{
  const route={id:'direct',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}};
  const options={bits:'00011011',format:'QPSK',routes:[route],Rs:1000,sps:8,beta:.35,span:10,frequencyHz:20000,referenceDistance_m:1,spreadingExponent:2,receptor:'perfecta'};
  const original=Enlace.simular(options),r=Enlace.simular({...options,combinar:true});assert.equal(r.ok,true);
  assert.deepEqual(r.txSamples,original.txSamples);assert.deepEqual(r.rxSamples,original.rxSamples);
  for(const metodo of ['sc','egc','mrc','ls'])assert.equal(r.combinacion.metodos[metodo].bitsRx,options.bits);
  assert.ok(r.combinacion.metodos.mmse.motivo);
});

test('joint packet ignores a nulled branch and retains the usable receiver',()=>{
  const route={id:'direct',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}},nullRoute={...route,gamma:{re:0,im:0}};
  const options={bits:'00011011',format:'QPSK',routes:[route],Rs:1000,sps:8,beta:.35,span:10,frequencyHz:20000,referenceDistance_m:1,spreadingExponent:2,receptor:'perfecta',combinar:true,
    branches:[{id:'RX1',routes:[route]},{id:'RX2',routes:[nullRoute]}]};
  const result=Enlace.simular(options);assert.equal(result.ok,true);
  for(const metodo of ['sc','egc','mrc','ls'])assert.equal(result.combinacion.metodos[metodo].bitsRx,options.bits);
});
