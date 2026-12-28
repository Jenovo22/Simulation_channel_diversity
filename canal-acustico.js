// Geometría y reflexión de presión P2-01; no calcula transferencia ni muestras.
const CanalAcustico = (() => {
  'use strict';
  const MATERIALES_FONDO = Object.freeze({
    arcilla:Object.freeze({nombre:'Arcilla',rho_kg_m3:1500,c_mps:1500}),
    limo:Object.freeze({nombre:'Limo',rho_kg_m3:1700,c_mps:1575}),
    arena:Object.freeze({nombre:'Arena',rho_kg_m3:1900,c_mps:1650}),
    grava:Object.freeze({nombre:'Grava',rho_kg_m3:2000,c_mps:1800}),
    caliza:Object.freeze({nombre:'Roca caliza',rho_kg_m3:2400,c_mps:3000}),
    basalto:Object.freeze({nombre:'Basalto',rho_kg_m3:2700,c_mps:5250})
  });
  const esFinitoPositivo = n => Number.isFinite(n) && n > 0;
  const complejo = (re,im=0) => ({re,im});
  const multiplicar = (a,b) => complejo(a.re*b.re-a.im*b.im,a.re*b.im+a.im*b.re);
  function configuracionInicial() {
    const material=MATERIALES_FONDO.arena;
    return {rhoAgua_kg_m3:1000,fronteraSuperior:'presion-liberada',rhoAire_kg_m3:1.2,cAire_mps:343,
      materialFondo:'arena',rhoFondo_kg_m3:material.rho_kg_m3,cFondo_mps:material.c_mps,maxRebotes:1};
  }
  function validarConfiguracion(c) {
    const errores=[];
    if(!c||typeof c!=='object')return ['configuracion'];
    for(const campo of ['rhoAgua_kg_m3','rhoAire_kg_m3','cAire_mps','rhoFondo_kg_m3','cFondo_mps'])
      if(!esFinitoPositivo(c[campo]))errores.push(campo);
    if(!['presion-liberada','agua-aire'].includes(c.fronteraSuperior))errores.push('fronteraSuperior');
    if(!['arcilla','limo','arena','grava','caliza','basalto','personalizado'].includes(c.materialFondo))errores.push('materialFondo');
    if(!Number.isInteger(c.maxRebotes)||c.maxRebotes<1||c.maxRebotes>4)errores.push('maxRebotes');
    return errores;
  }
  function reflexionPresion({rho1_kg_m3,c1_mps,rho2_kg_m3,c2_mps,theta_rad}={}) {
    if(![rho1_kg_m3,c1_mps,rho2_kg_m3,c2_mps,theta_rad].every(Number.isFinite)
      ||!esFinitoPositivo(rho1_kg_m3)||!esFinitoPositivo(c1_mps)
      ||!esFinitoPositivo(rho2_kg_m3)||!esFinitoPositivo(c2_mps)
      ||theta_rad<0||theta_rad>=Math.PI/2)
      return {ok:false,error:'Parámetros de reflexión fuera del dominio.'};
    const cosI=Math.cos(theta_rad),n=c1_mps/c2_mps;
    // Factor the critical-angle difference; for n=1 use cos(theta) so sin rounding at grazing cannot erase it.
    const sinI=Math.sin(theta_rad);
    const radicando=n===1?cosI*cosI:(n-sinI)*(n+sinI);
    const q=radicando>=0?complejo(Math.sqrt(radicando)):complejo(0,-Math.sqrt(-radicando));
    const m=rho2_kg_m3/rho1_kg_m3,a=m*cosI;
    const numerador=complejo(a-q.re,-q.im),denominador=complejo(a+q.re,q.im);
    const den2=denominador.re*denominador.re+denominador.im*denominador.im;
    if(!Number.isFinite(den2)||den2===0)return {ok:false,error:'Denominador de reflexión nulo o no representable.'};
    const gamma=complejo((numerador.re*denominador.re+numerador.im*denominador.im)/den2,
      (numerador.im*denominador.re-numerador.re*denominador.im)/den2);
    if(!Number.isFinite(gamma.re)||!Number.isFinite(gamma.im))return {ok:false,error:'Coeficiente de reflexión no finito.'};
    return {ok:true,gamma,modulo:Math.hypot(gamma.re,gamma.im),fase_rad:Math.atan2(gamma.im,gamma.re),q};
  }
  function geometriaValida(g) {
    return Boolean(g&&[g.H_m,g.R_m,g.zTX_m,g.zRX_m,g.c_mps].every(Number.isFinite)
      &&g.H_m>0&&g.R_m>0&&g.c_mps>0&&g.zTX_m>0&&g.zTX_m<g.H_m&&g.zRX_m>0&&g.zRX_m<g.H_m);
  }
  function secuencias(max) {
    const out=[[]];
    for(let n=1;n<=max;n++)for(const inicio of ['superficie','fondo']){
      const secuencia=Array.from({length:n},(_,i)=>i%2===0?inicio:(inicio==='superficie'?'fondo':'superficie'));
      out.push(secuencia);
    }
    return out;
  }
  function detalleInterfaz(frontera,c,theta,cAgua_mps) {
    if(frontera==='superficie'&&c.fronteraSuperior==='presion-liberada')
      return {ok:true,gamma:complejo(-1),modulo:1,fase_rad:Math.PI,modelo:'presión liberada ideal'};
    const aire=frontera==='superficie';
    const resultado=reflexionPresion({rho1_kg_m3:c.rhoAgua_kg_m3,c1_mps:cAgua_mps,
      rho2_kg_m3:aire?c.rhoAire_kg_m3:c.rhoFondo_kg_m3,c2_mps:aire?c.cAire_mps:c.cFondo_mps,theta_rad:theta});
    if(!resultado.ok)return resultado;
    return {...resultado,modelo:aire?'interfaz agua–aire con propiedades de referencia':`interfaz fluida con ${MATERIALES_FONDO[c.materialFondo]?.nombre||'material personalizado'}`};
  }
  function calcularRutas(g,c) {
    const errores=[...(!geometriaValida(g)?['geometria']:[]),...validarConfiguracion(c)];
    if(errores.length)return {ok:false,errores};
    const rutas=[];
    for(const secuencia of secuencias(c.maxRebotes)) {
      let signo=1,traslacion=0;
      const fronteras=[];
      for(const id of secuencia){
        const z=id==='superficie'?0:g.H_m;
        const desplegada=signo*z+traslacion;
        fronteras.push({id,z_m:z,desplegada_m:desplegada});
        traslacion=2*signo*z+traslacion;signo=-signo;
      }
      const imagenRx=signo*g.zRX_m+traslacion,delta=imagenRx-g.zTX_m;
      const distancia_m=Math.hypot(g.R_m,delta);
      if(!Number.isFinite(imagenRx)||!Number.isFinite(delta)||!Number.isFinite(distancia_m)||distancia_m<=0)
        return {ok:false,errores:['La geometría de una ruta reflejada excede la representación numérica finita.']};
      const puntosRebote=[];let fraccionAnterior=0,ordenValido=true;
      for(const frontera of fronteras){
        const fraccion=(frontera.desplegada_m-g.zTX_m)/delta;
        if(!(fraccion>fraccionAnterior&&fraccion<1)){ordenValido=false;break;}
        puntosRebote.push({frontera:frontera.id,x_m:g.R_m*fraccion,z_m:frontera.z_m});
        fraccionAnterior=fraccion;
      }
      if(!ordenValido)return {ok:false,errores:['La secuencia reflejada no cruza las fronteras en el orden especificado.']};
      const theta=secuencia.length?Math.atan2(g.R_m,Math.abs(delta)):null;
      const reflexiones=[];let gammaTotal=complejo(1);
      for(const frontera of fronteras){
        const detalle=detalleInterfaz(frontera.id,c,theta,g.c_mps);
        if(!detalle.ok){ordenValido=false;break;}
        reflexiones.push({frontera:frontera.id,theta_rad:theta,gamma:{...detalle.gamma},modulo:detalle.modulo,
          fase_rad:detalle.fase_rad,modelo:detalle.modelo});
        gammaTotal=multiplicar(gammaTotal,detalle.gamma);
      }
      if(!ordenValido||![gammaTotal.re,gammaTotal.im].every(Number.isFinite))
        return {ok:false,errores:['No se pudo representar un coeficiente complejo de reflexión finito.']};
      const retrasoAbsoluto_s=distancia_m/g.c_mps;
      if(!Number.isFinite(retrasoAbsoluto_s))return {ok:false,errores:['El retardo calculado excede la representación numérica finita.']};
      const route={id:secuencia.length?`${secuencia.join('-')}-${rutas.length}`:'directa',tipo:secuencia.length?'reflejada':'directa',
        secuencia:[...secuencia],distancia_m,anguloIncidencia_rad:theta,puntosRebote,
        retrasoAbsoluto_s,retrasoRelativo_s:0,reflexiones,gamma:gammaTotal,
        moduloGamma:Math.hypot(gammaTotal.re,gammaTotal.im),faseGamma_rad:Math.atan2(gammaTotal.im,gammaTotal.re)};
      rutas.push(route);
    }
    if(!rutas.length||rutas[0].tipo!=='directa')return {ok:false,errores:['No hay rutas finitas dentro del dominio geométrico.']};
    const minimo=Math.min(...rutas.map(r=>r.retrasoAbsoluto_s));
    for(const ruta of rutas)ruta.retrasoRelativo_s=ruta.retrasoAbsoluto_s-minimo;
    return {ok:true,rutas,convencion:'Re{P·exp(+jωt)}, onda saliente exp(−jkr)',c_mps:g.c_mps,
      materialFondo:c.materialFondo,limiteRebotes:c.maxRebotes};
  }
  function validarTransferencia(rutas, opciones) {
    if(!Array.isArray(rutas)||!rutas.length||!opciones||typeof opciones!=='object')return 'rutas/opciones';
    if(!['narrowband','broadband'].includes(opciones.mode))return 'mode';
    if(!esFinitoPositivo(opciones.referenceDistance_m))return 'referenceDistance_m';
    if(![1,1.5,2].includes(opciones.spreadingExponent))return 'spreadingExponent';
    const fs=opciones.mode==='narrowband'?opciones.frequencyHz:opciones.frequenciesHz;
    if(!Array.isArray(fs)&&opciones.mode==='broadband')return 'frequenciesHz';
    if(!(opciones.mode==='narrowband'?esFinitoPositivo(fs):Array.isArray(fs)&&fs.length>0&&fs.every(esFinitoPositivo)))return 'frequencyHz';
    const alphas=opciones.mode==='narrowband'?[opciones.absorption_db_km]:opciones.absorptionByFrequency_db_km;
    if(!Array.isArray(alphas)&&opciones.mode==='broadband')return 'absorptionByFrequency_db_km';
    if(!(opciones.mode==='narrowband'?Number.isFinite(opciones.absorption_db_km)&&opciones.absorption_db_km>=0:Array.isArray(alphas)&&alphas.length===fs.length&&alphas.every(v=>Number.isFinite(v)&&v>=0)))return 'absorption_db_km';
    for(const route of rutas)if(!route||!esFinitoPositivo(route.distancia_m)||!Number.isFinite(route.retrasoAbsoluto_s)||route.retrasoAbsoluto_s<0
      ||!route.gamma||![route.gamma.re,route.gamma.im].every(Number.isFinite))return 'route';
    return null;
  }
  function calcularTransferencia(rutas, opciones) {
    const error=validarTransferencia(rutas,opciones);
    if(error)return {ok:false,error:`Configuración de transferencia inválida: ${error}.`};
    const frequencies=opciones.mode==='narrowband'?[opciones.frequencyHz]:opciones.frequenciesHz;
    const alphas=opciones.mode==='narrowband'?[opciones.absorption_db_km]:opciones.absorptionByFrequency_db_km;
    const routeResponses=rutas.map(route=>{
      const gammaMagnitude=Math.hypot(route.gamma.re,route.gamma.im);
      const spreadingLoss_db=10*opciones.spreadingExponent*(Math.log10(route.distancia_m)-Math.log10(opciones.referenceDistance_m));
      const atFrequency=frequencies.map((frequencyHz,index)=>{
        const absorptionLoss_db=alphas[index]*route.distancia_m/1000;
        const reflectionLoss_db=gammaMagnitude===0?null:-20*Math.log10(gammaMagnitude);
        const totalLoss_db=reflectionLoss_db===null?null:spreadingLoss_db+absorptionLoss_db+reflectionLoss_db;
        const pressureAmplitude=gammaMagnitude===0?0:10**(-(spreadingLoss_db+absorptionLoss_db)/20)*gammaMagnitude;
        const phaseGamma=Math.atan2(route.gamma.im,route.gamma.re);
        const phase=phaseGamma-2*Math.PI*frequencyHz*route.retrasoAbsoluto_s;
        const response={re:pressureAmplitude*Math.cos(phase),im:pressureAmplitude*Math.sin(phase)};
        if(![absorptionLoss_db,spreadingLoss_db,pressureAmplitude,response.re,response.im].every(Number.isFinite)
          ||(reflectionLoss_db!==null&&!Number.isFinite(reflectionLoss_db))
          ||(totalLoss_db!==null&&!Number.isFinite(totalLoss_db)))return {invalid:true};
        return {frequencyHz,absorptionLoss_db,spreadingLoss_db,reflectionLoss_db,totalLoss_db,pressureAmplitude,response,zeroReflection:gammaMagnitude===0};
      });
      if(atFrequency.some(item=>item.invalid))return {invalid:true};
      return opciones.mode==='narrowband'?{id:route.id,...atFrequency[0]}:{id:route.id,frequencyResponse:atFrequency};
    });
    if(routeResponses.some(route=>route.invalid))return {ok:false,error:'La transferencia derivada excede la representación numérica finita.'};
    const selected=opciones.mode==='narrowband'?routeResponses:[];
    const sum=selected.reduce((v,path)=>({re:v.re+path.response.re,im:v.im+path.response.im}),{re:0,im:0});
    if(![sum.re,sum.im,sum.re**2+sum.im**2].every(Number.isFinite))return {ok:false,error:'La suma compleja excede la representación numérica finita.'};
    return {ok:true,mode:opciones.mode,referenceDistance_m:opciones.referenceDistance_m,
      spreadingExponent:opciones.spreadingExponent,routes:routeResponses,
      ...(opciones.mode==='narrowband'?{sum,sumPower:sum.re**2+sum.im**2}:{convolution:'not applied; bins are per-path frequency response only'})};
  }
  function aplicarBandaEstrecha(samples,rutas,opciones) {
    if(!Array.isArray(samples)||!samples.length||!samples.every(s=>Array.isArray(s)&&s.length===2&&s.every(Number.isFinite)))return {ok:false,error:'samples'};
    if(!esFinitoPositivo(opciones?.sampleRate_Hz))return {ok:false,error:'sampleRate_Hz'};
    const transfer=calcularTransferencia(rutas,{...opciones,mode:'narrowband'});
    if(!transfer.ok)return transfer;
    const delayed=rutas.map(route=>route.retrasoAbsoluto_s*opciones.sampleRate_Hz);
    if(!delayed.every(Number.isFinite))return {ok:false,error:'delaySamples'};
    const guards={before:0,after:Math.ceil(Math.max(...delayed))};
    const output=Array.from({length:samples.length+guards.after},()=>[0,0]);
    for(let p=0;p<rutas.length;p++){
      const delay=delayed[p],integer=Math.floor(delay),fraction=delay-integer,gain=transfer.routes[p].response;
      for(let n=0;n<samples.length;n++){
        const [re,im]=samples[n];
        for(const [offset,weight] of [[integer,1-fraction],[integer+1,fraction]])if(weight!==0&&n+offset<output.length){
          const valueRe=(re*gain.re-im*gain.im)*weight,valueIm=(re*gain.im+im*gain.re)*weight;
          output[n+offset][0]+=valueRe;output[n+offset][1]+=valueIm;
        }
      }
    }
    return {ok:true,samples:output,routes:delayed.map(delaySamples=>({delaySamples})),guards,
      interpolation:'linear two-point fractional delay',interpolationBandFractionFs:0.05,maxMagnitudeError:1-Math.cos(Math.PI*0.05)};
  }
  return {MATERIALES_FONDO,configuracionInicial,validarConfiguracion,reflexionPresion,calcularRutas,calcularTransferencia,aplicarBandaEstrecha};
})();
if(typeof module!=='undefined')module.exports=CanalAcustico;
