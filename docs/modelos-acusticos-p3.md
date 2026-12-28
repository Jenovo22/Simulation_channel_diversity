# Cadena acústica SISO P3-01: uso y modelo

P3-01 agrega una cadena de forma de onda determinista y separada del FIR convencional a ritmo de símbolo. La ruta es `bits → Gray QAM normalizada Es=1 → RRC TX → canal de muestras P2-02 → RRC RX adaptado → muestras de decisión`. No se reutiliza el detector de BER ni se agregan ruido, fading, Doppler, sincronización, ecualización, diversidad o métricas BER.

Este documento describe el modo determinista. Para activar desvanecimiento, Doppler o ruido en el mismo paquete, consulte [P3-02](modelos-acusticos-p3-02.md).

## Ejecutar un paquete

1. Abra `index.html` como archivo local, seleccione **Acústico** y aplique una configuración P1 válida.
2. En P2, seleccione **Banda estrecha**, ajuste `fc`, `d_ref` y `k`, y pulse **Calcular rutas y transferencia P2-02**. La opción de banda ancha de P2 muestra respuestas en frecuencias discretas, pero no filtra la forma de onda de P3-01.
3. Introduzca grupos completos de bits, deje el desvanecimiento y el ruido desactivados, con velocidad radial cero, y pulse **Ejecutar paquete independiente**. Puede cancelar durante el cálculo o al preparar la presentación. La salida muestra la forma de onda TX, decisiones I/Q RX, guardas y retardos; no presupone que las decisiones coincidan con los bits TX.

La última salida completa queda visible si se cancela o se rechaza un paquete. Un cambio de configuración la marca como obsoleta cuando deja de coincidir con los parámetros vigentes. En particular, si edita P1, aplique P1 y recalcule P2 antes de volver a ejecutar P3-01. Si solo edita P2, recalcule P2; si solo edita P3, basta con volver a ejecutar el paquete. El estado de aplicación conserva la instantánea P1/P2/P3 junto con la salida y su indicador de obsolescencia; esta etapa no incorpora exportación.

## Parámetros, reloj y energía

| Parámetro | Preregistro | Unidad / límite |
|---|---|---|
| Tasa de símbolos `Rs` | 1000 por defecto | símbolos/s, finita positiva |
| Muestras/símbolo `sps` | 8 por defecto, entero | `2..32` |
| Tasa de muestras `Fs` | `Rs · sps` | muestras/s; una fuente única, sin inferencia |
| RRC roll-off `β` | 0.35 | `0..1` |
| RRC span | 10 | símbolos, entero `2..12`; `span·sps` debe ser par |
| Símbolos por bloque | 1..256 | límite de costo explícito |
| TX samples | `(N−1)sps + 1 + L−1`, `L=span·sps+1` | máximo 8545 con límites anteriores |
| Delay físico | `τ_i Fs` | muestras reales; máximo `ceil(τmax Fs)≤4096` |
| Convención | compleja baseband, `Re{P exp(+j2πfct)}`, fase de ruta `exp(−j2πfcτ)` solo en P2 | banda compleja alrededor de `fc` |

Los taps RRC son la fórmula raised-cosine root en tiempo discreto, truncada simétricamente a ±span/2 símbolos y normalizada a energía `Σ|h[n]|²=1`. El grupo de cada filtro es `(L−1)/2=span·sps/2` muestras; TX y RX juntos aportan `span·sps` muestras. La normalización es energía de pulso a la tasa de muestra, no compensación de pérdidas acústicas. `Numerico.rrc` es reusable: implementa esta misma fórmula, parámetros/dominio, energía unitaria, longitud `span*sps+1` y simetría; `Numerico.onda` confirma TX→convolución RRC reversa→muestreo en delay total, pero su canal es identidad y se usa solo como fixture/contrato, no como motor de P3.

## Bloques, guardas y costo

Cada llamada procesa un paquete **independiente**, rellenado con ceros, sin transmisión continua: no conserva memoria entre llamadas. TX conserva sus transitorios completos; la cadena agrega la guarda `ceil(τmax Fs)` al canal y conserva la cola completa `L−1` en RX. El centro de símbolo es `span·sps + τmin·Fs + m·sps`, evaluado por interpolación lineal si no es entero. Las rutas posteriores conservan retardos relativos e interferencia entre símbolos; no se alinean ni normalizan por separado.

Con los límites de la tabla y hasta nueve rutas, la salida de canal tiene como máximo 12 641 muestras y el filtro RX necesita como máximo `12 641 × 385` contribuciones complejas. Los límites se comprueban antes de reservar los búferes. La interfaz programa turnos con temporizadores locales: cada turno de filtro procesa hasta 32 entradas y cada turno de canal, hasta 256 entradas de una ruta. El motor usa los coeficientes complejos calculados por P2 y acumula las contribuciones con la misma interpolación de dos puntos. Los búferes conservan la memoria **dentro** del paquete al ceder el turno. La presentación prepara grupos de hasta 32 filas o puntos de constelación; la inserción final del gráfico y las tablas acotadas es síncrona. Un cambio de medio o de parámetros cancela el trabajo en curso sin publicar resultados parciales.

## Fixtures y tolerancias fijados antes de tests

- Reusar RRC `sps=8, β=.35, span=10`: 81 taps simétricos; energía `1 ± 1e−12`; grupo TX/RX combinado 80 muestras. El centro del autocorrelador es `1 ± 1e−12`.
- Un símbolo QPSK aislado normalizado tiene energía 1; la TX RRC mantiene energía 1 ± `1e−12` sobre su soporte completo.
- Canal unitario P2 (`d=d_ref=1 m`, `τ=0`, `Γ=1`, `α=0`, `k=2`) deja sin cambio símbolos y decisiones QPSK en los instantes de símbolo. Tolerancia complex absoluta `1e−10` en centro, suficiente para acumulación doble de ≤81 términos; no es tolerancia física.
- Eco a `τ Fs=3.25` conserva delay 3.25 en la salida y usa interpolación lineal P2-02, sin cuantizar a símbolo. Comparación con fixture directo calculado en las mismas coordenadas: error de interpolador preregistrado por P2-02 `≤0.013` magnitud para offsets medio-sample y `f≤0.05Fs`; no se generaliza fuera de banda ni se supone pulso ideal tras un multipath.
- Misma entrada/configuración/rutas en dos llamadas de paquete independiente produce byte-a-byte las mismas salidas; cambio del bloque anterior no altera el siguiente. Guardas/colas se exponen, no se truncan.
- La salida reporta potencia/energía determinista del bloque y referencia de muestreo; no se estima varianza porque no hay proceso aleatorio en P3-01.

### Preregistro del cierre funcional P3-01

- **Retardo fraccionario:** símbolo `01`, ruta unitaria salvo `Γ=j`, `fc=20 kHz` y `τFs=3.25` a `Fs=8000`. Como `fcτ=8.125`, la ganancia compleja es `(1+j)/√2`. Para cada muestra, incluidas ambas colas, comprobar I y Q de `g·(0.75 x[n−3]+0.25 x[n−4])` con ceros fuera del soporte. Cota absoluta `1e−10` por componente para redondeo doble, no para error físico. Triangular con ruta unitaria a retardo entero `4` y `fcτ=10`.
- **Continuidad con guardas:** paquetes QPSK `0001` y `101100`, `sps=8`, `span=2`, eco complejo a `3.25` muestras además de la ruta directa. Referencia de un solo tren continuo: insertar suficientes símbolos nulos para que el inicio del segundo paquete esté en `ceil(Nrx₁/sps)·sps`, calcular la cascada como convolución compleja lineal con un impulso de canal calculado independientemente. Comparar I/Q de ambos soportes completos y comprobar cero en el intervalo de guarda con `1e−10` absoluto; la referencia acumula menos de 128 términos por componente. Los huecos son ceros, no una palabra QAM.
- **Trabajo interrumpible:** la misma cadena debe producir idéntico resultado drenada directamente o por lotes cooperativos, incluidos 256 símbolos y filtros largos. La convolución cede cada 32 entradas (máximo 12 320 contribuciones por paso); canal y preparación de tablas también ceden, sin publicar una salida parcial. El arnés Node/DOM controla los turnos: cancelar después de avances de cálculo o con presentación pendiente, cambiar medio o editar borradores no reemplaza la salida; la ejecución más reciente sí puede publicarse.
- **Procedencia:** la salida conserva P1 aplicado, P2 aplicado (geometría, rutas, modo, frecuencia, referencia, expansión y absorción efectiva) y entrada P3. Los cambios de P1/P2/P3 marcan la salida obsoleta; un cambio de transferencia requiere recalcular P2. Si P2 aplica banda ancha, P3-01 la rechaza explícitamente: las muestras de `H(f)` de P2 no constituyen un filtro de forma de onda.

## Fuentes y límites

- J. G. Proakis & M. Salehi, *Digital Communications*, 5th ed., McGraw-Hill (2008), capítulos de transmisión digital y filtros Nyquist/RRC: referencia conceptual de conformación root-raised-cosine y filtro adaptado. Las fórmulas y convención de unidades están congeladas arriba; no se ajustan a datos.
- `Numerico.rrc` aporta el pulso; `Numerico.onda` sirve de referencia de contrato en `motor-numerico.js`. `CanalAcustico.calcularTransferencia` aporta ganancia compleja por ruta y `CanalAcustico.aplicarBandaEstrecha` define el depósito fraccionario de P2-02; P3-01 lo aplica por lotes. `Motor` aporta el alfabeto Gray QAM, la normalización por potencia media y la decisión al ritmo de símbolo.
- El RRC es banda base idealizada con truncación finita; señales RF reales, espectro de transductor, Doppler, ruido, canales variables, sincronía y calibración no se modelan. Prueba DOM no certifica navegador, accesibilidad manual o rendimiento.
