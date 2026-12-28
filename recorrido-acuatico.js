// Adaptador docente: consume snapshots aplicados; nunca ejecuta los motores.
const RecorridoAcuatico = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let iniciado = false, paso = 0, simbolo = 0, medioAnterior = null, resultadoAnterior = null;
  const f = value => Number.isFinite(value) ? Number(value.toPrecision(6)).toString() : 'no disponible';
  const par = value => Array.isArray(value) ? value.map(f).join(' + j') : 'no disponible';
  const seleccionCompleta = [];
  const refrescarSelecciones = () => seleccionCompleta.forEach(([select,label])=>{label.textContent=select.selectedOptions[0]?.textContent||'';});
  const pendiente = 'Pendiente: aplique la configuración y ejecute el cálculo correspondiente. No se infieren datos del borrador.';

  function ficha(medio, estado, paquete, indice) {
    const optico = medio === 'optico', o = estado.optico, a = estado.acustico;
    const r = optico ? o.resultado : paquete?.resultado;
    const c = optico ? o.aplicada : paquete?.snapshot.p3;
    const p1 = paquete?.snapshot.p1.valores || a.aplicada?.valores;
    const k = optico ? 1 : {QPSK:2,'8-QAM':3,'16-QAM':4}[r?.format];
    const bits = optico ? c?.bits : r?.bits;
    const bit = bits?.slice(indice * k, (indice + 1) * k);
    const obs = optico ? r?.observaciones[indice] : null;
    const tx = r?.txSymbols?.[indice], rx = r?.rxSymbols?.[indice];
    const rows = optico ? [
      ['Fuente binaria', bits, 'Conservar la secuencia y el orden.', bit],
      ['Un bit por símbolo', bit, 'OOK NRZ: k=1; no se agrupa como QAM.', bit],
      ['Mapeo OOK', bit, '0 → potencia nula; 1 → potencia TX del nivel 1.', `${f(c?.potencia_W)} W para el nivel 1`],
      ['Intensidad, no I/Q', bit, 'No aplica: OOK IM/DD no usa I/Q ni una constelación QAM.', 'Potencia óptica real no negativa.'],
      ['Escala física', `${f(c?.potencia_W)} W`, 'No aplica la normalización del alfabeto QAM: se conserva la potencia física.', `${f(r?.prUno_W)} W en RX para 1`],
      ['Haz y apertura RX', `Apertura ${f(c?.apertura_m2)} m²`, 'Haz directo, alineación y FOV; no añade diversidad SIMO.', `Ggeo=${f(r?.gGeo)}; G=${f(r?.gTotal)}`],
      ['Pulso OOK NRZ', bit, 'No aplica RRC: símbolos de intensidad NRZ de duración 1/Rb.', `${f(c ? 1/c.tasa_bps : null)} s/bit`],
      ['Propagación óptica', `a=${f(c?.a_m_inv)}, b=${f(c?.b_m_inv)} m⁻¹`, 'Beer–Lambert: T=exp(−(a+b)d); no es el modelo acústico de rutas.', `T=${f(r?.transmision)}; latencia=${f(r?.latencia_s)} s`],
      ['Ruido eléctrico', `Varianza ${f(c?.varianza_A2)} A²`, 'Ruido por observación después de la conversión óptico-eléctrica.', `${f(obs?.corriente_A)} A`],
      ['Fotodetección', `${f(obs?.pr_W)} W`, 'I=responsividad·Pr + ruido; no se usa RRC RX.', `${f(obs?.corriente_A)} A`],
      ['Observación por bit', `Tasa ${f(c?.tasa_bps)} bit/s`, 'Una observación eléctrica por bit; no se simula sobremuestreo óptico.', `tRX=${f(obs?.t_s)} s`],
      ['Conocimiento del enlace', `I₁=${f(r?.iUno_A)} A`, 'Umbral asistido por el modelo; no se implementan pilotos ni CSI QAM.', `Umbral=${f(r?.umbral_A)} A`],
      ['Recepción directa', `${f(obs?.corriente_A)} A`, 'No aplica combinación multirrama ni ecualización QAM en este enlace óptico.', 'Una apertura RX; no se simula Alamouti.'],
      ['Decisión por umbral', `${f(obs?.corriente_A)} A`, `Comparar con umbral ${f(r?.umbral_A)} A; sin señal útil no se decide.`, obs?.decision == null ? 'Decisión no disponible.' : `Bit decidido: ${obs.decision}`],
      ['Demapeo OOK', obs?.decision == null ? 'Sin decisión' : String(obs.decision), 'La decisión binaria ya es el bit; no hay etiqueta Gray multibit.', obs?.decision == null ? 'No disponible' : String(obs.decision)],
      ['Bits recuperados', r?.metricas ? r.observaciones.map(x=>x.decision).join('') : 'Sin decisiones disponibles.', 'Concatenar decisiones disponibles, sin usar TX para corregirlas.', r?.metricas ? r.observaciones.map(x=>x.decision).join('') : 'Sin señal útil: no disponible'],
      ['Métricas ópticas', r?.metricas ? `${r.metricas.n} bits observados` : null, 'BER=errores/N del paquete, no predicción de campo.', r?.metricas ? `${r.metricas.errores}/${r.metricas.n}; BER=${f(r.metricas.ber)}` : 'BER no disponible.'],
      ['Evidencia y límites', r?.procedencia, 'Un paquete sintético no demuestra calibración ni ganancia experimental.', '0/N no prueba BER nula. Ver histograma y observaciones debajo.']
    ] : [
      ['Fuente de bits', bits, 'Secuencia del paquete aplicado; la referencia solo llega al evaluador.', bit],
      ['Agrupación', bits, `k=${k || 'pendiente'} bits/símbolo para ${r?.format || 'QAM pendiente'}.`, bit],
      ['Mapeo Gray', bit, 'Reutiliza el alfabeto Gray del motor; no recalcula al navegar.', par(tx)],
      ['Componentes I/Q', bit, 'Representación compleja de banda base, no dos antenas.', par(tx)],
      ['Normalización', par(tx), 'Energía media unitaria del alfabeto; las pérdidas físicas no se normalizan.', `Energía TX del paquete=${f(r?.energy?.tx)}`],
      ['Recursos TX/RX', p1 ? `R=${p1.R} m; zTX=${p1.zTX} m; zRX=${p1.zRX} m` : null, 'SIMO conserva TX y RX1; caminos reflejados no son receptores adicionales.', r ? `${r.branches?.length || 1} RX; energía TX fija.` : 'Aplique P1; la geometría editable aparece debajo.'],
      ['Pulso RRC TX', par(tx), 'Convolución a ritmo de muestra con RRC de energía unitaria.', r ? `Fs=${r.Fs} muestras/s; β=${r.beta}; span=${r.span}; ${r.pulse.length} coeficientes.` : null],
      ['Canal acústico', p1 ? `T=${p1.T} °C; S=${p1.S} ppt; f=${p1.f_kHz} kHz` : null, 'Coppens y absorción; rutas P2 con spreading, reflexión compleja y retardo fraccionario. La fase se aplica una sola vez.', r ? `${r.effectiveRoutes.length} rutas; α=${f(r.absorption_db_km)} dB/km.` : 'Vea modelos físicos y rutas debajo; ejecute P2 y después P3.'],
      ['Perturbaciones', r?.perturbaciones ? JSON.stringify(r.perturbaciones) : null, 'Fading, Doppler y ruido reproducibles; potencia relativa, no calibración acústica.', 'No se infieren perturbaciones a partir del nombre del perfil.'],
      ['Filtro adaptado RX', r ? `${r.Fs} muestras/s` : null, 'RRC RX aplicado a la forma de onda acústica recibida, no a una referencia ideal.', r ? `Retardo de grupo RX=${r.groupDelayRx_samples} muestras.` : null],
      ['Muestreo', r ? `Rs=${r.Rs}; sps=${r.sps}` : null, 'Alineación asistida al primer arribo; no sincronización ciega.', par(rx)],
      ['CSI', r?.receptor ? c?.receptor : null, 'CSI perfecta de modelo o pilotos estáticos; nunca se estima con el payload verdadero.', r?.receptor ? 'Vea estimación y supuestos del receptor debajo.' : 'Receptor opcional no ejecutado.'],
      ['Combinación y ecualización', r ? `${r.branches?.length || 1} RX` : null, 'SC/EGC/MRC solo planos o compensados; LS/MMSE de bloque bajo sus hipótesis.', r?.combinacion ? 'Comparación aplicada; consulte sus métricas debajo.' : 'Sin combinación aplicada; no se presupone MRC.'],
      ['Decisión QAM', par(rx), 'Distancia mínima a candidatos, sin corregir con bits TX.', r?.bitsRx?.slice(indice*k,(indice+1)*k)],
      ['Demapeo Gray', r?.bitsRx?.slice(indice*k,(indice+1)*k), 'La etiqueta del candidato devuelve los bits decididos.', r?.bitsRx?.slice(indice*k,(indice+1)*k)],
      ['Recuperación', r?.bitsRx, 'Conservar el orden del paquete y distinguir diagnóstico directo del receptor opcional.', r?.bitsRx],
      ['Métricas', r?.receptor ? 'Receptor opcional calculado' : null, 'Solo las métricas publicadas por el receptor son evidencia de su algoritmo; no se inventan BER/EVM.', r?.receptor ? Object.entries(r.receptor.metodos).map(([name,m])=>m.ber ? `${name}: errores ${m.ber.errores}/${m.ber.N}; BER=${f(m.ber.valor)}; EVM=${f(m.evm)}` : `${name}: ${m.motivo}`).join(' · ') : 'Active el receptor para obtener sus métricas; la decisión directa es diagnóstico.'],
      ['Contraste y límites', r ? `Paquete ${r.version}` : null, 'Barrido estático L/L−1 con presupuesto TX fijo; sin extrapolación de BER.', '0/N no prueba BER nula. Sin calibración de campo.']
    ];
    const [nombre,entrada,calculo,salida] = rows[paso];
    return {nombre,entrada:entrada ?? pendiente,calculo,salida:salida ?? pendiente,
      objetivo:optico ? ['Conservar una fuente binaria rastreable.','Asignar un bit a cada intervalo OOK.','Relacionar el bit con la intensidad transmitida.','Distinguir intensidad real de banda base compleja.','Conservar las unidades físicas de potencia.','Identificar haz, apertura y campo de visión.','Identificar la duración del pulso NRZ.','Separar atenuación del agua y geometría del haz.','Observar ruido eléctrico sin confundirlo con potencia óptica.','Convertir potencia recibida a corriente.','Identificar el instante de observación.','Explicitar el conocimiento de modelo usado por el umbral.','Identificar el receptor directo sin diversidad.','Decidir sin consultar la referencia TX.','Recuperar la etiqueta binaria.','Conservar el orden de las decisiones.','Informar errores/N solo cuando hay señal útil.','Distinguir evidencia sintética de validación experimental.'][paso] : Docente.etapas[paso][2],zona:Docente.etapas[paso][1],resultado:r,observacion:obs,tx,rx};
  }

  function visualizar(d, optico) {
    if (paso<3 || paso===14 || paso===15) return `<p>Entrada: ${Grafico.esc(d.entrada)}</p><p>→ ${Grafico.esc(d.calculo)} →</p><p>Salida: ${Grafico.esc(d.salida)}</p>`;
    if (!optico && paso===5) return `<p>${Grafico.esc(d.entrada)}</p><p>TX → ${Grafico.esc(d.salida)}</p><p>El diagrama editable y sus escalas se muestran en Medio, geometría y modelos físicos.</p>`;
    if (!optico && paso===7) return `<p>${Grafico.esc(d.entrada)}</p><p>${Grafico.esc(d.salida)}</p><p>Vea abajo el diagrama de rutas aplicado y la tabla de pérdidas, fase y retardo por camino.</p>`;
    if (!optico && [6,9,10].includes(paso) && d.resultado) {
      const samples=(paso===6?d.resultado.txSamples:paso===9?d.resultado.rxSamples:d.resultado.rxSymbols).slice(0,256);
      const scale=Math.max(1e-12,...samples.flat().map(Math.abs)),x=i=>20+i*580/Math.max(1,samples.length-1),y=v=>100-v*75/scale;
      const paths=[0,1].map((part)=>`<polyline points="${samples.map((z,i)=>`${x(i)},${y(z[part])}`).join(' ')}" fill="none" stroke="${part?'#7f56d9':'#087e8b'}"/>`).join('');
      return `<svg viewBox="0 0 620 210" role="img" aria-label="Primeras ${samples.length} observaciones I/Q de la etapa"><title>I verde, Q violeta; escala relativa ±${f(scale)}</title><path d="M20 100H600" stroke="#667085"/>${paths}</svg><p>Primeras ${samples.length} observaciones, I verde y Q violeta; escala ±${f(scale)} relativa. La tabla completa de recepción está debajo.</p>`;
    }
    if ([11,12,16,17].includes(paso)) return `<p>${Grafico.esc(d.entrada)}</p><p>${Grafico.esc(d.salida)}</p>`;
    const values = optico ? [d.observacion?.pr_W,d.observacion?.corriente_A] : [...(d.tx || []),...(d.rx || [])];
    if (!d.resultado) return '<p>No hay un paquete aplicado. Los resultados físicos disponibles se muestran debajo.</p>';
    // A text-equivalent accompanies each graphic; axes use independent declared units.
    if (optico) return `<p>Bit → potencia TX → agua y geometría → potencia RX → fotodetección → decisión.</p><p>Observación seleccionada: Pr=${f(values[0])} W; I=${f(values[1])} A. Potencia y corriente no comparten escala.</p>`;
    if (!d.tx || !d.rx) return '<p>Observación no disponible.</p>';
    const scale=Math.max(1e-12,...values.map(Math.abs)),x=v=>160+v/scale*100,y=v=>125-v/scale*100;
    return `<svg viewBox="0 0 320 250" role="img" aria-label="I/Q TX y RX del símbolo seleccionado"><title>Símbolo aplicado: círculo TX y cruz RX; escala relativa ${f(scale)}</title><path d="M40 125H280M160 20V230" stroke="#667085"/><circle cx="${x(d.tx[0])}" cy="${y(d.tx[1])}" r="7" fill="none" stroke="#155f47"/><path d="M${x(d.rx[0])-5} ${y(d.rx[1])-5}l10 10m-10 0l10 -10" stroke="#a54b0a"/><text x="270" y="145">I</text><text x="170" y="25">Q</text></svg><p>TX I/Q: ${Grafico.esc(par(d.tx))}; RX antes de decidir: ${Grafico.esc(par(d.rx))}. Escala ±${f(scale)} relativa.</p>`;
  }

  function actualizar() {
    if (!iniciado) return;
    refrescarSelecciones();
    const estado=InterfazAcuatica.estado, medio=estado.medioActivo;
    $('experimentoAcuatico').hidden=medio==='convencional';
    if(medio==='convencional') return;
    const optico=medio==='optico',paquete=Aplicacion.enlaceAcustico;
    const result=optico?estado.optico.resultado:paquete?.resultado;
    if(medio!==medioAnterior || result!==resultadoAnterior) {paso=0;simbolo=0;}
    medioAnterior=medio;resultadoAnterior=result;
    const count=optico?result?.observaciones.length:result?.txSymbols.length;
    $('simboloAcuatico').replaceChildren(...Array.from({length:count || 0},(_,i)=>new Option(String(i+1),String(i))));
    $('simboloAcuatico').value=String(simbolo);$('simboloAcuatico').disabled=!count;
    const stale=optico?JSON.stringify(estado.optico.borrador)!==JSON.stringify(estado.optico.aplicada):
      Boolean(paquete?.obsoleto || (estado.acustico.aplicada&&JSON.stringify(estado.acustico.borrador.valores)!==JSON.stringify(estado.acustico.aplicada.valores)));
    $('identidadAcuatica').textContent=`${optico?'Óptico · OOK NRZ IM/DD':'Acústico · QAM a ritmo de muestra'} · ${result?'Paquete aplicado':'Sin paquete aplicado'}${stale?' · OBSOLETO: la configuración actual difiere de la del resultado; se conserva el último resultado aplicado.':''}`;
    $('topologiaAcuatica').innerHTML=(optico?['Bits → OOK','Haz → Beer–Lambert','Fotodetección → umbral','Bits → evaluación']:['Bits → QAM → RRC TX','Rutas → pérdidas → perturbaciones','RRC RX → CSI → recepción','Bits → evaluación']).map(x=>`<span>${Grafico.esc(x)}</span>`).join('');
    $('cadenaAcuatica').innerHTML=Docente.etapas.map(([nombre,zona],i)=>`<button type="button" data-paso="${i}" data-zona="${zona}" aria-current="${i===paso?'step':'false'}">${i+1}. ${Grafico.esc(nombre)}</button>`).join('');
    const d=ficha(medio,estado,paquete,simbolo),esc=Grafico.esc;
    $('tituloEtapaAcuatica').textContent=`${paso+1}/18 · ${d.nombre}${count?' · observación '+(simbolo+1):''}`;
    $('fichaAcuatica').innerHTML=`<h3>Objetivo</h3><p>${esc(d.objetivo)}</p><h3>Entrada</h3><p>${esc(d.entrada)}</p><details open><summary>Concepto y cálculo con los valores de esta realización</summary><p>${esc(d.calculo)}</p></details><h3>Salida</h3><p>${esc(d.salida)}</p><details><summary>Diferencia frente al canal convencional</summary><p>${esc(optico?'El enlace es de intensidad OOK; los bloques QAM incompatibles se indican como no aplicables.':'El canal opera a ritmo de muestra y conserva pérdidas y retardos físicos, a diferencia del canal convencional a ritmo de símbolo.')}</p></details>`;
    $('visualEtapaAcuatica').innerHTML=visualizar(d,optico);
    $('anteriorAcuatico').disabled=paso===0;$('siguienteAcuatico').disabled=paso===17;
    $('evidenciaAcustica').hidden=optico;$('evidenciaOptica').hidden=!optico;
  }
  function mover(n) {paso=Math.max(0,Math.min(17,n));actualizar();}
  function iniciar() {
    if(iniciado)return;
    iniciado=true;
    $('anteriorAcuatico').addEventListener('click',()=>mover(paso-1));
    $('siguienteAcuatico').addEventListener('click',()=>mover(paso+1));
    $('reiniciarAcuatico').addEventListener('click',()=>mover(0));
    $('cadenaAcuatica').addEventListener('click',e=>{if(e.target.dataset.paso!==undefined)mover(Number(e.target.dataset.paso));});
    $('simboloAcuatico').addEventListener('change',()=>{simbolo=Number($('simboloAcuatico').value);actualizar();});
    // Native select widgets do not wrap the selected option consistently across browsers.
    // Keep the complete text visible immediately below each sidebar select.
    for(const select of document.querySelectorAll?.('aside select') || []) {
      const label=document.createElement('span');label.className='seleccion-completa';
      const id=select.id+'SeleccionCompleta';label.id=id;
      select.setAttribute('aria-describedby',((select.getAttribute('aria-describedby')||'')+' '+id).trim());
      select.insertAdjacentElement('afterend',label);
      const refresh=()=>{label.textContent=select.selectedOptions[0]?.textContent||'';};
      select.addEventListener('change',refresh);seleccionCompleta.push([select,label]);refresh();
    }
    document.addEventListener('change',refrescarSelecciones);
    document.addEventListener('input',refrescarSelecciones);
    actualizar();
  }
  return {iniciar,actualizar,mover};
})();
