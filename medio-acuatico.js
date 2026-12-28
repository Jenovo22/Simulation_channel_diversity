// Configuración acústica P1: estado y validación, sin modelo de canal ni BER.
const MedioAcuatico = (() => {
  'use strict';
  const clonar = valor => JSON.parse(JSON.stringify(valor));
  const perfil = (id,nombre,T,S,H,pH,fondo) => Object.freeze({
    id,nombre,procedencia:`Preset sintético inicial «${nombre}»; no son mediciones de un lugar.`,
    valores:Object.freeze({T,S,H,pH,fondo,R:100,zTX:H*0.25,zRX:H*0.75,f_kHz:20})
  });
  const PRESETS = Object.freeze({
    rio:perfil('rio','Río',20,0.1,5,7,'Rocoso'),
    lago:perfil('lago','Lago',15,0.1,30,7,'Lodoso'),
    'mar-costero':perfil('mar-costero','Mar costero',20,35,50,8,'Arenoso'),
    'oceano-profundo':perfil('oceano-profundo','Océano profundo',5,35,1000,8,'Lodoso'),
    estuario:perfil('estuario','Estuario',20,15,10,7.8,'Lodoso')
  });
  const PERSONALIZADO_INICIAL = Object.freeze({T:20,S:0.1,H:10,pH:7,R:100,zTX:2.5,zRX:7.5,f_kHz:20,fondo:'Sin especificar'});
  const CAMPOS_FUTUROS = Object.freeze([
    {id:'densidad',etiqueta:'Densidad del agua',estado:'futuro/configuración'},
    {id:'fondo',etiqueta:'Propiedades físicas del fondo',estado:'futuro/configuración'},
    {id:'oleaje',etiqueta:'Rugosidad y oleaje',estado:'futuro/configuración'},
    {id:'movimiento',etiqueta:'Velocidad/dirección y corriente',estado:'futuro/configuración'},
    {id:'trayectorias',etiqueta:'Reflexiones y número de rutas',estado:'futuro/configuración'},
    {id:'ruido-doppler-fading-diversidad',etiqueta:'Ruido, Doppler, fading y diversidad',estado:'futuro/configuración'}
  ]);
  const nombres = id => PRESETS[id]?.nombre || 'Personalizado';
  function configPreset(id) {
    if (id === 'personalizado') return {tipo:'acustico',presetId:id,basePresetId:id,modificado:false,
      procedencia:'Configuración personalizada inicial; no representa una medición.',valores:clonar(PERSONALIZADO_INICIAL)};
    const p=PRESETS[id];
    if(!p)throw new Error(`Preset acuático desconocido: ${id}`);
    return {tipo:'acustico',presetId:id,basePresetId:id,modificado:false,procedencia:p.procedencia,valores:clonar(p.valores)};
  }
  function crearEstado(convencional={}) {
    const c={tipo:'convencional',borrador:clonar(convencional),aplicada:clonar(convencional)};
    const a={tipo:'acustico',borrador:configPreset('rio'),aplicada:null};
    const optico={tipo:'optico',borrador:null,aplicada:null,resultado:null};
    return {medioActivo:'convencional',convencional:c,acustico:a,optico,configuracion:c};
  }
  function cambiarMedio(estado,medio) {
    if(!['convencional','acustico','optico'].includes(medio))throw new Error('Medio no disponible.');
    return {...estado,medioActivo:medio,configuracion:estado[medio]};
  }
  function actualizarOptico(estado,optico) {
    return {...estado,optico,configuracion:estado.medioActivo==='optico'?optico:estado.configuracion};
  }
  function actualizarConvencional(estado,borrador) {
    const convencional={...estado.convencional,borrador:clonar(borrador)};
    return {...estado,convencional,configuracion:estado.medioActivo==='convencional'?convencional:estado.configuracion};
  }
  function registrarConvencionalAplicada(estado,aplicada) {
    const convencional={...estado.convencional,aplicada:clonar(aplicada)};
    return {...estado,convencional,configuracion:estado.medioActivo==='convencional'?convencional:estado.configuracion};
  }
  function seleccionarPreset(estado,id) {
    let borrador;
    if(id==='personalizado') {
      const anterior=estado.acustico.borrador;
      borrador={...clonar(anterior),presetId:'personalizado',modificado:true,
        procedencia:'Configuración personalizada por la persona usuaria; no representa una medición.'};
    } else borrador=configPreset(id);
    const acustico={...estado.acustico,borrador};
    return {...estado,acustico,configuracion:estado.medioActivo==='acustico'?acustico:estado.configuracion};
  }
  function editarAcuatico(estado,cambios) {
    const anterior=estado.acustico.borrador;
    const base=anterior.basePresetId||'personalizado';
    const borrador={...anterior,presetId:'personalizado',basePresetId:base,modificado:true,
      procedencia:`Personalizado por la persona usuaria a partir de ${nombres(base)}; no representa una medición.`,
      valores:{...anterior.valores,...cambios}};
    const acustico={...estado.acustico,borrador};
    return {...estado,acustico,configuracion:estado.medioActivo==='acustico'?acustico:estado.configuracion};
  }
  function restablecerPreset(estado) {
    const id=estado.acustico.borrador.basePresetId||'personalizado';
    return seleccionarPreset(estado,id);
  }
  function validarGeometria(v) {
    const errores=[];
    const finito=(campo,min,max,exclusivoMin=false,exclusivoMax=false)=>{
      const n=v[campo];
      if(!Number.isFinite(n)||n<(min??-Infinity)||(exclusivoMin&&n===min)||n>(max??Infinity)||(exclusivoMax&&n===max))errores.push(campo);
    };
    finito('H',0,null,true); finito('R',0,null,true);
    finito('zTX',0,v.H,true,true); finito('zRX',0,v.H,true,true);
    if(Number.isFinite(v.zTX)&&Number.isFinite(v.zRX)){
      const zRepresentativa=(v.zTX+v.zRX)/2;
      if(!Number.isFinite(zRepresentativa)||zRepresentativa<0||zRepresentativa>4000)errores.push('z_representativa');
    }
    return [...new Set(errores)];
  }
  function validarValores(v) {
    const errores=validarGeometria(v);
    const finito=(campo,min,max,exclusivoMin=false,exclusivoMax=false)=>{
      const n=v[campo];
      if(!Number.isFinite(n)||n<(min??-Infinity)||(exclusivoMin&&n===min)||n>(max??Infinity)||(exclusivoMax&&n===max))errores.push(campo);
    };
    finito('T',0,35); finito('S',0,45); finito('pH',0,14); finito('f_kHz',0.1,1000);
    if(Number.isFinite(v.S)&&v.S>=5&&Number.isFinite(v.pH)&&(v.pH<7.7||v.pH>8.3)&&!errores.includes('pH'))errores.push('pH');
    if(!['Rocoso','Lodoso','Arenoso','Gravoso','Sin especificar'].includes(v.fondo))errores.push('fondo');
    return [...new Set(errores)];
  }
  function aplicarAcuatico(estado) {
    const errores=validarValores(estado.acustico.borrador.valores);
    if(errores.length)return {ok:false,errores,estado};
    const acustico={...estado.acustico,aplicada:clonar(estado.acustico.borrador)};
    return {ok:true,errores:[],estado:{...estado,acustico,configuracion:estado.medioActivo==='acustico'?acustico:estado.configuracion}};
  }
  return {PRESETS,PERSONALIZADO_INICIAL,CAMPOS_FUTUROS,crearEstado,cambiarMedio,actualizarConvencional,actualizarOptico,
    registrarConvencionalAplicada,seleccionarPreset,editarAcuatico,restablecerPreset,validarGeometria,validarValores,aplicarAcuatico};
})();
if(typeof module!=='undefined')module.exports=MedioAcuatico;
