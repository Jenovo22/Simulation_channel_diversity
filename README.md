# HERMES 62861 · Laboratorio de modulación y diversidad

**Abra `index.html` con un navegador moderno.** No requiere internet, servidor, paquetes ni compilación. Mantenga todos los archivos juntos. Es un prototipo educativo, no un producto institucional aprobado.

## Guía de cinco minutos

1. **Siga el primer grupo `10`.** La configuración inicial es QPSK, fuente `101100011101`, canal ideal y SISO. Seleccione las etapas 1–5: observe agrupación, tabla Gray, I/Q original y normalización. La flecha de referencia llega únicamente a evaluación.
2. **Observe la onda ideal.** Las etapas 7, 10 y 11 muestran pulso RRC, filtro y muestras alineadas; cambie sobremuestreo, roll-off o extensión y aplique. La contribución del símbolo elegido está punteada. La portadora es ilustrativa. El canal ruidoso sigue siendo un cálculo distinto a ritmo de símbolo, rotulado como tal.
3. **Explique un error real.** Pulse «Ejemplo seleccionado: desvanecimiento». La semilla 79 genera un primer enlace profundo y un error en el primer grupo. Elija MRC y 2 RX, aplique: h₁ y n₁ no cambian, aparece una segunda observación y el primer grupo se recupera. Es un caso elegido para aprender, **no evidencia de mejora general ni parte del Monte Carlo**.
4. **Explore hipótesis.** Pruebe CSI por pilotos y compare h/ĥ; seleccione Rician o un FIR SISO y observe sus datos. Alamouti es 2 TX×1 RX: vea el compañero, la matriz temporal y los pulsos por antena. Las combinaciones selectivas incompatibles se rechazan, no se simulan mediante un canal plano oculto.
5. **Contraste con muchos bits.** En Simulación, configure un presupuesto corto para comenzar, el canal y la SNR; luego ejecute las tres modulaciones. En Investigación, elija MRC y 2–4 RX para comparar recursos, o estudie ρ/K. Cancele entre lotes, revise conteos y exporte JSON/CSV/SVG. Solo se interpola una BER objetivo entre puntos positivos con evidencia suficiente.

Use Tab y Enter/Espacio para visitar bloques y controles. No se capturan flechas globales dentro de campos. Reproducir requiere una acción explícita, Pausar detiene el temporizador y la preferencia de movimiento reducido usa avance manual. El diseño se apila en pantallas pequeñas; su comportamiento visual real queda pendiente de comprobación.

## Qué calcula cada modo

| Modo | Fuente y propósito | Salida |
|---|---|---|
| Didáctico | Hasta 240 bits manuales/PRBS, una realización fija y 18 fichas distintas | Datos numéricos por símbolo, funciones efectivamente utilizadas, visualizaciones y preguntas con respuesta. Navegar no regenera ruido. |
| Simulación | PRBS31 independiente de la fuente didáctica; tres modulaciones, presupuesto inicial 100×12 000 bits por punto | BER/SER/EVM, conteos, teoría AWGN aplicable, incertidumbre y cancelación. Perfil alto: 100×100 000 bits útiles. |
| Investigación | Una modulación, condiciones de energía comparables | SISO/MRC 2…L/SC/EGC, comparación ρ o K, ganancias horizontales y marginales solo con objetivos resueltos. |

Cambiar un parámetro marca la cadena anterior **OBSOLETA**, borra curvas y deshabilita exportación hasta aplicar/ejecutar. Cambiar de modo o parámetros durante un barrido cancela su ejecución y evita que una respuesta tardía republique resultados viejos.

JSON guarda semillas por réplica, parámetros efectivos, versión y condiciones; CSV repite metadatos JSON y serie en cada fila para conservar su procedencia. SVG exporta constelación didáctica o curvas estadísticas. En las curvas, los ceros son triángulos en la resolución 1/N, **no valores BER medidos**; el conteo y el límite unilateral independiente 95% (si corresponde) aparecen en tabla. Puntos con menos de 20 errores no se unen ni sirven para estimar ganancias. Los recursos de RX, pilotos y guardas se explican sin atribuir consumo de FPGA no medido.

## Verificación disponible

Ejecute `node --test` y `node --check archivo.js`. En el entorno de A2 se observó Node v24.18.0: **31 pruebas aprobadas, 0 fallidas**, incluyendo pruebas con DOM simulado. Un resumen de otro ejecutor que agrupe por archivo no equivale al conteo de casos individuales. No hay dependencias de prueba externas.

| Requisito | Evidencia actual | Límite pendiente |
|---|---|---|
| P01/P02 | Tablas exactas, energía, vecinos Gray y recuperación ideal; regresiones legadas conservadas | Ninguno numérico identificado. |
| P03 | RRC unitario, retardo total 80 por defecto, EVM residual comprobada; controles y vista accesibles | Onda solo ideal, no canal ruidoso a ritmo de muestra. |
| P04 | Tres modulaciones contrastadas con teoría AWGN mediante tres semillas de 120 000 bits; momentos del ruido | No es validación externa de laboratorio. |
| P05/P06 | Álgebra SC/EGC/MRC, borrados y Alamouti; energía y pareja constantes; topologías/control accesibles | Revisión visual pendiente. |
| P07 | Rayleigh/Rician, ρ=1, K=0, FIR y trayecto unitario probados | Selectivo SISO estático con taps conocidos; no estimación FIR por pilotos. |
| P08 | Reproducción, workflows de modos, invalidación tardía, cancelación y exportación por pruebas DOM/Node | No se ejecutó el perfil completo pesado de 39 millones/390 millones de bits. |
| P09 | 18 fichas distintas, rutas de controles y cambios de topología con DOM simulado; HTML semántico y CSS adaptable | **No acreditado visualmente** en escritorio/móvil ni con teclado de navegador real por restricción del entorno. |
| P10 | Ceros conservados, intervalos separados, huecos de evidencia y técnicas conceptuales sin curvas numéricas | Bibliografía primaria y auditoría final pendientes de A3. |

## Límites deliberados

La onda RRC es una referencia ideal separada del modelo numérico a ritmo de símbolo. El FIR selectivo es SISO estático con CSI perfecta y guardas; no hay Alamouti selectivo ni estimación selectiva por pilotos. La comparación de investigación automatizada se limita a diversidad RX plana; Alamouti/FIR sí se pueden ejecutar en Simulación. Temporal, frecuencial, polarización, RAKE y cooperativa tienen topologías y explicación distintas, pero **solo recorridos conceptuales**. No se dibujan curvas como si estuvieran implementadas.

La cancelación ocurre entre lotes. La coherencia completa debe caber dentro del máximo configurado: de lo contrario se rechaza el barrido con explicación, en lugar de agrandar el lote silenciosamente. El tiempo de cada lote depende del cálculo, especialmente FIR; no se promete latencia fija ni se bloquea deliberadamente para completar una réplica entera.

## Motor numérico compartido

La interfaz didáctica, la simulación y la investigación usan el mismo motor. `motor-numerico.js` conserva intacto el contrato de `motor.js` y usa sus tablas y detector. En navegador se carga después de `motor.js` mediante un script clásico; publica `Numerico` y funciona por `file://`. En Node: `require('./motor-numerico')`. No instala dependencias.

### Camino rápido para integrar

```javascript
const r = Numerico.simular({
  bits: '101100011101', formato: 'QPSK', canal: 'rayleigh',
  tecnica: 'MRC', ramas: 2, semilla: 42, snrDb: 10
});
// r.trazas contiene la realización; navegar no vuelve a ejecutar simular.
const onda = Numerico.onda(r.trazas.map(t => t.x));
```

`simular` devuelve `parametros`, `version`, `semilla`, `tabla`, `trazas`, BER/SER/EVM, conteos útiles y relleno. Cada traza incluye `bits`, `iq`, `x`, `y` (observaciones por rama), `h`, `hEst`, `ruido`, `z`, `rx`, `d2`, `indice`, pesos/aportes del combinador y `borrado`. Alamouti añade `tx` (filas de tiempo, columnas TX), `companero` y ambas observaciones temporales. En multitrayecto la traza informa taps, respuesta FIR y alineación; no representa una rama plana equivalente.

| Parámetro | Contrato |
|---|---|
| `formato` | `QPSK`, `8-QAM` rectangular, `16-QAM`. |
| `canal` | `ideal`, `awgn`, `rayleigh`, `rician`, `multitrayecto`. |
| `tecnica` | `SISO`, `SC`, `EGC`, `MRC`, `Alamouti`. Otras técnicas se rechazan, no producen curvas. |
| `ramas` | 1–4 RX para SIMO. SISO usa 1; Alamouti es exclusivamente 2×1. |
| `semilla` | Entero sin signo de 32 bits; valor inicial 1. |
| `snrDb`, `eje` | Inicial 10 dB de `Es/N0`; alternativa `Eb/N0`. |
| `rho` | Correlación Rayleigh de 0 a 1; inicial 0. |
| `kLineal`, `kDb`, `faseLOS` | Rician: K inicial 1 lineal; `kDb` lo reemplaza convirtiendo 10^(K_dB/10). Fase en radianes. K=0 reproduce Rayleigh con la misma semilla. |
| `coherencia` | Símbolos por coeficiente: inicial 1; Alamouti mínimo 2 y múltiplo de 2. |
| `csi`, `pilotos` | `perfecta` (hipótesis explícita) o `pilotos` LS, 8 pilotos unitarios por enlace y bloque inicialmente. |
| `bits`, `cantidadBits` | Fuente manual sin límite de 240 bits, o PRBS31 (12 000 iniciales); máximo 10 millones por llamada. Para grandes presupuestos usar `barrer`, no una llamada sin lotes. |
| `limiteTrazas` | Máximo de símbolos almacenados, inicial 240; estadísticas usan 0. No limita el denominador evaluado. |
| `sinRuido` | Prueba controlada con N₀=0; canal ideal siempre la activa. |
| `taps` | SISO selectivo: arreglo `{retardo: entero 0..16, h: [I,Q]}`; retardos en símbolos. Coeficientes deterministas, estáticos durante el bloque y normalizados a suma de energías unitaria. |
| `ecualizador` | FIR lineal regularizado: longitud inicial 15 (máximo 64), retardo inicial igual al último tap, regularización inicial max(N₀,10⁻⁸). |

### Convenciones numéricas y límites

- PRBS31: registro no nulo de 31 bits, salida bit 30, desplazamiento a izquierda, entrada bit30 XOR bit27. La salida satisface b[n+31]=b[n] XOR b[n+3], equivalente a x³¹+x²⁸+1 con esta orientación del registro. `prbs31(semilla)` conserva estado entre llamadas a `.bits(n)`. `crearEstado(semilla)` mantiene además flujos independientes para bits, canal común, canal por rama, ruido por rama y pilotos. Mulberry32 sirve para simulación, no para seguridad.
- Rayleigh: h=(u+jv)/√2. Correlación: hᵢ=√ρg₀+√(1−ρ)gᵢ; los flujos no dependen del número de ramas, por lo que añadir RX conserva h y ruido de la rama 1. Con ρ=1 los coeficientes coinciden; el ruido sigue independiente.
- Es=1 equiprobable. Ruido complejo de potencia N₀, varianza N₀/2 en I y Q: a 10 dB, σ=√0,05≈0,2236. No se reajusta por el fading instantáneo. SC usa mayor potencia (igual N₀); EGC alinea fase y divide por suma de amplitudes; MRC divide por suma de potencias. Ningún bloque vuelve a dividir el resultado por h.
- Alamouti transmite dos símbolos sobre dos instantes y dos TX, con escala 1/√2; fija ambos enlaces durante el par y preserva la energía total del par. No se admite con canal selectivo, ni se ofrece un Alamouti multirreceptor no implementado.
- Pilotos LS: ĥ=Σconj(p)y/Σ|p|², **solo desde observaciones de pilotos con ruido**; la referencia útil no estima el canal. SIMO observa un piloto TX común en todas las RX. Alamouti usa pilotos ortogonales en tiempo por TX. Hay `pilotos` usos adicionales por bloque plano SISO/SIMO y el doble en Alamouti. Tasa útil asintótica R=C/(C+P), con C=`coherencia`; Es/N₀[dB]=Eb/N₀[dB]+10log₁₀(kR). Se informa R; los bloques finales parciales y el relleno tienen sobrecarga adicional no incluida en esta tasa asintótica.
- RRC: `rrc(8,.35,10)` entrega 81 coeficientes reales de energía unitaria, trata las singularidades y β=0. `onda` inserta ceros, conserva las colas, aplica filtro adaptado invertido y toma muestras después de 80 muestras de retardo total (40 por filtro). Devuelve I/Q de TX/RX, contribución del símbolo, decisiones temporales y EVM residual de truncamiento. **Esta vista de onda es ideal**: canales y barridos se calculan a ritmo de símbolo; no se afirma simular fading a ritmo de muestra ni ruido sobremuestreado. La equivalencia plana requiere variación lenta respecto a la duración efectiva del pulso.
- Multitrayecto: convolución lineal completa y FIR obtenido minimizando ||Hf−δ_D||²+λ||f||² con pivoteo complejo. Alinea en i+D y usa guardas cero; no supone conocimiento de los símbolos para ecualizar. Puede quedar ISI residual, realce de ruido y sesgo. Solo SISO estático con taps conocidos por hipótesis; estimación selectiva por pilotos y diversidad selectiva **se rechazan**. Las guardas/transitorios no se presentan como tasa útil adicional gratuita.
- BER incluye únicamente bits útiles. SER y EVM excluyen símbolos útiles parciales; su conteo se publica por separado. El relleno de Alamouti puede incluir un compañero completamente artificial, identificado por `bitsUtiles=0`. EVM se mide después de compensar/combinación/FIR y antes del detector, no sobre decisiones.
- Denominador ≤10⁻¹⁴ se considera observación sin información: z=0 y desempate por primer índice binario. Los bits útiles permanecen en el denominador y se registran `borrados`; no se mejora BER descartándolos.
- Cero errores permanece 0/N, nunca una BER ficticia positiva. El límite unilateral independiente 95% es 1−0,05^(1/N), separado de la tasa observada. Wilson es orientativo y condicionado a ensayos independientes; bits de QAM comparten errores de símbolo. Para fading/estimación/FIR no se publica intervalo binomial: se usan réplicas independientes y su error estándar; con ≥30 réplicas y variabilidad observada se entrega intervalo normal aproximado, no una garantía exacta.

### Barridos, exportación y teoría

`await Numerico.barrer({snrs:[10,11],formatos:['QPSK','16-QAM'],iteraciones:100,cantidadBits:12000,loteBits:12000,semilla:42,canal:'awgn',control,onProgress})` procesa lotes y cede el hilo entre ellos. Para cancelar, establecer `control.aborted=true`. La cancelación conserva conteos parciales y marca la fila/réplica incompleta; el perfil de 100×100 000 bits se obtiene cambiando los presupuestos, sin almacenar millones de puntos de constelación. No usa un Worker ni cancela en mitad del lote síncrono. La latencia de cancelación depende del tamaño y costo del lote; para FIR elegir lotes pequeños.

El resultado contiene `filas`, `replicas`, `bitsProcesados`, `total`, `cancelado`, parámetros efectivos y versión. `csv(resultado)` exporta la tabla (incluye contadores y estado completo); `json(resultado)` incluye semillas de las réplicas y metadatos. Los archivos se crean en la interfaz, no en el motor. Los streams de cada réplica son independientes y reproducibles mediante su semilla exportada; al cambiar tamaño de lote puede variar la realización selectiva/transitoria, por lo que ese parámetro también identifica la ejecución.

`teoria(formato,esN0Db)` evalúa AWGN equiprobable SISO y CSI perfecta; no se superpone como referencia de fading o pilotos. Derivación usada: la esperanza de bits erróneos de cada 4-PAM Gray, promediada sobre sus cuatro niveles y dos bits, es F(a)=[3Q(a)+2Q(3a)−Q(5a)]/4 al sumar las regiones de decisión; QPSK usa dos decisiones binarias Q(√γs). 16-QAM contiene dos 4-PAM con a=√(γs/5). 8-QAM combina dos bits 4-PAM y uno 2-PAM: [2F(a)+Q(a)]/3 con a=√(γs/3). Q se evalúa con aproximación de erf (error absoluto aproximado <1,5×10⁻⁷). A 10 dB se verifican ≈7,827×10⁻⁴ y ≈5,899×10⁻² para QPSK y 16-QAM.

`snrObjetivo(filas,berObjetivo)` interpola en log BER entre puntos positivos que encierren la meta y tengan al menos 20 errores cada uno. Devuelve `null` si no se resuelve; el umbral es un filtro de evidencia, no una certificación estadística. Para ganancia horizontal reste las SNR resueltas; si alguna es null, informe «Objetivo sin resolver». No mezcle filas de distinta modulación/técnica ni extrapole.

### Verificación A1 y pendientes

`node --test` incluye pruebas originales P01/P02 más PRBS, RRC, álgebra de diversidad, energía Alamouti, reproducción, preservación RX1, momentos de fading/ruido, BER AWGN, mejora MRC con presupuesto fijo, FIR, LS, relleno, metadatos y cancelación. Las tolerancias de BER usan 7 desviaciones binomiales más 0,001 para dependencia entre bits y aproximación de Q; momentos usan tolerancias explícitas con 10 000 coeficientes/100 000 componentes. Son regresiones reproducibles, no validación externa independiente.

Pendiente de A3: auditoría integrada independiente, bibliografía primaria verificada y revisión final. La verificación real de navegador/teclado/móvil no pudo ejecutarse por restricción de acceso al protocolo local; no se intentó un servidor u otro navegador para eludirla. Hay exportación SVG local y pruebas con DOM simulado, que no sustituyen una inspección visual. El recorrido conceptual de técnicas no numéricas permanece sin curvas.
