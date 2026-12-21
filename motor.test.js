const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('./motor');
const cerca = (a,b) => assert.ok(Math.abs(a-b) < 1e-12, `${a} ≠ ${b}`);

for (const [nombre, cantidad, energia] of [['QPSK',6,2], ['8-QAM',4,6], ['16-QAM',3,10]]) {
  const r = M.ejecutar('101100011101', nombre);
  test(`P01 y P03 ideal · ${nombre}`, () => {
    assert.equal(r.trazas.length, cantidad);
    assert.equal(r.rx, '101100011101');
    assert.equal(r.ber, 0); assert.equal(r.ser, 0);
  });
  test(`P02 · alfabeto completo ${nombre}`, () => {
    assert.equal(r.media, energia);
    cerca(r.tabla.reduce((s,p) => s+Math.hypot(...p.x)**2, 0)/r.tabla.length, 1);
    let minimo = Infinity, vecinos = 0;
    for (const a of r.tabla) for (const b of r.tabla) {
      if (a === b) continue;
      minimo = Math.min(minimo, Math.hypot(a.x[0]-b.x[0], a.x[1]-b.x[1]));
      if (Math.abs(a.iq[0]-b.iq[0])+Math.abs(a.iq[1]-b.iq[1]) === 2) {
        vecinos++;
        assert.equal([...a.bits].filter((v,i) => v !== b.bits[i]).length, 1);
      }
    }
    cerca(minimo, 2/Math.sqrt(energia));
    assert.equal(vecinos, {QPSK:8,'8-QAM':20,'16-QAM':48}[nombre]);
  });
}
test('Orientación de las tablas y validación de la fuente', () => {
  assert.deepEqual(M.mapear('10'), [1,-1]); assert.deepEqual(M.mapear('101'), [3,-1]);
  assert.deepEqual(M.mapear('0010'), [-3,-3]);
  for (const bits of ['', '101x','1','0'.repeat(242)]) assert.throws(() => M.ejecutar(bits,'QPSK'));
});
