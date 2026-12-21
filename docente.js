// Cada técnica describe recursos hipotéticos; ninguna modifica la traza ideal.
const tecnicas = [
  ['Espacial RX', 'Una TX → antenas RX 1 y 2 → combinador', 'Ganancias espaciales poco correlacionadas; SC selecciona, EGC alinea fases y MRC pondera las ramas.', 'Antenas y cadenas receptoras adicionales.', [3,4,6]],
  ['Espacial TX', 'Par de símbolos → TX 1 y TX 2 → RX → decodificador Alamouti', 'Dos enlaces distintos, estables durante dos instantes. Se decodifica el par antes de decidir.', 'Dos antenas TX, sincronización y conocimiento de ambos enlaces.', [2,3,4,6]],
  ['Temporal', 'Código o repetición → instantes t₁ y t₂ → alineación', 'Los intervalos deben experimentar ganancias diferentes. Se desintercala y decodifica; intercalar no añade redundancia.', 'Retardo, memoria y recursos para redundancia.', [2,3,4,6]],
  ['Frecuencial', 'Símbolo codificado → frecuencias f₁ y f₂ → ecualizador', 'Las ganancias deben variar entre frecuencias. Se ecualizan componentes y se combinan o decodifican.', 'Recursos espectrales y procesamiento por componente.', [2,3,4,6]],
  ['Polarización', 'Antenas H y V → enlaces acoplados → separación y combinación', 'Las polarizaciones deben aportar observaciones poco correlacionadas pese al acoplamiento.', 'Antenas polarizadas y cadenas de separación.', [2,3,4,6]],
  ['De trayectoria', 'Señal ensanchada → ecos τ₁ y τ₂ → correladores RAKE', 'Los ecos deben ser resolubles y tener ganancias distintas. Se alinean y combinan; si se solapan pueden interferir.', 'Ancho de banda, sincronización y correladores.', [2,3,4,6]],
  ['Cooperativa', 'Fuente → destino ∥ fuente → relé → destino', 'Los enlaces directo e indirecto deben aportar observaciones distintas. El relé amplifica (AF) o decodifica (DF); el destino sincroniza y combina.', 'Relé, energía y recursos de retransmisión.', [2,3,4,6]]
];

const bloques = [
  ['Fuente y agrupación', 'Separar el mensaje en etiquetas de igual longitud.', 'La agrupación conserva el orden. Sin sus límites no se sabe qué bits forman un símbolo.', Motor.agrupar],
  ['Mapeo Gray', 'Asignar coordenadas a cada etiqueta.', 'Los vecinos horizontales o verticales inmediatos difieren en un bit. Sin una tabla compartida no hay interpretación común.', Motor.mapear],
  ['Normalización y pulso ideal', 'Fijar la energía media del alfabeto en uno.', 'Se conserva la geometría relativa. Sin la escala común no se comparan modulaciones a igual energía. El pulso se representa por su equivalente ideal.', Motor.normalizar],
  ['Canal ideal', 'Transportar el símbolo por un único enlace.', 'Con ganancia unitaria y ruido nulo, la observación coincide con la entrada. Omitir este bloque solo es equivalente en este caso ideal.', Motor.ideal],
  ['Muestreo ideal y decisión', 'Elegir el candidato más cercano a la observación.', 'Filtro y muestreo alineado son ideales. La distancia convierte una muestra compleja en un índice; sin decidir aún no existe una etiqueta recibida.', Motor.decidir],
  ['Demapeo', 'Traducir el índice decidido a bits.', 'La tabla inversa conserva el significado del transmisor. Sin ella el índice no es todavía la secuencia recibida.', Motor.demapear],
  ['Evaluación', 'Contar desacuerdos con la referencia alineada.', 'Se cuentan por separado bits y símbolos. Sin referencia no se puede medir una tasa de error.', Motor.evaluar]
];
