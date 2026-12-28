const test = require('node:test');
const assert = require('node:assert/strict');
const Optica = require('./enlace-optico');

const cerca = (actual, esperado) => assert.ok(Math.abs(actual - esperado) <= Math.abs(esperado) * 1e-12, `${actual} ≠ ${esperado}`);
const propia = (cambios = {}) => ({...Optica.INICIAL, presetId: 'personalizado', lambda_nm: 520,
  lambdaCoeficientes_nm: 520, a_m_inv: 0, b_m_inv: 0, ...cambios});
const ideal = {d_m: 0, potencia_W: 2, responsividad_A_W: 0.5, tasa_bps: 2, bits: '0101'};

test('los cuatro presets nominales son exactos, no calibrados y solo de 532 nm', () => {
  assert.deepEqual(Object.values(Optica.PRESETS).map(p => [p.nombre, p.lambda_nm, p.a_m_inv, p.b_m_inv]), [
    ['Marina muy clara', 532, 0.053, 0.003], ['Océano claro', 532, 0.069, 0.080],
    ['Costera', 532, 0.088, 0.216], ['Puerto turbio', 532, 0.295, 1.875]
  ]);
  const enlace = Optica.calcular(Optica.INICIAL);
  assert.match(enlace.procedencia, /preset del plan no calibrado/i);
  assert.equal(enlace.metadatosMedicion, null);
  assert.throws(() => Optica.calcular({...Optica.INICIAL, lambda_nm: 520, lambdaCoeficientes_nm: 520}), /532 nm/);
  assert.throws(() => Optica.calcular(propia({lambdaCoeficientes_nm: 532})), /correspondientes a λ/);
  assert.throws(() => Optica.calcular(propia({b_m_inv: undefined})), /dispersión/);
  assert.match(Optica.calcular(propia()).procedencia, /supuestos personalizados/i);
});

test('Beer–Lambert conserva pérdidas sin confundir transmisión con geometría', () => {
  const r = Optica.calcular(Optica.INICIAL);
  cerca(r.kappa_m_inv, 0.056);
  cerca(r.transmision, Math.exp(-0.56));
  assert.equal(r.gGeo, 1);
  cerca(r.prUno_W, Optica.INICIAL.potencia_W * Math.exp(-0.56));
  assert.equal(Optica.calcular({...Optica.INICIAL, d_m: 0}).transmision, 1);
  const cono = {d_m: 1, radioInicial_m: 1, divergencia_deg: 45, apertura_m2: Math.PI,
    alineacion: 0.5, incidencia_deg: 20, semiFov_deg: 20, indice: 1.33, potencia_W: 2};
  const parcial = Optica.calcular(propia(cono));
  assert.equal(parcial.transmision, 1);
  cerca(parcial.radio_m, 2);
  cerca(parcial.gGeo, 0.25);
  cerca(parcial.gTotal, 0.125);
  cerca(parcial.prUno_W, 0.25);
  cerca(parcial.latencia_s, 1.33 / 299792458);
  assert.equal(Optica.calcular(propia({...cono, incidencia_deg: 20.001})).prUno_W, 0);
});

test('OOK NRZ sin ruido recupera niveles, decisiones, instantes y conteos', () => {
  const r = Optica.calcular({...Optica.INICIAL, ...ideal});
  assert.equal(r.umbral_A, 0.5);
  assert.deepEqual(r.observaciones.map(o => o.pr_W), [0, 2, 0, 2]);
  assert.deepEqual(r.observaciones.map(o => o.corriente_A), [0, 1, 0, 1]);
  assert.deepEqual(r.observaciones.map(o => o.t_s), [0.25, 0.75, 1.25, 1.75]);
  assert.deepEqual(r.observaciones.map(o => o.decision), [0, 1, 0, 1]);
  assert.deepEqual(r.metricas, {n: 4, errores: 0, ber: 0});
  assert.deepEqual(r.histograma.map(b => b.n), [2, 0, 0, 0, 0, 0, 0, 2]);
  const viajero = Optica.calcular({...Optica.INICIAL, ...ideal, d_m: 10});
  cerca(viajero.observaciones[0].t_s, 0.25 + 10 * Optica.INICIAL.indice / 299792458);
});

test('ausencia de señal deja observaciones pero no decisiones ni BER ficticia', () => {
  for (const bloqueo of [{alineacion: 0}, {semiFov_deg: 0, incidencia_deg: 5}, {d_m: 1e6}, {apertura_m2: 0}, {responsividad_A_W: 0}]) {
    const r = Optica.calcular({...Optica.INICIAL, ...ideal, ...bloqueo});
    assert.equal(r.metricas, null);
    assert.equal(r.umbral_A, null);
    assert.ok(r.observaciones.every(o => o.decision === null && o.corriente_A === 0));
    assert.deepEqual(r.histograma, [{desde_A: 0, hasta_A: 0, n: 4}]);
  }
  const ruidoSolo = Optica.calcular({...Optica.INICIAL, ...ideal, alineacion: 0, varianza_A2: 1});
  assert.equal(ruidoSolo.metricas, null);
  assert.ok(ruidoSolo.observaciones.some(o => o.corriente_A !== 0));
  assert.equal(ruidoSolo.histograma.reduce((n, b) => n + b.n, 0), 4);
});

test('el ruido eléctrico exige varianza explícita y reproduce las observaciones por semilla', () => {
  const c = {...Optica.INICIAL, ...ideal, varianza_A2: 4, semilla: 0};
  const ruido = Optica.calcular(c);
  const primerNormal = Math.sqrt(-2 * Math.log((1013904223 + 0.5) / 2**32)) * Math.cos(2 * Math.PI * (1196435762 + 0.5) / 2**32);
  cerca(ruido.observaciones[0].corriente_A, 2 * primerNormal);
  cerca(Optica.calcular({...c, varianza_A2: 1}).observaciones[0].corriente_A, primerNormal);
  assert.deepEqual(Optica.calcular(c), ruido);
  assert.notDeepEqual(Optica.calcular({...c, semilla: 1}).observaciones, ruido.observaciones);
  const errores = ruido.observaciones.filter(o => Number(o.bit) !== Number(o.corriente_A >= ruido.umbral_A)).length;
  assert.ok(errores > 0);
  assert.deepEqual(ruido.metricas, {n: 4, errores, ber: errores / 4});
  for (const varianza_A2 of [undefined, -1, Infinity]) assert.throws(() => Optica.calcular({...c, varianza_A2}), /varianza/i);
  assert.throws(() => Optica.calcular({...c, semilla: -1}), /semilla/i);
});

test('las guardas rechazan entradas ópticas inválidas sin procesar bloques desmesurados', () => {
  for (const c of [{potencia_W: -1}, {divergencia_deg: 90}, {d_m: Infinity}, {radioInicial_m: 0},
    {bits: '10 1'}, {bits: '0'.repeat(4097)}, {bits: ''}]) assert.throws(() => Optica.calcular({...Optica.INICIAL, ...c}));
  assert.equal(Optica.calcular({...Optica.INICIAL, bits: '1'.repeat(4096)}).metricas.n, 4096);
});
