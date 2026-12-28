// Perturbaciones SISO sintéticas sobre la suma de rutas, antes del RRC RX.
const NumericoPerturbaciones = typeof module !== 'undefined' && module.exports
  ? require('./motor-numerico.js') : Numerico;

const PerturbacionesAcusticas = (() => {
  const LOTE=256, TAU=2*Math.PI, F_MIN=100, F_MAX=100000;
  const version='p3-02.1';
  const enRango=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
  const gauss=r=>[r.normal()/Math.SQRT2,r.normal()/Math.SQRT2];
  const crearFlujos=seed=>Object.fromEntries(['bits','canal','ruido','pilotos'].map(id=>
    [id,NumericoPerturbaciones.aleatorio(NumericoPerturbaciones.derivar(seed,`p3-02/${id}`))]));

  function configurar(opciones={}, {frequencyHz:fc,Fs,Rs,beta,longitud}) {
    const fallo=motivo=>({error:`Configuración P3-02 fuera de dominio: ${motivo}.`});
    if(!opciones||typeof opciones!=='object'||Array.isArray(opciones))return fallo('perturbaciones');
    const {fading='none', k=0, rho=0, velocity=0, soundSpeed, noise='none', power=0,
      shipping=.5, wind=0, seed=42}=opciones;
    if(!['none','rayleigh','rician'].includes(fading)||!enRango(k,0,Number.MAX_VALUE)
        ||!enRango(rho,0,1)||rho===1)return fallo('modelo de fading, K lineal o ρ');
    if(!['none','awgn','wenz'].includes(noise)||!enRango(power,0,1e6)
        ||!enRango(shipping,0,1)||!enRango(wind,0,30))return fallo('modelo de ruido, potencia, tráfico o viento');
    if(!Number.isInteger(seed)||!enRango(seed,0,0xffffffff))return fallo('semilla de 32 bits');
    if(!Number.isFinite(velocity))return fallo('velocidad radial');
    const ruido=noise!=='none'&&power>0?noise:'none';
    if(ruido==='wenz'&&(fc-Fs/2<F_MIN||fc+Fs/2>F_MAX))return fallo('banda del perfil Wenz: 100 a 100 000 Hz');
    let dopplerHz=0;
    if(velocity!==0){
      if(!Number.isFinite(soundSpeed)||soundSpeed<=0)return fallo('velocidad del sonido positiva');
      const ratio=velocity/soundSpeed, a=Math.abs(ratio), B=Rs*((1+beta)/2);
      if(a>.01||ratio===0)return fallo('fracción vr/c no representable o superior a 0,01');
      dopplerHz=fc*ratio;
      if(B/fc>.05)return fallo('aproximación de banda estrecha: B/fc superior a 0,05');
      if(B*(1+a)+Math.abs(dopplerHz)>=Fs/2)return fallo('margen de Nyquist insuficiente');
      if((B/Fs)*longitud*a>.05)return fallo('duración excesiva para Doppler de fase sin reescalado');
    }
    return {version, fading, k:fading==='rician'?k:0, rho, velocity, soundSpeed:soundSpeed??null,
      noise:ruido, power:ruido==='none'?0:power, shipping, wind, seed, dopplerHz,
      activo:fading!=='none'||ruido!=='none'||dopplerHz!==0};
  }

  function crearFading({fading,k,rho},rng) {
    if(fading==='none')return ()=>[1,0];
    const innovacion=Math.sqrt((1-rho)*(1+rho));
    const disperso=1/Math.sqrt(1+k), coherente=Math.sqrt(k/(1+k));
    let anterior;
    return ()=>{
      const [i,q]=gauss(rng);
      anterior=anterior&&rho?[rho*anterior[0]+innovacion*i,rho*anterior[1]+innovacion*q]:[i,q];
      return k?[coherente+disperso*anterior[0],disperso*anterior[1]]:anterior;
    };
  }

  function psdWenz(fHz,shipping,wind) {
    if(!enRango(fHz,F_MIN,F_MAX)||!enRango(shipping,0,1)||!enRango(wind,0,30))return null;
    const f=fHz/1000, log=Math.log10(f);
    const lineal=db=>10**(db/10);
    const componentes={turbulencia:lineal(17-30*log),
      trafico:lineal(40+20*(shipping-.5)+26*log-60*Math.log10(f+.03)),
      viento:lineal(50+7.5*Math.sqrt(wind)+20*log-40*Math.log10(f+.4)),
      termico:lineal(-15+20*log)};
    return {componentes,total:Object.values(componentes).reduce((s,v)=>s+v,0)};
  }

  function* ruidoColoreado(longitud,p,fc,Fs,rng) {
    const M=2**Math.ceil(Math.log2(Math.max(2,longitud)));
    const pesos=new Float64Array(M), re=new Float64Array(M), im=new Float64Array(M);
    let total=0;
    for(let k=0;k<M;k++){
      const f=fc+(k<M/2?k:k-M)*Fs/M;
      pesos[k]=psdWenz(f,p.shipping,p.wind).total;
      total+=pesos[k];
      if((k+1)%LOTE===0)yield;
    }
    // Depositar bins naturales en orden de bits invertidos para la FFT inversa in situ.
    for(let k=0,j=0;k<M;k++){
      const [i,q]=gauss(rng), amplitud=Math.sqrt(pesos[k]/total)*Math.sqrt(p.power);
      re[j]=amplitud*i;im[j]=amplitud*q;
      let bit=M/2;
      while(j&bit){j^=bit;bit>>=1;}
      j^=bit;
      if((k+1)%LOTE===0)yield;
    }
    yield* transformarInversa(re,im);
    const muestras=[];
    for(let n=0;n<longitud;n++){
      muestras.push([re[n],im[n]]);
      if((n+1)%LOTE===0)yield;
    }
    return {muestras,bins:M};
  }

  // Entrada en orden invertido, salida temporal natural; sin el factor 1/M.
  function* transformarInversa(re,im) {
    const M=re.length;
    for(let ancho=2;ancho<=M;ancho*=2){
      const mitad=ancho/2;
      let trabajo=0;
      for(let inicio=0;inicio<M;inicio+=ancho){
        for(let k=0;k<mitad;k++){
          const a=inicio+k,b=a+mitad, fase=TAU*k/ancho,c=Math.cos(fase),s=Math.sin(fase);
          const i=re[b]*c-im[b]*s,q=re[b]*s+im[b]*c;
          re[b]=re[a]-i;im[b]=im[a]-q;
          re[a]+=i;im[a]+=q;
          if(++trabajo%LOTE===0)yield;
        }
      }
    }
  }

  function* aplicar(muestras,p,fc,Fs,capturarGanancia,opcionesRama) {
    if(!p.activo)return null;
    const flujos=crearFlujos(p.seed), siguiente=crearFading(p,flujos.canal);
    const rama=opcionesRama?.branchIndex;
    const fadingComun=rama?crearFading(p,crearFlujos(p.seed).canal):null;
    const eta=rama?opcionesRama.spatialCorrelation/(1+opcionesRama.spatialCorrelation):0;
    const fadingInnovacionComun=rama?crearFading(p,
      NumericoPerturbaciones.aleatorio(NumericoPerturbaciones.derivar(p.seed,'p3-02/canal/RX-extra-comun'))):null;
    const fadingIndependiente=rama?crearFading(p,
      NumericoPerturbaciones.aleatorio(NumericoPerturbaciones.derivar(p.seed,`p3-02/canal/RX${rama+1}`))):null;
    const ruidoRama=rama?NumericoPerturbaciones.aleatorio(
      NumericoPerturbaciones.derivar(p.seed,`p3-02/ruido/RX${rama+1}`)):flujos.ruido;
    let color=null;
    if(p.noise==='wenz'){
      yield 'Sintetizando ruido coloreado tipo Wenz…';
      color=yield* ruidoColoreado(muestras.length,p,fc,Fs,ruidoRama);
    }
    yield 'Aplicando perturbaciones a ritmo de muestra…';
    const escala=Math.sqrt(p.power), incremento=TAU*(p.dopplerHz/Fs);
    for(let n=0;n<muestras.length;n++){
      let [i,q]=muestras[n];
      if(p.fading!=='none'){
        let g=siguiente();
        if(rama){
          const common=fadingComun(),innovationCommon=fadingInnovacionComun(),independent=fadingIndependiente();
          const mu=p.fading==='rician'?Math.sqrt(p.k/(1+p.k)):0;
          const commonScatter=[common[0]-mu,common[1]],sharedInnovation=[innovationCommon[0]-mu,innovationCommon[1]],
            independentScatter=[independent[0]-mu,independent[1]];
          const rho=opcionesRama.spatialCorrelation;
          g=[mu+rho*commonScatter[0]+Math.sqrt(1-rho*rho)*(Math.sqrt(eta)*sharedInnovation[0]+Math.sqrt(1-eta)*independentScatter[0]),
            rho*commonScatter[1]+Math.sqrt(1-rho*rho)*(Math.sqrt(eta)*sharedInnovation[1]+Math.sqrt(1-eta)*independentScatter[1])];
        }
        const [a,b]=g;
        capturarGanancia?.(n,g);
        [i,q]=[i*a-q*b,i*b+q*a];
      }
      if(incremento){
        const c=Math.cos(incremento*n),s=Math.sin(incremento*n);
        [i,q]=[i*c-q*s,i*s+q*c];
      }
      if(color){i+=color.muestras[n][0];q+=color.muestras[n][1];}
      else if(p.noise==='awgn'){
        const [a,b]=gauss(ruidoRama);
        i+=escala*a;q+=escala*b;
      }
      muestras[n]=[i,q];
      if((n+1)%LOTE===0)yield;
    }
    return color?.bins??null;
  }

  function varianzaDecision(pulse,indice,power) {
    const delta=indice-Math.floor(indice);
    const energia=pulse.reduce((sum,h)=>sum+h*h,0);
    const cruzado=pulse.reduce((sum,h,i)=>sum+(i?h*pulse[i-1]:0),0);
    return power*(energia+2*delta*(1-delta)*(cruzado-energia));
  }

  return {configurar,crearFlujos,crearFading,psdWenz,ruidoColoreado,aplicar,varianzaDecision};
})();
if(typeof module!=='undefined')module.exports=PerturbacionesAcusticas;
