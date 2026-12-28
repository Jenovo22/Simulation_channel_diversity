const test=require('node:test'),assert=require('node:assert/strict');
const Canal=require('./canal-acustico.js'),Enlace=require('./enlace-acustico-muestras.js');
const Importacion=require('./importacion-acuatica.js'),Optica=require('./enlace-optico.js');
const base={bits:'00011011',format:'QPSK',Rs:1000,sps:8,beta:.35,span:4,frequencyHz:20000,referenceDistance_m:1,spreadingExponent:2,absorption_db_km:2};
const direct={id:'directa',distancia_m:10,retrasoAbsoluto_s:1.25/8000,gamma:{re:1,im:0}};
const routes=[direct,{...direct,id:'eco',distancia_m:12,retrasoAbsoluto_s:4.5/8000,gamma:{re:0,im:-.5}}];
function dataset(transfer){return {schema:Importacion.SCHEMA,version:Importacion.VERSION,metadata:{
  source:'analytic P2/P3 fixture',sourceVersion:'1',license:'synthetic test',provenance:'not a measurement',frequencyHz:20000,bandHz:[19000,21000],sampleRateHz:8000,amplitudeUnit:'normalized-pressure',delayUnit:'s',phaseConvention:Importacion.PHASE_CONVENTION,position:'synthetic routes',condition:'static',measurementTime:'not applicable',calibration:'not calibrated',method:'P2 transfer',responseSemantics:'complete-complex-amplitude',includes:{spreading:true,absorption:true,reflection:true,otherGain:false}},
  routes:transfer.routes.map((r,i)=>({id:routes[i].id,delaySeconds:routes[i].retrasoAbsoluto_s,re:r.response.re,im:r.response.im}))};}
test('P6 analytic contrast: imported complete P2 gains reproduce the actual P3 sample channel without double loss',()=>{
  const transfer=Canal.calcularTransferencia(routes,{...base,mode:'narrowband'}),link=Enlace.simular({...base,routes});
  assert.equal(transfer.ok,true);assert.equal(link.ok,true);
  const data=dataset(transfer);
  for(const [write,read] of [[Importacion.exportarJSON,Importacion.importarJSON],[Importacion.exportarCSV,Importacion.importarCSV]]){
    const parsed=read(write(data).text);assert.deepEqual(parsed.value,data);
    const r=Importacion.aplicar(parsed.value,link.txSamples,{frequencyHz:20000,sampleRateHz:8000});assert.equal(r.ok,true);assert.deepEqual(r.appliedPhysics,[]);
    assert.equal(r.samples.length,link.channelSamples.length);
    r.samples.forEach((z,i)=>z.forEach((value,k)=>assert.ok(Math.abs(value-link.channelSamples[i][k])<=1e-10)));
  }
});
test('P6 cross-phase audit preserves fixed TX/RX1 and leaves synthetic optical results uncalibrated',()=>{
  const route={...direct,distancia_m:1,retrasoAbsoluto_s:0};
  const one=Enlace.simular({...base,routes:[route]}),two=Enlace.simular({...base,routes:[route],branches:[{id:'RX1',routes:[route]},{id:'RX2',routes:[route]}]});
  assert.deepEqual(two.txSamples,one.txSamples);assert.deepEqual(two.branches[0].rxSamples,one.rxSamples);assert.equal(two.energy.tx,one.energy.tx);
  const optical=Optica.calcular(Optica.INICIAL);assert.equal(optical.metadatosMedicion,null);
  assert.ok(Math.abs(optical.transmision-Math.exp(-optical.kappa_m_inv*Optica.INICIAL.d_m))<1e-12);
  const absent=Optica.calcular({...Optica.INICIAL,alineacion:0});assert.equal(absent.metricas,null);
});
