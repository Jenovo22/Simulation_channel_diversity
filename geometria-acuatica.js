// Transformaciones puras del marco geométrico de edición; no describe propagación.
const GeometriaAcuatica = (() => {
  'use strict';
  const VISTA = Object.freeze({ width: 640, height: 360, x0: 70, x1: 610, y0: 56, y1: 304 });
  const ancho = VISTA.x1 - VISTA.x0;
  const alto = VISTA.y1 - VISTA.y0;
  const escalaR = R => Math.max(1, 1.25 * R);

  function esValida(v) {
    return Boolean(v && Number.isFinite(v.H) && v.H > 0 && Number.isFinite(v.R) && v.R > 0
      && Number.isFinite(v.zTX) && v.zTX > 0 && v.zTX < v.H
      && Number.isFinite(v.zRX) && v.zRX > 0 && v.zRX < v.H);
  }

  function proyectar(v, xMaxVista = null) {
    if (!esValida(v)) throw new RangeError('La geometría requiere H>0, R>0 y 0<zTX,zRX<H.');
    if (xMaxVista !== null && (!Number.isFinite(xMaxVista) || xMaxVista <= 0)) throw new RangeError('La escala horizontal de la vista debe ser finita y positiva.');
    const xMax = xMaxVista ?? escalaR(v.R);
    const horizontalPorMetro = ancho / xMax;
    const verticalPorMetro = alto / v.H;
    return {
      tx: { x: VISTA.x0, y: VISTA.y0 + (v.zTX / v.H) * alto },
      rx: { x: VISTA.x0 + (v.R / xMax) * ancho, y: VISTA.y0 + (v.zRX / v.H) * alto },
      superficie: VISTA.y0,
      fondo: VISTA.y1,
      xMax,
      exageracionVertical: verticalPorMetro / horizontalPorMetro
    };
  }

  function desdeCliente(clientX, clientY, rect) {
    if (!rect || !Number.isFinite(rect.width) || !Number.isFinite(rect.height) || rect.width <= 0 || rect.height <= 0) {
      throw new RangeError('El rectángulo visible del diagrama no tiene tamaño válido.');
    }
    return {
      x: ((clientX - rect.left) / rect.width) * VISTA.width,
      y: ((clientY - rect.top) / rect.height) * VISTA.height
    };
  }

  function desdeArrastre(v, sensor, { dx, dy, escalaR: frozenScale }) {
    if (!['tx', 'rx'].includes(sensor) || !Number.isFinite(dx) || !Number.isFinite(dy)
      || !Number.isFinite(frozenScale) || frozenScale <= 0) throw new TypeError('Arrastre geométrico inválido.');
    const depthDelta = dy * v.H / alto;
    const next = { ...v };
    if (sensor === 'tx') next.zTX += depthDelta;
    else { next.R += dx * frozenScale / ancho; next.zRX += depthDelta; }
    return next;
  }

  function desdeTecla(v, sensor, key) {
    const next = { ...v };
    const step = 1;
    if (sensor === 'tx') {
      if (key === 'ArrowUp') next.zTX -= step;
      else if (key === 'ArrowDown') next.zTX += step;
      else return null;
    } else if (sensor === 'rx') {
      if (key === 'ArrowUp') next.zRX -= step;
      else if (key === 'ArrowDown') next.zRX += step;
      else if (key === 'ArrowLeft') next.R -= step;
      else if (key === 'ArrowRight') next.R += step;
      else return null;
    } else return null;
    return next;
  }

  return Object.freeze({ VISTA, esValida, escalaHorizontal: escalaR, proyectar, desdeCliente, desdeArrastre, desdeTecla });
})();
if (typeof module !== 'undefined') module.exports = GeometriaAcuatica;
