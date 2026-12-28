const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
class Elemento {
  constructor(value=''){this.value=value;this.innerHTML='';this.textContent='';this.disabled=false;this.hidden=false;this.listeners={};this.options=[];this.style={};this.dataset={};}
  addEventListener(tipo,fn){const anterior=this.listeners[tipo];this.listeners[tipo]=anterior?e=>{anterior(e);return fn(e);}:fn;}
  setAttribute(k,v){this[k]=v;}
  append(...xs){this.options.push(...xs);}
  replaceChildren(...xs){this.options=xs;}
  focus(){this.focused=true;}
  click(){return this.listeners.click?.({preventDefault(){}});}
}
function cargar(){
  const html=fs.readFileSync('index.html','utf8'),els={};
  for(const m of html.matchAll(/<(input|select|button|div|p|section|nav|h2|progress|form|article|output|svg|g|circle|line|text)[^>]*\bid="([^"]+)"[^>]*>/g)){
    const tag=m[0], value=tag.match(/\bvalue="([^"]*)"/)?.[1]||'';
    els[m[2]]=new Elemento(value);
  }
  const defaults={formato:'QPSK',fuente:'manual',canal:'ideal',tecnica:'SISO',eje:'Es/N0',csi:'perfecta',modo:'didactico',comparacion:'recursos'};
  for(const [k,v] of Object.entries(defaults)) if(els[k]) els[k].value=v;
  const document={getElementById:id=>els[id],createElement:()=>new Elemento(),addEventListener(){}};
  const context=vm.createContext({document,console,setTimeout,clearTimeout,setInterval,clearInterval,Blob,URL,Option:function(t,v){this.text=t;this.value=v;},window:{matchMedia:()=>({matches:true})}});
  for(const nombre of ['enlace-optico.js','interfaz-optica.js','motor.js','motor-numerico.js','docente.js','grafico.js','geometria-acuatica.js','medio-acuatico.js','fisica-acustica.js','graficas-acusticas.js','canal-acustico.js','interfaz-acuatica.js','interfaz.js']) vm.runInContext(fs.readFileSync(nombre,'utf8'),context,{filename:nombre});
  return {els,app:vm.runInContext('Aplicacion',context),grafico:vm.runInContext('Grafico',context),html};
}
test('HTML carga motor compartido antes de interfaz y expone 18 etapas',()=>{
  const {app,html}=cargar();
  assert.ok(html.indexOf('motor-numerico.js')<html.indexOf('interfaz.js'));
  assert.equal(app.etapas.length,18);assert.equal(app.estado.resultado.ber,0);
  assert.equal(app.estado.resultado.version,'2.0.0');
});
test('controles usan motor real, navegación conserva realización y configuración invalida',()=>{
  const {app,els}=cargar();els.canal.value='rayleigh';els.tecnica.value='MRC';els.ramas.value='2';
  app.aplicar();const r=JSON.stringify(app.estado.resultado);
  app.mover(8);app.mover(3);assert.equal(JSON.stringify(app.estado.resultado),r);
  assert.equal(app.estado.resultado.parametros.canal,'rayleigh');
  assert.equal(app.estado.resultado.trazas[0].h.length,2);
  app.invalidar();assert.equal(app.estado.sucio,true);assert.equal(app.estado.estadistica,null);
  assert.equal(els.exportarJSON.disabled,true);
});
test('modos y barrido cancelable conservan estado honesto y exportación reproducible',async()=>{
  const {app,els}=cargar();els.modo.value='simulacion';app.cambiarModo();
  els.inicioSNR.value='8';els.finSNR.value='8';els.iteraciones.value='2';els.presupuesto.value='12000';els.lote.value='1200';
  const promesa=app.ejecutarBarrido();app.cancelar();await promesa;
  assert.equal(app.estado.estadistica.cancelado,true);
  assert.ok(app.estado.estadistica.bitsProcesados<72000);
  await app.ejecutarBarrido();
  assert.equal(app.estado.estadistica.cancelado,false);
  assert.equal(app.estado.estadistica.filas.length,3);
  const json=JSON.parse(app.exportacion('json'));assert.equal(json.version,'2.0.0');
  assert.ok(app.exportacion('csv').includes('semilla'));
  app.invalidar();assert.equal(app.estado.estadistica,null);
});
test('topologías y etapas producen contenido distinto y combinaciones inválidas se rechazan',()=>{
  const {app,els}=cargar();const contenidos=new Set();
  for(let i=0;i<18;i++){app.mover(i);contenidos.add(els.ficha.innerHTML);}
  assert.equal(contenidos.size,18);
  els.tecnica.value='Alamouti';els.ramas.value='1';app.aplicar();
  assert.ok(els.topologia.innerHTML.includes('TX 2'));
  els.canal.value='multitrayecto';assert.equal(app.aplicar(),false);
  assert.ok(els.aviso.textContent.includes('Multitrayecto'));
});
test('barrido no eleva silenciosamente lote por encima de límite cancelable',async()=>{
  const N=require('./motor-numerico');
  await assert.rejects(()=>N.barrer({coherencia:1000000,loteBits:1200,cantidadBits:12000,iteraciones:1,snrs:[0],formatos:['QPSK']}),/coherencia|lote/i);
});
test('cambiar modo durante barrido no publica resultados del modo anterior',async()=>{
  const {app,els}=cargar();els.modo.value='simulacion';app.cambiarModo();
  els.inicioSNR.value='8';els.finSNR.value='8';els.iteraciones.value='5';els.presupuesto.value='12000';els.lote.value='1200';
  const promesa=app.ejecutarBarrido();els.modo.value='didactico';app.cambiarModo();await promesa;
  assert.equal(app.estado.estadistica,null);assert.equal(els.estadistico.hidden,true);
});
test('ejemplo profundo es seleccionado y MRC conserva primera observación',()=>{
  const {app,els}=cargar();app.ejemplo();const a=app.estado.resultado.trazas[0];
  assert.notEqual(a.rx,a.bits);assert.equal(app.estado.seleccionado,true);
  els.tecnica.value='MRC';els.ramas.value='2';app.aplicar();const b=app.estado.resultado.trazas[0];
  assert.equal(b.rx,b.bits);assert.deepEqual(b.h[0],a.h[0]);assert.deepEqual(b.ruido[0],a.ruido[0]);
});
test('PRBS, onda y piloto LS son accesibles; todas las etapas de Alamouti y FIR abren',()=>{
  const {app,els}=cargar();els.fuente.value='prbs';els.longitud.value='120';els.canal.value='rician';els.csi.value='pilotos';
  assert.equal(app.aplicar(),true);assert.equal(app.estado.resultado.bitsEvaluados,120);
  app.mover(11);assert.ok(els.ficha.innerHTML.includes('ĥ'));
  els.csi.value='perfecta';els.tecnica.value='Alamouti';assert.equal(app.aplicar(),true);
  for(let i=0;i<18;i++)assert.doesNotThrow(()=>app.mover(i));
  els.canal.value='multitrayecto';els.tecnica.value='SISO';assert.equal(app.aplicar(),true);
  for(let i=0;i<18;i++)assert.doesNotThrow(()=>app.mover(i));
});
test('investigación compara recursos, correlación y K sin inventar objetivos',async()=>{
  const {app,els}=cargar();els.modo.value='investigacion';app.cambiarModo();els.canal.value='rayleigh';els.tecnica.value='MRC';els.ramas.value='2';
  els.inicioSNR.value='8';els.finSNR.value='8';els.iteraciones.value='1';els.presupuesto.value='1200';els.lote.value='1200';
  await app.ejecutarBarrido();assert.equal(app.estado.estadistica.filas.length,4);
  assert.ok(els.ganancias.innerHTML.includes('Objetivo sin resolver'));
  els.comparacion.value='correlacion';await app.ejecutarBarrido();assert.equal(app.estado.estadistica.filas.length,3);
  els.canal.value='rician';els.comparacion.value='rician';await app.ejecutarBarrido();assert.equal(app.estado.estadistica.filas.length,3);
});
test('fuente estadística y CSV documentan condiciones y caso seleccionado persiste al comparar RX',async()=>{
  const {app,els}=cargar();app.ejemplo();els.tecnica.value='MRC';els.ramas.value='2';
  els.form.listeners.input({target:els.ramas});app.aplicar();assert.equal(app.estado.seleccionado,true);
  els.modo.value='investigacion';app.cambiarModo();els.inicioSNR.value='8';els.finSNR.value='8';els.iteraciones.value='1';els.presupuesto.value='1200';els.lote.value='1200';
  await app.ejecutarBarrido();assert.equal(app.estado.estadistica.parametros.fuente,'prbs');
  assert.ok(app.exportacion('csv').includes('variantes'));
});
test('entrada marca realización obsoleta sin cambiar sus muestras; conceptos no producen números',()=>{
  const {app,els}=cargar();const antes=JSON.stringify(app.estado.resultado.trazas);
  els.form.listeners.input({target:els.snr});
  assert.ok(els.identidad.textContent.includes('OBSOLETO'));assert.equal(JSON.stringify(app.estado.resultado.trazas),antes);
  const topologias=new Set();
  for(const concepto of ['temporal','frecuencial','polarizacion','trayectoria','cooperativa']){
    els.conceptual.value=concepto;els.conceptual.listeners.change();
    topologias.add(els.topologia.innerHTML);assert.ok(els.mapa.innerHTML.includes('No modifica'));
  }
  assert.equal(topologias.size,5);
});
test('teoría bajo resolución numérica no se convierte en un cero observado',()=>{
  const {grafico}=cargar();
  const dibujo=grafico.curvas([{formato:'QPSK',snrDb:100,ber:0,ser:0,eb:0,es:0,bitsEvaluados:1000,simbolosEvaluados:500,teoria:0}]);
  assert.equal((dibujo.match(/<path /g)||[]).length,2);
});
test('simulación e investigación PRBS no validan bits didácticos ajenos y mantienen exportación',async()=>{
  for(const modo of ['simulacion','investigacion']){
    const {app,els}=cargar();const anterior=JSON.stringify(app.estado.resultado.trazas);
    els.bits.value='x';els.form.listeners.input({target:els.bits});
    els.modo.value=modo;app.cambiarModo();els.semilla.value='123';
    els.inicioSNR.value='8';els.finSNR.value='8';els.iteraciones.value='1';els.presupuesto.value='1200';els.lote.value='1200';
    await app.ejecutarBarrido();assert.ok(app.estado.estadistica,modo);
    assert.equal(app.estado.estadistica.parametros.fuente,'prbs');
    assert.equal(JSON.stringify(app.estado.resultado.trazas),anterior);
    assert.equal(JSON.parse(app.exportacion('json')).semilla,123);
    assert.ok(app.exportacion('csv').includes('"2.0.0","123"'));
    assert.equal(els.exportarJSON.disabled,false);
    els.canal.value='multitrayecto';els.tecnica.value='Alamouti';app.invalidar();
    await app.ejecutarBarrido();assert.equal(app.estado.estadistica,null);
  }
});
test('propagación Alamouti explica suma temporal real por ambas TX',()=>{
  const {app,els}=cargar();els.canal.value='rayleigh';els.tecnica.value='Alamouti';app.aplicar();app.mover(7);
  assert.ok(els.ficha.innerHTML.includes('X[t,1]'));
  assert.ok(els.ficha.innerHTML.includes('X[t,2]'));
  assert.ok(els.ficha.innerHTML.includes('t=1'));
  assert.ok(els.ficha.innerHTML.includes('t=2'));
  assert.ok(!els.ficha.innerHTML.includes('yᵢ=hᵢx+nᵢ'));
});
