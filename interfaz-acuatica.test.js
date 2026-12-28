const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
class Elemento {
  constructor(value = '') { this.value = value; this.innerHTML = ''; this.textContent = ''; this.disabled = false; this.hidden = false; this.checked = false; this.listeners = {}; this.options = []; this.dataset = {}; }
  addEventListener(tipo, fn) { this.listeners[tipo] = fn; }
  replaceChildren(...xs) { this.options = xs; }
  dispatch(tipo) { return this.listeners[tipo]?.({ target: this, preventDefault() {} }); }
  click() { return this.dispatch('click'); }
}
function cargar() {
  const html = fs.readFileSync('index.html', 'utf8'), els = {};
  for (const m of html.matchAll(/<(input|select|button|div|p|section|nav|h2|progress|form|article|output)[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const value = m[0].match(/\bvalue="([^"]*)"/)?.[1] || '';
    els[m[2]] = new Elemento(value); els[m[2]].id = m[2];
  }
  for (const [id, value] of Object.entries({formato:'QPSK',fuente:'manual',canal:'ideal',tecnica:'SISO',eje:'Es/N0',csi:'perfecta',modo:'didactico',comparacion:'recursos',medio:'convencional'})) if (els[id]) els[id].value = value;
  const document = { getElementById:id=>els[id], createElement:()=>new Elemento(), addEventListener(){} };
  const context = vm.createContext({ document, console, setTimeout, clearTimeout, setInterval, clearInterval, Blob, URL, Option:function(t,v){this.text=t;this.value=v;}, window:{matchMedia:()=>({matches:true})} });
  for (const name of ['motor.js','motor-numerico.js','docente.js','grafico.js','medio-acuatico.js','fisica-acustica.js','interfaz-acuatica.js','interfaz.js']) vm.runInContext(fs.readFileSync(name,'utf8'),context,{filename:name});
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
