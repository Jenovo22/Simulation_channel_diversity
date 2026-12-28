const test=require('node:test');
const assert=require('node:assert/strict');
const Enlace=require('./enlace-acustico-muestras.js');
const Motor=require('./motor.js');
const Numerico=require('./motor-numerico.js');

const unit={id:'directa',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}};
const base={bits:'00',routes:[unit],Rs:200,sps:8,beta:.35,span:10,frequencyHz:20000,
  referenceDistance_m:1,spreadingExponent:2,receptor:'perfecta'};
const sim=options=>{
  const r=Enlace.simular({...base,...options});
  assert.equal(r.ok,true,r.error);
  assert.ok(r.receptor,'P3-03 receiver result');
  return r;
};
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<=tol,`${a} ≠ ${b}`);

test('identity reports observed zero counts and explicit estimator-independent payload budget',()=>{
  for(const receptor of ['perfecta','pilotos']){
    const r=sim({receptor}),{metodos,entrenamiento,tasa}=r.receptor;
    assert.equal(metodos.directo.bitsRx,'00');
    assert.deepEqual(metodos.directo.ber,{errores:0,N:2,valor:0});
    assert.deepEqual(metodos.directo.ser,{errores:0,N:1,valor:0});
    close(metodos.directo.evm,0);
    assert.equal(entrenamiento.length,receptor==='pilotos'?2:0);
    assert.equal(tasa.pilotos,entrenamiento.length);
    close(tasa.bitsPorSegundo,2*r.Fs/r.rxSamples.length);
    for(const piloto of entrenamiento){
      const centro=r.receptor.csi.radio;
      assert.ok(r.txSamples[piloto.slot*r.sps+r.groupDelayTx_samples].some(x=>x!==0));
      piloto.observaciones[centro].forEach((x,i)=>close(x,piloto.tx[i]));
    }
    if(entrenamiento.length){
      const otro=sim({receptor,bits:'11'.repeat(15)}).receptor;
      assert.deepEqual(otro.entrenamiento,entrenamiento);
      assert.deepEqual(otro.csi,r.receptor.csi);
      assert.deepEqual(r.receptor.csi,sim({receptor}).receptor.csi);
    }
  }
});

test('known Doppler of either sign is removed once before matched filtering',()=>{
  const opts={bits:'0001101100111001',routes:[{...unit,retrasoAbsoluto_s:3.25/1600}]};
  const limpio=sim(opts);
  for(const sign of [-1,1]){
    const r=sim({...opts,perturbaciones:{velocity:sign,soundSpeed:1500}});
    close(r.receptor.sincronia.dopplerHz,sign*40/3);
    assert.deepEqual(r.sampleIndices,limpio.sampleIndices);
    assert.notDeepEqual(r.channelSamples,limpio.channelSamples);
    r.rxSymbols.forEach((z,k)=>z.forEach((x,i)=>close(x,limpio.rxSymbols[k][i])));
  }
});

test('strong echo keeps physical CIR/PDP/H and shows ISI reduction without renormalizing it',()=>{
  const echo={...unit,id:'eco',retrasoAbsoluto_s:1/200,gamma:{re:.75,im:0}};
  const {respuesta,metodos}=sim({bits:'00011011001110010001101100111001',routes:[unit,echo]}).receptor;
  assert.deepEqual(respuesta.cir.map(x=>x.muestra),[0,8]);
  close(respuesta.cir[1].pdp,.75**2);
  const dc=respuesta.frecuencia.find(x=>x.offsetHz===0);
  close(dc.h[0],1.75);close(dc.h[1],0);
  assert.ok(metodos.fir.evm<metodos.directo.evm);
  assert.ok(metodos.zf.evm<1e-9);
  assert.equal(metodos.zf.ber.errores,0);
});

test('covariance and Wiener scalar reference; absolute absence and singular ZF do not claim recovery',()=>{
  const Rx=require('./receptor-acustico.js');
  const auto=Rx.covarianza([1,2,1],.5,2,1);
  close(auto(0),5);close(auto(1),1.5);
  const h=lag=>lag===0?[1,0]:[0,0];
  const w=Rx.pesos(h,0,lag=>lag===0?1:0);
  close(w[3][0],.5);
  const zf=Rx.forzarCeros(lag=>lag===1?[1,0]:[0,0],[[0,0],[1,0]]);
  let paso;do{paso=zf.next();}while(!paso.done);
  assert.equal(paso.value,null);
  const ausente=sim({routes:[unit,{...unit,id:'opuesta',gamma:{re:-1,im:0}}]}).receptor;
  assert.match(ausente.metodos.directo.motivo,/señal/i);
  assert.equal(ausente.metodos.directo.ber,undefined);
});

test('MMSE eligibility differentiates AWGN, Wenz and estimated CSI; fading emits repeatable TVIR only',()=>{
  const opciones={Rs:1000,perturbaciones:{noise:'awgn',power:.05,seed:95}};
  const r=sim(opciones).receptor;
  close(r.referencias.varianzaDecision,.05);
  assert.ok(Number.isFinite(r.metodos.mmse.evm));
  assert.ok(Number.isFinite(r.metodos.mmse.snr.sinrDb));
  assert.match(sim({...opciones,receptor:'pilotos'}).receptor.metodos.mmse.motivo,/perfecta/i);
  const wenz=sim({...opciones,perturbaciones:{...opciones.perturbaciones,noise:'wenz'}}).receptor;
  assert.match(wenz.metodos.mmse.motivo,/AWGN/);
  assert.equal(wenz.referencias.varianzaDecision,null);
  assert.ok(Number.isFinite(wenz.metodos.fir.evm));
  const variable={...opciones,perturbaciones:{...opciones.perturbaciones,fading:'rayleigh'}};
  const t=sim(variable).receptor;
  assert.equal(t.respuesta.tvir.length,1);
  assert.notDeepEqual(t.respuesta.tvir[0].ganancia,[1,0]);
  assert.deepEqual(t.respuesta.tvir,sim(variable).receptor.respuesta.tvir);
  assert.match(t.metodos.zf.motivo,/variable/i);
  assert.equal(Enlace.simular({...base,...variable,receptor:'pilotos'}).ok,false);
});

test('Gray QPSK detector BER matches Q(1) within preregistered Hoeffding tolerance',()=>{
  const {medir}=require('./receptor-acustico.js');
  const rng=Numerico.aleatorio(291),a=1/Math.SQRT2;
  const tabla=['00','01','11','10'].map(bits=>({bits,x:Motor.normalizar(Motor.mapear(bits),2)}));
  const tx=Array.from({length:8192},()=>[a,a]);
  const z=tx.map(()=>[a+rng.normal()*a,a+rng.normal()*a]);
  const r=medir(z,tabla,'00'.repeat(tx.length),tx);
  assert.equal(r.ber.N,16384);
  close(r.ber.valor,.1586552539,.016);
});

test('observed training matches exact effective CSI for a complex fractional echo',()=>{
  const opts={bits:'0011100110110001',routes:[{...unit,retrasoAbsoluto_s:3.25/1600},
    {...unit,id:'eco',retrasoAbsoluto_s:14.6/1600,gamma:{re:.27,im:-.61}}]};
  const a=sim(opts).receptor.csi,b=sim({...opts,receptor:'pilotos'}).receptor.csi;
  assert.equal(a.radio,b.radio);
  a.taps.forEach((z,i)=>z.forEach((x,j)=>close(x,b.taps[i][j])));
});

test('an absent signal still records transmitted training; oversized methods are bounded',()=>{
  const r=sim({receptor:'pilotos',routes:[unit,{...unit,id:'opuesta',gamma:{re:-1,im:0}}]});
  assert.equal(r.receptor.entrenamiento.length,2);
  r.receptor.entrenamiento.forEach(p=>p.observaciones.flat().forEach(x=>close(x,0)));
  const cero=sim({receptor:'pilotos',routes:[{...unit,gamma:{re:0,im:0}}]});
  assert.ok(cero.receptor.entrenamiento.every(p=>p.observaciones.flat().every(x=>x===0)));
  assert.equal(r.bitsRx,'');
  assert.ok(Object.values(r.receptor.metodos).every(m=>m.motivo&&!m.ber));
  const grande=sim({bits:'00'.repeat(65)}).receptor.metodos;
  assert.equal(grande.directo.ber.N,130);
  assert.match(grande.zf.motivo,/64/);
  const fuera=Enlace.simular({...base,receptor:'pilotos',routes:[unit,{...unit,retrasoAbsoluto_s:20/200}]});
  assert.equal(fuera.ok,false);
  assert.match(fuera.error,/24/);
});
