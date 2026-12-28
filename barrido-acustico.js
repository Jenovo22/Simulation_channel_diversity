// Réplicas apareadas L/L-1 sobre snapshots estáticos; no extrapola calibración ni BER.
const EnlaceBarrido=typeof module!=='undefined'&&module.exports?require('./enlace-acustico-muestras.js'):EnlaceAcusticoMuestras;
const NumBarrido=typeof module!=='undefined'&&module.exports?require('./motor-numerico.js'):Numerico;
const BarridoAcustico=(()=>{
  'use strict';
  const MAX_OPS=2e8;
  function validar({base,powers,replicas}={}){
    if(!base||EnlaceBarrido.validate(base)||!['perfecta','pilotos'].includes(base.receptor))return 'Base P3 válida y receptor estático requeridos.';
    if((base.perturbaciones?.fading??'none')!=='none')return 'El barrido de combinación requiere canal estático, sin fading variable.';
    if(!Array.isArray(base.branches)||base.branches.length<2||base.branches.length>4)return 'Se requieren 2–4 receptores aplicados.';
    const N=base.bits.length/({QPSK:2,'8-QAM':3,'16-QAM':4}[base.format??'QPSK']);
    if(N>16)return 'La comparación está limitada a 16 símbolos útiles.';
    if(!Array.isArray(powers)||!powers.length||powers.length>4||new Set(powers).size!==powers.length
      ||!powers.every(p=>Number.isFinite(p)&&p>=0&&p<=1e6))return 'Introduzca 1–4 potencias distintas en [0, 1000000].';
    if(!Number.isInteger(replicas)||replicas<1||replicas>4)return 'Réplicas: entero de 1 a 4.';
    const sps=base.sps??8,span=base.span??10,L=base.branches.length,jobs=powers.length*replicas*2;
    const samples=(N+200)*sps+4096+2*span*sps;
    const operaciones=jobs*(4*samples*span*sps*L+8*N**4*L);
    if(operaciones>MAX_OPS)return 'Estimación superior a 200 millones de operaciones; reduzca puntos, réplicas, sps o ramas.';
    return {jobs,maxSamplesEstimate:samples,operaciones,limite:MAX_OPS,nota:'Cota de diseño, no consumo ni tiempo FPGA.'};
  }
  function resumir(registros){
    const groups=new Map();
    for(const record of registros)for(const [metodo,result] of Object.entries(record.metodos)){
      const key=JSON.stringify([record.power,record.L,metodo]);
      if(!groups.has(key))groups.set(key,{power:record.power,L:record.L,metodo,errores:0,N:0,replicas:[],noAplicables:[]});
      const group=groups.get(key);
      if(!result.ber){group.noAplicables.push(result.motivo);continue;}
      group.errores+=result.ber.errores;group.N+=result.ber.N;group.replicas.push(result.ber.valor);
    }
    return [...groups.values()].map(g=>{
      const R=g.replicas.length,media=R?g.replicas.reduce((s,b)=>s+b,0)/R:null;
      const se=R>1?Math.sqrt(g.replicas.reduce((s,b)=>s+(b-media)**2,0)/(R*(R-1))):null;
      return {...g,ber:g.N?g.errores/g.N:null,mediaReplica:media,errorEstandarReplica:se,
        incertidumbre:'Error estándar descriptivo entre réplicas; no intervalo binomial por bit.'};
    });
  }
  function* crearTarea(options){
    const cost=validar(options);if(typeof cost==='string')return {ok:false,error:cost};
    const snapshot=JSON.parse(JSON.stringify(options)),{base,powers,replicas}=snapshot,registros=[];
    const seed=base.perturbaciones?.seed??42,Lmax=base.branches.length;
    for(const power of powers)for(let replica=0;replica<replicas;replica++)for(const L of [Lmax,Lmax-1]){
      const replicaSeed=NumBarrido.derivar(seed,`p5-03/replica/${replica}`);
      yield `P5-03 · potencia ${power}, réplica ${replica+1}/${replicas}, L=${L}`;
      const result=yield* EnlaceBarrido.crearTarea({...base,branches:base.branches.slice(0,L),combinar:true,
        perturbaciones:{...base.perturbaciones,noise:power>0?'awgn':'none',power,seed:replicaSeed}});
      if(!result.ok)return {ok:false,error:result.error};
      registros.push({power,replica,L,seed:replicaSeed,txEnergy:result.energy.tx,rx1:result.rxSymbols,
        metodos:result.combinacion.metodos,guardas:result.guards,muestras:result.rxSamples.length,
        presupuesto:result.receptor?.tasa??null});
    }
    return {ok:true,version:'p5-03.1',snapshot,coste:cost,registros,resumen:resumir(registros),
      evidencia:'Simulación sintética estática, no calibrada. TX fijo, ruido independiente entre RX; puntos apareados, sin extrapolación de BER.'};
  }
  function csv(result){
    const cell=v=>`"${String(v??'').replaceAll('"','""')}"`;
    return 'power,L,metodo,errores,N,ber,errorEstandarReplica,noAplicables\n'+result.resumen.map(r=>
      [r.power,r.L,r.metodo,r.errores,r.N,r.ber,r.errorEstandarReplica,r.noAplicables.join('; ')].map(cell).join(',')).join('\n')+'\n';
  }
  function svg(result){
    const rows=result.resumen.filter(r=>r.N),width=640,height=Math.max(90,rows.length*23+50);
    const text=rows.map((r,i)=>`<text x="12" y="${42+i*23}">P=${r.power} L=${r.L} ${r.metodo.toUpperCase()}: ${r.errores}/${r.N}${r.ber?' (BER='+r.ber.toPrecision(4)+')':' (cero observado)'}</text>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Contadores observados, sin piso para ceros"><title>Resultados sintéticos L frente a L−1, sin extrapolación</title><text x="12" y="18">Errores/N; potencias de ruido I/Q relativas²</text>${text}</svg>`;
  }
  return {crearTarea,validar,csv,svg,MAX_OPS};
})();
if(typeof module!=='undefined')module.exports=BarridoAcustico;
