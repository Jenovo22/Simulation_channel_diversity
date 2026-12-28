const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
class Elemento {
  constructor(value = '') { this.value = value; this.innerHTML = ''; this.textContent = ''; this.disabled = false; this.hidden = false; this.checked = false; this.listeners = {}; this.options = []; this.dataset = {}; this.attributes = {}; this.capture = null; this.rect = { left: 0, top: 0, width: 640, height: 360 }; }
  addEventListener(tipo, fn) { (this.listeners[tipo] ||= []).push(fn); }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k] ?? null; }
  getBoundingClientRect() { return this.rect; }
  setPointerCapture(id) { this.capture = id; }
  releasePointerCapture(id) { if (this.capture === id) this.capture = null; }
  replaceChildren(...xs) { this.options = xs; }
  dispatch(tipo, extra = {}) { let out; for (const fn of this.listeners[tipo] || []) out = fn({ target: this, currentTarget: this, preventDefault() {}, ...extra }); return out; }
  click() { return this.dispatch('click'); }
}
function cargar() {
  const html = fs.readFileSync('index.html', 'utf8'), els = {};
  for (const m of html.matchAll(/<(input|select|button|div|p|section|nav|h2|progress|form|article|output|svg|g|circle|line|text)[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const value = m[0].match(/\bvalue="([^"]*)"/)?.[1] || '';
    els[m[2]] = new Elemento(value); els[m[2]].id = m[2];
  }
  for (const [id, value] of Object.entries({formato:'QPSK',fuente:'manual',canal:'ideal',tecnica:'SISO',eje:'Es/N0',csi:'perfecta',modo:'didactico',comparacion:'recursos',medio:'convencional'})) if (els[id]) els[id].value = value;
  const document = { getElementById:id=>els[id], createElement:()=>new Elemento(), addEventListener(){} };
  const context = vm.createContext({ document, console, setTimeout, clearTimeout, setInterval, clearInterval, Blob, URL, Option:function(t,v){this.text=t;this.value=v;}, window:{matchMedia:()=>({matches:true})} });
  for (const name of ['motor.js','motor-numerico.js','docente.js','grafico.js','geometria-acuatica.js','medio-acuatico.js','fisica-acustica.js','graficas-acusticas.js','canal-acustico.js','interfaz-acuatica.js','interfaz.js']) vm.runInContext(fs.readFileSync(name,'utf8'),context,{filename:name});
  return {els,app:vm.runInContext('Aplicacion',context),context,html};
}

test('medium switch invalidates and hides conventional output without running I/Q under acoustic label', async () => {
  const {els, app, context} = cargar();
  vm.runInContext('let acousticRunCount = 0; const originalSimular = Numerico.simular; Numerico.simular = (...a) => { acousticRunCount++; return originalSimular(...a); };', context);
  els.bits.value = '001101'; els.form.dispatch('input');
  els.medio.value = 'acustico'; els.medio.dispatch('change');
  assert.equal(els.form.hidden, true);
  assert.equal(els.experimentoConvencional.hidden, true);
  assert.equal(els.panelAcustico.hidden, false);
  assert.equal(app.estado.resultado, null);
  assert.equal(app.aplicar(), false);
  await app.ejecutarBarrido();
  assert.equal(vm.runInContext('acousticRunCount', context), 0);
  assert.match(els.aviso.textContent, /no.*canal|canal.*no/i);
});

test('switching back restores all edited conventional values without auto-running a stale result', () => {
  const {els, app} = cargar();
  els.bits.value = '001101'; els.semilla.value = '1234'; els.modo.value = 'investigacion';
  els.form.dispatch('input');
  els.medio.value = 'acustico'; els.medio.dispatch('change');
  els.medio.value = 'convencional'; els.medio.dispatch('change');
  assert.equal(els.form.hidden, false);
  assert.equal(els.experimentoConvencional.hidden, false);
  assert.equal(els.panelAcustico.hidden, true);
  assert.equal(els.bits.value, '001101');
  assert.equal(els.semilla.value, '1234');
  assert.equal(els.modo.value, 'investigacion');
  assert.equal(app.estado.resultado, null);
});

test('medium switch aborts a running conventional batch and never publishes its late result', async () => {
  const {els, app} = cargar();
  els.modo.value='simulacion'; app.cambiarModo();
  els.inicioSNR.value='8'; els.finSNR.value='8'; els.iteraciones.value='20';
  els.presupuesto.value='12000'; els.lote.value='1200';
  const pending=app.ejecutarBarrido();
  assert.equal(app.estado.ejecutando,true);
  els.medio.value='acustico'; els.medio.dispatch('change');
  await pending;
  assert.equal(app.estado.estadistica,null);
  assert.equal(app.estado.ejecutando,false);
  assert.equal(els.progreso.value,0);
  assert.match(els.estadoBarrido.textContent,/no hay simulación acústica/i);
});

test('preset selection and edits expose provenance; invalid acoustic draft does not replace applied values', () => {
  const {els, app} = cargar();
  els.medio.value = 'acustico'; els.medio.dispatch('change');
  els.perfilAcustico.value = 'lago'; els.perfilAcustico.dispatch('change');
  assert.equal(els.acusticaH.value, '30');
  assert.match(els.procedenciaAcustica.textContent, /sintético/i);
  els.aplicarAcustico.click();
  const applied = JSON.stringify(app.medioAcuatico.acustico.aplicada);
  assert.match(els.estadoAplicadaAcustica.textContent, /Configuración aplicada/);
  els.acusticaT.value = '36'; els.acusticaT.dispatch('input');
  assert.equal(els.perfilAcustico.value, 'personalizado');
  els.aplicarAcustico.click();
  assert.equal(JSON.stringify(app.medioAcuatico.acustico.aplicada), applied);
  assert.match(els.avisoAcustico.textContent, /T/);
  els.restablecerAcustico.click();
  assert.equal(els.acusticaT.value, '15');
  assert.equal(els.perfilAcustico.value, 'lago');
});

test('optical option is unavailable and P1 labels future configuration without claiming a channel', () => {
  const {els, html} = cargar();
  assert.match(html, /value="optico"[^>]*disabled/);
  assert.match(html, /densidad.*configuración futura|parámetros.*no intervienen en cálculos P1/i);
});


test('aplicar configuración muestra cálculos acústicos P1 coherentes y conserva último aplicado ante borrador inválido', () => {
  const {els, app, context} = cargar();
  els.medio.value = 'acustico'; els.medio.dispatch('change');
  els.perfilAcustico.value = 'mar-costero'; els.perfilAcustico.dispatch('change');
  els.aplicarAcustico.click();
  const velocidad = els.velocidadSonidoResultado.textContent;
  const absorcion = els.absorcionResultado.textContent;
  assert.match(velocidad, /Coppens/);
  assert.match(velocidad, /m\/s/);
  assert.match(velocidad, /z=.*m/);
  const applied = app.medioAcuatico.acustico.aplicada.valores;
  const expected = vm.runInContext(`FisicaAcustica.velocidadCoppens({T:${applied.T},S:${applied.S},z_m:${(applied.zTX+applied.zRX)/2}})`, context);
  assert.ok(velocidad.includes(expected.c_mps.toFixed(5)));
  assert.match(absorcion, /Ainslie–McColm/);
  assert.match(absorcion, /dB\/km/);
  assert.match(absorcion, /αB.*αMg.*αW/);
  assert.match(els.avisosModeloAcustico.textContent, /no.*canal|canal.*no/i);
  els.acusticaT.value = '36'; els.acusticaT.dispatch('input');
  els.aplicarAcustico.click();
  assert.equal(els.velocidadSonidoResultado.textContent, velocidad);
  assert.equal(els.absorcionResultado.textContent, absorcion);
  assert.match(els.estadoAplicadaAcustica.textContent, /borrador.*no aplicado/i);
  assert.equal(app.medioAcuatico.acustico.aplicada.valores.T, 20);
});

test('la lectura UI de agua dulce identifica αW aproximada y no usa pH como absorción marina', () => {
  const {els} = cargar();
  els.medio.value = 'acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  assert.match(els.absorcionResultado.textContent, /αW · aproximación viscosa de agua pura/);
  assert.match(els.avisosModeloAcustico.textContent, /pH no interviene.*no es un modelo completo.*río/i);
  assert.match(els.absorcionResultado.textContent, /αB=0\.00000, αMg=0\.00000/);
});

test('profundidad representativa fuera de dominio rechaza aplicación sin reemplazar resultados previos', () => {
  const {els, app} = cargar();
  els.medio.value = 'acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  const appliedBefore = structuredClone(app.medioAcuatico.acustico.aplicada);
  const soundBefore = els.velocidadSonidoResultado.textContent;
  const absorptionBefore = els.absorcionResultado.textContent;
  els.acusticaH.value = '10000'; els.acusticaH.dispatch('input');
  els.acusticaZtx.value = '5000'; els.acusticaZtx.dispatch('input');
  els.acusticaZrx.value = '6000'; els.acusticaZrx.dispatch('input');
  assert.equal(els.aplicarAcustico.click(), false);
  assert.equal(JSON.stringify(app.medioAcuatico.acustico.aplicada), JSON.stringify(appliedBefore));
  assert.equal(els.velocidadSonidoResultado.textContent, soundBefore);
  assert.equal(els.absorcionResultado.textContent, absorptionBefore);
  assert.equal(app.medioAcuatico.acustico.borrador.valores.H, 10000);
  assert.match(els.avisoAcustico.textContent, /z_representativa/i);
});


test('fondo es editable como cadena y el preset lo restaura sin convertirlo en número', () => {
  const { els, app } = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  assert.equal(els.acusticaFondo.value, 'Rocoso');
  els.acusticaFondo.value='Arenoso'; els.acusticaFondo.dispatch('input');
  assert.equal(app.medioAcuatico.acustico.borrador.valores.fondo, 'Arenoso');
  assert.equal(typeof app.medioAcuatico.acustico.borrador.valores.fondo, 'string');
  assert.equal(els.perfilAcustico.value, 'personalizado');
  els.restablecerAcustico.click();
  assert.equal(els.acusticaFondo.value, 'Rocoso');
});

test('editar una profundidad sincroniza el SVG con el borrador y las etiquetas de escala', () => {
  const { els } = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.acusticaH.value='20'; els.acusticaH.dispatch('input');
  els.acusticaR.value='40'; els.acusticaR.dispatch('input');
  els.acusticaZtx.value='4'; els.acusticaZtx.dispatch('input');
  els.acusticaZrx.value='8'; els.acusticaZrx.dispatch('input');
  assert.equal(els.txHandle.getAttribute('transform'), 'translate(70 105.6)');
  assert.equal(els.rxHandle.getAttribute('transform'), 'translate(502 155.2)');
  assert.match(els.exageracionGeometria.textContent, /exageración vertical/i);
});

test('el arrastre de RX actualiza R y zRX y el de TX solo cambia zTX', () => {
  const { els } = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.acusticaH.value='20'; els.acusticaH.dispatch('input');
  els.acusticaR.value='40'; els.acusticaR.dispatch('input');
  els.acusticaZtx.value='4'; els.acusticaZtx.dispatch('input');
  els.acusticaZrx.value='8'; els.acusticaZrx.dispatch('input');
  const [,x,y]=els.rxHandle.getAttribute('transform').match(/translate\(([-0-9.]+) ([-0-9.]+)\)/);
  els.rxHandle.dispatch('pointerdown',{pointerId:7,clientX:Number(x),clientY:Number(y)});
  assert.equal(els.rxHandle.capture, 7);
  els.geometriaAcustica.dispatch('pointermove',{pointerId:7,clientX:Number(x)+13.5,clientY:Number(y)+12.4});
  assert.equal(els.acusticaR.value, '41.25');
  assert.equal(els.acusticaZrx.value, '9');
  assert.equal(els.rxHandle.getAttribute('transform'), 'translate(515.5 167.6)');
  els.geometriaAcustica.dispatch('pointermove',{pointerId:7,clientX:Number(x)+27,clientY:Number(y)+24.8});
  assert.equal(els.acusticaR.value, '42.5');
  assert.equal(els.acusticaZrx.value, '10');
  assert.equal(els.rxHandle.getAttribute('transform'), 'translate(529 180)');
  els.geometriaAcustica.dispatch('pointerup',{pointerId:7});
  assert.equal(els.rxHandle.getAttribute('transform'), 'translate(529 180)');
  const [, ,txY]=els.txHandle.getAttribute('transform').match(/translate\(([-0-9.]+) ([-0-9.]+)\)/);
  els.txHandle.dispatch('pointerdown',{pointerId:8,clientX:70,clientY:Number(txY)});
  els.geometriaAcustica.dispatch('pointermove',{pointerId:8,clientX:400,clientY:Number(txY)-12.4});
  els.geometriaAcustica.dispatch('pointerup',{pointerId:8});
  assert.ok(Math.abs(Number(els.acusticaZtx.value)-3) <= 16*Number.EPSILON*3);
  assert.equal(els.txHandle.getAttribute('transform').split(' ')[0], 'translate(70');
  const [,rxX,rxY]=els.rxHandle.getAttribute('transform').match(/translate\(([-0-9.]+) ([-0-9.]+)\)/);
  const beforeCancel=els.rxHandle.getAttribute('transform');
  els.rxHandle.dispatch('pointerdown',{pointerId:9,clientX:Number(rxX),clientY:Number(rxY)});
  els.geometriaAcustica.dispatch('pointercancel',{pointerId:9});
  assert.equal(els.rxHandle.capture, null);
  els.geometriaAcustica.dispatch('pointermove',{pointerId:9,clientX:Number(rxX)+13.5,clientY:Number(rxY)});
  assert.equal(els.rxHandle.getAttribute('transform'), beforeCancel);
});

test('sensores enfocables admiten teclado, rechazan fuera de dominio y conservan la aplicación previa', () => {
  const { els, app } = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.acusticaH.value='20'; els.acusticaH.dispatch('input');
  els.acusticaR.value='40'; els.acusticaR.dispatch('input');
  els.acusticaZtx.value='4'; els.acusticaZtx.dispatch('input');
  els.acusticaZrx.value='8'; els.acusticaZrx.dispatch('input');
  els.aplicarAcustico.click();
  const applied=JSON.stringify(app.medioAcuatico.acustico.aplicada);
  els.rxHandle.dispatch('keydown',{key:'ArrowRight'});
  assert.equal(els.acusticaR.value, '41');
  els.rxHandle.dispatch('keydown',{key:'ArrowDown'});
  assert.equal(els.acusticaZrx.value, '9');
  els.txHandle.dispatch('keydown',{key:'ArrowLeft'});
  assert.match(els.avisoGeometriaAcustica.textContent,/TX.*no tiene.*movimiento horizontal/i);
  els.acusticaZtx.value='1'; els.acusticaZtx.dispatch('input');
  els.txHandle.dispatch('keydown',{key:'ArrowUp'});
  assert.equal(els.acusticaZtx.value, '1');
  assert.match(els.avisoGeometriaAcustica.textContent,/Movimiento rechazado/i);
  els.acusticaH.value='5'; els.acusticaH.dispatch('input');
  assert.equal(app.medioAcuatico.acustico.borrador.valores.H,5);
  assert.equal(JSON.stringify(app.medioAcuatico.acustico.aplicada),applied);
  assert.match(els.estadoGeometriaAcustica.textContent,/obsoleta|no calculable/i);
  assert.match(els.txHandle.getAttribute('aria-label'),/obsoleta|aplicada/i);
});


test('R finito no representable conserva el borrador y evita aplicar o lanzar una excepción', () => {
  const { els, app } = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  const applied=JSON.stringify(app.medioAcuatico.acustico.aplicada);
  const sound=els.velocidadSonidoResultado.textContent;
  const absorption=els.absorcionResultado.textContent;
  els.acusticaR.value='1.6e308';
  assert.doesNotThrow(()=>els.acusticaR.dispatch('input'));
  assert.equal(app.medioAcuatico.acustico.borrador.valores.R,1.6e308);
  assert.match(els.estadoGeometriaAcustica.textContent,/represent|rango numérico/i);
  assert.equal(els.aplicarAcustico.click(),false);
  assert.equal(JSON.stringify(app.medioAcuatico.acustico.aplicada),applied);
  assert.equal(els.velocidadSonidoResultado.textContent,sound);
  assert.equal(els.absorcionResultado.textContent,absorption);
  assert.match(els.avisoAcustico.textContent,/represent|rango numérico/i);
});

test('una geometría válida se puede editar aunque T sea inválida; Apply sigue siendo transaccional', () => {
  const { els, app } = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  const applied=JSON.stringify(app.medioAcuatico.acustico.aplicada);
  const sound=els.velocidadSonidoResultado.textContent;
  const absorption=els.absorcionResultado.textContent;
  els.acusticaT.value='36'; els.acusticaT.dispatch('input');
  const beforeR=app.medioAcuatico.acustico.borrador.valores.R;
  els.rxHandle.dispatch('keydown',{key:'ArrowRight'});
  assert.equal(app.medioAcuatico.acustico.borrador.valores.R,beforeR+1);
  assert.equal(JSON.stringify(app.medioAcuatico.acustico.aplicada),applied);
  assert.equal(els.velocidadSonidoResultado.textContent,sound);
  assert.equal(els.absorcionResultado.textContent,absorption);
  assert.equal(els.aplicarAcustico.click(),false);
  assert.equal(JSON.stringify(app.medioAcuatico.acustico.aplicada),applied);
  els.acusticaT.value='20'; els.acusticaT.dispatch('input');
  assert.equal(els.aplicarAcustico.click(),true);
  assert.equal(app.medioAcuatico.acustico.aplicada.valores.R,beforeR+1);
});

test('gráfica acústica c cambia de eje sobre el snapshot aplicado y expone serie accesible', () => {
  const { els, app } = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.perfilAcustico.value='mar-costero'; els.perfilAcustico.dispatch('change');
  els.aplicarAcustico.click();
  assert.match(els.graficaVelocidadAcustica.innerHTML, /<svg/);
  assert.match(els.datosGraficaVelocidad.innerHTML, /Coppens.*°C.*m\/s/);
  assert.match(els.graficaVelocidadAcustica.innerHTML, /circle/);
  const applied = JSON.stringify(app.medioAcuatico.acustico.aplicada.valores);
  els.ejeVelocidadAcustica.value='S'; els.ejeVelocidadAcustica.dispatch('change');
  assert.match(els.datosGraficaVelocidad.innerHTML, /ppt/);
  assert.match(els.datosGraficaVelocidad.innerHTML, /T=20 °C/);
  assert.equal(JSON.stringify(app.medioAcuatico.acustico.aplicada.valores), applied);
  assert.match(els.graficaAbsorcionAcustica.innerHTML, /αB.*αMg.*αW.*αtotal/s);
  assert.match(els.datosGraficaAbsorcion.innerHTML, /kHz.*dB\/km/);
});

test('borrador marca curvas como obsoletas; apply inválido conserva las series y apply válido las actualiza', () => {
  const { els, app } = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  const plotted = els.graficaVelocidadAcustica.innerHTML;
  const data = els.datosGraficaVelocidad.innerHTML;
  els.acusticaT.value='36'; els.acusticaT.dispatch('input');
  assert.equal(els.graficaVelocidadAcustica.innerHTML, plotted);
  assert.match(els.estadoGraficasAcusticas.textContent, /obsolet|no aplicado/i);
  assert.equal(els.aplicarAcustico.click(), false);
  assert.equal(els.graficaVelocidadAcustica.innerHTML, plotted);
  assert.equal(els.datosGraficaVelocidad.innerHTML, data);
  assert.equal(app.medioAcuatico.acustico.aplicada.valores.T, 20);
  els.acusticaT.value='25'; els.acusticaT.dispatch('input');
  assert.equal(els.aplicarAcustico.click(), true);
  assert.notEqual(els.graficaVelocidadAcustica.innerHTML, plotted);
  assert.match(els.estadoGraficasAcusticas.textContent, /actualizad.*aplicad|configuración aplicada/i);
});

test('curva dulce anuncia αB y αMg nulos y nunca ejecuta el motor convencional', () => {
  const { els, context }=cargar();
  vm.runInContext('let acousticCalls=0; const run=Numerico.simular; Numerico.simular=(...a)=>{acousticCalls++;return run(...a);};',context);
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  assert.match(els.datosGraficaAbsorcion.innerHTML, /αB=0.*αMg=0/);
  assert.match(els.datosGraficaAbsorcion.innerHTML, /aproximación viscosa/);
  assert.equal(vm.runInContext('acousticCalls',context),0);
});

test('estructura estática de los datos accesibles de gráficas conserva contenedores HTML balanceados', () => {
  const html=fs.readFileSync('index.html','utf8');
  assert.match(html, /id="datosGraficaVelocidad"[^>]*>[^]*?<\/div><\/details>/);
  assert.match(html, /id="datosGraficaAbsorcion"[^>]*>[^]*?<\/div><\/details>/);
  assert.doesNotMatch(html, /id="datosGrafica(?:Velocidad|Absorcion)"[^>]*>[^<]*<\/p>/);
});

test('cambiar eje conserva el aviso de curvas obsoletas mientras conserva snapshot aplicado', () => {
  const { els }=cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  els.acusticaT.value='25'; els.acusticaT.dispatch('input');
  assert.match(els.estadoGraficasAcusticas.textContent,/obsolet/i);
  els.ejeVelocidadAcustica.value='S'; els.ejeVelocidadAcustica.dispatch('change');
  assert.match(els.estadoGraficasAcusticas.textContent,/obsolet/i);
  assert.match(els.datosGraficaVelocidad.innerHTML,/T=20 °C/);
});

test('cada curva Coppens separa variable y parámetros fijos con unidades; c(z) es sensibilidad del dominio', () => {
  const { els }=cargar();
  els.medio.value='acustico'; els.medio.dispatch('change'); els.aplicarAcustico.click();
  const cases=[
    ['T',/Variable T \[°C\]/,/S=[0-9.]+ ppt.*z=[0-9.]+ m/,'T='],
    ['S',/Variable S \[ppt\]/,/T=[0-9.]+ °C.*z=[0-9.]+ m/,'S='],
    ['z',/Variable z representativa \[m\]/,/T=[0-9.]+ °C.*S=[0-9.]+ ppt/,'z=']
  ];
  for(const [axis,variable,fixed,forbidden] of cases){
    els.ejeVelocidadAcustica.value=axis; els.ejeVelocidadAcustica.dispatch('change');
    const html=els.datosGraficaVelocidad.innerHTML;
    assert.match(html,variable); assert.match(html,fixed);
    assert.doesNotMatch(html,new RegExp(`Parámetros fijos:[^<]*${forbidden}`));
    if(axis==='z')assert.match(html,/sensibilidad.*dominio.*no describe columna H/i);
  }
});


test('P2-01 routes expose editable material assumptions and accessible calculated path data', () => {
  const {els, html} = cargar();
  for (const id of ['rhoAguaAcustica','fronteraSuperiorAcustica','materialFondoRuta','rhoFondoAcustico','cFondoAcustico','numeroRebotesAcusticos','calcularRutasAcusticas','estadoRutasAcusticas','datosRutasAcusticas','diagramaRutasAcusticas']) assert.ok(els[id], `missing P2 route control/result ${id}`);
  assert.match(html, /densidad del agua.*kg\/m³/i);
  assert.match(html, /press|presión liberada/i);
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  els.calcularRutasAcusticas.click();
  assert.match(els.estadoRutasAcusticas.textContent,/calculadas.*configuración aplicada/i);
  assert.match(els.datosRutasAcusticas.innerHTML,/directa/i);
  assert.match(els.datosRutasAcusticas.innerHTML,/superficie/i);
  assert.match(els.datosRutasAcusticas.innerHTML,/fondo/i);
  assert.match(els.datosRutasAcusticas.innerHTML,/retardo.*s/i);
  assert.match(els.datosRutasAcusticas.innerHTML,/Γ|coeficiente de presión/i);
  assert.match(els.datosRutasAcusticas.innerHTML,/\|Γ\|²/i);
  assert.match(els.diagramaRutasAcusticas.innerHTML,/<svg/i);
  assert.doesNotMatch(els.datosRutasAcusticas.innerHTML,/BER calculada|ruido añadido|fading generado/i);
});

test('P2-01 path snapshots stay visibly stale and intact until a valid recompute', () => {
  const {els, app} = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click(); els.calcularRutasAcusticas.click();
  const previous=els.datosRutasAcusticas.innerHTML;
  els.acusticaT.value='36'; els.acusticaT.dispatch('input');
  assert.match(els.estadoRutasAcusticas.textContent,/obsolet|borrador/i);
  assert.equal(els.datosRutasAcusticas.innerHTML,previous);
  els.aplicarAcustico.click();
  assert.equal(els.datosRutasAcusticas.innerHTML,previous);
  assert.equal(app.medioAcuatico.acustico.aplicada.valores.T,20);
  assert.match(els.estadoRutasAcusticas.textContent,/obsolet|borrador/i);
  els.acusticaT.value='20'; els.acusticaT.dispatch('input');
  els.calcularRutasAcusticas.click();
  assert.match(els.estadoRutasAcusticas.textContent,/calculadas.*configuración aplicada/i);
});

test('editing any reflection control marks paths stale instead of silently applying it', () => {
  const {els} = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click(); els.calcularRutasAcusticas.click();
  const previous=els.datosRutasAcusticas.innerHTML;
  els.numeroRebotesAcusticos.value='2'; els.numeroRebotesAcusticos.dispatch('input');
  assert.match(els.estadoRutasAcusticas.textContent,/obsolet|borrador/i);
  assert.equal(els.datosRutasAcusticas.innerHTML,previous);
  els.calcularRutasAcusticas.click();
  assert.match(els.datosRutasAcusticas.innerHTML,/superficie.*fondo|fondo.*superficie/i);
});

test('P2-01 records selected surface and editable bottom material assumptions in path data', () => {
  const {els, app} = cargar();
  els.medio.value='acustico'; els.medio.dispatch('change');
  els.aplicarAcustico.click();
  els.fronteraSuperiorAcustica.value='agua-aire'; els.fronteraSuperiorAcustica.dispatch('change');
  els.materialFondoRuta.value='limo'; els.materialFondoRuta.dispatch('change');
  assert.equal(app.canalAcustico.borrador.rhoFondo_kg_m3,1700);
  assert.equal(app.canalAcustico.borrador.cFondo_mps,1575);
  els.calcularRutasAcusticas.click();
  assert.match(els.datosRutasAcusticas.innerHTML,/agua–aire/i);
  assert.match(els.datosRutasAcusticas.innerHTML,/Limo/i);
  assert.doesNotMatch(els.datosRutasAcusticas.innerHTML,/superficie: Γ=-1/);
});

test('P2-01 water-air density and sound speed are editable draft values and invalid edits preserve results', () => {
  const {els,app}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();els.calcularRutasAcusticas.click();
  const previous=els.datosRutasAcusticas.innerHTML;
  assert.equal(els.rhoAireAcustica.value,'1.2');
  assert.equal(els.cAireAcustica.value,'343');
  els.fronteraSuperiorAcustica.value='agua-aire';els.fronteraSuperiorAcustica.dispatch('change');
  els.rhoAireAcustica.value='1.3';els.rhoAireAcustica.dispatch('input');
  els.cAireAcustica.value='340';els.cAireAcustica.dispatch('input');
  assert.equal(app.canalAcustico.borrador.rhoAire_kg_m3,1.3);
  assert.equal(app.canalAcustico.borrador.cAire_mps,340);
  assert.match(els.estadoRutasAcusticas.textContent,/obsolet|borrador/i);
  assert.equal(els.datosRutasAcusticas.innerHTML,previous);
  els.rhoAireAcustica.value='';els.rhoAireAcustica.dispatch('input');els.calcularRutasAcusticas.click();
  assert.equal(els.datosRutasAcusticas.innerHTML,previous);
  assert.match(els.estadoRutasAcusticas.textContent,/No se calcularon rutas; se conserva el resultado previo/);
});
