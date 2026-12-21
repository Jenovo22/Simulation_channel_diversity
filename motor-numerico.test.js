const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('./motor-numerico');
const near = (a,b,t=1e-10) => assert.ok(Math.abs(a-b)<t, `${a} != ${b}`);

test('PRBS31 conserva estado y usa recurrencia documentada', () => {
  const a=N.prbs31(1), b=N.prbs31(1);
  const bits=a.bits(200);
  assert.equal(bits,b.bits(100)+b.bits(100));
  for(let i=31;i<bits.length;i++) assert.equal(+bits[i],+bits[i-31]^+bits[i-28]);
  assert.throws(()=>N.prbs31(0));
});
test('RRC unitario: retardo y recuperación ideal',()=>{
  const h=N.rrc(); near(h.reduce((s,v)=>s+v*v,0),1);
  const x=Array.from({length:100},(_,i)=>[i%2?1:-1,0]);
  const r=N.onda(x); assert.equal(r.retardoTotal,80);
  assert.ok(r.evm<0.025); assert.equal(r.muestras.length,x.length);
});
test('combinadores y Alamouti recuperan álgebra exacta',()=>{
  const x=[0.3,-0.8], h=[[0,0],[0.6,-0.4]], y=h.map(a=>N.complejo.mul(a,x));
  for(const modo of ['SC','EGC','MRC']) assert.deepEqual(N.combinar(y,h,modo).z.map(v=>+v.toFixed(10)),x);
  assert.equal(N.combinar([[0,0]],[[0,0]],'MRC').borrado,true);
  const par=[[.3,-.8],[-.7,.2]], hs=[[.3,.4],[-.2,.7]];
  const tx=N.alamoutiCodificar(par), rx=tx.map(row=>row.reduce((s,v,i)=>N.complejo.add(s,N.complejo.mul(hs[i],v)),[0,0]));
  const z=N.alamoutiDecodificar(rx,hs).z;
  z.forEach((v,i)=>v.forEach((a,j)=>near(a,par[i][j])));
  near(tx.flat().reduce((s,v)=>s+N.complejo.abs2(v),0),par.reduce((s,v)=>s+N.complejo.abs2(v),0));
});
test('reproducción, ramas independientes y límites físicos',()=>{
  const cfg={canal:'rayleigh',semilla:42,bits:'101100011101',snrDb:10};
  const a=N.simular(cfg), b=N.simular({...cfg,tecnica:'MRC',ramas:2});
  assert.deepEqual(a,N.simular(cfg));
  a.trazas.forEach((t,i)=>{assert.deepEqual(t.h[0],b.trazas[i].h[0]);assert.deepEqual(t.ruido[0],b.trazas[i].ruido[0]);});
  const c=N.simular({...cfg,tecnica:'MRC',ramas:4,rho:1});
  c.trazas.forEach(t=>t.h.forEach(h=>assert.deepEqual(h,t.h[0])));
  assert.deepEqual(N.simular({...cfg,canal:'rician',kLineal:0}).trazas,N.simular(cfg).trazas);
  assert.throws(()=>N.simular({...cfg,canal:'multitrayecto',tecnica:'Alamouti'}));
  assert.throws(()=>N.simular({...cfg,tecnica:'temporal'}));
});
test('AWGN varianza y BER frente a teoría con muestra suficiente',()=>{
  const rng=N.aleatorio(19), n=100000;let s=0,q=0;
  for(let i=0;i<n;i++){const x=N.ruido(rng,0.1);s+=x[0];q+=x[0]**2;}
  near(s/n,0,.003);near(q/n,.05,.001);
  for(const formato of ['QPSK','8-QAM','16-QAM']) for(const semilla of [51,92,155]){
    const r=N.simular({formato,canal:'awgn',snrDb:6,cantidadBits:120000,semilla,limiteTrazas:0});
    const p=N.teoria(formato,6), sd=Math.sqrt(p*(1-p)/r.bitsEvaluados);
    near(r.ber,p,7*sd+.001);
  }
  near(N.teoria('QPSK',10),.0007827,.000001);
  near(N.teoria('16-QAM',10),.05899,.00002);
});
test('pilotos LS observados, multitrayecto y relleno evaluado',()=>{
  const r=N.simular({canal:'rayleigh',csi:'pilotos',pilotos:8,bits:'101100011101',sinRuido:true});
  r.trazas.forEach(t=>t.h.forEach((h,i)=>h.forEach((v,j)=>near(v,t.hEst[i][j]))));
  const s=N.simular({canal:'multitrayecto',taps:[{retardo:0,h:[1,0]}],sinRuido:true,bits:'101100011101'});
  assert.equal(s.ber,0);assert.equal(s.ser,0);
  const p=N.simular({bits:'10110',tecnica:'Alamouti',sinRuido:true});
  assert.equal(p.bitsEvaluados,5);assert.equal(p.simbolosParciales,1);assert.equal(p.ber,0);
});
test('barrido por lotes cancelable y exportación fiel',async()=>{
  let updates=0; const control={aborted:false};
  const r=await N.barrer({snrs:[0,2],formatos:['QPSK'],iteraciones:3,cantidadBits:12000,loteBits:1200,control,onProgress:()=>{updates++;control.aborted=true;}});
  assert.equal(r.cancelado,true);assert.ok(updates>0);assert.ok(r.bitsProcesados<72000);
  const completo=await N.barrer({snrs:[8],formatos:['QPSK'],iteraciones:2,cantidadBits:12000,loteBits:1200});
  assert.equal(completo.filas[0].bitsEvaluados,24000);
  assert.ok(N.csv(completo).includes(String(completo.filas[0].eb)));
  assert.equal(JSON.parse(N.json(completo)).version,N.version);
});
test('momentos de fading, correlación y mejora MRC con semillas fijas',()=>{
  const r=N.simular({canal:'rayleigh',tecnica:'MRC',ramas:2,rho:.6,cantidadBits:20000,limiteTrazas:10000,semilla:91});
  let potencia=0,cruz=0,media=0;
  for(const t of r.trazas){potencia+=N.complejo.abs2(t.h[0]);cruz+=N.complejo.mul(t.h[0],N.complejo.conj(t.h[1]))[0];media+=t.h[0][0];}
  near(potencia/10000,1,.04);near(cruz/10000,.6,.04);near(media/10000,0,.03);
  const s=N.simular({canal:'rayleigh',snrDb:8,cantidadBits:120000,limiteTrazas:0,semilla:75});
  const m=N.simular({canal:'rayleigh',tecnica:'MRC',ramas:2,snrDb:8,cantidadBits:120000,limiteTrazas:0,semilla:75});
  assert.ok(m.ber<s.ber/2,`${m.ber} vs ${s.ber}`);
  const k=N.simular({canal:'rician',kLineal:4,faseLOS:0,cantidadBits:20000,limiteTrazas:10000,semilla:91});
  near(k.trazas.reduce((v,t)=>v+N.complejo.abs2(t.h[0]),0)/10000,1,.04);
  near(k.trazas.reduce((v,t)=>v+t.h[0][0],0)/10000,Math.sqrt(4/5),.03);
});
test('FIR no usa referencia y compensa ecos estáticos con alineación',()=>{
  const h=N.tapsNormalizados([{retardo:0,h:[1,0]},{retardo:2,h:[.3,.2]}]);
  const eq=N.ecualizador(h,{longitud:25,retardo:2,regularizacion:1e-8});
  eq.respuesta.forEach((v,i)=>near(v[0],i===2?1:0,.001));
  assert.throws(()=>N.ecualizador(h,{longitud:65}));
  assert.throws(()=>N.tapsNormalizados([{retardo:1.5,h:[1,0]}]));
  const r=N.simular({canal:'multitrayecto',taps:[{retardo:0,h:[1,0]},{retardo:2,h:[.3,.2]}],sinRuido:true,cantidadBits:12000,limiteTrazas:0});
  assert.equal(r.ber,0);assert.ok(r.evm<.01);
});
test('presupuesto de pilotos y metadatos efectivos exportados',async()=>{
  const c=N.configurar({canal:'rayleigh',csi:'pilotos',pilotos:4,coherencia:20,eje:'Eb/N0',snrDb:10});
  near(c.tasaUtil,20/24);near(c.esN0Db,10+10*Math.log10(2*20/24));
  const r=await N.barrer({snrs:[10],formatos:['QPSK'],iteraciones:1,cantidadBits:12000});
  assert.equal(r.parametros.canal,'ideal');assert.equal(r.parametros.semilla,1);
  assert.equal(r.parametros.eje,'Es/N0');
});
test('ceros, intervalos y ganancia horizontal no fabrican puntos',()=>{
  const r=N.simular({canal:'rayleigh',sinRuido:true,bits:'101100011101'});
  assert.equal(r.ber,0);assert.equal(r.intervaloBER,null);
  const zero=N.intervalo(0,1000);near(zero.superiorCero,1-.05**.001);
  assert.equal(N.snrObjetivo([{snrDb:10,ber:0,eb:0}],.001),null);
  near(N.snrObjetivo([{snrDb:4,ber:.01,eb:50},{snrDb:6,ber:.001,eb:30}],Math.sqrt(.01*.001)),5);
});
test('métricas no ocultan borrados ni símbolos parciales y LS no es CSI oráculo',()=>{
  const r=N.simular({canal:'rayleigh',csi:'pilotos',snrDb:0,pilotos:1,bits:'101100011101'});
  assert.ok(r.trazas.some(t=>N.complejo.abs2(N.complejo.sub(t.h[0],t.hEst[0]))>.01));
  const p=N.simular({formato:'16-QAM',bits:'10110',sinRuido:true});
  assert.equal(p.bitsEvaluados,5);assert.equal(p.simbolosEvaluados,1);assert.equal(p.simbolosParciales,1);
  assert.equal(p.relleno,3);assert.equal(p.trazas[1].bitsUtiles,1);
  for(const beta of [0,.25,.35,1]) assert.ok(N.rrc(8,beta,10).every(Number.isFinite));
});
