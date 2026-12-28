// Receptor educativo P3-03: las decisiones no reciben ninguna referencia del payload.
const MotorReceptor = typeof module !== 'undefined' && module.exports ? require('./motor.js') : Motor;

const ReceptorAcustico = (()=>{
  const CERO=[0,0], SEMIANCHO=3, MAX_RADIO_PILOTOS=24, MAX_ZF=64;
  const MIN_ENERGIA=1e-24, PIVOTE_RELATIVO=1e-10;
  const offsets=Array.from({length:2*SEMIANCHO+1},(_,i)=>i-SEMIANCHO);
  const add=([a,b],[c,d])=>[a+c,b+d], sub=([a,b],[c,d])=>[a-c,b-d];
  const mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c], conj=([a,b])=>[a,-b];
  const scale=([a,b],s)=>[a*s,b*s], power=([a,b])=>a*a+b*b;
  const div=(a,b)=>scale(mul(a,conj(b)),1/power(b));
  const fase=x=>[Math.cos(x),Math.sin(x)];
  const db=x=>Number.isFinite(x)&&x>0?10*Math.log10(x):null;
  const omitido=motivo=>({motivo});

  function planificar(modo,N,span,sps,delays){
    if(!['perfecta','pilotos'].includes(modo))return {error:'Modo de receptor P3-03 desconocido.'};
    const primero=Math.min(...delays),ultimo=Math.max(...delays),guarda=span+SEMIANCHO+2;
    const radio=Math.ceil((span*sps+ultimo-primero+2)/sps);
    if(modo==='pilotos'&&radio>MAX_RADIO_PILOTOS)return {error:'Radio de entrenamiento superior a 24 símbolos.'};
    const slots=modo==='pilotos'?[guarda,guarda+2*radio+1]:[];
    const inicio=slots.length?slots.at(-1)+2*radio+SEMIANCHO+1:guarda;
    return {primero,radio,slots,inicio,total:inicio+N+guarda,guarda};
  }

  function* compensar(muestras,dopplerHz,Fs){
    if(!dopplerHz)return muestras;
    const corregidas=[],paso=-2*Math.PI*(dopplerHz/Fs);
    for(let n=0;n<muestras.length;n++){
      corregidas.push(mul(muestras[n],fase(paso*n)));
      if((n+1)%256===0)yield;
    }
    return corregidas;
  }

  function respuestaCanal(delays,rutas,Fs,B){
    const taps=new Map();
    delays.forEach((d,i)=>{
      const n=Math.floor(d),f=d-n,{re,im}=rutas[i].response;
      taps.set(n,add(taps.get(n)||CERO,scale([re,im],1-f)));
      if(f)taps.set(n+1,add(taps.get(n+1)||CERO,scale([re,im],f)));
    });
    const cir=[...taps].sort(([a],[b])=>a-b).map(([muestra,h])=>({muestra,segundos:muestra/Fs,h,pdp:power(h)}));
    const frecuencia=Array.from({length:17},(_,i)=>{
      const offsetHz=(i-8)/8*B;
      const h=cir.reduce((s,t)=>add(s,mul(t.h,fase(-2*Math.PI*(offsetHz/Fs)*t.muestra))),CERO);
      return {offsetHz,h};
    });
    return {cir,frecuencia};
  }

  function autocorrelacion(q,lag){
    let sum=0;
    for(let i=0;i+lag<q.length;i++)sum+=q[i]*q[i+lag];
    return sum;
  }

  function* respuestaEfectiva(cir,pulse,sps,{primero,radio}){
    const entero=Math.floor(primero),f=primero-entero;
    const auto=pulse.map((_,i)=>autocorrelacion(pulse,i));
    const taps=[];
    for(let l=-radio;l<=radio;l++){
      taps.push(cir.reduce((s,t)=>{
        const d=entero+l*sps-t.muestra;
        const a=(1-f)*(auto[Math.abs(d)]??0)+f*(auto[Math.abs(d+1)]??0);
        return add(s,scale(t.h,a));
      },CERO));
      if((l+radio+1)%128===0)yield;
    }
    return taps;
  }

  function covarianza(pulseRx,delta,sps,varianza){
    const q=Array.from({length:pulseRx.length+1},(_,i)=>(1-delta)*(pulseRx[i-1]??0)+delta*(pulseRx[i]??0));
    const auto=q.map((_,i)=>autocorrelacion(q,i)*varianza);
    return lag=>auto[Math.abs(lag)*sps]??0;
  }

  function* resolver(A,b){
    const N=b.length;
    const M=A.map((row,i)=>[...row,b[i]]);
    const max=Math.sqrt(A.reduce((s,row)=>row.reduce((m,z)=>Math.max(m,power(z)),s),0));
    if(!Number.isFinite(max)||!max)return null;
    for(let i=0;i<N;i++){
      let p=i;
      for(let j=i+1;j<N;j++)if(power(M[j][i])>power(M[p][i]))p=j;
      if(Math.sqrt(power(M[p][i]))<=PIVOTE_RELATIVO*max)return null;
      [M[p],M[i]]=[M[i],M[p]];
      const pivote=M[i][i];
      for(let j=i+1;j<=N;j++)M[i][j]=div(M[i][j],pivote);
      for(let k=0;k<N;k++)if(k!==i){
        const factor=M[k][i];
        if(power(factor)===0)continue;
        for(let j=i+1;j<=N;j++)M[k][j]=sub(M[k][j],mul(factor,M[i][j]));
      }
      if(N>7)yield;
    }
    const x=M.map(row=>row[N]);
    return x.every(z=>z.every(Number.isFinite))?x:null;
  }

  function* forzarCeros(h,y){
    return yield* resolver(y.map((_,i)=>y.map((_,j)=>h(i-j))),y);
  }

  function pesos(h,radio,ruido,min=-radio-SEMIANCHO,max=radio+SEMIANCHO){
    const A=offsets.map(j=>offsets.map(k=>{
      let a=[ruido(j-k),0];
      for(let m=min;m<=max;m++)a=add(a,mul(h(j-m),conj(h(k-m))));
      return a;
    }));
    return resolver(A,offsets.map(j=>h(j))).next().value;
  }

  function medir(z,tabla,bits,tx){
    const etiquetas=z.map(v=>tabla[MotorReceptor.decidir(v,tabla).indice].bits);
    const bitsRx=etiquetas.join('');
    const eb=[...bits].filter((b,i)=>b!==bitsRx[i]).length,k=tabla[0].bits.length;
    const es=etiquetas.filter((b,i)=>b!==bits.slice(i*k,(i+1)*k)).length;
    const energia=tx.reduce((s,x)=>s+power(x),0);
    const error=z.reduce((s,x,i)=>s+power(sub(x,tx[i])),0);
    const cuenta=(errores,N)=>({errores,N,valor:errores/N});
    return {bitsRx,ber:cuenta(eb,bits.length),ser:cuenta(es,z.length),evm:Math.sqrt(error/energia)};
  }

  const combinar=(w,obs)=>w.reduce((s,v,i)=>add(s,mul(conj(v),obs(i))),CERO);
  function potencias(w,h,radio,cov,min=-radio-SEMIANCHO,max=radio+SEMIANCHO){
    const deseada=power(combinar(w,i=>h(offsets[i])));
    let isi=0,ruido=0;
    for(let m=min;m<=max;m++)if(m!==0)isi+=power(combinar(w,i=>h(offsets[i]-m)));
    w.forEach((v,i)=>w.forEach((u,j)=>{ruido+=mul(conj(v),u)[0]*cov(i-j); }));
    return {deseada,isi,ruido};
  }
  function referencia({deseada,isi,ruido},k){
    return {deseada,isi,ruido,snrDb:db(deseada/ruido),sinrDb:db(deseada/(ruido+isi)),
      ebN0Db:db(deseada/ruido/k)};
  }

  function estimarPilotos(pilotos,observar,radio){
    const entrenamiento=pilotos.map(({slot,tx,bits})=>({slot,tx,bits,
      observaciones:Array.from({length:2*radio+1},(_,i)=>observar(slot+i-radio))}));
    const taps=Array.from({length:2*radio+1},(_,i)=>scale(entrenamiento.reduce((s,piloto)=>
      add(s,div(piloto.observaciones[i],piloto.tx)),CERO),1/pilotos.length));
    return {entrenamiento,taps};
  }

  function* comparar({modo,plan,pilotos,observar,pulse,delays,rutas,p,Fs,Rs,beta,sps,tx,bits,tabla,longitud,tvir}){
    const {primero,radio,inicio,total}=plan, N=tx.length,k=tabla[0].bits.length;
    const respuesta=respuestaCanal(delays,rutas,Fs,Rs*((1+beta)/2));
    respuesta.tvir=tvir;
    const estatico=p.fading==='none', delta=primero-Math.floor(primero);
    const cov=p.noise==='awgn'?covarianza([...pulse].reverse(),delta,sps,p.power):null;
    const refs={esTx:1,ebTx:1/k,varianzaMuestra:p.noise==='wenz'||cov?p.power:null,varianzaDecision:cov?cov(0):null};
    const tasa={simbolosUtiles:N,pilotos:pilotos.length,ceros:total-N-pilotos.length,
      overheadFraccion:(total-N)/total,slots:total,muestrasServicio:longitud,segundos:longitud/Fs,bitsPorSegundo:bits.length/(longitud/Fs)};
    const metodos={directo:null,fir:null,zf:null,mmse:null};
    const salida={version:'p3-03.1',sincronia:{primero,dopplerHz:p.dopplerHz,referencia:'asistida por el simulador'},
      respuesta,csi:null,entrenamiento:[],metodos,tasa,referencias:refs};
    const estimacion=pilotos.length?estimarPilotos(pilotos,observar,radio):null;
    if(estimacion)salida.entrenamiento=estimacion.entrenamiento;
    const observadas=Array.from({length:N},(_,i)=>observar(inicio+i));
    const publicar=(z,snr=null)=>({...medir(z,tabla,bits,tx),simbolos:z,snr});
    const energia=taps=>taps.reduce((s,z)=>s+power(z),0);
    const verdadero=estatico?(yield* respuestaEfectiva(respuesta.cir,pulse,sps,plan)):null;
    if(energia(verdadero??respuesta.cir.map(t=>t.h))<=MIN_ENERGIA){
      Object.keys(metodos).forEach(m=>{metodos[m]=omitido('Señal útil no resoluble en el modelo.');});
      return salida;
    }
    metodos.directo=publicar(observadas);
    if(!estatico){
      for(const m of ['fir','zf','mmse'])metodos[m]=omitido('Canal variable: no corresponde un filtro estático.');
      return salida;
    }

    const taps=estimacion?.taps??verdadero;
    salida.csi={modo,radio,taps};
    const h=l=>taps[l+radio]??CERO, ht=l=>verdadero[l+radio]??CERO;
    const identidad=offsets.map(l=>l===0?[1,0]:CERO);
    if(cov)metodos.directo.snr=referencia(potencias(identidad,ht,radio,cov),k);
    const energiaCSI=energia(taps);
    if(energiaCSI<=MIN_ENERGIA){
      for(const m of ['fir','zf','mmse'])metodos[m]=omitido('CSI sin energía resoluble.');
      return salida;
    }

    // FIR estacionario de siete observaciones; la referencia de potencia no interviene en el diseño.
    const w=pesos(h,radio,l=>l===0?1e-3*energiaCSI:0);
    const aplicar=(w,i)=>combinar(w,j=>observar(inicio+i+offsets[j]));
    metodos.fir=w?{...publicar(observadas.map((_,i)=>aplicar(w,i)),cov?referencia(potencias(w,ht,radio,cov),k):null),pesos:w}
      :omitido('Sistema FIR numéricamente singular.');
    if(N>MAX_ZF)metodos.zf=omitido('ZF de bloque limitado a 64 símbolos útiles.');
    else {
      const z=yield* forzarCeros(h,observadas);
      metodos.zf=z?publicar(z):omitido('Matriz ZF singular o por debajo del umbral de pivote.');
    }
    if(modo!=='perfecta'||!cov)metodos.mmse=omitido('MMSE requiere CSI perfecta estática y covarianza AWGN positiva.');
    else {
      const filtros=new Map(),z=[],acum={deseada:0,isi:0,ruido:0};
      for(let i=0;i<N;i++){
        // Los ceros fuera del payload son conocidos; no se les asigna varianza de símbolo.
        const min=Math.max(-i,-radio-SEMIANCHO),max=Math.min(N-1-i,radio+SEMIANCHO),id=`${min}:${max}`;
        if(!filtros.has(id))filtros.set(id,pesos(h,radio,cov,min,max));
        const w=filtros.get(id);
        if(!w){metodos.mmse=omitido('Sistema de Wiener numéricamente singular.');return salida;}
        z.push(aplicar(w,i));
        const pot=potencias(w,h,radio,cov,min,max);
        for(const prop of Object.keys(acum))acum[prop]+=pot[prop]/N;
        if((i+1)%4===0)yield;
      }
      metodos.mmse=publicar(z,referencia(acum,k));
    }
    return salida;
  }

  return {resolver,planificar,compensar,covarianza,pesos,forzarCeros,medir,comparar};
})();
if(typeof module!=='undefined')module.exports=ReceptorAcustico;
