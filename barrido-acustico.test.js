const test=require('node:test'),assert=require('node:assert/strict');
const Barrido=require('./barrido-acustico.js');
const route={id:'direct',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}};
const base={bits:'00011011',format:'QPSK',routes:[route],branches:[{id:'RX1',routes:[route]},{id:'RX2',routes:[route]}],Rs:1000,sps:8,beta:.35,span:4,frequencyHz:20000,referenceDistance_m:1,spreadingExponent:2,receptor:'perfecta',spatialCorrelation:0,perturbaciones:{seed:42}};
function run(o){const g=Barrido.crearTarea(o);let s;do{s=g.next();}while(!s.done);return s.value;}
test('paired sweep is reproducible at equal TX budget, with complete zero-error counts',()=>{
  const options={base,powers:[0,.01],replicas:2},a=run(options),b=run(options);
  assert.equal(a.ok,true,a.error);assert.deepEqual(a,b);assert.equal(a.registros.length,8);
  for(let i=0;i<a.registros.length;i+=2){assert.equal(a.registros[i].seed,a.registros[i+1].seed);assert.equal(a.registros[i].txEnergy,a.registros[i+1].txEnergy);assert.deepEqual(a.registros[i].rx1,a.registros[i+1].rx1);}
  assert.ok(a.resumen.some(r=>r.errores===0&&r.N>0&&r.ber===0));
  const csv=Barrido.csv(a),svg=Barrido.svg(a);assert.match(csv,/errores,N/);assert.match(svg,/0\//);
});
test('invalid budgets and early generator cancellation never publish partial sweeps',()=>{
  for(const patch of [{powers:[-1]},{replicas:0},{replicas:5},{powers:[0,1,2,3,4]}])assert.equal(run({base,powers:[0],replicas:1,...patch}).ok,false);
  const g=Barrido.crearTarea({base,powers:[0],replicas:1});assert.equal(g.next().done,false);assert.equal(g.return().value,undefined);
});
