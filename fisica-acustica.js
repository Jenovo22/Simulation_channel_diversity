// Funciones escalares P1; sin UI, propagación ni simulación aleatoria.
const FisicaAcustica = (() => {
  'use strict';
  const exigirNumero = (nombre, valor, min, max) => {
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < min || valor > max) {
      throw new RangeError(`${nombre} debe ser un número finito entre ${min} y ${max}.`);
    }
  };
  const validarBase = ({ T, S, z_m, f_kHz }) => {
    exigirNumero('T [°C]', T, 0, 35);
    exigirNumero('S [ppt]', S, 0, 45);
    exigirNumero('z [m]', z_m, 0, 4000);
    exigirNumero('f [kHz]', f_kHz, 0.1, 1000);
  };

  function velocidadCoppens({ T, S, z_m }) {
    exigirNumero('T [°C]', T, 0, 35);
    exigirNumero('S [ppt]', S, 0, 45);
    exigirNumero('z [m]', z_m, 0, 4000);
    const t = T / 10;
    const D = z_m / 1000;
    const c0 = 1449.05 + 45.7 * t - 5.21 * t ** 2 + 0.23 * t ** 3
      + (1.333 - 0.126 * t + 0.009 * t ** 2) * (S - 35);
    const c = c0 + (16.23 + 0.253 * t) * D + (0.213 - 0.1 * t) * D ** 2
      + (0.016 + 0.0002 * (S - 35)) * (S - 35) * t * D;
    return { modelo: 'Coppens', c_mps: c, profundidad_m: z_m, profundidad_km: D, T_C: T, S_ppt: S };
  }

  function absorcionAcuatica({ T, S, pH, z_m, f_kHz }) {
    validarBase({ T, S, z_m, f_kHz });
    const D = z_m / 1000;
    const f = f_kHz;
    const alphaW = 0.00049 * f ** 2 * Math.exp(-(T / 27 + D / 17));
    const comun = { unidad: 'dB/km', profundidad_m: z_m, profundidad_km: D,
      T_C: T, S_ppt: S, f_kHz };
    if (S < 5) {
      return { ...comun, modelo: 'αW · aproximación viscosa de agua pura', rama: 'agua-dulce-aproximacion',
        alpha_b_db_km: 0, alpha_mg_db_km: 0, alpha_w_db_km: alphaW,
        alpha_total_db_km: alphaW,
        advertencia: 'Aproximación viscosa de agua pura; pH no interviene en esta rama. No es un modelo completo ni validado de río.' };
    }
    exigirNumero('pH', pH, 7.7, 8.3);
    const f1 = 0.78 * Math.sqrt(S / 35) * Math.exp(T / 26);
    const f2 = 42 * Math.exp(T / 17);
    const alphaB = 0.106 * f1 * f ** 2 / (f1 ** 2 + f ** 2) * Math.exp((pH - 8) / 0.56);
    const alphaMg = 0.52 * (1 + T / 43) * (S / 35) * f2 * f ** 2
      / (f2 ** 2 + f ** 2) * Math.exp(-D / 6);
    return { ...comun, modelo: 'Ainslie–McColm', rama: 'marina', pH,
      alpha_b_db_km: alphaB, alpha_mg_db_km: alphaMg, alpha_w_db_km: alphaW,
      alpha_total_db_km: alphaB + alphaMg + alphaW, advertencia: '' };
  }

  return { velocidadCoppens, absorcionAcuatica };
})();
if (typeof module !== 'undefined') module.exports = FisicaAcustica;
