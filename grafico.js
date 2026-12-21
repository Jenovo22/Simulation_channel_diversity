function ramasConceptuales(indice) {
  const recursos = [['RX 1','RX 2'], ['TX 1','TX 2'], ['Instante 1','Instante 2'],
    ['Frecuencia 1','Frecuencia 2'], ['Horizontal','Vertical'], ['Eco 1','Eco 2'], ['Directo','Vía relé']][indice];
  return `<svg viewBox="0 0 240 82" role="img" aria-label="Dos recursos conceptuales: ${recursos.join(' y ')}">
    <path d="M8 41 L58 20 H180 L231 41 L180 63 H58 Z" fill="none" stroke="#824d83" stroke-width="2"/>
    ${recursos.map((v,i) => `<rect x="63" y="${7+i*43}" width="114" height="26" fill="#f3edf3"/><text x="120" y="${25+i*43}" text-anchor="middle" font-size="14">${v}</text>`).join('')}</svg>`;
}

function constelacion(tabla, t, zoom) {
  const escala = 77 * zoom, px = x => 140 + escala*x, py = y => 140 - escala*y;
  const linea = (a,b,c,d,color,patron='') => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-dasharray="${patron}"/>`;
  let dibujo = linea(0,140,280,140,'#808780') + linea(140,0,140,280,'#808780');
  for (const eje of [0,1]) {
    const niveles = [...new Set(tabla.map(p => p.x[eje]))].sort((a,b) => a-b);
    niveles.slice(1).forEach((v,i) => {
      const m = (v+niveles[i])/2;
      dibujo += eje ? linea(0,py(m),280,py(m),'#925d38','4 3') : linea(px(m),0,px(m),280,'#925d38','4 3');
    });
  }
  for (const p of tabla) {
    const x = px(p.x[0]), y = py(p.x[1]);
    dibujo += `<circle cx="${x}" cy="${y}" r="4" fill="#245b47"/><text x="${x}" y="${y-10}" text-anchor="middle" font-size="12">${p.bits}</text>`;
  }
  return `<svg viewBox="0 0 280 280" role="img" aria-label="Constelación normalizada: punto transmitido y muestra recibida coincidentes para ${t.bits}">${dibujo}
    <circle cx="${px(t.y[0])}" cy="${py(t.y[1])}" r="8" stroke="#a44d08" stroke-width="2" fill="none"/><text x="262" y="157">I</text><text x="145" y="16">Q</text></svg>`;
}
