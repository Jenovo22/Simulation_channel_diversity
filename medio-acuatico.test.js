const test = require('node:test');
const assert = require('node:assert/strict');
const Medio = require('./medio-acuatico');

test('configuración discriminada conserva el borrador convencional al cambiar de medio', () => {
  const original = { formato: 'QPSK', bits: '101100011101', semilla: '42', modo: 'didactico' };
  let estado = Medio.crearEstado(original);
  assert.equal(estado.medioActivo, 'convencional');
  assert.equal(estado.configuracion.tipo, 'convencional');
  estado = Medio.actualizarConvencional(estado, { ...original, bits: '0011' });
  estado = Medio.cambiarMedio(estado, 'acustico');
  assert.equal(estado.configuracion.tipo, 'acustico');
  estado = Medio.cambiarMedio(estado, 'convencional');
  assert.equal(estado.configuracion.borrador.bits, '0011');
  assert.equal(estado.configuracion.aplicada.bits, original.bits);
});

test('los cinco presets sintéticos tienen procedencia, valores editables y profundidad coherente', () => {
  const ids = Object.keys(Medio.PRESETS);
  assert.deepEqual(ids, ['rio', 'lago', 'mar-costero', 'oceano-profundo', 'estuario']);
  for (const id of ids) {
    const preset = Medio.PRESETS[id];
    assert.match(preset.procedencia, /sintético/i);
    assert.ok(preset.valores.H > 0);
    assert.ok(preset.valores.zTX > 0 && preset.valores.zTX < preset.valores.H);
    assert.ok(preset.valores.zRX > 0 && preset.valores.zRX < preset.valores.H);
    assert.ok(preset.valores.R > 0);
  }
  assert.ok(Medio.CAMPOS_FUTUROS.length > 0);
  assert.ok(Medio.CAMPOS_FUTUROS.every(c => c.estado === 'futuro/configuración'));
});

test('editar un preset conserva su procedencia base y requiere reset explícito', () => {
  let estado = Medio.crearEstado({});
  estado = Medio.seleccionarPreset(estado, 'lago');
  const base = estado.acustico.borrador.valores.H;
  estado = Medio.editarAcuatico(estado, { H: base + 2 });
  assert.equal(estado.acustico.borrador.presetId, 'personalizado');
  assert.equal(estado.acustico.borrador.basePresetId, 'lago');
  assert.equal(estado.acustico.borrador.modificado, true);
  assert.match(estado.acustico.borrador.procedencia, /lago/i);
  estado = Medio.restablecerPreset(estado);
  assert.equal(estado.acustico.borrador.valores.H, base);
  assert.equal(estado.acustico.borrador.presetId, 'lago');
  assert.equal(estado.acustico.borrador.modificado, false);
});

test('aplicar configuración válida separa borrador y aplicada; inválidos no pisan aplicada', () => {
  let estado = Medio.crearEstado({});
  let resultado = Medio.aplicarAcuatico(estado);
  assert.equal(resultado.ok, true);
  estado = resultado.estado;
  const aplicada = structuredClone(estado.acustico.aplicada);
  estado = Medio.editarAcuatico(estado, { T: 36 });
  resultado = Medio.aplicarAcuatico(estado);
  assert.equal(resultado.ok, false);
  assert.ok(resultado.errores.includes('T'));
  assert.deepEqual(resultado.estado.acustico.aplicada, aplicada);
});

test('validador respeta límites acústicos y profundidad estrictamente interior', () => {
  const base = Medio.PRESETS.rio.valores;
  assert.deepEqual(Medio.validarValores(base), []);
  assert.ok(Medio.validarValores({ ...base, zRX: base.H }).includes('zRX'));
  assert.ok(Medio.validarValores({ ...base, f_kHz: 0 }).includes('f_kHz'));
  assert.ok(Medio.validarValores({ ...base, S: 50 }).includes('S'));
  assert.ok(Medio.validarValores({ ...base, S: 35, pH: 7 }).includes('pH'));
  assert.ok(Medio.validarValores({ ...base, T: NaN }).includes('T'));
});

test('validación rechaza profundidad Coppens representativa fuera de dominio sin límite silencioso por H', () => {
  const base = Medio.PRESETS.rio.valores;
  assert.ok(Medio.validarValores({ ...base, H: 10000, zTX: 5000, zRX: 6000 }).includes('z_representativa'));
  assert.deepEqual(Medio.validarValores({ ...base, H: 5000, zTX: 3500, zRX: 4500 }), []);
});


test('validación geométrica no hereda errores de parámetros físicos ajenos', () => {
  const base = Medio.PRESETS.rio.valores;
  assert.deepEqual(Medio.validarGeometria({ ...base, T: 36, pH: NaN, R: 101 }), []);
  assert.ok(Medio.validarValores({ ...base, T: 36, pH: NaN, R: 101 }).includes('T'));
  assert.ok(Medio.validarGeometria({ ...base, zRX: base.H }).includes('zRX'));
});
