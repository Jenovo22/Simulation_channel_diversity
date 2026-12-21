// Contenido docente separado de los cálculos: los valores provienen de Numerico.
const Docente = (() => {
  const etapas = [
    ['Fuente de bits','TX','Crear una secuencia rastreable.','La fuente conserva el orden; PRBS31 es determinista y no representa cifrado.'],
    ['Agrupación','TX','Definir qué k bits forman un símbolo.','Agrupar no añade información; el relleno se identifica y no entra a BER.'],
    ['Mapeo Gray','TX','Vincular etiquetas y vecinos de constelación.','Vecinos inmediatos cambian un bit; no garantiza ausencia de errores.'],
    ['Componentes I/Q','TX','Representar un símbolo en dos ejes ortogonales.','I y Q son amplitudes relativas, no dos antenas distintas.'],
    ['Normalización','TX','Comparar alfabetos con energía media unitaria.','La escala pertenece al alfabeto equiprobable completo, nunca a cada símbolo.'],
    ['Recursos y codificación TX','TX','Mostrar dónde se introducen observaciones adicionales.','SIMO añade receptores; Alamouti distribuye un par entre dos TX y dos tiempos a energía total fija.'],
    ['Pulso RRC','TX','Convertir impulsos en una onda de banda base.','Los pulsos se superponen; cada muestra contiene contribuciones de varios símbolos. Esta onda es la referencia ideal.'],
    ['Propagación','Canal','Explicar rotación, atenuación y ecos.','Las ganancias pertenecen al modelo físico. La verdad del canal se muestra para aprender, no se entrega como bits al detector.'],
    ['Ruido','Canal','Identificar la perturbación independiente de cada RX.','La varianza se fija por Es/N₀, no por la amplitud desvanecida. Varias RX no comparten ruido.'],
    ['Filtro adaptado','RX','Concentrar la energía del pulso en el instante de decisión.','Invierte y conjuga el pulso; el filtro agrega su propio retardo. Vista de onda ideal, no recepción ruidosa sobremuestreada.'],
    ['Muestreo alineado','RX','Elegir muestras después de compensar ambos retardos.','Muestrear antes o después introduce interferencia. En el modelo a ritmo de símbolo es un equivalente ideal.'],
    ['CSI o estimación LS','RX','Conocer o estimar las ganancias para compensar.','CSI perfecta es una hipótesis; LS usa exclusivamente pilotos observados y consume recursos.'],
    ['Combinación / ecualización','RX','Obtener una observación compensada antes de decidir.','MRC y EGC ya compensan la escala; no se vuelve a dividir por h. FIR selectivo puede dejar ISI residual.'],
    ['Decisión de símbolo','RX','Elegir el candidato más cercano.','El detector solo recibe z y el alfabeto. No consulta el grupo verdadero para corregir errores.'],
    ['Demapeo','RX','Convertir el índice decidido en etiqueta.','La tabla inversa es la misma definición Gray del transmisor.'],
    ['Recuperación y alineación','Evaluación','Reconstruir únicamente la referencia útil alineada.','Los bits artificiales de relleno se retiran antes de evaluar la recuperación.'],
    ['BER, SER y EVM','Evaluación','Separar conteos, distancias y tasas.','Una decisión correcta no prueba una mejora estadística. EVM se mide antes de decidir.'],
    ['Rendimiento e incertidumbre','Evaluación','Relacionar evidencia, recursos y presupuesto.','Cero errores no demuestra BER cero. Investigue con réplicas independientes y objetivos resueltos, sin extrapolar.']
  ];
  const conceptos = {
    temporal: {nombre:'Temporal',recursos:['Codificación / repetición','t₁: h₁','t₂: h₂','Alineación y decodificación'],texto:'Se introduce redundancia y se separan observaciones en el tiempo. El intercalado solo reordena: por sí solo no añade redundancia.',costo:'Menor tasa útil, latencia, memoria; requiere baja correlación entre instantes.'},
    frecuencial: {nombre:'Frecuencial',recursos:['Codificar / distribuir','f₁: H(f₁)','f₂: H(f₂)','Ecualizar y combinar'],texto:'Las bandas deben aportar ganancias distintas. Distribuir sin redundancia no permite combinar dos copias de un mismo dato.',costo:'Ancho de banda o tasa útil y procesamiento por frecuencia.'},
    polarizacion: {nombre:'Polarización',recursos:['Separación H / V','Enlace H con acoplamiento','Enlace V con acoplamiento','Separar y combinar'],texto:'Se aprovechan polarizaciones con ganancias poco correlacionadas; el acoplamiento impide asumir independencia automática.',costo:'Antenas polarizadas, cadenas RX y estimación de acoplamiento.'},
    trayectoria: {nombre:'Trayectoria · RAKE',recursos:['Señal ensanchada','Eco τ₁ → correlador 1','Eco τ₂ → correlador 2','Alinear y combinar RAKE'],texto:'Los ecos deben ser resolubles en retardo. Un canal multitrayecto que solo produce ISI no garantiza diversidad explotada.',costo:'Ancho de banda, sincronización fina y correladores.'},
    cooperativa: {nombre:'Cooperativa',recursos:['Fuente','Directo: fuente → destino','Fuente → relé AF/DF → destino','Sincronizar y combinar'],texto:'El relé amplifica o decodifica; el destino aprovecha enlaces distintos. Errores del relé DF y ruido AF no son gratuitos.',costo:'Relé, energía de retransmisión, tiempos adicionales y sincronización.'}
  };
  const f=n=>Number.isFinite(n)?(n!==0&&Math.abs(n)<.0001?n.toExponential(3):n.toLocaleString('es-CO',{maximumFractionDigits:5})):'no definido';
  const par=a=>a?`(${a.map(f).join('; ')})`:'no disponible';
  const lista=a=>a.map(par).join(' · ');
  function ficha(p,r,s,o) {
    const t=r.trazas[s],c=r.parametros,k=c.k,media={'QPSK':2,'8-QAM':6,'16-QAM':10}[c.formato];
    const n=r.trazas.length,rx=r.trazas.map(v=>v.rx.slice(0,v.bitsUtiles)).join('');
    const h=t.h||[],he=t.hEst||[],snr=c.n0?10*Math.log10(1/c.n0):Infinity;
    const filas=[
      [r.bits,`Fuente ${c.fuente||'manual o PRBS'}; semilla=${r.semilla}. PRBS: b[n+31]=b[n]⊕b[n+3].`,`${r.bitsEvaluados} bits útiles; semilla y versión identifican la realización.`,c.fuente==='prbs'?Numerico.prbs31:Numerico.simular,'bits'],
      [`${r.bitsEvaluados} bits, k=${k}`,`k=log₂(${r.tabla.length})=${k}; posición útil ${s*k+1}…${Math.min((s+1)*k,r.bitsEvaluados)}.`,`${t.bits} (${t.bitsUtiles} útiles, ${t.relleno} de relleno); ${n} símbolos rastreables.`,Numerico.simular,'grupos'],
      [`Etiqueta ${t.bits}`,`Gray[${t.bits}] → I=${t.iq[0]}, Q=${t.iq[1]}; vecinos inmediatos: Hamming=1.`,`${par(t.iq)} antes de normalizar; tabla ${c.formato}.`,Motor.mapear,'gray'],
      [`Bits ${t.bits}`,c.formato==='QPSK'?`Tabla QPSK explícita: ${t.bits} → ${par(t.iq)}.`:`I usa ${t.bits.slice(0,2)}; Q usa ${t.bits.slice(2)}. I+jQ=${t.iq[0]}+j(${t.iq[1]}).`, `Amplitud original ${f(Math.hypot(...t.iq))}; fase atan2=${f(Math.atan2(t.iq[1],t.iq[0])*180/Math.PI)}°.`,Motor.mapear,'iq'],
      [`I/Q original ${par(t.iq)}`,`Ē=Σ(I²+Q²)/M=${media}; x=${par(t.iq)}/√${media}=${par(t.x)}.`, `Energía de este símbolo=${f(Numerico.complejo.abs2(t.x))}; media del alfabeto=1; dmin=${f(2/Math.sqrt(media))}.`,Motor.normalizar,'normalizacion'],
      [`Símbolo normalizado ${par(t.x)}`,c.tecnica==='Alamouti'?`Par s${Math.floor(s/2)*2+1},s${Math.floor(s/2)*2+2}: X=(1/√2)[x₁ x₂; −x₂* x₁*].`:`1 TX → ${c.ramas} RX; energía total TX por uso=1 en media.`, c.tecnica==='Alamouti'?`Compañero ${t.companero+1}; dos usos para dos símbolos, tasa de datos unitaria antes de pilotos.`:`${c.tecnica}; ${c.ramas} observaciones, no ${c.ramas} copias de energía TX.`,c.tecnica==='Alamouti'?Numerico.alamoutiCodificar:Numerico.configurar,'recursos'],
      [`Símbolos normalizados; ${o.sps} muestras/símbolo`, `s[m]=Σx[l]p[m−l·${o.sps}]; Σp²=${f(o.pulso.reduce((a,b)=>a+b*b,0))}; β=${o.beta}.`,`${o.tx.length} muestras complejas de referencia ideal; retardo TX=${o.retardoGrupo} muestras.`,Numerico.onda,'pulso'],
      [`${c.canal}; x=${par(t.x)}`,c.canal==='multitrayecto'?`y[m]=Σh[l]x[m−d[l]]+n[m]; ${r.taps.length} posiciones; retardos en símbolos.`:c.tecnica==='Alamouti'?`y[t]=h₁ X[t,1]+h₂ X[t,2]+n[t]; ${t.tx.map((fila,i)=>`t=${i+1}: ${par(h[0])}·${par(fila[0])}+${par(h[1])}·${par(fila[1])}+${par(t.ruido[i])}=${par(t.y[i])}`).join('; ')}. Ambos enlaces constantes durante el par.`:`h=${lista(h)}; yᵢ=hᵢx+nᵢ; coherencia=${c.coherencia} símbolos.`,c.tecnica==='Alamouti'?`y temporal=${lista(t.y)}; h se conserva durante el par.`:`Observaciones y=${lista(t.y)}.`,Numerico.simular,'propagacion'],
      [`Es/N₀ efectivo=${f(snr)} dB`, `N₀=${f(c.n0)}; σI=σQ=√(N₀/2)=${f(Math.sqrt(c.n0/2))}; n=σ(u+jv).`,c.canal==='multitrayecto'?'Ruido añadido a toda la convolución y guardas; no se almacena como vector plano por símbolo.':`Ruido realizado: ${lista(t.ruido)}.`,Numerico.ruido,'ruido'],
      [`${o.tx.length} muestras TX de referencia ideal`, `pMF[m]=p*[L−1−m]; retardo adicional=${o.retardoGrupo} muestras.`, `${o.rx.length} muestras filtradas ideales; energía del pulso=1. El canal numérico no se aplica a esta onda.`,Numerico.convolucion,'filtro'],
      [`Salida del filtro adaptado ideal`, `z[l]=r[${o.retardoTotal}+l·${o.sps}]; muestra de s${s+1} en m=${o.retardoTotal+s*o.sps}.`, `Muestra ideal truncada=${par(o.muestras[s])}; EVM RRC=${f(o.evm)}. La z numérica del canal es ${par(t.z)}.`,Numerico.onda,'muestreo'],
      [`${c.csi==='perfecta'?'Ganancias conocidas por hipótesis':'Pilotos observados con ruido'}; h=${lista(h)}`,c.csi==='pilotos'?`ĥ=Σp*y/Σ|p|²; ${c.pilotos} pilotos/enlace; ĥ=${lista(he)}.`:`ĥ=h=${lista(he)} por CSI perfecta; no es una estimación medida.`, `Presupuesto=${c.usosPiloto} usos/bloque; R asintótica=${f(c.tasaUtil)}; error ||ĥ−h||²=${f(h.reduce((a,v,i)=>a+Numerico.complejo.abs2(Numerico.complejo.sub(he[i],v)),0))}.`,c.csi==='pilotos'?Numerico.estimarLS:Numerico.simular,'csi'],
      [`y=${lista(t.y)}; ĥ=${lista(he)}`,c.canal==='multitrayecto'?`FIR: min ||Hf−δD||²+λ||f||²; D=${r.eq.retardo}, λ=${r.eq.regularizacion}.`:c.tecnica==='Alamouti'?`z₁=√2(h₁*y₁+h₂y₂*)/D; z₂=√2(h₂*y₁−h₁y₂*)/D; D=${f(t.denominador)}.`:`${c.tecnica}: ${c.tecnica==='EGC'?'Σexp(−j∠h)y / Σ|h|':c.tecnica==='SC'||c.tecnica==='SISO'?'compensar rama de mayor potencia (SISO: rama 1)':'Σh*y / Σ|h|²'}; denominador=${f(t.denominador)}.`, `z=${par(t.z)}. ${t.borrado?'Sin información: z=0, primer candidato en empate; se conserva denominador BER.':'No aplicar otra compensación por h.'}`,c.canal==='multitrayecto'?Numerico.ecualizador:c.tecnica==='Alamouti'?Numerico.alamoutiDecodificar:Numerico.combinar,'combinar'],
      [`z=${par(t.z)}, ${r.tabla.length} candidatos`, `d²(c)=|z−c|²; min=${f(t.d2[t.indice])}; índice=${t.indice}.`, `Candidato ${t.rx} en ${par(r.tabla[t.indice].x)}. ${t.rx===t.bits?'Coincide con TX.':'Error real: no se corrige usando TX.'}`,Motor.decidir,'decision'],
      [`Índice ${t.indice}`, `Etiqueta[${t.indice}]=${t.rx}.`, `${t.rx}: ${[...t.rx].map((b,i)=>b===t.bits[i]?'✓':'✕').join(' ')} frente al grupo útil.`,Motor.demapear,'demapeo'],
      [`Bits decididos y posiciones de relleno`, `Concatenar etiquetas y conservar los primeros ${r.bitsEvaluados} bits útiles.`, `TX: ${r.bits}; RX: ${rx}; relleno total=${r.relleno}.`,Numerico.simular,'recuperacion'],
      [`${r.bitsEvaluados} bits; ${r.simbolosEvaluados} símbolos completos`, `BER=${r.eb}/${r.bitsEvaluados}=${f(r.ber)}; SER=${r.es}/${r.simbolosEvaluados}=${f(r.ser)}; EVM=√(Σ|z−x|²/Σ|x|²)=${f(r.evm)}.`, `${r.simbolosParciales} símbolo(s) parcial(es), ${r.borrados} borrado(s). EVM antes de decidir; parciales excluidos de SER/EVM.`,Numerico.simular,'metricas'],
      [`Resultado individual, semilla ${r.semilla}`, `0/N ≠ prueba de BER=0; límite independiente 95%=1−0.05^(1/N).`, `${r.incertidumbre} Abra Simulación o Investigación para obtener réplicas y curvas.`,Numerico.barrer,'rendimiento']
    ];
    const [entrada,calculo,salida,fn,visual]=filas[p];
    const [nombre,zona,objetivo,concepto]=etapas[p];
    const diversidad=p<5?'Esta operación no crea diversidad; conserva las etiquetas y la escala.':p===5?'Aquí se introducen recursos TX/RX y su costo.':p<9?'Las observaciones atraviesan enlaces; independencia depende de ρ y del modelo.':p<13?'Aquí se alinean, estiman y aprovechan observaciones; no se añade energía transmitida.':'Aquí se decide y evalúa el efecto; la referencia solo llega al evaluador.';
    return {nombre,zona,objetivo,entrada,concepto,calculo,salida,fn,visual,diversidad,
      pregunta:p===17?'¿Basta este símbolo para afirmar una mejora de BER?':p===13?'¿Por qué ganó este candidato?':p===11?'¿Es ĥ un dato medido o una hipótesis?':'¿Qué cambia y qué se conserva en esta etapa?',
      respuesta:p===17?'No. Hay que comparar conteos y presupuestos bajo condiciones reproducibles; un caso seleccionado no entra al Monte Carlo.':p===13?`Su distancia ${f(t.d2[t.indice])} es mínima entre los candidatos. Puede ser una decisión errónea: TX=${t.bits}, RX=${t.rx}.`:p===11?`${c.csi==='perfecta'?'Es una hipótesis de CSI perfecta.':'Es LS a partir de pilotos ruidosos; no de bits de datos verdaderos.'}`:`${concepto} Entrada: ${entrada}. Salida: ${salida}.`};
  }
  return {etapas,conceptos,f,par,ficha};
})();
