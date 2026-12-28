// P4-01: el medio compartido conserva el borrador y el último resultado aplicado.
const InterfazOptica = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const CAMPOS = {
    lambda_nm:'lambdaOptica', a_m_inv:'aOptica', b_m_inv:'bOptica', d_m:'distanciaOptica',
    radioInicial_m:'radioOptico', divergencia_deg:'divergenciaOptica', apertura_m2:'aperturaOptica',
    alineacion:'alineacionOptica', incidencia_deg:'incidenciaOptica', semiFov_deg:'fovOptico',
    indice:'indiceOptico', potencia_W:'potenciaOptica', responsividad_A_W:'responsividadOptica',
    tasa_bps:'tasaOptica', varianza_A2:'varianzaOptica', semilla:'semillaOptica', bits:'bitsOpticos'
  };
  const formato = n => n.toPrecision(6);

  function leerCampos() {
    return Object.fromEntries(Object.entries(CAMPOS).map(([campo, id]) => {
      const v = $(id).value;
      return [campo, campo === 'bits' ? v : v === '' ? null : Number(v)];
    }));
  }

  function mostrarProcedencia(c) {
    $('perfilOptico').value = c.presetId;
    $('procedenciaOptica').textContent = EnlaceOptico.procedencia(c);
  }

  function leerBorrador(anterior) {
    const campos = leerCampos();
    if (campos.lambda_nm !== anterior.lambda_nm) {
      campos.a_m_inv = null;
      campos.b_m_inv = null;
    }
    const p = EnlaceOptico.PRESETS[anterior.presetId];
    const conservaPreset = p && ['lambda_nm', 'a_m_inv', 'b_m_inv'].every(c => p[c] === campos[c]);
    return {...campos, lambdaCoeficientes_nm:campos.lambda_nm, presetId:conservaPreset ? anterior.presetId : 'personalizado'};
  }

  function render(c, r) {
    const m = r.metricas;
    const ruido = c.varianza_A2 === 0 ? 'sin ruido eléctrico' : `ruido eléctrico σ²=${formato(c.varianza_A2)} A², semilla ${c.semilla}`;
    const evaluacion = m ? `Umbral ${formato(r.umbral_A)} A; errores ${m.errores}/${m.n}; BER del paquete ${formato(m.ber)}.`
      : 'Sin señal útil: umbral, decisiones y BER no disponibles.';
    $('resumenOptico').textContent = `λ=${c.lambda_nm} nm · ${r.procedencia} a=${c.a_m_inv}, b=${c.b_m_inv}, κ=${formato(r.kappa_m_inv)} m⁻¹. `
      + `Haz de radio ${formato(r.radio_m)} m; Ggeo=${formato(r.gGeo)}; alineación ${c.alineacion}; `
      + `FOV ${r.dentroFov ? 'admite' : 'bloquea'} (incidencia ${c.incidencia_deg}°, semi-FOV ${c.semiFov_deg}°); G=${formato(r.gTotal)}. `
      + `T=${formato(r.transmision)}; Pr₁=${formato(r.prUno_W)} W; I₁=${formato(r.iUno_A)} A; `
      + `latencia geométrica ${formato(r.latencia_s)} s. OOK NRZ IM/DD a ${c.tasa_bps} bit/s; ${ruido}. ${evaluacion}`;
    const filas = r.observaciones.slice(0, 16).map((o, i) => `<tr><th scope="row">${i+1}</th><td>${o.bit}</td>`
      + `<td>${formato(o.t_s)}</td><td>${formato(o.pr_W)}</td><td>${formato(o.corriente_A)}</td><td>${o.decision ?? '—'}</td></tr>`);
    $('observacionesOpticas').innerHTML = `<table><caption>Primeras ${filas.length} de ${r.observaciones.length} observaciones</caption>`
      + '<thead><tr><th scope="col">Orden</th><th scope="col">Bit TX</th><th scope="col">Tiempo RX [s]</th><th scope="col">Pr [W]</th>'
      + `<th scope="col">Corriente observada [A]</th><th scope="col">Decisión</th></tr></thead><tbody>${filas.join('')}</tbody></table>`;
    const barras = r.histograma.map((b, i) => `<tr><th scope="row">[${formato(b.desde_A)}, ${formato(b.hasta_A)}`
      + `${i === r.histograma.length - 1 ? ']' : ')'}</th><td>${b.n} `
      + `<progress aria-hidden="true" max="${r.observaciones.length}" value="${b.n}"></progress></td></tr>`);
    $('histogramaOptico').innerHTML = '<table><caption>Histograma de corriente observada</caption><thead><tr>'
      + `<th scope="col">Intervalo [A]</th><th scope="col">Observaciones</th></tr></thead><tbody>${barras.join('')}</tbody></table>`;
  }

  function iniciar(leerEstado, guardarEstado, activo) {
    const inicial = {...EnlaceOptico.INICIAL};
    guardarEstado({tipo:'optico', borrador:inicial, aplicada:null, resultado:null});
    $('perfilOptico').replaceChildren(...Object.entries(EnlaceOptico.PRESETS).map(([id,p]) => new Option(p.nombre,id)),
      new Option('Coeficientes propios', 'personalizado'));
    for (const [campo, id] of Object.entries(CAMPOS)) $(id).value = String(inicial[campo]);
    mostrarProcedencia(inicial);

    function guardarBorrador(nuevo) {
      const anterior = leerEstado();
      guardarEstado({...anterior, borrador:nuevo});
      if (nuevo.lambda_nm !== anterior.borrador.lambda_nm && nuevo.presetId === 'personalizado') {
        $('aOptica').value = '';
        $('bOptica').value = '';
      }
      mostrarProcedencia(nuevo);
      $('avisoOptico').textContent = anterior.aplicada
        ? 'Borrador sin aplicar. Se conserva el último resultado aplicado.' : 'Borrador sin aplicar.';
    }

    $('perfilOptico').addEventListener('change', () => {
      if (!activo()) return;
      const id = $('perfilOptico').value;
      const c = leerBorrador(leerEstado().borrador);
      const p = EnlaceOptico.PRESETS[id];
      if (p) {
        for (const campo of ['lambda_nm', 'a_m_inv', 'b_m_inv']) $(CAMPOS[campo]).value = String(p[campo]);
        guardarBorrador({...c, presetId:id, lambda_nm:p.lambda_nm, lambdaCoeficientes_nm:p.lambda_nm,
          a_m_inv:p.a_m_inv, b_m_inv:p.b_m_inv});
      } else guardarBorrador({...c, presetId:'personalizado'});
    });
    for (const id of Object.values(CAMPOS)) $(id).addEventListener('input', () => {
      if (activo()) guardarBorrador(leerBorrador(leerEstado().borrador));
    });

    $('aplicarOptico').addEventListener('click', () => {
      if (!activo()) return false;
      const c = leerBorrador(leerEstado().borrador);
      guardarBorrador(c);
      let resultado;
      try { resultado = EnlaceOptico.calcular(c); }
      catch (error) {
        $('avisoOptico').textContent += ` No se aplicó: ${error.message}`;
        return false;
      }
      guardarEstado({...leerEstado(), aplicada:Object.freeze({...c}), resultado});
      render(c, resultado);
      $('avisoOptico').textContent = 'Configuración aplicada. El resultado corresponde al enlace sintético.';
      return true;
    });
  }

  return {iniciar};
})();
