# HERMES 62861 · Recorrido ideal

**Abra `index.html` con un navegador moderno** (doble clic o, en Linux, `xdg-open index.html`). Mantenga los archivos en la misma carpeta. No requiere internet, servidor ni instalación. Node solo se usa para verificar el motor: desde esta carpeta ejecute `node --test`.

## Guía de cinco minutos

1. **Siga el grupo `10`.** Al abrir, la fuente contiene `101100011101`. Pulse **Siguiente**: en QPSK el primer grupo ocupa (1, −1). Avance a normalización: ambas coordenadas se dividen entre √2.
2. **Prediga la decisión.** El canal entrega la misma muestra. Abra las operaciones por candidato: solo `10` tiene distancia cero. Llegue a evaluación y distinga 0/12 bits de 0/6 símbolos erróneos.
3. **Cambie la geometría.** Elija **8-QAM → Aplicar configuración**. Debe ver `101 | 100 | 011 | 101`: el primer grupo es (3, −1)/√6. Seleccione el segundo símbolo y observe el cambio de punto. Esta 8-QAM es rectangular, no 8-PSK; otras geometrías dan otras distancias.
4. **Compare con 16-QAM.** Aplique el cambio: ahora hay tres grupos de cuatro bits y se usa √10 como divisor. Pruebe una cadena propia; si no contiene grupos completos, la pantalla conserva la última ejecución válida y avisa del error.
5. **Explore la diversidad.** Elija espacial RX, observe el enlace adicional descrito y los bloques con contorno y etiqueta. ¿Cambió la decisión? No: cambió el mapa, no la simulación. Explique qué observación adicional necesitaría MRC y por qué este mensaje ideal no permite estimar una mejora en BER.

Use Tab para recorrer controles y Enter o Espacio para activar botones. Puede visitar los bloques en cualquier orden; **Reiniciar recorrido** vuelve al primer grupo sin modificar los parámetros.

## Especificación de T1

Entrada: 1–240 bits manuales, longitud múltiplo de k = log₂ M. Salida: para cada grupo, etiqueta, I/Q original, punto normalizado con la energía equiprobable completa, observación y distancias cuadráticas a todos los candidatos. En un empate se elige el primer índice binario. El detector no recibe la referencia. El evaluador compara todos los bits y símbolos sin relleno. La navegación no regenera datos.

`motor.js` define la traza; `docente.js`, las etapas y técnicas; `grafico.js`, la geometría; `interfaz.js`, la configuración y la navegación. El único modelo numérico es SISO ideal a ritmo de símbolo. Pulso, filtro y muestreo son equivalentes ideales, no señales temporales calculadas. No hay realizaciones aleatorias ni resultados de Monte Carlo.

## Matriz de verificación

| Requisito | Bloque y comprobación | Resultado T1 |
|---|---|---|
| P01 | Agrupación → demapeo, `motor.test.js` | Recuperación exacta; 6, 4 y 3 símbolos. |
| P02 | Tabla y normalización, enumeración de puntos y pares | Energía media 1; distancias mínimas 2/√2, 2/√6, 2/√10; vecinos Gray. |
| P03 | Evaluador, tres alfabetos | BER = SER = 0 en ideal; RRC y EVM residual pendientes (T2). |
| P04 | AWGN y teoría | Pendiente T2. |
| P05–P06 | Combinación y Alamouti | Pendientes T3; el mapa no sustituye la prueba. |
| P07 | Correlación, Rician y ecos | Pendiente T3–T4. |
| P08 | Reproducción estadística, cancelación, exportación | Pendiente T5. |
| P09 | Interfaz | Chromium local cargó el primer bloque por `file://`; no se verificaron teclado, móvil ni topologías numéricas. |
| P10 | Evaluador y mapa | Ceros ideales comprobados; técnicas identificadas como conceptuales. Verificación integrada de curvas pendiente T5. |

## Motor numérico A1 (API compartida; interfaz en integración)

El apartado T1 anterior describe la interfaz original, **no la capacidad de la API nueva**. `motor-numerico.js` conserva intacto el contrato de `motor.js` y usa sus tablas y detector. En navegador se carga después de `motor.js` mediante un script clásico; publica `Numerico` y funciona por `file://`. En Node: `require('./motor-numerico')`. No instala dependencias.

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

Pendiente de A2/A3: conectar este motor a todos los controles y fichas, pruebas completas de navegador/teclado/móvil, exportación gráfica y bibliografía primaria verificada. No se atribuyen esas pruebas al motor. El recorrido conceptual de técnicas no numéricas permanece sin curvas.
