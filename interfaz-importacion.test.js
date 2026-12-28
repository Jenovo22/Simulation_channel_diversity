const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Importacion=require('./importacion-acuatica.js');
const fixture=()=>({schema:'acoustic-route-set',version:'1.0.0',metadata:{
  source:'<img src=x onerror=alert(1)>',sourceVersion:'1',license:'synthetic fixture',provenance:'analytic, not measured',
  frequencyHz:20000,bandHz:[19000,21000],sampleRateHz:1000,amplitudeUnit:'normalized-pressure',delayUnit:'s',
  phaseConvention:Importacion.PHASE_CONVENTION,position:'synthetic',condition:'static',measurementTime:'not applicable',
  calibration:'not calibrated',method:'analytic impulse',responseSemantics:'complete-complex-amplitude',
  includes:{spreading:true,absorption:true,reflection:true,otherGain:true}},
  routes:[{id:'direct',delaySeconds:0,re:.1,im:0},{id:'echo',delaySeconds:.001,re:0,im:.5}]});
function cargar(){
  const html=fs.readFileSync('index.html','utf8'),els={};
  for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))els[id]={value:'',textContent:'',innerHTML:'',disabled:false,files:[],listeners:{},
    addEventListener(name,fn){this.listeners[name]=fn;}};
  const context=vm.createContext({document:{getElementById:id=>els[id],addEventListener(){}},ImportacionAcuatica:Importacion,console});
  vm.runInContext(fs.readFileSync('interfaz-importacion.js','utf8'),context);
  const ui=vm.runInContext('InterfazImportacion',context);ui.iniciar();
  els.formatoImportacion.value='json';els.textoImportacion.value=JSON.stringify(fixture());
  els.sondaImportacion.value='[[1,0],[0,0]]';return {ui,els};
}
test('P6 UI imports complete gains once, exports the applied snapshot and renders source as text',()=>{
  const {ui,els}=cargar();assert.equal(ui.aplicar(),true);
  const snapshot=JSON.parse(ui.exportar());
  assert.deepEqual(snapshot.resultado.samples,[[.1,0],[0,.5],[0,0]]);
  assert.equal(snapshot.configuracion.metadata.source,fixture().metadata.source);
  assert.match(els.resumenImportacion.textContent,/<img/);
  assert.equal(els.resumenImportacion.innerHTML,'');
  assert.equal(Importacion.importarCSV(els.csvImportacion.value).ok,true);
  assert.ok(els.datosImportacion.textContent.includes('0.5'));
});
test('P6 invalid edits and rejected imports preserve last output but disable stale export',()=>{
  const {ui,els}=cargar();ui.aplicar();const prior=els.datosImportacion.textContent;
  els.textoImportacion.value='{';els.textoImportacion.listeners.input();
  assert.equal(ui.aplicar(),false);assert.equal(els.datosImportacion.textContent,prior);
  assert.equal(ui.exportar(),null);assert.equal(els.exportarImportacion.disabled,true);
});
test('P6 asynchronous local file read cannot overwrite a newer edit or mode switch',async()=>{
  const {ui,els}=cargar();ui.aplicar();const prior=els.textoImportacion.value;let done;
  const reading=ui.leerArchivo({size:100,text:()=>new Promise(resolve=>{done=resolve;})});
  els.medio.listeners.change();done('late stale text');assert.equal(await reading,false);
  assert.equal(els.textoImportacion.value,prior);
  assert.equal(await ui.leerArchivo({size:Importacion.MAX_BYTES+1,text:()=>{throw Error('must not read');}}),false);
});
