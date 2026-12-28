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
  return {MATERIALES_FONDO,configuracionInicial,validarConfiguracion,reflexionPresion,calcularRutas};
})();
if(typeof module!=='undefined')module.exports=CanalAcustico;
