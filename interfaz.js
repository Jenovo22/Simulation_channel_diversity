const $ = id => document.getElementById(id);
const f = n => n.toLocaleString('es-CO',{maximumFractionDigits:4});
const par = a => `(${a.map(f).join('; ')})`;
let r = Motor.ejecutar(Motor.inicial, 'QPSK'), paso = 0, s = 0, reloj, zoom = 1;
const zonas = ['TX','TX','TX','Canal','RX','RX','Evaluación'];
const enlaces = ['grupo [bits]', 'I/Q [u. relativas]', 'x [u. norm.]', 'y [u. norm.]', 'índice', 'bits RX'];
tecnicas.forEach(([nombre],i) => $('tecnica').add(new Option(nombre,i)));
const botones = bloques.map(([nombre],i) => {
  const b = document.createElement('button');
  b.dataset.zona = zonas[i]; b.onclick = () => mover(i); $('cadena').append(b);
  if (enlaces[i]) $('cadena').append(` → ${enlaces[i]} → `);
  return b;
});
function opciones() {
  $('simbolo').replaceChildren(...r.trazas.map((t,i) => new Option(`${i+1} · ${t.bits}`, i)));
}
function pintar() {
  const t = r.trazas[s], tec = tecnicas[$('tecnica').value];
  const grupos = r.trazas.map((p,i) => i === s ? `<mark>${p.bits}</mark>` : p.bits).join(' | ');
  const tasa = `BER = ${r.eb}/${r.bits.length} = ${r.ber}; SER = ${r.es}/${r.trazas.length} = ${r.ser}`;
  const datos = [
    [`${r.bits} (${r.bits.length} bits)`, `k = log₂(${r.tabla.length}) = ${r.k} bits/símbolo; ${r.bits.length}/${r.k} = ${r.trazas.length} grupos`, grupos],
    [`${t.bits} (${r.k} bits)`, `Tabla Gray[${t.bits}] = ${par(t.iq)}`, `${par(t.iq)} · dos coordenadas relativas`],
    [`I, Q = ${par(t.iq)} (dos amplitudes relativas)`, `x = (I + jQ)/√E; E = Σ(I²+Q²)/${r.tabla.length} = ${r.media}; x = ${par(t.iq)}/√${r.media}`, `x = ${par(t.x)} · una muestra compleja normalizada`],
    [`x = ${par(t.x)} (complejo normalizado)`, `y = hx + n = 1 × ${par(t.x)} + 0`, `y = ${par(t.y)} · complejo normalizado`],
    [`y = ${par(t.y)} (complejo normalizado); ${r.tabla.length} candidatos`, `d² = (Iᵧ−I꜀)² + (Qᵧ−Q꜀)²; mínimo = ${f(t.d2[t.indice])} para c = ${par(r.tabla[t.indice].x)}`, `Índice entero ${t.indice} (base cero)`],
    [`Índice entero ${t.indice}`, `Etiqueta[${t.indice}] = ${t.rx}`, `${t.rx} (${r.k} bits recuperados)`],
    [`TX: ${r.bits}; RX: ${r.rx} (${r.bits.length} bits por cadena)`, tasa, `${r.rx} · ${tasa}`]
  ];
  const [entrada, calculo, salida] = datos[paso], [nombre, objetivo, concepto, fn] = bloques[paso];
  const afectados = tecnicas.filter(v => v[4].includes(paso)).map(v => v[0]).join(', ');
  const papel = !tec || !tec[4].includes(paso) ? '' : [,, 'Aquí se preparan los recursos de transmisión.',
    'Aquí atraviesa los enlaces: las ganancias pueden diferir.', 'Aquí se aprovechan las observaciones antes de decidir.',,
    'Aquí se evaluaría el efecto comparando muchos bits bajo condiciones equivalentes.'][paso];
  $('mapa').innerHTML = tec ? `<h3>Recorrido conceptual · ${tec[0]}</h3><p>${tec[1]}</p><p>${tec[2]}</p><p><b>Costo:</b> ${tec[3]}</p><small>No modifica el enlace simulado. La independencia depende del canal; combinar observaciones en AWGN no demuestra diversidad frente al desvanecimiento.</small>` : 'Simulable · enlace ideal sin ramas adicionales.';
  botones.forEach((b,i) => {
    const activo = tec?.[4].includes(i);
    b.textContent = `${zonas[i]} · ${bloques[i][0]}${activo ? ' · diversidad' : ''}`;
    b.classList.toggle('afectado', !!activo); b.setAttribute('aria-current', i === paso ? 'step' : 'false');
  });
  if (tec) $('mapa').insertAdjacentHTML('beforeend', ramasConceptuales($('tecnica').value));
  $('identidad').textContent = `Motor T1.1 · ${r.formato} · ${r.bits} · ideal determinista, sin semilla`;
  $('titulo').textContent = `${paso+1}/7 · ${nombre} · símbolo ${s+1}: ${t.bits}`;
  const vecinos = r.tabla.filter(p => Math.abs(p.iq[0]-t.iq[0])+Math.abs(p.iq[1]-t.iq[1]) === 2);
  const candidatos = r.tabla.map((p,i) => `${p.bits}: ${par(p.iq)} → ${par(p.x)}; d² = ${f(t.d2[i])}`).join('\n');
  $('ficha').innerHTML = `<h3>Objetivo</h3><p>${objetivo}</p><h3>Entrada</h3><p>${entrada}</p>
    <h3>Concepto</h3><p>${concepto}</p><h3>Cálculo</h3><p>${calculo}</p>
    <details><summary>Operaciones por candidato: etiqueta, I/Q, punto normalizado y distancia</summary><pre>${candidatos}</pre></details>
    <h3>Visualización</h3><p>${grupos}</p><figure>${constelacion(r.tabla,t,zoom)}<figcaption>Puntos: símbolos TX. Anillo: observación RX ${par(t.y)}. Líneas discontinuas: fronteras de decisión.</figcaption></figure>
    <button id="zoom">${zoom === 1 ? 'Ampliar' : 'Restablecer'} gráfico</button><p>Amplitud |x| = ${f(Math.hypot(...t.x))}; fase atan2(Q,I) = ${f(Math.atan2(t.x[1],t.x[0])*180/Math.PI)}°; energía |x|² = ${f(t.x[0]**2+t.x[1]**2)}. Vecinos: ${vecinos.map(v => v.bits).join(', ')}.</p>
    <h3>Salida</h3><p>${salida} → ${bloques[paso+1]?.[0] || 'fin del recorrido'}.</p>
    <h3>Diversidad</h3><p>Simulación SISO: sin diversidad. ${papel} ${afectados ? 'Técnicas relacionadas en el mapa: '+afectados : 'Esta operación no crea ni combina observaciones.'}</p>
    <h3>Código y comprensión</h3><details><summary>Ver función ejecutada</summary><pre id="codigo"></pre></details>
    <details><summary>${paso === 6 ? '¿Este resultado demuestra una mejora de BER?' : '¿Por qué se recupera el grupo elegido?'}</summary><p>La muestra ${par(t.y)} coincide con el punto de ${t.rx}; su distancia es cero. ${tasa} describe este mensaje ideal, no una mejora estadística ni el efecto de otra antena.</p></details>`;
  $('codigo').textContent = fn.toString();
  $('zoom').onclick = () => {zoom = zoom === 1 ? 1.2 : 1; pintar(); $('zoom').focus()};
  $('anterior').disabled = !paso; $('siguiente').disabled = paso === 6;
}
function pausa() {clearInterval(reloj); reloj = null; $('pausar').disabled = true}
function mover(i) {pausa(); paso = i; pintar()}
$('anterior').onclick = () => mover(paso-1); $('siguiente').onclick = () => mover(paso+1);
$('reiniciar').onclick = () => {s = 0; $('simbolo').value = '0'; mover(0)};
$('reproducir').onclick = () => {
  pausa(); if (paso === 6) mover(0); $('pausar').disabled = false;
  reloj = setInterval(() => {paso++; pintar(); if (paso === 6) pausa()}, 3000);
};
$('pausar').onclick = pausa;
$('simbolo').onchange = () => {s = +$('simbolo').value; mover(paso)};
$('tecnica').onchange = () => mover(paso);
$('form').oninput = () => {pausa(); $('aviso').textContent = 'Cambios sin aplicar. Se muestra la última configuración aplicada.'};
$('form').onsubmit = e => {
  e.preventDefault(); pausa();
  try {r = Motor.ejecutar($('bits').value, $('formato').value)}
  catch (error) {$('aviso').textContent = `${error.message} Se conserva el recorrido anterior.`; return}
  $('aviso').textContent = 'Configuración aplicada.'; s = 0; opciones(); mover(0);
};
opciones(); mover(0);
