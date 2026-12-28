const test = require('node:test');
const assert = require('node:assert/strict');
const Graficas = require('./graficas-acusticas');
const Fisica = require('./fisica-acustica');

const cercaIEEE = (actual, expected) => assert.ok(
  Math.abs(actual - expected) <= 16 * Number.EPSILON * Math.max(1, Math.abs(expected)),
  `esperado ${expected}; recibido ${actual}`
);

const aplicado = (cambios = {}) => ({ valores: {
  T: 20, S: 35, pH: 8, H: 100, R: 40, zTX: 4, zRX: 8, f_kHz: 20,
  ...cambios
} });

test('curvas Coppens muestrean el dominio inclusivo, conservan variables fijas y marcan la configuración', () => {
  const snapshot = aplicado();
  for (const [eje, count, min, max] of [
    ['T', 36, 0, 35], ['S', 46, 0, 45], ['z', 41, 0, 4000]
  ]) {
    const serie = Graficas.velocidad(snapshot, eje);
    assert.equal(serie.puntos.length, count);
    assert.equal(serie.puntos[0].x, min);
    assert.equal(serie.puntos.at(-1).x, max);
    assert.equal(serie.unidadX, eje === 'z' ? 'm' : eje === 'T' ? '°C' : 'ppt');
    assert.equal(serie.marcador.x, eje === 'T' ? 20 : eje === 'S' ? 35 : 6);
    for (const point of serie.puntos) {
      const args = { T: 20, S: 35, z_m: 6 };
      args[eje === 'z' ? 'z_m' : eje] = point.x;
      cercaIEEE(point.y, Fisica.velocidadCoppens(args).c_mps);
    }
    assert.ok(serie.puntos.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
  }
  assert.equal(snapshot.valores.T, 20);
  assert.throws(() => Graficas.velocidad(snapshot, 'f'));
});

test('curva α conserva kHz/entorno, componentes suman y fresca marca solo αW', () => {
  const marine = Graficas.absorcion(aplicado());
  assert.equal(marine.puntos.length, 46);
  assert.equal(marine.puntos[0].x, 0.1);
  assert.equal(marine.puntos.at(-1).x, 1000);
  assert.equal(marine.unidadX, 'kHz');
  assert.equal(marine.marcador.x, 20);
  for (const point of marine.puntos) {
    const expected = Fisica.absorcionAcuatica({ T: 20, S: 35, pH: 8, z_m: 6, f_kHz: point.x });
    cercaIEEE(point.alphaB, expected.alpha_b_db_km);
    cercaIEEE(point.alphaMg, expected.alpha_mg_db_km);
    cercaIEEE(point.alphaW, expected.alpha_w_db_km);
    cercaIEEE(point.total, expected.alpha_total_db_km);
  }
  const fresh = Graficas.absorcion(aplicado({ S: 0.1 }));
  assert.equal(fresh.rama, 'agua-dulce-aproximacion');
  assert.ok(fresh.puntos.every(p => p.alphaB === 0 && p.alphaMg === 0 && p.total === p.alphaW));
});

test('series no cambian el snapshot ni extrapolan rangos no calculables', () => {
  const snapshot = aplicado({ T: 36 });
  assert.throws(() => Graficas.velocidad(snapshot, 'S'));
  assert.throws(() => Graficas.absorcion(snapshot));
  assert.equal(snapshot.valores.T, 36);
});
