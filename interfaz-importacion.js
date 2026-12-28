// Mesa offline independiente: datos importados completos, sin volver a aplicar física P2.
const InterfazImportacion=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  let revision=0,aplicada=null,vigente=false;
  const error=mensaje=>{$('estadoImportacion').textContent=mensaje;return false;};
  function invalidar(){
    revision++;vigente=false;$('exportarImportacion').disabled=true;
    $('estadoImportacion').textContent='Borrador cambiado; la salida anterior no se sustituye. Vuelva a importar y aplicar.';
  }
  function aplicar(){
    invalidar();
    const formato=$('formatoImportacion').value,texto=$('textoImportacion').value;
    const parse=formato==='json'?ImportacionAcuatica.importarJSON:formato==='csv'?ImportacionAcuatica.importarCSV:null;
    if(!parse)return error('Formato no soportado: seleccione JSON o CSV v1.');
    const imported=parse(texto);
    if(!imported.ok)return error(`Importación rechazada: ${imported.errors.join('; ')}`);
    let samples;
    const probe=$('sondaImportacion').value;
    if(probe.length>32768)return error('Sonda demasiado larga (máximo 256 muestras complejas).');
    try{samples=JSON.parse(probe);}catch{return error('La sonda debe ser JSON de pares [I,Q].');}
    if(!Array.isArray(samples)||!samples.length||samples.length>256)return error('La sonda requiere 1–256 muestras complejas.');
    const config=imported.value,m=config.metadata;
    const result=ImportacionAcuatica.aplicar(config,samples,{frequencyHz:m.frequencyHz,sampleRateHz:m.sampleRateHz});
    if(!result.ok)return error(`Sonda rechazada: ${result.errors.join('; ')}`);
    aplicada={version:'p6-offline.1',configuracion:config,sonda:JSON.parse(JSON.stringify(samples)),resultado:result,
      evidencia:'Sonda sintética sobre datos importados; no certifica medición, calibración ni BER.'};
    vigente=true;$('exportarImportacion').disabled=false;
    $('resumenImportacion').textContent=`Fuente: ${m.source}; procedencia: ${m.provenance}; licencia: ${m.license}; calibración declarada: ${m.calibration}. ${config.routes.length} rutas estáticas; fc=${m.frequencyHz} Hz; Fs=${m.sampleRateHz} Hz. Fase: ${m.phaseConvention}. Sin pérdidas o fase adicionales. ${aplicada.evidencia}`;
    $('datosImportacion').textContent='n\ttiempo [s]\tI\tQ\n'+result.samples.slice(0,128).map(([re,im],n)=>`${n}\t${n/m.sampleRateHz}\t${re}\t${im}`).join('\n')+`\n${result.samples.length} muestras en la salida completa; vista limitada a las primeras 128.`;
    $('csvImportacion').value=ImportacionAcuatica.exportarCSV(config).text;
    $('resultadoImportacion').value=JSON.stringify(aplicada,null,2);
    $('estadoImportacion').textContent='Importación y sonda aplicadas; JSON, CSV y tabla corresponden al mismo snapshot.';
    return true;
  }
  async function leerArchivo(file){
    invalidar();const id=revision;
    if(!file||!Number.isFinite(file.size)||file.size<0||file.size>ImportacionAcuatica.MAX_BYTES)return error('Archivo ausente o mayor de 2 MiB.');
    try{
      const text=await file.text();
      if(id!==revision)return false;
      $('textoImportacion').value=text;
      $('estadoImportacion').textContent='Archivo local leído como borrador; revise formato y sonda antes de aplicar.';
      return true;
    }catch{
      return id===revision?error('No se pudo leer el archivo local; se conserva la salida anterior.'):false;
    }
  }
  function exportar(){
    if(!vigente||!aplicada)return null;
    const text=JSON.stringify(aplicada,null,2);$('resultadoImportacion').value=text;return text;
  }
  function iniciar(){
    $('aplicarImportacion').addEventListener('click',aplicar);
    $('exportarImportacion').addEventListener('click',exportar);
    for(const id of ['textoImportacion','sondaImportacion'])$(id).addEventListener('input',invalidar);
    $('formatoImportacion').addEventListener('change',invalidar);
    $('medio').addEventListener('change',invalidar);
    $('archivoImportacion').addEventListener('change',()=>leerArchivo($('archivoImportacion').files[0]));
    $('exportarImportacion').disabled=true;
  }
  return {iniciar,aplicar,leerArchivo,exportar};
})();
document.addEventListener('DOMContentLoaded',()=>InterfazImportacion.iniciar());
