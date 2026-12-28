const test = require('node:test');
const assert = require('node:assert/strict');
const Enlace = require('./enlace-acustico-muestras.js');

const unitRoute = {id:'direct',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}};
const base = {format:'QPSK',routes:[unitRoute],Rs:1000,sps:8,beta:0.35,span:10,frequencyHz:20000,
  referenceDistance_m:1,spreadingExponent:2,absorption_db_km:0};
const close=(actual,expected,tol=1e-10)=>assert.ok(Math.abs(actual-expected)<=tol,`${actual} ≠ ${expected}`);

test('P3-01 maps one-symbol Gray QAM through unit-energy RRC and ideal sample-rate channel into correct Rx decisions',()=>{
  for(const [format,k] of [['QPSK',2],['8-QAM',3],['16-QAM',4]]){
    for(let index=0;index<2**k;index++){
      const bits=index.toString(2).padStart(k,'0'),result=Enlace.simular({...base,bits,format});
      assert.equal(result.ok,true);
      assert.equal(result.bitsRx,bits);
      const energy=result.txSymbols[0][0]**2+result.txSymbols[0][1]**2;
      assert.ok(energy>0);
      close(result.rxSymbols[0][0],result.txSymbols[0][0]);
      close(result.rxSymbols[0][1],result.txSymbols[0][1]);
    }
  }
});

test('P3-01 reuses the RRC contract with energy normalization and explicit combined group delay',()=>{
  const result=Enlace.simular({bits:'00',...base});
  assert.equal(result.ok,true);
  assert.equal(result.pulse.length,81);
  assert.equal(result.groupDelayTx_samples,40);
  assert.equal(result.groupDelayRx_samples,40);
  assert.equal(result.groupDelayCombined_samples,80);
  close(result.pulse.reduce((sum,tap)=>sum+tap*tap,0),1);
  result.pulse.forEach((tap,index)=>close(tap,result.pulse.at(-1-index)));
  close(result.txSamples.reduce((sum,sample)=>sum+sample[0]**2+sample[1]**2,0),1);
});

test('P3-01 carries fractional physical route delay at Fs without symbol rounding',()=>{
  const fractionalRoute={...unitRoute,retrasoAbsoluto_s:3.25/(base.Rs*base.sps)};
  const result=Enlace.simular({bits:'00',...base,routes:[fractionalRoute]});
  assert.equal(result.ok,true);
  close(result.effectiveRoutes[0].delaySamples,3.25);
  assert.equal(result.symbolDelaySamples,base.sps);
  assert.equal(result.guards.channelAfter,4);
});

test('P3-01 independent packet blocks are deterministic, zero guarded and preserve complete RX tails',()=>{
  const options={bits:'00011011',...base};
  const first=Enlace.simular(options),second=Enlace.simular(options);
  assert.equal(first.ok,true);assert.equal(second.ok,true);
  assert.deepEqual(first.rxSamples,second.rxSamples);
  assert.equal(first.blockMode,'independent zero-padded packet');
  assert.equal(first.statePreserved,false);
  assert.equal(first.guards.before,0);
  assert.equal(first.guards.rxAfter,first.pulse.length-1);
  assert.equal(first.rxSamples.length,first.channelSamples.length+first.pulse.length-1);
});

test('P3-01 reports physical and symbol timelines, pulse, wave, IQ, effective paths and deterministic energy',()=>{
  const result=Enlace.simular({bits:'00',...base});
  assert.equal(result.ok,true);
  assert.equal(result.Fs,base.Rs*base.sps);
  assert.equal(result.timeline.physicalSampleSeconds[1],1/result.Fs);
  assert.equal(result.timeline.symbolSeconds[1],1/base.Rs);
  assert.ok(result.waveform.length>0);
  assert.ok(result.iq.length>0);
  assert.equal(result.effectiveRoutes[0].id,'direct');
  close(result.energy.tx,1);
  close(result.energy.rxSymbols,1);
  assert.equal(result.noiseModel,'none');
});

test('P3-01 rejects out-of-budget, noninteger-rate and RRC-invalid configuration before allocation',()=>{
  for(const options of [
    {bits:'00',...base,sps:8.5},
    {bits:'00',...base,sps:8,span:13},
    {bits:'00',...base,beta:1.1},
    {bits:'00'.repeat(257),...base},
    {bits:'00',...base,routes:[{...unitRoute,retrasoAbsoluto_s:10}]},
    {bits:'00',...base,frequencyHz:0}
  ]) assert.equal(Enlace.simular(options).ok,false);
});

test('P3-01 verifica I y Q de cada muestra de canal, incluidas las colas',()=>{
  for(const [delay,gamma,gain] of [[3.25,{re:0,im:1},[Math.SQRT1_2,Math.SQRT1_2]],[4,unitRoute.gamma,[1,0]]]){
    const result=Enlace.simular({...base,bits:'01',routes:[{...unitRoute,gamma,retrasoAbsoluto_s:delay/8000}]});
    assert.equal(result.ok,true);
    assert.equal(result.channelSamples.length,result.txSamples.length+4);
    const whole=Math.floor(delay),fraction=delay-whole;
    result.channelSamples.forEach(([re,im],n)=>{
      const a=result.txSamples[n-whole]||[0,0],b=result.txSamples[n-whole-1]||[0,0];
      const i=(1-fraction)*a[0]+fraction*b[0],q=(1-fraction)*a[1]+fraction*b[1];
      close(re,gain[0]*i-gain[1]*q);
      close(im,gain[1]*i+gain[0]*q);
    });
  }
});

test('P3-01 coincide con una referencia continua de dos paquetes separados por guardas',()=>{
  const options={...base,span:2,routes:[unitRoute,{...unitRoute,id:'eco',gamma:{re:0,im:1},retrasoAbsoluto_s:3.25/8000}]};
  const a=Enlace.simular({...options,bits:'0001'}),b=Enlace.simular({...options,bits:'101100'});
  assert.equal(a.ok,true);assert.equal(b.ok,true);
  const convolve=(x,h)=>Array.from({length:x.length+h.length-1},(_,n)=>h.reduce(([r,i],[hr,hi],k)=>{
    const [xr,xi]=x[n-k]||[0,0];
    return [r+xr*hr-xi*hi,i+xr*hi+xi*hr];
  },[0,0]));
  const start=Math.ceil(a.rxSamples.length/8)*8;
  assert.equal(a.rxSamples.length,45);
  assert.equal(start,48);
  const s=Math.SQRT1_2;
  const symbols=[[s,s],[-s,s],[0,0],[0,0],[0,0],[0,0],[s,-s],[-s,-s],[s,s]];
  const train=Array.from({length:65},(_,n)=>n%8?[0,0]:symbols[n/8]);
  const pulse=a.pulse.map(value=>[value,0]);
  const reference=convolve(convolve(convolve(train,pulse),[[1,0],[0,0],[0,0],[.75*s,.75*s],[.25*s,.25*s]]),pulse.slice().reverse());
  const expected=[...a.rxSamples,...Array.from({length:start-a.rxSamples.length},()=>[0,0]),...b.rxSamples];
  assert.equal(reference.length,expected.length);
  reference.forEach(([re,im],n)=>{close(re,expected[n][0]);close(im,expected[n][1]);});
});

test('P3-01 progresa por lotes con el mismo resultado que la ejecución directa',()=>{
  for(const options of [{...base,bits:'01'},{...base,bits:'0100'.repeat(256),format:'16-QAM',sps:32,span:12}]){
    const tarea=Enlace.crearTarea(options);
    let step,turns=0;
    do{step=tarea.next();turns++;}while(!step.done);
    assert.ok(turns>(options.bits.length>2?250:2));
    assert.equal(step.value.ok,true);
    assert.deepEqual(step.value,Enlace.simular(options));
  }
});

test('P5-01 mantiene igualdad profunda de P3 al declarar una sola rama RX1',()=>{
  const options={bits:'00011011',...base};
  assert.deepEqual(Enlace.simular({...options,branches:[{id:'RX1',routes:[unitRoute]}],spatialCorrelation:0.4}),Enlace.simular(options));
});

test('P5-01 devuelve ramas con transferencia/retardo propios sin cambiar TX ni RX1',()=>{
  const rx2={...unitRoute,id:'directa',distancia_m:Math.sqrt(101),retrasoAbsoluto_s:Math.sqrt(101)/1500};
  const options={bits:'00011011',...base,branches:[{id:'RX1',routes:[unitRoute]},{id:'RX2',routes:[rx2]}],spatialCorrelation:0};
  const result=Enlace.simular(options),legacy=Enlace.simular({bits:options.bits,...base});
  assert.equal(result.ok,true);
  assert.equal(result.branches.length,2);
  assert.deepEqual(result.branches[0],legacy);
  assert.deepEqual(result.txSamples,legacy.txSamples);
  assert.equal(result.branches[1].effectiveRoutes[0].delaySeconds,rx2.retrasoAbsoluto_s);
  assert.equal(result.energy.tx,legacy.energy.tx);
  assert.deepEqual(result.assumptions.filter(x=>/TX|ρs/.test(x)),['shared fixed-energy TX waveform','spatial fading correlation ρs=0 synthetic assumption']);
});

test('P5-01 valida correlación espacial y geometría antes de asignar ramas',()=>{
  for(const change of [
    {branches:[]},{branches:Array.from({length:5},(_,i)=>({id:`RX${i+1}`,routes:[unitRoute]}))},
    {spatialCorrelation:-0.01},{spatialCorrelation:1.01},
    {branches:[{id:'RX1',routes:[{...unitRoute,retrasoAbsoluto_s:Infinity}]}]}
  ]) assert.equal(Enlace.simular({bits:'00',...base,...change}).ok,false);
});

test('P5-01 separa correlación espacial de ruido RX y conserva streams de RX1',()=>{
  const common={bits:'00011011',...base,perturbaciones:{fading:'rayleigh',rho:0.25,noise:'none',power:0,seed:81},
    branches:[{id:'RX1',routes:[unitRoute]},{id:'RX2',routes:[unitRoute]}]};
  const same=Enlace.simular({...common,spatialCorrelation:1});
  const independent=Enlace.simular({...common,spatialCorrelation:0});
  assert.deepEqual(same.branches[1].rxSamples,same.branches[0].rxSamples);
  assert.notDeepEqual(independent.branches[1].rxSamples,independent.branches[0].rxSamples);
  const noisy=Enlace.simular({...common,spatialCorrelation:1,perturbaciones:{...common.perturbaciones,noise:'awgn',power:0.01}});
  assert.notDeepEqual(noisy.branches[1].rxSamples,noisy.branches[0].rxSamples);
  assert.deepEqual(noisy.branches[0].txSamples,Enlace.simular({...common,branches:undefined,spatialCorrelation:undefined,
    perturbaciones:{...common.perturbaciones,noise:'awgn',power:0.01}}).txSamples);
});

test('P5-01 verifica la covarianza equicorrelacionada en todos los pares y en rho intermedios',()=>{
  const Perturbaciones=require('./perturbaciones-acusticas.js');
  const longitud=4096,config=Perturbaciones.configurar({fading:'rayleigh',rho:0,noise:'none',seed:314},
    {frequencyHz:20000,Fs:8000,Rs:1000,beta:0, longitud});
  const correlations=spatialCorrelation=>{
    const run=branchIndex=>{
      const samples=Array.from({length:longitud},()=>[1,0]);
      const task=Perturbaciones.aplicar(samples,config,20000,8000,undefined,
        branchIndex?{branchIndex,spatialCorrelation}:undefined);
      let step;do{step=task.next();}while(!step.done);return samples;
    };
    return [run(0),run(1),run(2)];
  };
  const covariance=(a,b)=>{
    const mean=x=>x.reduce((s,[i,q])=>[s[0]+i/longitud,s[1]+q/longitud],[0,0]);
    const ma=mean(a),mb=mean(b);let re=0,energyA=0,energyB=0;
    for(let n=0;n<longitud;n++){
      const ai=a[n][0]-ma[0],aq=a[n][1]-ma[1],bi=b[n][0]-mb[0],bq=b[n][1]-mb[1];
      re+=(ai*bi+aq*bq)/longitud;energyA+=(ai*ai+aq*aq)/longitud;energyB+=(bi*bi+bq*bq)/longitud;
    }
    return re/Math.sqrt(energyA*energyB);
  };
  for(const rho of [.25,.5]){
    const [rx1,rx2,rx3]=correlations(rho);
    for(const estimate of [covariance(rx1,rx2),covariance(rx1,rx3),covariance(rx2,rx3)])close(estimate,rho,.05);
  }
});

test('P5-01 rechaza rutas RX1 divergentes y no altera plan, pilotos ni forma TX compartidos',()=>{
  const direct={...unitRoute,id:'direct',retrasoAbsoluto_s:0};
  const oneSample={...unitRoute,id:'eco-1',retrasoAbsoluto_s:1/8000,gamma:{re:0.5,im:0}};
  const fourSamples={...unitRoute,id:'eco-4',retrasoAbsoluto_s:4/8000,gamma:{re:0.5,im:0}};
  const compatible={...base,bits:'00011011',span:2,receptor:'pilotos',
    routes:[direct,oneSample],branches:[{id:'RX1',routes:[direct,oneSample]},{id:'RX2',routes:[direct,fourSamples]}]};
  const result=Enlace.simular(compatible);
  assert.equal(result.ok,true);
  assert.deepEqual(result.branches[1].txSamples,result.branches[0].txSamples);
  assert.deepEqual(result.branches[1].receptor.entrenamiento.map(({slot,bits})=>({slot,bits})),
    result.branches[0].receptor.entrenamiento.map(({slot,bits})=>({slot,bits})));
  const incompatible={...compatible,routes:[direct],branches:[{id:'RX1',routes:[direct]},
    {id:'RX2',routes:[direct,{...fourSamples,retrasoAbsoluto_s:40/8000}]}]};
  const rejected=Enlace.simular(incompatible);
  assert.equal(rejected.ok,false);
  assert.match(rejected.error,/plan.*RX2|RX2.*plan/i);
  const mismatch={...compatible,branches:[{id:'RX1',routes:[direct]}, {id:'RX2',routes:[direct,fourSamples]}]};
  assert.equal(Enlace.simular(mismatch).ok,false);
});
