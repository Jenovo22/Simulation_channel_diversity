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
function cargar(reloj={setTimeout,clearTimeout}) {
  const html = fs.readFileSync('index.html', 'utf8'), els = {};
  for (const m of html.matchAll(/<(input|select|button|div|p|section|nav|h2|progress|form|article|output|svg|g|circle|line|text)[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const value = m[0].match(/\bvalue="([^"]*)"/)?.[1] || '';
    els[m[2]] = new Elemento(value); els[m[2]].id = m[2];
  }
  for (const [id, value] of Object.entries({formato:'QPSK',fuente:'manual',canal:'ideal',tecnica:'SISO',eje:'Es/N0',csi:'perfecta',modo:'didactico',comparacion:'recursos',medio:'convencional'})) if (els[id]) els[id].value = value;
  els.modoTransferenciaAcustica.value='narrowband';
  els.exponenteTransferenciaAcustica.value='2';
  els.numeroReceptoresAcusticos.value='1';
  els.rhoEspacialAcustica.value='0';
  els.fadingCadenaAcustica.value='none';
  els.ruidoCadenaAcustica.value='none';
  const document = { getElementById:id=>els[id], createElement:()=>new Elemento(), addEventListener(){} };
  const context = vm.createContext({ document, console, ...reloj, setInterval, clearInterval, Blob, URL, Option:function(t,v){this.text=t;this.value=v;}, window:{matchMedia:()=>({matches:true})} });
  els.receptorCadenaAcustica.value='desactivado';
  const scriptsOpticos = ['enlace-optico.js','interfaz-optica.js'];
  for (const name of [...scriptsOpticos,'motor.js','motor-numerico.js','docente.js','grafico.js','geometria-acuatica.js','medio-acuatico.js','fisica-acustica.js','graficas-acusticas.js','canal-acustico.js','perturbaciones-acusticas.js','receptor-acustico.js','combinacion-acustica.js','enlace-acustico-muestras.js','barrido-acustico.js','recorrido-acuatico.js','interfaz-acuatica.js','interfaz.js']) vm.runInContext(fs.readFileSync(name,'utf8'),context,{filename:name});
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

test('P4 habilita la opción óptica y P1 sigue rotulando sus parámetros futuros', () => {
  const {els, html} = cargar();
  assert.match(html, /<option value="optico">/);
  assert.match(html, /densidad.*configuración futura|parámetros.*no intervienen en cálculos P1/i);
});

test('P4 aplica OOK independiente y conserva tabla/histograma al invalidar el borrador espectral', () => {
  const {els, app, context} = cargar();
  vm.runInContext(`{
    const prohibido = () => { throw new Error('La rama óptica no usa detectores I/Q ni paquetes acústicos.'); };
    Motor.decidir = Numerico.simular = EnlaceAcusticoMuestras.crearTarea = prohibido;
  }`, context);
  els.medio.value = 'optico'; els.medio.dispatch('change');
  assert.equal(app.medioAcuatico.configuracion.tipo, 'optico');
  assert.equal(els.panelOptico.hidden, false);
  assert.equal(els.panelAcustico.hidden, true);
  assert.equal(els.experimentoConvencional.hidden, true);
  assert.equal(els.modoConvencional.hidden, true);
  assert.throws(() => app.configuracion(), /solo se puede ejecutar en el medio convencional/);
  const optica = () => app.medioAcuatico.configuracion;
  assert.equal(optica().aplicada, null);
  els.aplicarOptico.click();
  const anterior = optica().aplicada;
  assert.equal(anterior.lambda_nm, 532);
  assert.match(els.resumenOptico.textContent, /preset del plan no calibrado/i);
  assert.ok(els.resumenOptico.textContent.includes(optica().resultado.prUno_W.toPrecision(6)));
  assert.match(els.resumenOptico.textContent, /0\/8/);
  assert.match(els.observacionesOpticas.innerHTML, /corriente observada/i);
  assert.match(els.histogramaOptico.innerHTML, /<progress\b/);
  const histograma = els.histogramaOptico.innerHTML;
  els.lambdaOptica.value = '450'; els.lambdaOptica.dispatch('input');
  assert.equal(els.aOptica.value, ''); assert.equal(els.bOptica.value, '');
  els.aOptica.value = '0.120'; els.aOptica.dispatch('input');
  assert.equal(els.aOptica.value, '0.120');
  els.aplicarOptico.click();
  assert.equal(optica().aplicada, anterior);
  assert.equal(els.histogramaOptico.innerHTML, histograma);
  assert.match(els.avisoOptico.textContent, /dispersión/i);
  els.bOptica.value = '0.25'; els.bOptica.dispatch('input');
  els.alineacionOptica.value = '0'; els.alineacionOptica.dispatch('input');
  els.aplicarOptico.click();
  assert.equal(optica().aplicada.lambda_nm, 450);
  assert.equal(optica().aplicada.a_m_inv, 0.12);
  assert.equal(optica().aplicada.b_m_inv, 0.25);
  assert.match(els.resumenOptico.textContent, /sin señal.*BER no disponible/i);
  assert.notEqual(els.histogramaOptico.innerHTML, histograma);
  els.lambdaOptica.value = '451'; // También detecta un cambio sin evento de edición.
  els.aplicarOptico.click();
  assert.equal(optica().aplicada.lambda_nm, 450);
  assert.equal(els.aOptica.value, '');
  els.perfilOptico.value = 'costera'; els.perfilOptico.dispatch('change');
  assert.equal(els.lambdaOptica.value, '532'); assert.equal(els.aOptica.value, '0.088');
});

test('P4 cancela el paquete en curso y conserva snapshots de los tres medios al volver', async () => {
  const {els, app, pendientes, terminar} = prepararPaquete();
  const paquete = els.calcularCadenaMuestras.click();
  assert.ok(pendientes.size > 0);
  const {convencional, acustico} = app.medioAcuatico;
  const rutas = app.canalAcustico.resultado;
  els.medio.value = 'optico'; els.medio.dispatch('change');
  assert.match(els.estadoCadenaMuestras.textContent, /cancelado por cambio de medio/i);
  terminar();
  assert.equal(await paquete, false);
  assert.equal(app.medioAcuatico.acustico, acustico);
  assert.equal(app.canalAcustico.resultado, rutas);
  els.aplicarOptico.click();
  const optico = app.medioAcuatico.optico;
  els.medio.value = 'convencional'; els.medio.dispatch('change');
  assert.equal(app.medioAcuatico.convencional, convencional);
  assert.equal(els.experimentoConvencional.hidden, false);
  assert.equal(els.panelOptico.hidden, true);
  els.medio.value = 'optico'; els.medio.dispatch('change');
  assert.equal(app.medioAcuatico.configuracion, optico);
  assert.match(els.resumenOptico.textContent, /0\/8/);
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

test('P3-01 UI displays sample-rate waveform, IQ, pulse, guards and both timelines without BER',async()=>{
  const {els}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();
  els.calcularRutasAcusticas.click();
  els.bitsCadenaAcustica.value='00011011';els.formatoCadenaAcustica.value='QPSK';els.exponenteTransferenciaAcustica.value='2';
  await els.calcularCadenaMuestras.click();
  assert.match(els.estadoCadenaMuestras.textContent,/paquete independiente/i);
  assert.match(els.datosCadenaMuestras.innerHTML,/Fs=.*muestras\/s/);
  assert.match(els.datosCadenaMuestras.innerHTML,/Rs=.*símbolos\/s/);
  assert.match(els.datosCadenaMuestras.innerHTML,/guardas/i);
  assert.match(els.datosCadenaMuestras.innerHTML,/retardos efectivos/i);
  assert.match(els.diagramaCadenaMuestras.innerHTML,/Waveform I\/Q|forma de onda/i);
  assert.match(els.datosCadenaMuestras.innerHTML,/RRC TX.*RRC RX/);
  assert.doesNotMatch(els.datosCadenaMuestras.innerHTML,/BER/i);
});

test('P3-01 refuses a stale P2 route snapshot and retains the last sample-rate result',async()=>{
  const {els}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();
  els.calcularRutasAcusticas.click();
  els.bitsCadenaAcustica.value='00011011';els.formatoCadenaAcustica.value='QPSK';els.exponenteTransferenciaAcustica.value='2';
  await els.calcularCadenaMuestras.click();
  const prior=els.datosCadenaMuestras.innerHTML;
  els.rhoAguaAcustica.value='1010';els.rhoAguaAcustica.dispatch('input');
  els.calcularCadenaMuestras.click();
  assert.equal(els.datosCadenaMuestras.innerHTML,prior);
  assert.match(els.estadoCadenaMuestras.textContent,/snapshot P2 está obsoleto/i);
});

function prepararPaquete(){
  const pendientes=new Map();let id=0;
  const harness=cargar({setTimeout:fn=>{pendientes.set(++id,fn);return id;},clearTimeout:n=>pendientes.delete(n)});
  const {els}=harness;
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();els.calcularRutasAcusticas.click();
  els.formatoCadenaAcustica.value='QPSK';
  const avanzar=()=>{const [n,fn]=pendientes.entries().next().value;pendientes.delete(n);fn();};
  const terminar=()=>{for(let n=0;pendientes.size;n++){assert.ok(n<2000);avanzar();}};
  return {...harness,pendientes,avanzar,terminar};
}

test('P3-01 captura P1/P2/P3 aplicados y no ejecuta banda ancha ni transferencia obsoleta',async()=>{
  const {els,app,terminar}=prepararPaquete();
  els.referenciaTransferenciaAcustica.value='2';els.referenciaTransferenciaAcustica.dispatch('input');
  assert.equal(await els.calcularCadenaMuestras.click(),false);
  assert.match(els.estadoCadenaMuestras.textContent,/snapshot P2 está obsoleto/i);
  els.calcularRutasAcusticas.click();
  const ejecucion=els.calcularCadenaMuestras.click();terminar();assert.equal(await ejecucion,true);
  const {snapshot,resultado}=app.enlaceAcustico;
  assert.equal(snapshot.p1.valores.R,Number(els.acusticaR.value));
  assert.equal(snapshot.p2.config.rhoAgua_kg_m3,1000);
  assert.equal(snapshot.p2.transferencia.mode,'narrowband');
  assert.equal(snapshot.p2.transferencia.referenceDistance_m,2);
  assert.equal(snapshot.p2.transferencia.frequencyHz,20000);
  assert.equal(snapshot.p2.transferencia.spreadingExponent,2);
  assert.ok(snapshot.p2.transferencia.absorption_db_km>0);
  assert.equal(resultado.absorption_db_km,snapshot.p2.transferencia.absorption_db_km);
  assert.equal(resultado.effectiveRoutes.length,snapshot.p2.rutas.length);
  assert.equal(snapshot.p3.Rs,1000);
  const datos=els.datosCadenaMuestras.innerHTML;
  els.modoTransferenciaAcustica.value='broadband';els.modoTransferenciaAcustica.dispatch('change');
  assert.equal(app.enlaceAcustico.obsoleto,true);
  els.calcularRutasAcusticas.click();
  assert.match(els.datosRutasAcusticas.innerHTML,/Modo broadband/);
  assert.equal(await els.calcularCadenaMuestras.click(),false);
  assert.match(els.estadoCadenaMuestras.textContent,/banda ancha/i);
  assert.equal(app.enlaceAcustico.snapshot,snapshot);
  assert.equal(els.datosCadenaMuestras.innerHTML,datos);
});

test('P3-01 cancela durante cálculo y presentación, conserva la salida y solo publica la ejecución vigente',async()=>{
  const {els,app,avanzar,terminar,pendientes}=prepararPaquete();
  const inicial=els.calcularCadenaMuestras.click();terminar();assert.equal(await inicial,true);
  const anterior=app.enlaceAcustico.resultado;
  els.bitsCadenaAcustica.value='01'.repeat(256);els.bitsCadenaAcustica.dispatch('input');
  assert.equal(app.enlaceAcustico.obsoleto,true);
  const calculando=els.calcularCadenaMuestras.click();
  for(let n=0;n<8;n++)avanzar();
  assert.match(els.estadoCadenaMuestras.textContent,/calculando/i);
  els.cancelarCadenaMuestras.click();
  assert.equal(await calculando,false);assert.equal(pendientes.size,0);
  assert.equal(app.enlaceAcustico.resultado,anterior);
  const presentando=els.calcularCadenaMuestras.click();
  for(let n=0;!/preparando/i.test(els.estadoCadenaMuestras.textContent);n++){assert.ok(n<2000);avanzar();}
  avanzar();
  els.medio.value='convencional';els.medio.dispatch('change');
  assert.equal(await presentando,false);assert.equal(pendientes.size,0);
  assert.equal(app.enlaceAcustico.resultado,anterior);
  els.medio.value='acustico';els.medio.dispatch('change');
  const sustituido=els.calcularCadenaMuestras.click();avanzar();
  els.RsCadenaAcustica.value='800';els.RsCadenaAcustica.dispatch('input');
  assert.equal(await sustituido,false);
  const vigente=els.calcularCadenaMuestras.click();terminar();assert.equal(await vigente,true);
  assert.equal(app.enlaceAcustico.resultado.Fs,6400);
  assert.equal(app.enlaceAcustico.obsoleto,false);
});

test('P3-02 reproduce el snapshot aplicado y cancela durante síntesis sin publicar un paquete parcial',async()=>{
  const {els,app,context,avanzar,terminar,pendientes}=prepararPaquete();
  els.ruidoCadenaAcustica.value='wenz';
  els.potenciaRuidoCadenaAcustica.value='.4';
  els.fadingCadenaAcustica.value='rayleigh';
  els.semillaCadenaAcustica.value='95';
  const ejecutar=els.calcularCadenaMuestras.click();terminar();assert.equal(await ejecutar,true);
  const {snapshot,resultado}=app.enlaceAcustico;
  assert.equal(snapshot.p3.perturbaciones.seed,95);
  assert.ok(snapshot.p3.perturbaciones.soundSpeed>0);
  assert.match(els.datosCadenaMuestras.innerHTML,/Wenz.*relativ[oa]/i);
  assert.match(els.datosCadenaMuestras.innerHTML,/semilla.*95/i);
  assert.doesNotMatch(els.datosCadenaMuestras.innerHTML,/BER/i);
  const repetir=vm.runInContext('s => EnlaceAcusticoMuestras.simular({...s.p3,...s.p2.transferencia,routes:s.p2.rutas})',context);
  assert.deepEqual(repetir(snapshot),resultado);
  els.bitsCadenaAcustica.value='01'.repeat(256);els.bitsCadenaAcustica.dispatch('input');
  assert.equal(app.enlaceAcustico.obsoleto,true);
  const cancelado=els.calcularCadenaMuestras.click();
  for(let n=0;!/sintetizando/i.test(els.estadoCadenaMuestras.textContent);n++){assert.ok(n<2000);avanzar();}
  avanzar();
  els.semillaCadenaAcustica.value='96';els.semillaCadenaAcustica.dispatch('input');
  assert.equal(await cancelado,false);assert.equal(pendientes.size,0);
  assert.equal(app.enlaceAcustico.resultado,resultado);
  els.potenciaRuidoCadenaAcustica.value='';els.potenciaRuidoCadenaAcustica.dispatch('input');
  const invalido=els.calcularCadenaMuestras.click();terminar();assert.equal(await invalido,false);
  assert.equal(app.enlaceAcustico.snapshot,snapshot);
});

test('P3-03 compara, exporta el snapshot vigente y cancela al cambiar la CSI',async()=>{
  const {els,app,context,terminar,avanzar,pendientes}=prepararPaquete();
  els.receptorCadenaAcustica.value='pilotos';els.receptorCadenaAcustica.dispatch('change');
  const ejecucion=els.calcularCadenaMuestras.click();terminar();assert.equal(await ejecucion,true);
  assert.match(els.datosCadenaMuestras.innerHTML,/BER.*SER.*EVM/s);
  assert.match(els.datosCadenaMuestras.innerHTML,/Pilotos transmitidos y observados/);
  assert.equal(els.exportarReceptorAcustico.disabled,false);
  const exportar=()=>vm.runInContext('InterfazAcuatica.exportarReceptor()',context);
  const {snapshot,resultado}=JSON.parse(exportar());
  assert.equal(snapshot.p3.receptor,'pilotos');
  assert.deepEqual(resultado.receptor,JSON.parse(JSON.stringify(app.enlaceAcustico.resultado.receptor)));
  const replay=vm.runInContext('s => EnlaceAcusticoMuestras.simular({...s.p3,...s.p2.transferencia,routes:s.p2.rutas})',context);
  assert.deepEqual(JSON.parse(JSON.stringify(replay(snapshot))),resultado);
  const anterior=app.enlaceAcustico.resultado;
  const pendiente=els.calcularCadenaMuestras.click();
  for(let n=0;!/comparando/i.test(els.estadoCadenaMuestras.textContent);n++){assert.ok(n<2000);avanzar();}
  els.receptorCadenaAcustica.value='perfecta';els.receptorCadenaAcustica.dispatch('change');
  assert.equal(await pendiente,false);assert.equal(pendientes.size,0);
  assert.equal(app.enlaceAcustico.resultado,anterior);
  assert.equal(els.exportarReceptorAcustico.disabled,true);
  assert.throws(exportar,/obsoleto/i);
});

test('P5-01 calcula RX2 desde su profundidad propia y la edición invalida el paquete completo',async()=>{
  const {els,app,terminar}=prepararPaquete();
  els.numeroReceptoresAcusticos.value='2';els.numeroReceptoresAcusticos.dispatch('change');
  els.profundidadRx2Acustica.value='4';els.profundidadRx2Acustica.dispatch('input');
  els.rhoEspacialAcustica.value='1';els.rhoEspacialAcustica.dispatch('input');
  const pending=els.calcularCadenaMuestras.click();terminar();assert.equal(await pending,true,els.estadoCadenaMuestras.textContent);
  const {snapshot,resultado}=app.enlaceAcustico;
  assert.equal(snapshot.p3.receptores.count,2);
  assert.equal(resultado.branches.length,2);
  assert.equal(resultado.branches[1].receiverId,'RX2');
  assert.equal(resultado.branches[0].effectiveRoutes.length,snapshot.p2.rutas.length);
  assert.match(els.datosCadenaMuestras.innerHTML,/SIMO P5-01.*2 recepciones/);
  els.profundidadRx2Acustica.value='5';els.profundidadRx2Acustica.dispatch('input');
  assert.equal(app.enlaceAcustico.obsoleto,true);
  assert.equal(app.enlaceAcustico.resultado,resultado);
  assert.equal(els.exportarReceptorAcustico.disabled,true);
});

test('P5-01 cancela durante una rama y no publica recepción parcial',async()=>{
  const {els,app,avanzar,pendientes}=prepararPaquete();
  els.numeroReceptoresAcusticos.value='2';els.numeroReceptoresAcusticos.dispatch('change');
  const pending=els.calcularCadenaMuestras.click();
  for(let n=0;!/Procesando geometría y recepción RX2/i.test(els.estadoCadenaMuestras.textContent);n++){
    assert.ok(n<2000);avanzar();
  }
  els.profundidadRx2Acustica.value='4';els.profundidadRx2Acustica.dispatch('input');
  assert.equal(await pending,false);
  assert.equal(pendientes.size,0);
  assert.equal(app.enlaceAcustico,null);
  assert.match(els.estadoCadenaMuestras.textContent,/cancelado por cambios/i);
});

test('P5-02 compara después de compensar sin alterar muestras y bloquea exportación al editar método',async()=>{
  const {els,app}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();els.calcularRutasAcusticas.click();
  els.formatoCadenaAcustica.value='QPSK';els.receptorCadenaAcustica.value='perfecta';els.combinarCadenaAcustica.value='comparar';
  assert.equal(await els.calcularCadenaMuestras.click(),true);
  assert.ok(app.enlaceAcustico.resultado.combinacion);
  assert.match(els.datosCadenaMuestras.innerHTML,/Combinación.*compensación/);
  els.combinarCadenaAcustica.value='sin';els.combinarCadenaAcustica.dispatch('change');
  assert.equal(app.enlaceAcustico.obsoleto,true);
});

test('P5-03 publica un barrido apareado y exportaciones del mismo snapshot; edición invalida',async()=>{
  const {els,context}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();els.calcularRutasAcusticas.click();
  els.formatoCadenaAcustica.value='QPSK';els.receptorCadenaAcustica.value='perfecta';els.numeroReceptoresAcusticos.value='2';
  els.potenciasBarridoAcustico.value='0';els.replicasBarridoAcustico.value='1';
  assert.equal(await els.iniciarBarridoAcustico.click(),true);
  const published=JSON.parse(vm.runInContext('InterfazAcuatica.exportarBarrido()',context));
  assert.equal(published.resultado.registros.length,2);
  assert.match(els.csvBarridoAcustico.value,/errores,N/);assert.match(els.graficaBarridoAcustico.innerHTML,/<svg/);
  els.potenciasBarridoAcustico.value='1';els.potenciasBarridoAcustico.dispatch('input');
  assert.equal(vm.runInContext('InterfazAcuatica.exportarBarrido()',context),null);
});

test('P5-03 cancelar durante un barrido no publica ni deja trabajo pendiente',async()=>{
  let id=0;const queue=new Map(),clock={setTimeout:fn=>{queue.set(++id,fn);return id;},clearTimeout:id=>queue.delete(id)};
  const {els,context}=cargar(clock);
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();els.calcularRutasAcusticas.click();
  els.formatoCadenaAcustica.value='QPSK';els.receptorCadenaAcustica.value='perfecta';els.numeroReceptoresAcusticos.value='2';
  els.potenciasBarridoAcustico.value='0';els.replicasBarridoAcustico.value='1';
  const pending=els.iniciarBarridoAcustico.click();
  assert.equal(queue.size,1);els.cancelarBarridoAcustico.click();
  assert.equal(await pending,false);assert.equal(queue.size,0);
  assert.equal(vm.runInContext('InterfazAcuatica.exportarBarrido()',context),null);
  assert.equal(els.graficaBarridoAcustico.innerHTML,'');
});

test('central walkthrough keeps 18 blocks and applied acoustic data without rerunning engines', async () => {
  const {els,app,context}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();
  assert.equal(els.experimentoAcuatico.hidden,false);
  assert.equal((els.cadenaAcuatica.innerHTML.match(/data-paso=/g)||[]).length,18);
  vm.runInContext('RecorridoAcuatico.mover(7)',context);
  assert.match(els.fichaAcuatica.innerHTML,/Objetivo|Entrada/);
  assert.match(els.fichaAcuatica.innerHTML,/Coppens|absorción/);
  const snapshot=JSON.stringify(app.medioAcuatico.acustico.aplicada);
  els.acusticaT.value='19';els.acusticaT.dispatch('input');
  assert.match(els.identidadAcuatica.textContent,/borrador|obsoleto/i);
  els.siguienteAcuatico.click();els.anteriorAcuatico.click();
  assert.equal(JSON.stringify(app.medioAcuatico.acustico.aplicada),snapshot);
  els.medio.value='convencional';els.medio.dispatch('change');
  assert.equal(els.experimentoAcuatico.hidden,true);
  assert.equal(els.experimentoConvencional.hidden,false);
});

test('optical walkthrough uses applied OOK observations and labels incompatible QAM stages', () => {
  const {els,app,context}=cargar();
  els.medio.value='optico';els.medio.dispatch('change');els.aplicarOptico.click();
  assert.equal(els.experimentoAcuatico.hidden,false);
  vm.runInContext('RecorridoAcuatico.mover(3)',context);
  assert.match(els.fichaAcuatica.innerHTML,/No aplica|no usa I\/Q/);
  vm.runInContext('RecorridoAcuatico.mover(13)',context);
  assert.match(els.fichaAcuatica.innerHTML,/umbral|Umbral/);
  const result=JSON.stringify(app.medioAcuatico.optico.resultado);
  els.bitsOpticos.value='111';els.bitsOpticos.dispatch('input');
  assert.match(els.identidadAcuatica.textContent,/borrador|obsoleto/i);
  assert.equal(JSON.stringify(app.medioAcuatico.optico.resultado),result);
  els.reiniciarAcuatico.click();
  assert.match(els.tituloEtapaAcuatica.textContent,/1\/18/);
});

test('acoustic packet completion updates central evidence and symbol navigation is presentation only', async () => {
  const {els,app,context}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();els.calcularRutasAcusticas.click();
  els.formatoCadenaAcustica.value='QPSK';
  assert.equal(await vm.runInContext('InterfazAcuatica.calcularCadenaMuestrasDesdeUI()',context),true);
  vm.runInContext('RecorridoAcuatico.mover(0)',context);
  assert.ok(els.simboloAcuatico.options.length>0);
  assert.match(els.fichaAcuatica.innerHTML,/00011011/);
  const before=JSON.stringify(app.enlaceAcustico);
  els.simboloAcuatico.value='1';els.simboloAcuatico.dispatch('change');els.siguienteAcuatico.click();
  assert.equal(JSON.stringify(app.enlaceAcustico),before);
});


test('every aquatic stage renders and navigation preserves complete applied model bytes', async () => {
  const {els,app,context}=cargar();
  for(const medium of ['acustico','optico']){
    els.medio.value=medium;els.medio.dispatch('change');
    if(medium==='acustico'){
      els.aplicarAcustico.click();els.calcularRutasAcusticas.click();els.formatoCadenaAcustica.value='QPSK';
      assert.equal(await els.calcularCadenaMuestras.click(),true);
    }else els.aplicarOptico.click();
    const before=JSON.stringify(medium==='optico'?app.medioAcuatico.optico:app.enlaceAcustico);
    for(let step=0;step<18;step++){
      vm.runInContext(`RecorridoAcuatico.mover(${step})`,context);
      assert.match(els.fichaAcuatica.innerHTML,/Objetivo/);
      assert.match(els.fichaAcuatica.innerHTML,/Entrada/);
      assert.match(els.fichaAcuatica.innerHTML,/Salida/);
      assert.ok(els.visualEtapaAcuatica.innerHTML.length>0);
      assert.equal(els.anteriorAcuatico.disabled,step===0);
      assert.equal(els.siguienteAcuatico.disabled,step===17);
      assert.equal(JSON.stringify(medium==='optico'?app.medioAcuatico.optico:app.enlaceAcustico),before);
    }
  }
});

test('central acoustic stage uses packet P1 snapshot after a different P1 is applied', async () => {
  const {els,app,context}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();els.calcularRutasAcusticas.click();
  els.formatoCadenaAcustica.value='QPSK';assert.equal(await els.calcularCadenaMuestras.click(),true);
  const range=app.enlaceAcustico.snapshot.p1.valores.R;
  els.acusticaR.value=String(range+50);els.acusticaR.dispatch('input');els.aplicarAcustico.click();
  vm.runInContext('RecorridoAcuatico.mover(5)',context);
  assert.ok(els.fichaAcuatica.innerHTML.includes(`R=${range} m`));
  assert.ok(!els.fichaAcuatica.innerHTML.includes(`R=${range+50} m`));
  assert.match(els.identidadAcuatica.textContent,/obsoleto/i);
});

test('obsolete packet notice covers an applied configuration without falsely calling it unapplied', async () => {
  const {els,app}=cargar();
  els.medio.value='acustico';els.medio.dispatch('change');els.aplicarAcustico.click();els.calcularRutasAcusticas.click();
  els.formatoCadenaAcustica.value='QPSK';await els.calcularCadenaMuestras.click();
  const result=JSON.stringify(app.enlaceAcustico.resultado);
  els.acusticaR.value=String(app.enlaceAcustico.snapshot.p1.valores.R+50);els.acusticaR.dispatch('input');els.aplicarAcustico.click();
  assert.match(els.identidadAcuatica.textContent,/obsoleto/i);
  assert.doesNotMatch(els.identidadAcuatica.textContent,/borrador sin aplicar/i);
  assert.equal(JSON.stringify(app.enlaceAcustico.resultado),result);
});

test('optical recovered-bit input comes from receiver decisions even with errors or absent signal', () => {
  const {els,app,context}=cargar();
  els.medio.value='optico';els.medio.dispatch('change');
  els.bitsOpticos.value='01010101';els.bitsOpticos.dispatch('input');
  els.varianzaOptica.value='1';els.varianzaOptica.dispatch('input');els.aplicarOptico.click();
  const r=app.medioAcuatico.optico.resultado;
  assert.ok(r.metricas.errores>0,'Deterministic fixture must contain observed errors');
  const received=r.observaciones.map(o=>o.decision).join('');
  const snapshot=JSON.stringify(r);
  vm.runInContext('RecorridoAcuatico.mover(15)',context);
  assert.ok(els.fichaAcuatica.innerHTML.includes(`<h3>Entrada</h3><p>${received}</p>`));
  assert.equal(JSON.stringify(app.medioAcuatico.optico.resultado),snapshot);
  els.alineacionOptica.value='0';els.alineacionOptica.dispatch('input');els.aplicarOptico.click();
  vm.runInContext('RecorridoAcuatico.mover(15)',context);
  assert.match(els.fichaAcuatica.innerHTML,/<h3>Entrada<\/h3><p>Sin decisiones disponibles\.<\/p>/);
});
