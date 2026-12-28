const test = require('node:test');
const assert = require('node:assert/strict');
const Enlace = require('./enlace-acustico-muestras');
// Carga diferida para que RED identifique cada contrato por separado.
const modelos = () => require('./perturbaciones-acusticas');

const ruta = (re = 1, delay = 0) => ({id:delay?'eco':'directa', distancia_m:1, retrasoAbsoluto_s:delay/8000,
  retrasoRelativo_s:0, gamma:{re,im:0}});
const config = {bits:'01', routes:[ruta()], frequencyHz:20000, referenceDistance_m:1, spreadingExponent:2};
const simular = (p, extra) => Enlace.simular({...config, ...extra, perturbaciones:p});
const potencia = ([i,q]) => i*i+q*q;
const cerca = (a,b,t = 1e-10) => assert.ok(Math.abs(a-b)<=t, `${a} frente a ${b} ± ${t}`);
const cercaIQ = (a,b) => {cerca(a[0],b[0]);cerca(a[1],b[1]);};
function drenar(tarea){let paso; do {paso=tarea.next();} while (!paso.done); return paso.value;}

test('Identidad explícita conserva toda la salida P3-01, incluso con eco fraccionario', () => {
  const extra={routes:[ruta(),ruta(.6,3.25)]};
  const base=simular(undefined,extra);
  assert.equal(base.ok,true);
  assert.deepEqual(simular({fading:'none',noise:'awgn',power:0,velocity:0,seed:43},extra),base);
});

test('Rayleigh estacionario y Rician: media, potencia, covarianza e inicio sin transitorio', () => {
  const {crearFading, crearFlujos}=modelos();
  const semilla=42, rho=.7, cantidad=100000;
  for (const k of [0,4]) {
    const modelo=crearFading({fading:k?'rician':'rayleigh',rho,k},crearFlujos(semilla).canal);
    let energia=0, iMedio=0, qMedio=0, anterior=[0,0], cov=0;
    for (let n=0;n<cantidad;n++) {
      const x=modelo();
      if(n===0 && !k){
        const rng=crearFlujos(semilla).canal;
        assert.deepEqual(x,[rng.normal()/Math.SQRT2,rng.normal()/Math.SQRT2]);
      }
      energia+=potencia(x);iMedio+=x[0];qMedio+=x[1];
      cov+=x[0]*anterior[0]+x[1]*anterior[1];anterior=x;
    }
    cerca(energia/cantidad,1,.025);
    cerca(iMedio/cantidad,Math.sqrt(k/(1+k)),.025);
    cerca(qMedio/cantidad,0,.025);
    if(!k)cerca(cov/(cantidad-1),rho,.025);
  }
});

test('K=0 coincide con Rayleigh; los flujos se separan y el ruido no se multiplica por el fading', () => {
  const {crearFlujos}=modelos();
  const a=crearFlujos(42), b=crearFlujos(42);
  for(let n=0;n<100;n++){a.bits.normal();a.pilotos.normal();a.canal.normal();}
  assert.equal(a.ruido.normal(),b.ruido.normal());
  assert.equal(new Set(Object.values(crearFlujos(42)).map(f=>f.normal())).size,4);
  const p={fading:'rayleigh',rho:.7,seed:42};
  const base=simular(p);
  assert.equal(base.ok,true);
  const rician=simular({...p,fading:'rician',k:0});
  assert.deepEqual(rician.channelSamples,base.channelSamples);
  assert.deepEqual(rician.rxSamples,base.rxSamples);
  assert.notDeepEqual(simular({...p,seed:43}).channelSamples,base.channelSamples);
  const r=simular({...p,noise:'awgn',power:.4});
  const n=simular({seed:42,noise:'awgn',power:.4},{routes:[ruta(0)]});
  assert.deepEqual(r.txSamples,base.txSamples);
  r.channelSamples.forEach((x,i)=>cercaIQ(x,base.channelSamples[i].map((v,j)=>v+n.channelSamples[i][j])));
});

test('Doppler estrecho conserva signo y retardos; rechaza cuatro límites de la aproximación', () => {
  const p={velocity:1,soundSpeed:1500};
  const base=simular();
  for(const sign of [-1,1]){
    const r=simular({...p,velocity:sign});
    assert.equal(r.ok,true);
    cerca(r.perturbaciones.dopplerHz,sign*40/3);
    assert.deepEqual(r.effectiveRoutes,base.effectiveRoutes);
    r.channelSamples.forEach((x,n)=>{
      const [i,q]=base.channelSamples[n], a=sign*2*Math.PI*(40/3)*n/r.Fs;
      cercaIQ(x,[i*Math.cos(a)-q*Math.sin(a),i*Math.sin(a)+q*Math.cos(a)]);
    });
  }
  assert.match(simular({...p,velocity:16}).error,/vr\/c/);
  assert.match(simular(p,{frequencyHz:10000}).error,/estrecha/);
  assert.match(simular({...p,velocity:15},{sps:2,Rs:1000,beta:1}).error,/Nyquist/);
  assert.match(simular(p,{bits:'01'.repeat(256)}).error,/duración/);
});

test('Perfil Wenz suma potencias lineales; síntesis coloreada coincide con DFT directa', () => {
  const {psdWenz, ruidoColoreado, crearFlujos}=modelos();
  const {componentes,total}=psdWenz(1000,.5,0);
  const niveles=[17,40-60*Math.log10(1.03),50-40*Math.log10(1.4),-15];
  const esperado=niveles.map(v=>10**(v/10));
  Object.values(componentes).forEach((v,k)=>cerca(v/esperado[k],1,1e-12));
  cerca(total/esperado.reduce((a,b)=>a+b),1,1e-12);
  assert.equal(psdWenz(0,.5,0),null);
  assert.equal(psdWenz(1000,2,0),null);
  const p={noise:'wenz',power:.4,shipping:.5,wind:4,seed:42};
  assert.match(simular(p,{frequencyHz:4000}).error,/banda/);
  const M=8, weights=Array.from({length:M},(_,k)=>psdWenz(20000+(k<4?k:k-8)*1000,.5,4).total);
  const sum=weights.reduce((a,b)=>a+b), rng=crearFlujos(42).ruido;
  const bins=weights.map(v=>[rng.normal(),rng.normal()].map(z=>z*Math.sqrt(p.power*v/sum/2)));
  const {muestras}=drenar(ruidoColoreado(7,p,20000,8000,crearFlujos(42).ruido));
  assert.equal(muestras.length,7);
  muestras.forEach((x,n)=>cercaIQ(x,bins.reduce(([i,q],[a,b],k)=>{
    const t=2*Math.PI*k*n/M;
    return [i+a*Math.cos(t)-b*Math.sin(t),q+a*Math.sin(t)+b*Math.cos(t)];
  },[0,0])));
});

test('AWGN: varianza compleja tras RRC unitario y efecto de la interpolación', () => {
  const p={noise:'awgn',power:.4};
  for(const delta of [0,.5]){
    let canal=0, decision=0, cantidad=0;
    for(let seed=42;seed<106;seed++){
      const r=simular({...p,seed},{bits:'01'.repeat(256),span:2,routes:[ruta(0,delta)]});
      assert.equal(r.ok,true);
      const E=r.pulse.reduce((s,h)=>s+h*h,0);
      const C=r.pulse.slice(1).reduce((s,h,j)=>s+h*r.pulse[j],0);
      cerca(E,1,1e-12);
      const V=p.power*((1-2*delta*(1-delta))*E+2*delta*(1-delta)*C);
      cerca(r.perturbaciones.varianzaPrimeraDecision,V);
      for(let j=0;j<256;j+=4){
        const n=Math.floor(r.sampleIndices[j]);
        const proyeccion=[0,1].map(c=>r.pulse.reduce((s,h,k)=>s+h*((1-delta)*r.channelSamples[n-r.pulse.length+1+k][c]
          +(delta?r.channelSamples[n-r.pulse.length+2+k][c]*delta:0)),0));
        cercaIQ(r.rxSymbols[j],proyeccion);
        canal+=potencia(r.channelSamples[n]);decision+=potencia(r.rxSymbols[j]);cantidad++;
      }
      if(seed===105){cerca(canal/cantidad,p.power,.1*p.power);cerca(decision/cantidad,V,.1*V);}
    }
  }
});

test('Paquete coloreado reproducible por lotes, con guardas y parámetros rechazados', () => {
  const p={fading:'rician',k:4,rho:.8,noise:'wenz',power:.4,wind:4,seed:95};
  const cfg={...config,bits:'01'.repeat(256),routes:[ruta(),ruta(.6,3.25)],perturbaciones:p};
  const r=Enlace.simular(cfg);
  assert.equal(r.ok,true);
  assert.equal(r.noiseModel,'wenz');
  assert.equal(r.perturbaciones.varianzaPrimeraDecision,null);
  assert.deepEqual(drenar(Enlace.crearTarea(cfg)),r);
  assert.notDeepEqual(Enlace.simular({...cfg,perturbaciones:{...p,seed:94}}).channelSamples,r.channelSamples);
  for(const invalido of [{rho:1},{k:-1},{seed:2**32},{power:Infinity},{wind:31},{fading:'otro'},{noise:'otro'}]){
    assert.equal(simular({...p,...invalido}).ok,false);
  }
});
