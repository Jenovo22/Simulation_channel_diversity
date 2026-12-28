const test = require('node:test');
const assert = require('node:assert/strict');
const GeometriaAcuatica = require('./geometria-acuatica');

test('proyecta TX y RX con el marco y escalas preregistrados', () => {
  const p = GeometriaAcuatica.proyectar({ H: 20, R: 40, zTX: 4, zRX: 8 });
  assert.deepEqual(p.tx, { x: 70, y: 105.6 });
  assert.deepEqual(p.rx, { x: 502, y: 155.2 });
  assert.equal(p.exageracionVertical, (248 / 20) / (540 / 50));
});

test('proyecta R con la escala horizontal congelada del gesto', () => {
  const p = GeometriaAcuatica.proyectar({ H: 20, R: 41.25, zTX: 4, zRX: 9 }, 50);
  assert.equal(p.rx.x, 515.5);
  assert.ok(Math.abs(p.rx.y - 167.6) <= 16 * Number.EPSILON * 167.6);
  assert.equal(p.xMax, 50);
});

test('detecta proyecciones no representables sin imponer una distancia física máxima', () => {
  const extremo = { H: 20, R: 1.6e308, zTX: 4, zRX: 8 };
  assert.equal(GeometriaAcuatica.esValida(extremo), true);
  assert.equal(GeometriaAcuatica.esRepresentable(extremo), false);
});

test('convierte coordenadas cliente a viewBox usando el rectángulo renderizado', () => {
  assert.deepEqual(GeometriaAcuatica.desdeCliente(170, 110,
    { left: 10, top: 20, width: 320, height: 180 }), { x: 320, y: 180 });
});

test('valida geometría estricta y rechaza posiciones sin clamping', () => {
  for (const v of [
    { H: 0, R: 1, zTX: 0.5, zRX: 0.5 },
    { H: 10, R: 1, zTX: 0, zRX: 5 },
    { H: 10, R: 1, zTX: 5, zRX: 10 },
    { H: 10, R: Infinity, zTX: 5, zRX: 5 }
  ]) assert.equal(GeometriaAcuatica.esValida(v), false);
  assert.equal(GeometriaAcuatica.esValida({ H: 10, R: 1, zTX: 0.1, zRX: 9.9 }), true);
});

test('calcula deltas de arrastre con escala congelada y conserva TX como x de referencia', () => {
  assert.deepEqual(GeometriaAcuatica.desdeArrastre(
    { H: 20, R: 40, zTX: 4, zRX: 8 }, 'rx', { dx: 13.5, dy: 12.4, escalaR: 50 }),
  { H: 20, R: 41.25, zTX: 4, zRX: 9 });
  assert.deepEqual(GeometriaAcuatica.desdeArrastre(
    { H: 20, R: 40, zTX: 4, zRX: 8 }, 'tx', { dx: 100, dy: -12.4, escalaR: 50 }),
  { H: 20, R: 40, zTX: 3, zRX: 8 });
});

test('aplica pasos de teclado de un metro solo al eje permitido por sensor', () => {
  assert.deepEqual(GeometriaAcuatica.desdeTecla(
    { H: 20, R: 40, zTX: 4, zRX: 8 }, 'rx', 'ArrowLeft'),
  { H: 20, R: 39, zTX: 4, zRX: 8 });
  assert.deepEqual(GeometriaAcuatica.desdeTecla(
    { H: 20, R: 40, zTX: 4, zRX: 8 }, 'tx', 'ArrowDown'),
  { H: 20, R: 40, zTX: 5, zRX: 8 });
  assert.equal(GeometriaAcuatica.desdeTecla(
    { H: 20, R: 40, zTX: 4, zRX: 8 }, 'tx', 'ArrowLeft'), null);
});
