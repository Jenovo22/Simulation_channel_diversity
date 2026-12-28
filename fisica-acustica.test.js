const test = require('node:test');
const assert = require('node:assert/strict');
const Fisica = require('./fisica-acustica');

const cercano = (actual, esperado, tolerancia) => assert.ok(Math.abs(actual - esperado) <= tolerancia,
  `esperado ${esperado} ± ${tolerancia}; recibido ${actual}`);

test('Coppens reproduce los dos casos preregistrados con z local en metros', () => {
  cercano(Fisica.velocidadCoppens({ T: 20, S: 0, z_m: 5 }).c_mps, 1482.43553, 0.01);
  cercano(Fisica.velocidadCoppens({ T: 20, S: 35, z_m: 5 }).c_mps, 1521.53368, 0.01);
});

test('Coppens acepta extremos documentados e impide tipos, no finitos y extrapolación', () => {
  for (const input of [
    { T: 0, S: 0, z_m: 0 }, { T: 35, S: 45, z_m: 4000 }
  ]) assert.ok(Number.isFinite(Fisica.velocidadCoppens(input).c_mps));
  for (const input of [
    { T: -0.01, S: 0, z_m: 0 }, { T: 20, S: 45.01, z_m: 0 },
    { T: 20, S: 0, z_m: 4000.1 }, { T: '20', S: 0, z_m: 0 },
    { T: NaN, S: 0, z_m: 0 }, { T: 20, S: Infinity, z_m: 0 }
  ]) assert.throws(() => Fisica.velocidadCoppens(input));
});

test('Ainslie–McColm devuelve componentes marinos y reproduce referencia preregistrada', () => {
  const result = Fisica.absorcionAcuatica({ T: 20, S: 35, pH: 8, z_m: 5, f_kHz: 20 });
  assert.equal(result.modelo, 'Ainslie–McColm');
  assert.equal(result.unidad, 'dB/km');
  cercano(result.alpha_total_db_km, 2.45898, 0.001);
  cercano(result.alpha_w_db_km, 0.09342, 0.001);
  cercano(result.alpha_total_db_km,
    result.alpha_b_db_km + result.alpha_mg_db_km + result.alpha_w_db_km, 1e-12);
  assert.equal(result.profundidad_m, 5);
});

test('agua dulce selecciona solo la aproximación αW y no depende de pH', () => {
  const a = Fisica.absorcionAcuatica({ T: 20, S: 0.1, pH: NaN, z_m: 5, f_kHz: 20 });
  const b = Fisica.absorcionAcuatica({ T: 20, S: 0.1, pH: 12, z_m: 5, f_kHz: 20 });
  assert.equal(a.modelo, 'αW · aproximación viscosa de agua pura');
  assert.equal(a.rama, 'agua-dulce-aproximacion');
  assert.match(a.advertencia, /no.*río|río.*no/i);
  cercano(a.alpha_total_db_km, 0.09342, 0.001);
  assert.equal(a.alpha_total_db_km, b.alpha_total_db_km);
  assert.equal(a.alpha_b_db_km, 0);
  assert.equal(a.alpha_mg_db_km, 0);
});

test('frontera S=5 requiere rama marina y aplica dominio pH', () => {
  const result = Fisica.absorcionAcuatica({ T: 20, S: 5, pH: 8, z_m: 5, f_kHz: 20 });
  assert.equal(result.modelo, 'Ainslie–McColm');
  assert.throws(() => Fisica.absorcionAcuatica({ T: 20, S: 5, pH: NaN, z_m: 5, f_kHz: 20 }));
});

test('absorción valida kHz explícitamente, profundidad, finitud y dominio marino', () => {
  for (const input of [
    { T: 20, S: 35, pH: 8, z_m: 5, f_kHz: 20000 },
    { T: 20, S: 35, pH: 8, z_m: 4000.1, f_kHz: 20 },
    { T: 20, S: 35, pH: 7.69, z_m: 5, f_kHz: 20 },
    { T: Infinity, S: 35, pH: 8, z_m: 5, f_kHz: 20 },
    { T: 20, S: 5, pH: 8, z_m: 5, f_kHz: 0.099 }
  ]) assert.throws(() => Fisica.absorcionAcuatica(input));
});
