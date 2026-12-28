// Orquestación del estado/configuración acústica P1; no ejecuta un canal.
const InterfazAcuatica = (() => {
  'use strict';
  const CAMPOS_CONVENCIONALES=['modo','formato','fuente','bits','longitud','semilla','canal','snr','eje','tecnica','ramas','rho','kdb','kzero','coherencia','csi','pilotos','taps','fir','retardo','sps','beta','span'];
  const IDS_ACUSTICOS={T:'acusticaT',S:'acusticaS',pH:'acusticaPH',H:'acusticaH',R:'acusticaR',zTX:'acusticaZtx',zRX:'acusticaZrx',f_kHz:'acusticaFrecuencia'};
  let estado=null,aplicacion=null;
  const $=id=>document.getElementById(id);
  function capturarConvencional(){
    const snapshot={};
    for(const id of CAMPOS_CONVENCIONALES){const elemento=$(id);snapshot[id]=elemento.type==='checkbox'?{checked:elemento.checked}:String(elemento.value);}
    return snapshot;
  }
  function restaurarConvencional(snapshot){
    if(!snapshot)return;
    for(const id of CAMPOS_CONVENCIONALES){const elemento=$(id),valor=snapshot[id];if(valor===undefined)continue;
      if(elemento.type==='checkbox')elemento.checked=Boolean(valor&&valor.checked);else elemento.value=String(valor);}
  }
  function leerAcuatico(){
    const valores={};
    for(const [campo,id] of Object.entries(IDS_ACUSTICOS)){
      const raw=$(id).value;
      valores[campo]=raw===''?NaN:Number(raw);
    }
    return valores;
  }
  function renderAcuatico(){
    const c=estado.acustico.borrador;
    $('perfilAcustico').value=c.presetId;
    for(const [campo,id] of Object.entries(IDS_ACUSTICOS))$(id).value=String(c.valores[campo]);
    $('procedenciaAcustica').textContent=`${c.procedencia}${c.modificado?' · Modificado; el restablecimiento es explícito.':''}`;
    renderEstadoAplicada();
  }
  function publicar(){if(aplicacion)aplicacion.medioAcuatico=estado;}
  function actualizarDraftDesdeUI(){
    const actual=estado.acustico.borrador.valores,leido=leerAcuatico(),cambios={};
    for(const campo of Object.keys(IDS_ACUSTICOS))if(!Object.is(actual[campo],leido[campo]))cambios[campo]=leido[campo];
    if(Object.keys(cambios).length)estado=MedioAcuatico.editarAcuatico(estado,cambios);
  }
  function cambiarMedio(){
    const elegido=$('medio').value;
    if(elegido==='optico'){
      $('medio').value=estado.medioActivo;
      $('medioAviso').textContent='El medio óptico no está disponible: corresponde a una etapa futura (P4).';return;
    }
    if(elegido===estado.medioActivo)return;
    if(estado.medioActivo==='convencional')estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());
    else actualizarDraftDesdeUI();
    estado=MedioAcuatico.cambiarMedio(estado,elegido);publicar();
    if(elegido==='convencional')restaurarConvencional(estado.convencional.borrador);
    const acustico=elegido==='acustico';
    $('form').hidden=acustico;$('modoConvencional').hidden=acustico;
    $('panelAcustico').hidden=!acustico;
    renderAcuatico();
    $('medioAviso').textContent=acustico
      ?'Medio acústico seleccionado. Solo configuración P1; no se ejecuta canal, recepción, BER ni investigación acústica.'
      :'Canal convencional seleccionado. La configuración editada se conserva; vuelva a Aplicar para crear una realización nueva.';
    aplicacion?.medioCambiado(elegido);
  }
  function seleccionarPreset(){estado=MedioAcuatico.seleccionarPreset(estado,$('perfilAcustico').value);publicar();renderAcuatico();
    $('avisoAcustico').textContent='Borrador actualizado. Aplique la configuración para validarla; no se simula un enlace.';}
  function editar(e){
    const campo=Object.keys(IDS_ACUSTICOS).find(k=>IDS_ACUSTICOS[k]===e.target.id);if(!campo)return;
    const value=e.target.value===''?NaN:Number(e.target.value);
    estado=MedioAcuatico.editarAcuatico(estado,{[campo]:value});publicar();
    $('perfilAcustico').value='personalizado';
    const c=estado.acustico.borrador;$('procedenciaAcustica').textContent=`${c.procedencia} · Modificado; el restablecimiento es explícito.`;
    renderEstadoAplicada();
    $('avisoAcustico').textContent='Borrador editado; todavía no aplicado.';
  }
  function renderEstadoAplicada(){
    const aplicada=estado.acustico.aplicada;
    $('estadoAplicadaAcustica').textContent=aplicada
      ?`Configuración aplicada: ${aplicada.procedencia}. El borrador puede contener cambios todavía no aplicados.`
      :'No hay configuración acústica aplicada; los valores visibles son solo un borrador.';
  }
  function renderResultadosFisicos(aplicada){
    const v=aplicada.valores;
    const z=(v.zTX+v.zRX)/2;
    const c=FisicaAcustica.velocidadCoppens({T:v.T,S:v.S,z_m:z});
    const a=FisicaAcustica.absorcionAcuatica({T:v.T,S:v.S,pH:v.pH,z_m:z,f_kHz:v.f_kHz});
    $('velocidadSonidoResultado').textContent=`${c.modelo} · T=${v.T} °C, S=${v.S} ppt, z=(zTX+zRX)/2=${z} m → ${c.c_mps.toFixed(5)} m/s. H=${v.H} m es el límite geométrico, no la profundidad del modelo.`;
    $('absorcionResultado').textContent=`${a.modelo} · f=${v.f_kHz} kHz, T=${v.T} °C, S=${v.S} ppt, z=${z} m → αB=${a.alpha_b_db_km.toFixed(5)}, αMg=${a.alpha_mg_db_km.toFixed(5)}, αW=${a.alpha_w_db_km.toFixed(5)}, αtotal=${a.alpha_total_db_km.toFixed(5)} dB/km (${a.unidad}).`;
    $('avisosModeloAcustico').textContent=a.advertencia||'Componentes αB, αMg y αW; modelo marino escalar. El resultado no implementa trayecto, propagación, canal ni BER.';
  }
  function aplicar(){
    actualizarDraftDesdeUI();
    const resultado=MedioAcuatico.aplicarAcuatico(estado);
    if(!resultado.ok){estado=resultado.estado;publicar();renderEstadoAplicada();$('avisoAcustico').textContent=`Configuración no aplicada. Revise: ${resultado.errores.join(', ')}.`;return false;}
    estado=resultado.estado;publicar();renderEstadoAplicada();renderResultadosFisicos(estado.acustico.aplicada);$('avisoAcustico').textContent='Configuración acústica P1 aplicada y modelos escalares calculados. No se ejecutó canal, recepción ni BER.';return true;
  }
  function restablecer(){estado=MedioAcuatico.restablecerPreset(estado);publicar();renderAcuatico();
    $('avisoAcustico').textContent='Borrador restablecido al perfil base. Aplique para confirmar; no se ejecuta canal.';}
  function registrarConvencionalAplicada(){
    if(!estado)return;
    estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());
    estado=MedioAcuatico.registrarConvencionalAplicada(estado,estado.convencional.borrador);publicar();
  }
  function iniciar(app){
    aplicacion=app;estado=MedioAcuatico.crearEstado(capturarConvencional());publicar();renderAcuatico();
    $('medio').value='convencional';$('medio').addEventListener('change',cambiarMedio);
    $('perfilAcustico').addEventListener('change',seleccionarPreset);
    for(const id of Object.values(IDS_ACUSTICOS))$(id).addEventListener('input',e=>editar(e));
    $('aplicarAcustico').addEventListener('click',aplicar);
    $('restablecerAcustico').addEventListener('click',restablecer);
    $('form').addEventListener('input',()=>{estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());publicar();});
    return estado;
  }
  return {iniciar,registrarConvencionalAplicada,get estado(){return estado;},cambiarMedio,aplicar,restablecer};
})();
