// SISO acústico a ritmo de muestra; independiente del canal FIR convencional.
const MotorMuestras = typeof module !== 'undefined' && module.exports
  ? require('./motor.js') : Motor;
const NumericoMuestras = typeof module !== 'undefined' && module.exports
  ? require('./motor-numerico.js') : Numerico;
const CanalMuestras = typeof module !== 'undefined' && module.exports
  ? require('./canal-acustico.js') : CanalAcustico;
const ModelosMuestras = typeof module !== 'undefined' && module.exports
  ? require('./perturbaciones-acusticas.js') : PerturbacionesAcusticas;
const RxMuestras = typeof module !== 'undefined' && module.exports
  ? require('./receptor-acustico.js') : ReceptorAcustico;

const CombinacionMuestras=typeof module!=='undefined'&&module.exports?require('./combinacion-acustica.js'):CombinacionAcustica;

const EnlaceAcusticoMuestras = (() => {
  const MAX_SYMBOLS=256,MAX_DELAY_SAMPLES=4096;
  const LOTE_FILTRO=32,LOTE_CANAL=256;
  const FORMAT_BITS={QPSK:2,'8-QAM':3,'16-QAM':4};

  function reject(error){return {ok:false,error};}
  function interpolate(samples,index){
    const low=Math.floor(index),fraction=index-low,a=samples[low]||[0,0],b=samples[low+1]||[0,0];
    return [a[0]*(1-fraction)+b[0]*fraction,a[1]*(1-fraction)+b[1]*fraction];
  }
  function* convolveReal(samples,taps){
    const out=Array.from({length:samples.length+taps.length-1},()=>[0,0]);
    for(let i=0;i<samples.length;i++){
      const [re,im]=samples[i];
      for(let j=0;j<taps.length;j++){
        out[i+j][0]+=re*taps[j];
        out[i+j][1]+=im*taps[j];
      }
      if((i+1)%LOTE_FILTRO===0)yield;
    }
    return out;
  }
  function* aplicarCanal(samples,delays,transferencia,after){
    const output=Array.from({length:samples.length+after},()=>[0,0]);
    // Mismo depósito lineal que P2, con la ganancia compleja calculada por P2 una sola vez.
    for(let p=0;p<delays.length;p++){
      const integer=Math.floor(delays[p]),fraction=delays[p]-integer;
      const {re:gr,im:gi}=transferencia.routes[p].response;
      for(let n=0;n<samples.length;n++){
        const [re,im]=samples[n];
        const i=re*gr-im*gi,q=re*gi+im*gr;
        output[n+integer][0]+=i*(1-fraction);
        output[n+integer][1]+=q*(1-fraction);
        if(fraction){
          output[n+integer+1][0]+=i*fraction;
          output[n+integer+1][1]+=q*fraction;
        }
        if((n+1)%LOTE_CANAL===0)yield;
      }
    }
    return {samples:output,after};
  }
  function validate(options){
    if(!options||typeof options!=='object')return 'options';
    const {bits,format='QPSK',routes,Rs=1000,sps=8,beta=.35,span=10,frequencyHz,
      referenceDistance_m,spreadingExponent,absorption_db_km=0,mode='narrowband'}=options;
    if(options.combinar!==undefined&&typeof options.combinar!=='boolean')return 'combinar';
    if(mode!=='narrowband')return 'solo se admite banda estrecha';
    if(typeof bits!=='string'||!bits.length)return 'bits';
    if(!Object.keys(FORMAT_BITS).includes(format))return 'format';
    if(bits.length%FORMAT_BITS[format])return 'complete QAM symbols';
    if(bits.length/FORMAT_BITS[format]>MAX_SYMBOLS)return 'symbol budget';
    if(!/^[01]+$/.test(bits))return 'bits';
    if(!Number.isFinite(Rs)||Rs<=0)return 'Rs';
    if(!Number.isInteger(sps)||sps<2||sps>32)return 'sps';
    if(!Number.isFinite(Rs*sps)||Rs*sps<=0)return 'Fs';
    if(!Number.isFinite(beta)||beta<0||beta>1)return 'beta';
    if(!Number.isInteger(span)||span<2||span>12||span*sps%2)return 'span';
    if(!Number.isFinite(frequencyHz)||frequencyHz<=0)return 'frequencyHz';
    if(!Number.isFinite(absorption_db_km)||absorption_db_km<0)return 'absorption_db_km';
    if(!Number.isFinite(referenceDistance_m)||referenceDistance_m<=0)return 'referenceDistance_m';
    if(![1,1.5,2].includes(spreadingExponent))return 'spreadingExponent';
    if(!Array.isArray(routes)||routes.length===0||routes.length>9)return 'routes';
    if(options.spatialCorrelation!==undefined
      &&(!Number.isFinite(options.spatialCorrelation)||options.spatialCorrelation<0||options.spatialCorrelation>1))return 'spatialCorrelation';
    if(options.branches!==undefined){
      if(!Array.isArray(options.branches)||options.branches.length<1||options.branches.length>4)return 'branches';
      const ids=new Set();
      for(const branch of options.branches){
        if(!branch||typeof branch.id!=='string'||!branch.id.trim()||ids.has(branch.id)
          ||!Array.isArray(branch.routes)||branch.routes.length===0||branch.routes.length>9)return 'branches';
        ids.add(branch.id);
        if(branch.routes.some(route=>!Number.isFinite(route?.retrasoAbsoluto_s)||route.retrasoAbsoluto_s<0
          ||Math.ceil(route.retrasoAbsoluto_s*Rs*sps)>MAX_DELAY_SAMPLES))return 'branch routes/delay guard budget';
      }
      const sameRoute=(a,b)=>a.id===b.id&&a.tipo===b.tipo&&a.distancia_m===b.distancia_m
        &&a.retrasoAbsoluto_s===b.retrasoAbsoluto_s&&a.gamma?.re===b.gamma?.re&&a.gamma?.im===b.gamma?.im;
      if(options.branches[0].routes.length!==routes.length
        ||options.branches[0].routes.some((route,index)=>!sameRoute(route,routes[index])))return 'RX1 routes must match routes';
    }
    const maxDelay=Math.max(...routes.map(route=>route?.retrasoAbsoluto_s*(Rs*sps)));
    if(!Number.isFinite(maxDelay)||maxDelay<0||Math.ceil(maxDelay)>MAX_DELAY_SAMPLES)return 'delay guard budget';
    return null;
  }
  function mapSymbols(bits,format){
    const k=FORMAT_BITS[format],groups=bits.match(new RegExp(`.{${k}}`,'g'));
    const raw=Array.from({length:2**k},(_,i)=>MotorMuestras.mapear(i.toString(2).padStart(k,'0')));
    const mean=raw.reduce((sum,[i,q])=>sum+i*i+q*q,0)/raw.length;
    const table=raw.map((iq,index)=>({bits:index.toString(2).padStart(k,'0'),x:MotorMuestras.normalizar(iq,mean)}));
    return {groups,table,symbols:groups.map(group=>table[parseInt(group,2)].x)};
  }
  function* crearTarea(options={}){
    const error=validate(options);if(error)return reject(`Configuración P3-01 fuera de dominio: ${error}.`);
    const {bits,format='QPSK',routes,Rs=1000,sps=8,beta=.35,span=10,frequencyHz,
      referenceDistance_m,spreadingExponent,absorption_db_km=0,branches,spatialCorrelation=0,branchIndex=0,planCompartido}=options;
    const Fs=Rs*sps;
    const transferencia=CanalMuestras.calcularTransferencia(routes,{mode:'narrowband',frequencyHz,
      referenceDistance_m,spreadingExponent,absorption_db_km});
    if(!transferencia.ok)return reject(transferencia.error);
    const effectiveRoutes=routes.map(route=>({id:route.id,delaySamples:route.retrasoAbsoluto_s*Fs,
      delaySeconds:route.retrasoAbsoluto_s,relativeDelaySeconds:route.retrasoRelativo_s??null}));
    const delays=effectiveRoutes.map(route=>route.delaySamples);
    const after=Math.ceil(Math.max(...delays));
    const N=bits.length/FORMAT_BITS[format],modo=options.receptor;
    const plan=planCompartido??(modo===undefined||modo==='desactivado'?null:RxMuestras.planificar(modo,N,span,sps,delays));
    if(plan?.error)return reject(plan.error);
    if(branchIndex===0&&branches?.length>1&&plan){
      for(let index=1;index<branches.length;index++){
        const branchDelays=branches[index].routes.map(route=>route.retrasoAbsoluto_s*Fs);
        const branchPlan=RxMuestras.planificar(modo,N,span,sps,branchDelays);
        if(branchPlan.error)return reject(`Plan receptor incompatible en ${branches[index].id}: ${branchPlan.error}`);
        if(branchPlan.radio>plan.radio)return reject(`Plan receptor RX1 insuficiente para ${branches[index].id}; aumentaría guarda/pilotos y alteraría TX compartido.`);
      }
    }
    const longitud=((plan?.total??N)-1)*sps+1+span*sps+after;
    const p=ModelosMuestras.configurar(options.perturbaciones,{frequencyHz,Fs,Rs,beta,longitud});
    if(p.error)return reject(p.error);
    if(modo==='pilotos'&&p.fading!=='none')return reject('Los pilotos aislados requieren un canal estático.');
    const shaped=mapSymbols(bits,format),pulse=NumericoMuestras.rrc(sps,beta,span);
    const inicio=plan?.inicio??0,primero=Math.min(...delays);
    const upsampled=Array.from({length:((plan?.total??N)-1)*sps+1},()=>[0,0]);
    const pilotoRng=plan?.slots.length?ModelosMuestras.crearFlujos(p.seed).pilotos:null;
    const pilotos=(plan?.slots??[]).map(slot=>{
      const {x:tx,bits}=shaped.table[Math.floor(pilotoRng.uniforme()*shaped.table.length)];
      upsampled[slot*sps]=tx;
      return {slot,tx,bits};
    });
    shaped.symbols.forEach((symbol,index)=>{upsampled[(inicio+index)*sps]=symbol;});
    const txSamples=yield* convolveReal(upsampled,pulse);
    const channel=yield* aplicarCanal(txSamples,delays,transferencia,after);
    const tvir=[];
    const desde=Math.floor(primero)+(pulse.length-1)/2+inicio*sps;
    const capturar=plan&&p.fading!=='none'?(n,ganancia)=>{
      if(n>=desde&&n<desde+N*sps&&(n-desde)%sps===0)tvir.push({muestra:n,segundos:n/Fs,ganancia});
    }:undefined;
    const bins=yield* ModelosMuestras.aplicar(channel.samples,p,frequencyHz,Fs,capturar,
      branchIndex===0?undefined:{branchIndex,spatialCorrelation});
    const entradaRx=plan?(yield* RxMuestras.compensar(channel.samples,p.dopplerHz,Fs)):channel.samples;
    const rxSamples=yield* convolveReal(entradaRx,[...pulse].reverse());
    const centro=slot=>span*sps+primero+slot*sps;
    const observaciones=new Map();
    const observar=slot=>{
      if(!observaciones.has(slot))observaciones.set(slot,interpolate(rxSamples,centro(slot)));
      return observaciones.get(slot);
    };
    const sampleIndices=shaped.symbols.map((_,index)=>centro(inicio+index));
    const rxSymbols=sampleIndices.map((_,i)=>observar(inicio+i));
    let receptor;
    if(plan){
      yield 'Comparando receptores SISO…';
      receptor=yield* RxMuestras.comparar({modo,plan,pilotos,observar,pulse,delays,rutas:transferencia.routes,
        p,Fs,Rs,beta,sps,tx:shaped.symbols,bits,tabla:shaped.table,longitud:rxSamples.length,tvir});
    }
    const decisions=receptor?.metodos.directo.motivo?[]:rxSymbols.map(symbol=>MotorMuestras.decidir(symbol,shaped.table).indice);
    const bitsRx=decisions.map(index=>MotorMuestras.demapear(shaped.table,index)).join('');
    const guards={before:0,txAfter:pulse.length-1,channelAfter:channel.after,rxAfter:pulse.length-1,
      completeAfter:channel.after+2*(pulse.length-1)};
    const symbolSeconds=Array.from({length:shaped.symbols.length+1},(_,index)=>(inicio+index)/Rs);
    const physicalSampleSeconds=Array.from({length:rxSamples.length},(_,index)=>index/Fs);
    const varianzaPrimeraDecision=p.noise==='awgn'?ModelosMuestras.varianzaDecision(pulse,sampleIndices[0],p.power):null;
    const result={ok:true,format,bits,bitsRx,Rs,sps,Fs,beta,span,frequencyHz,referenceDistance_m,spreadingExponent,
      absorption_db_km,txSymbols:shaped.symbols,rxSymbols,decisions,pulse,txSamples,channelSamples:channel.samples,
      rxSamples,effectiveRoutes,sampleIndices,symbolDelaySamples:sps,
      groupDelayTx_samples:(pulse.length-1)/2,groupDelayRx_samples:(pulse.length-1)/2,
      groupDelayCombined_samples:pulse.length-1,guards,blockMode:'independent zero-padded packet',statePreserved:false,
      interpolation:'linear sample interpolation at first-arrival symbol centers',
      timeline:{physicalSampleSeconds,symbolSeconds,reference:'t=0 at first TX input sample; samples at 1/Fs, symbols at 1/Rs'},
      waveform:txSamples.map((sample,index)=>({sampleIndex:index,timeSeconds:index/Fs,re:sample[0],im:sample[1]})),
      iq:rxSymbols.map((sample,index)=>({symbolIndex:index,timeSeconds:index/Rs,re:sample[0],im:sample[1]})),
      energy:{tx:txSamples.reduce((sum,sample)=>sum+sample[0]**2+sample[1]**2,0),
        rxSymbols:rxSymbols.reduce((sum,sample)=>sum+sample[0]**2+sample[1]**2,0)},
        variance:null,noiseModel:p.noise,fadingModel:p.fading,dopplerModel:p.dopplerHz?'narrowband':'none',diversityModel:'none',ber:receptor?.metodos.directo.ber?.valor??null,
        ...(receptor?{receptor}:{}),
       assumptions:['Gray QAM Es=1','unit-energy truncated RRC pulse','complex baseband','independent zero-padded packets',
         p.activo?'synthetic perturbations, uncalibrated relative I/Q':'no stochastic channel'],
       ...(p.activo?{perturbaciones:{...p,bins,varianzaPrimeraDecision}}:{})};
    if(branchIndex===0&&branches?.length>1){
      const received=[{...result}];
      for(let index=1;index<branches.length;index++){
        yield `Procesando geometría y recepción ${branches[index].id}…`;
        const branch=branches[index];
        const branchPlan=plan?{...plan,primero:Math.min(...branch.routes.map(route=>route.retrasoAbsoluto_s*Fs))}:null;
        const tarea=crearTarea({...options,routes:branch.routes,branches:undefined,combinar:false,branchIndex:index,
          spatialCorrelation,planCompartido:branchPlan});
        const paso=yield* tarea;
        if(!paso.ok)return paso;
        received.push({...paso,receiverId:branch.id});
      }
      result.branches=received;
      result.spatialCorrelation=spatialCorrelation;
      result.diversityModel='none; branches retained separately';
      result.assumptions=[...result.assumptions,'shared fixed-energy TX waveform',`spatial fading correlation ρs=${spatialCorrelation} synthetic assumption`];
    }
    if(options.combinar)result.combinacion=yield* CombinacionMuestras.comparar(result);
    return result;
  }
  function simular(options){
    const tarea=crearTarea(options);
    let paso;
    do{paso=tarea.next();}while(!paso.done);
    return paso.value;
  }
  return {simular,crearTarea,validate,interpolate,MAX_SYMBOLS,MAX_DELAY_SAMPLES};
})();
if(typeof module!=='undefined')module.exports=EnlaceAcusticoMuestras;
