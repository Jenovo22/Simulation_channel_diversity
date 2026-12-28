// P4-01: enlace escalar de intensidad, sin dependencias de acústica ni de I/Q.
const EnlaceOptico = (() => {
  'use strict';
  const C_VACIO = 299792458;
  const LAMBDA_PRESET = 532;
  const MAX_BITS = 4096;
  const BINS = 8;
  const UINT32 = 2**32;
  const preset = (nombre, a_m_inv, b_m_inv) => Object.freeze({nombre, lambda_nm:LAMBDA_PRESET, a_m_inv, b_m_inv});
  const PRESETS = Object.freeze({
    'marina-muy-clara':preset('Marina muy clara', 0.053, 0.003),
    'oceano-claro':preset('Océano claro', 0.069, 0.080),
    costera:preset('Costera', 0.088, 0.216),
    'puerto-turbio':preset('Puerto turbio', 0.295, 1.875)
  });
  const INICIAL = Object.freeze({presetId:'marina-muy-clara', lambda_nm:LAMBDA_PRESET, lambdaCoeficientes_nm:LAMBDA_PRESET,
    a_m_inv:0.053, b_m_inv:0.003, d_m:10, radioInicial_m:0.01, divergencia_deg:0.5, apertura_m2:0.04,
    alineacion:1, incidencia_deg:0, semiFov_deg:20, indice:1.33, potencia_W:0.01, responsividad_A_W:0.5,
    tasa_bps:1000, bits:'01011001', varianza_A2:0, semilla:42});

  function procedencia(c) {
    const p = Object.hasOwn(PRESETS,c.presetId) ? PRESETS[c.presetId] : null;
    return p ? `${p.nombre} · Preset del plan no calibrado, solo a 532 nm.`
      : 'Supuestos personalizados para la λ declarada; no son mediciones.';
  }

  function validar(c) {
    const rango = (valor, nombre, min, max, excluyeMin = false, excluyeMax = false) => {
      if (!Number.isFinite(valor) || valor < min || valor > max || (excluyeMin && valor === min) || (excluyeMax && valor === max))
        throw new RangeError(`${nombre}: indique un valor finito en ${excluyeMin?'(':'['}${min}, ${max}${excluyeMax?')':']'}.`);
    };
    rango(c.lambda_nm, 'Longitud de onda [nm]', 0, 1e6, true);
    if (c.presetId !== 'personalizado') {
      const p = Object.hasOwn(PRESETS,c.presetId) ? PRESETS[c.presetId] : null;
      if (!p) throw new Error('Preset óptico desconocido.');
      if (c.lambda_nm !== p.lambda_nm || c.a_m_inv !== p.a_m_inv || c.b_m_inv !== p.b_m_inv)
        throw new Error('El preset solo admite su par nominal a 532 nm. Use coeficientes propios para editarlo.');
    }
    if (c.lambdaCoeficientes_nm !== c.lambda_nm) throw new Error('Indique coeficientes correspondientes a λ.');
    rango(c.a_m_inv, 'Coeficiente de absorción [m⁻¹]', 0, 1e6);
    rango(c.b_m_inv, 'Coeficiente de dispersión [m⁻¹]', 0, 1e6);
    rango(c.d_m, 'Distancia [m]', 0, 1e6);
    rango(c.radioInicial_m, 'Radio inicial [m]', 1e-12, 1e6);
    rango(c.divergencia_deg, 'Semiángulo de divergencia [°]', 0, 90, false, true);
    rango(c.apertura_m2, 'Área de apertura [m²]', 0, 1e6);
    rango(c.alineacion, 'Alineación', 0, 1);
    rango(c.incidencia_deg, 'Incidencia [°]', 0, 90);
    rango(c.semiFov_deg, 'Semi-FOV [°]', 0, 90);
    rango(c.indice, 'Índice de refracción', 1, 10);
    rango(c.potencia_W, 'Potencia TX del nivel 1 [W]', 0, 1e6);
    rango(c.responsividad_A_W, 'Responsividad [A/W]', 0, 1e6);
    rango(c.tasa_bps, 'Tasa [bit/s]', 1, 1e9);
    rango(c.varianza_A2, 'Varianza eléctrica por observación [A²]', 0, 1e6);
    if (c.varianza_A2 > 0 && (!Number.isInteger(c.semilla) || c.semilla < 0 || c.semilla >= UINT32))
      throw new Error('Semilla de ruido: indique un entero de 0 a 4294967295.');
    if (typeof c.bits !== 'string' || !c.bits.length || c.bits.length > MAX_BITS || /[^01]/.test(c.bits))
      throw new Error(`Bits: indique entre 1 y ${MAX_BITS} ceros y unos sin espacios.`);
  }

  function crearRuido(varianza, estado) {
    if (varianza === 0) return () => 0;
    const sigma = Math.sqrt(varianza);
    function uniforme() {
      estado = (Math.imul(1664525, estado) + 1013904223) >>> 0;
      return (estado + 0.5) / UINT32;
    }
    return () => sigma * Math.sqrt(-2 * Math.log(uniforme())) * Math.cos(2 * Math.PI * uniforme());
  }

  function histograma(observaciones) {
    const valores = observaciones.map(o => o.corriente_A);
    const min = Math.min(...valores), max = Math.max(...valores);
    if (min === max) return [{desde_A:min, hasta_A:max, n:valores.length}];
    const delta = max - min;
    const bins = Array.from({length:BINS}, (_, i) => ({desde_A:min + delta * (i / BINS),
      hasta_A:i === BINS - 1 ? max : min + delta * ((i + 1) / BINS), n:0}));
    for (const valor of valores) bins[Math.min(BINS - 1, Math.floor((valor - min) / delta * BINS))].n++;
    return bins;
  }

  function calcular(c) {
    validar(c);
    const kappa_m_inv = c.a_m_inv + c.b_m_inv;
    const transmision = Math.exp(-kappa_m_inv * c.d_m);
    const radio_m = c.radioInicial_m + c.d_m * Math.tan(c.divergencia_deg * (Math.PI / 180));
    const gGeo = Math.min(1, c.apertura_m2 / (Math.PI * radio_m**2));
    const dentroFov = c.incidencia_deg <= c.semiFov_deg;
    const gTotal = dentroFov ? gGeo * c.alineacion : 0;
    const prUno_W = c.potencia_W * gTotal * transmision;
    const latencia_s = c.d_m * c.indice / C_VACIO;
    const iUno_A = c.responsividad_A_W * prUno_W;
    const umbral_A = iUno_A / 2 || null;
    const ruido = crearRuido(c.varianza_A2, c.semilla);
    let errores = 0;
    const observaciones = Array.from(c.bits, (valor, i) => {
      const bit = Number(valor);
      const pr_W = bit * prUno_W;
      const corriente_A = bit * iUno_A + ruido();
      const decision = umbral_A === null ? null : Number(corriente_A >= umbral_A);
      if (decision !== null && decision !== bit) errores++;
      return {bit, t_s:latencia_s + (i + 0.5) / c.tasa_bps, pr_W, corriente_A, decision};
    });
    const n = observaciones.length;
    return {procedencia:procedencia(c), metadatosMedicion:null, kappa_m_inv, transmision, radio_m,
      gGeo, dentroFov, gTotal, prUno_W, latencia_s, iUno_A, umbral_A, observaciones,
      histograma:histograma(observaciones), metricas:umbral_A === null ? null : {n, errores, ber:errores / n}};
  }

  return {INICIAL, PRESETS, procedencia, calcular};
})();
if (typeof module !== 'undefined') module.exports = EnlaceOptico;
