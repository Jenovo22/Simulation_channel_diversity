// Series calculadas desde snapshots aplicados y las APIs escalares P1.
const FisicaP1 = typeof module !== 'undefined' ? require('./fisica-acustica') : FisicaAcustica;
const GraficasAcusticas = (() => {
  'use strict';
  const COPPENS = { T: [0, 35, 36, '°C'], S: [0, 45, 46, 'ppt'], z: [0, 4000, 41, 'm'] };
  const finito = (valor, etiqueta) => {
    if (typeof valor !== 'number' || !Number.isFinite(valor)) throw new RangeError(`${etiqueta} debe ser finito.`);
  };
  const puntos = (min, max, count) => Array.from({ length: count }, (_, i) => ({
    x: i === count - 1 ? max : min + (max - min) * i / (count - 1)
  }));
  const valoresAplicados = snapshot => {
    const valores = snapshot?.valores;
    if (!valores) throw new TypeError('Se requiere una configuración aplicada.');
    return valores;
  };
  function velocidad(snapshot, eje) {
    const v = valoresAplicados(snapshot), regla = COPPENS[eje];
    if (!regla) throw new RangeError('Eje Coppens desconocido.');
    const z = (v.zTX + v.zRX) / 2;
    const fijo = { T: v.T, S: v.S, z_m: z };
    const samples = puntos(...regla.slice(0, 3));
    const serie = samples.map(p => {
      const args = { ...fijo, ...(eje === 'z' ? { z_m: p.x } : { [eje]: p.x }) };
      const salida = FisicaP1.velocidadCoppens(args);
      finito(salida.c_mps, 'c');
      return { x: p.x, y: salida.c_mps };
    });
    const markerX = eje === 'z' ? z : v[eje];
    const markerArgs = { ...fijo, ...(eje === 'z' ? { z_m: markerX } : { [eje]: markerX }) };
    const marcador = markerX >= regla[0] && markerX <= regla[1]
      ? { x: markerX, y: FisicaP1.velocidadCoppens(markerArgs).c_mps } : null;
    return { tipo: 'velocidad', modelo: 'Coppens', eje, unidadX: regla[3], unidadY: 'm/s',
      dominio: [regla[0], regla[1]], parametrosFijos: { ...fijo }, marcador, puntos: serie };
  }
  function absorcion(snapshot) {
    const v = valoresAplicados(snapshot), z = (v.zTX + v.zRX) / 2;
    const puntosF = puntos(0.1, 1000, 46).map(({ x }) => {
      const r = FisicaP1.absorcionAcuatica({ T: v.T, S: v.S, pH: v.pH, z_m: z, f_kHz: x });
      const point = { x, alphaB: r.alpha_b_db_km, alphaMg: r.alpha_mg_db_km,
        alphaW: r.alpha_w_db_km, total: r.alpha_total_db_km };
      for (const [name, value] of Object.entries(point)) finito(value, name);
      return point;
    });
    const marker = FisicaP1.absorcionAcuatica({ T: v.T, S: v.S, pH: v.pH, z_m: z, f_kHz: v.f_kHz });
    return { tipo: 'absorcion', modelo: marker.modelo, rama: marker.rama, advertencia: marker.advertencia,
      unidadX: 'kHz', unidadY: 'dB/km', dominio: [0.1, 1000],
      parametrosFijos: { T: v.T, S: v.S, pH: v.pH, z_m: z },
      marcador: { x: v.f_kHz, alphaB: marker.alpha_b_db_km, alphaMg: marker.alpha_mg_db_km,
        alphaW: marker.alpha_w_db_km, total: marker.alpha_total_db_km }, puntos: puntosF };
  }
  return { velocidad, absorcion };
})();
if (typeof module !== 'undefined') module.exports = GraficasAcusticas;
