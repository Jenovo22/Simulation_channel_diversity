// Motor ideal a ritmo de símbolo. No requiere DOM ni estado aleatorio.
const Motor = (() => {
  const inicial = '101100011101';
  const formatos = {'QPSK': 2, '8-QAM': 3, '16-QAM': 4};
  const gray = ['00', '01', '11', '10'];

  function agrupar(bits, k) {
    // Se rechazan grupos parciales: no hay bits artificiales en la evaluación.
    if (!/^[01]+$/.test(bits) || bits.length > 240 || bits.length % k !== 0)
      throw Error(`Introduzca de 1 a 240 bits binarios en grupos completos de ${k}.`);
    return bits.match(new RegExp(`.{${k}}`, 'g'));
  }
  function mapear(bits) {
    // La etiqueta determina ambas componentes antes de normalizar.
    const a = gray.indexOf(bits.slice(0, 2));
    if (bits.length === 2) return [[1,1], [-1,1], [-1,-1], [1,-1]][a];
    return [2*a - 3, bits.length === 3 ? 1 - 2*Number(bits[2]) : 3 - 2*gray.indexOf(bits.slice(2))];
  }
  function normalizar(iq, media) {
    // Se usa una escala común a todo el alfabeto, no la energía del grupo.
    return iq.map(v => v / Math.sqrt(media));
  }
  function ideal(x) {
    // Una muestra compleja sin ruido, rotación ni atenuación.
    return [...x];
  }
  function decidir(y, tabla) {
    // El detector solo recibe la observación y el alfabeto conocido.
    const d2 = tabla.map(({x}) => (y[0]-x[0])**2 + (y[1]-x[1])**2);
    return {d2, indice: d2.indexOf(Math.min(...d2))};
  }
  function demapear(tabla, indice) {
    // Se recupera la etiqueta del candidato, no la del transmisor.
    return tabla[indice].bits;
  }
  function evaluar(bits, trazas) {
    // La referencia solo interviene después de la decisión.
    const rx = trazas.map(t => t.rx).join('');
    const eb = [...bits].filter((b,i) => b !== rx[i]).length;
    const es = trazas.filter(t => t.bits !== t.rx).length;
    return {rx, eb, es, ber: eb/bits.length, ser: es/trazas.length};
  }
  function ejecutar(bits, formato) {
    const k = formatos[formato], grupos = agrupar(bits, k);
    const tabla = Array.from({length: 2**k}, (_,i) => {
      const bits = i.toString(2).padStart(k, '0');
      return {bits, iq: mapear(bits)};
    });
    const media = tabla.reduce((s,{iq:[i,q]}) => s+i*i+q*q, 0)/tabla.length;
    tabla.forEach(p => p.x = normalizar(p.iq, media));
    const trazas = grupos.map(b => {
      const p = tabla[parseInt(b,2)], y = ideal(p.x), decision = decidir(y, tabla);
      return {...p, y, ...decision, rx: demapear(tabla, decision.indice)};
    });
    return {bits, formato, k, tabla, media, trazas, ...evaluar(bits, trazas)};
  }
  return {inicial, formatos, agrupar, mapear, normalizar, ideal, decidir, demapear, evaluar, ejecutar};
})();
if (typeof module !== 'undefined') module.exports = Motor;
