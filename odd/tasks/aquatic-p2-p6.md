# Medio acuático P2–P6 — propagación, enlace y validación

Completar las fases acuáticas autorizadas P2–P6 sobre la base P1 cerrada, con modelos calculables, supuestos y procedencia visibles y pruebas que distingan evidencia analítica, sintética, contraste externo y medición. Este registro no convierte un selector o una curva ilustrativa en una capacidad implementada.

## Objetivo, problema y motivo

P1 deja configuración acústica, geometría, Coppens, absorción y gráficas calculadas, pero no modela propagación por rutas, transmisión/recepción digital acústica, enlace óptico, diversidad ni importación/contraste externo. Las etapas siguientes deben completar esas capacidades sin degradar el simulador convencional, ocultar pérdidas físicas ni afirmar validación de campo inexistente.

## Autorización y límites

- **Autorizado:** implementar las etapas P2, P3, P4, P5 y P6 de esta ficha. La autorización proviene de la instrucción explícita del usuario de completar las fases restantes; no es autorización para cambiar el modo RDD ni para publicar/integrar cambios.
- **No autorizado:** editar `main`, hacer merge, push, crear PR, usar operaciones remotas o alterar archivos de usuario no relacionados. La rama local acumula las unidades; la decisión de integración queda para el usuario al cierre.
- **P1 cerrado:** `f0563b1b0ed284b5f52f98a6203c8ddfa2963e2e` (`docs(p1): close verified aquatic foundation phase`) es el punto de partida, no se reabre. El historial de revisión/waivers previos es acotado a sus candidatos y no constituye aprobación de P2–P6.
- **Preservación:** conservar los modos convencional Ideal, AWGN, Rayleigh, Rician y FIR, QPSK, 8-QAM rectangular y 16-QAM, Didáctico/Simulación/Investigación, trazas, estadísticas, exportaciones, secuencia PRBS31, semillas, interfaz y contrato P01–P10. No debilitar pruebas existentes. Mantener `file://`, scripts clásicos y cero dependencias obligatorias.
- **Motores:** reutilizar alfabetos/detectores y utilidades `Numerico`/RNG/RRC solo donde el contrato sea compatible. P3 debe tener canal acústico a ritmo de muestra separado del FIR convencional normalizado a ritmo de símbolo; no normalizar pérdidas físicas. P4 usa enlace real de intensidad OOK IM/DD y detector óptico independiente, no el detector complejo QAM. Una sola configuración acuática aplicada gobierna UI, resultados y exportación.
- **Evidencia:** para cada modelo registrar algoritmo/ecuación, referencia, unidades y conversiones, dominio, hipótesis y límites, pruebas unitarias/integración/regresión/reproducibilidad, criterios preregistrados y resultados realmente observados. Tolerancias estadísticas o numéricas adicionales necesitan justificación matemática o fuente antes de ejecutar sus tests; no se ajustan post hoc. No convertir presets sintéticos ni contraste entre simuladores en medición.
- **Datos y límites externos:** no se suministraron aquí mediciones de campo ni paquetes autorizados para calibración. P6 puede implementar importación y contraste reproducible con muestras que el usuario aporte, y validaciones analíticas; no puede reclamar calibración empírica ni equivalencia física sin datos/metadatos apropiados. Registrar esa dependencia como evidencia pendiente, no inventar datos ni bloquear el trabajo analítico independiente.
- **UI/runtime:** conservar formularios accesibles, teclado, foco, diseño adaptable, reducción de movimiento y datos textuales/tabla accesibles además de gráficos. Pruebas con DOM simulado no certifican navegador real, accesibilidad manual ni rendimiento. No usar localhost, headless, CDP u otro workaround de una frontera de navegador no disponible.

## Estado, ruta y entrega

- **Rama vigente:** `feat/aquatic-p2-p6`, creada desde P1 cerrado `f0563b1b0ed284b5f52f98a6203c8ddfa2963e2e`.
- **Ruta ODD:** escritor delegado por unidad; cada tarea cruza modelo/estado/UI y pruebas/documentación, y la lectura que prepara cada escritura pertenece a su escritor. No crear una rama por archivo.
- **TDD:** estricto, habilitado por instrucciones de usuario. Runner: `node --test`; pruebas individuales conservadas y los runners focales de cada tarea. Requisito por unidad: preregistrar contratos y fixtures → escribir prueba y observar RED → implementar → GREEN → refactor sin debilitar criterios anteriores.
- **Línea base conocida:** 80 pruebas individuales aprobadas distribuidas en 9 archivos al cierre funcional P1: gráfica acústica 3, geometría 7, física 6, configuración 7, UI acústica 20, motor 7, motor numérico 12, interfaz 14 y estilo 4. Es evidencia histórica, no una ejecución en este paso. La base legacy de 37 casos debe seguir intacta; cada escritor registra la matriz actual completa y no atribuye conteo individual a la agregación `node --test`.
- **Entrega:** `ask-on-risk` + `feature-branch-chain`, estrategia local de acumulación ya elegida por el usuario. Cada unidad cierra con commit Conventional que incluye comportamiento, tests y docs juntos. El presupuesto de ~400 líneas de autoría por slice es guía revisable, no cap ni razón para omitir pruebas; se hace una pasada honesta de cortes y se informa exceso coherente. No se crean PRs: cualquier publicación requeriría autorización posterior.
- **RDD:** estado global reportado como ON; no se cambia. El padre coordina assessment/consent/review por candidato y conserva los límites históricos; el escritor no invoca ni altera actores/modo RDD.
- **Proyección total:** 11 unidades, aproximadamente 4,000–6,000 líneas de autoría acumulada (estimación inicial, additions + deletions, no medida). La cifra solo ayuda a anticipar trabajo; los cortes por comportamiento abajo son las unidades coherentes y no se recortarán para cumplir la proyección.

## Contratos de arquitectura compartidos

1. **Unidades y fuente de estado.** UI y datos exportados identifican unidades físicas, referencia, banda, frecuencia, tiempo y convención de fase. Conversión ocurre en un límite único y documentado. Configuración aplicada, borrador, resultados y estado obsoleto no se mezclan.
2. **Física vs normalización.** En acústica, las pérdidas de propagación y reflexión se conservan; la normalización estadística o de referencia solo se aplica en el modo expresamente definido y nunca cancela silenciosamente una pérdida determinista. Las fases y retardos absolutos/relativos se etiquetan y no se duplican.
3. **Modelo incremental.** P2 entrega respuesta determinista de rutas homogéneas; P3 parte de ella con motor a ritmo de muestra, una rama SISO antes de receptores múltiples; P4 es alternativa óptica independiente; P5 agrega SIMO solo después de fijar interfaces/hipótesis; P6 importa y compara resultados sin multiplicar de nuevo pérdidas ya incorporadas.
4. **Nada inferido por asociación.** No deducir corriente, movimiento relativo, salinidad, turbidez, fading, K, correlación, pérdida de fondo o condiciones de sensor sin parámetro/modelo explícito. Cada supuesto sintético se etiqueta.
5. **Criterios antes de implementación.** Antes de cada unidad se documentan ecuaciones/fuentes, dominios, convenciones de borde, dimensiones/guardas/costo y fixtures de regresión. Para BER/PSD/Monte Carlo se define stream/semillas, independencia, tamaño y método estadístico justificable antes de ver resultados.

## Plan de trabajo por unidades

### P2-01 — Geometría de rutas y coeficientes complejos de reflexión

- **Estado:** completado localmente; P2 queda abierto hasta P2-02.
- **Ruta/evidencia:** escritor delegado; modelo de imágenes, interfaces, materiales y geometría cruza funciones puras, UI/tabla de caminos, pruebas y documentación.
- **Contrato preregistrado:** `docs/modelos-acusticos-p2.md` fija fuentes, unidades, convención temporal, raíz física evanescente, dominios, tope de cuatro rebotes, fixtures analíticos y tolerancia de redondeo antes de escribir/ejecutar pruebas.
- **Checklist:**
  - [x] Fijar ecuaciones, unidades, casos de borde y fixtures con justificación previa.
  - [x] Añadir primero pruebas puras y de integración UI; observar RED por módulo ausente antes de implementar.
  - [x] Implementar rutas/imágenes, reflexión compleja y cálculo de retardos, sin transferencia de P2-02.
  - [x] Integrar configuración y visualización accesible desde snapshots aplicados; preservar borrador/aplicación.
  - [x] Ejecutar matriz focal y regresión completa; actualizar evidencia/rollback y cerrar commit convencional.
- **Trabajo:** habilitar rutas directas y reflexiones especulares de superficie/fondo en medio homogéneo; posiciones y longitudes por imágenes, puntos de reflexión, ángulos desde normal, retardo absoluto y relativo; coeficientes complejos de presión dependientes de impedancia `Z=ρc`, con fase y convención temporal explícitas. Usar datos representativos de materiales editables como supuestos, no mediciones. Tratar transmisión evanescente con raíz física compleja y evitar NaN; para frontera aire-agua admitir Γ≈−1 o impedancia según selector. Etiquetar aproximación fluida de sedimento/roca y límites de orillas/estratificación. Incluir una configuración de una reflexión por borde y una manera acotada/rotulada de seleccionar rebotes adicionales; nunca dibujar transmisión propagante en caso evanescente. La densidad y velocidad de aire de referencia quedan editables cuando se selecciona interfaz agua–aire. Pérdida de amplitud adicional es pendiente de P2-02, no aplicada por P2-01.
- **Aceptación/prueba:** interfaces idénticas Γ=0; aire/agua normal ≈−1 bajo convención seleccionada; reflexión total ideal conserva `|Γ|=1`; caso crítico/evanescente finito y con fase definida. Para `H=20,R=40,zTX=4,zRX=8`, verificar `d0=√1616`, `ds=√1744`, `db=√2384`, `d0` menor, puntos/ángulos y retardo `d/c`. La UI muestra ruta, frontera, longitud [m], ángulo, retardo [s], Γ complejo/|Γ|²/fase y datos/tablas accesibles; no usa rayos para BER aún.
- **Rollback:** retirar solo modelo/reflexión, UI, tests y documentación P2-01; conservar P1 y APIs convencionales.
- **Evidencia observada:** commit base de P2-01 `bd3f9b39f44c46ac3a07bc536e4fc516e21efc76`. Corrección acotada posterior: RED reprodujo Γ=+1 en medios idénticos cerca de incidencia rasante por cancelación en `1−sin²θ`, y τ=Infinity/NaN con `c=Number.MIN_VALUE`; se usa `q=cosθ` para `n=1`, factorización crítica para otros `n`, y rechazo estructurado de retardos derivados no finitos. La UI ahora expone `ρaire` y `caire` como borrador editable, conserva el último resultado al invalidar valores. Focal GREEN: `node canal-acustico.test.js` 8/8 y `node interfaz-acuatica.test.js` 25/25. Matriz de diez runners: 93/93; `node --test` pasó 10 archivos agregados sin fallos; los 93 casos individuales se contaron con los diez runners directos; cinco `node --check` y `git diff --check` pasan.
- **TDD:** RED inicial de motor/UI por módulo todavía inexistente; pruebas puras e integración quedaron verdes tras implementación. Un fixture de impedancia se corrigió al valor analítico `0.411764705882353`, y se alinearon nombres de campos con la API durante la preparación del test; no se relajaron criterios ni tolerancias. Se añadió rechazo explícito para imágenes reflejadas cuyo resultado excede representación finita, evitando descartar rutas silenciosamente.
- **Límites:** tabla y SVG provienen del snapshot aplicado y exponen supuestos de materiales; pruebas son DOM simulado, no revisión visual de navegador ni validación/calibración de campo. No se modela transferencia, pérdida por distancia, absorción por ruta, waveform, ruido, BER ni óptica.
- **Commit:** base `bd3f9b39f44c46ac3a07bc536e4fc516e21efc76`; corrección `343f105c59d795099a360054ba946e1fafcb7586`. Unidad base: 477 adiciones + 39 eliminaciones; corrección: 57 + 10. El padre repitió `node canal-acustico.test.js`: 8/8. Verificación independiente focalizada: modelo 8/8, UI 25/25 y 10 archivos agregados; casos rasante/identidad, crítico/evanescente, retardo no representable y edición de aire corregidos sin hallazgos pendientes en ese alcance.
- **Forecast:** 350–500 líneas; corte se revisa una sola vez si crece naturalmente.

### P2-02 — Transferencia acústica determinista, pérdidas y retardo fraccionario

- **Estado:** implementación funcional completa y verificada; evaluación/revisión RDD pendiente por fallo nativo de filesystem de solo lectura. P2-01 fue declinada solo para su candidata; RDD global permanece ON.
- **Ruta/evidencia:** escritor delegado; integra cálculo por ruta, respuesta y UI con pruebas de señal/unidades/documentación.
- **Trabajo:** extender rutas con `TL_i(f)=10k log10(d_i/d_ref)+α(f)d_i/1000` en condiciones declaradas, amplitud `10^(−TL/20)` y producto de Γ por reflexión; fase de propagación `exp(−j2πfcτ_i)` una sola vez. `d_ref=1 m` y k (esférico 2, cilíndrico 1, empírico 1.5) se explicitan; no inferir k desde H. Frecuencia banda estrecha vs banda ancha es una elección visible: la segunda aplica respuesta dependiente de frecuencia por ruta y documenta método/fase, sin convolución circular accidental. Crear respuesta determinista `h(t,τ)`/equivalente muestreable y retardos fraccionarios con interpolación/filtro cuyo error se preregistra; no redondear retardos físicos a símbolos. Separar pérdidas de absorción, spreading/reflexión y pérdida total para inspección. No incluir ruido/fading ni afirmar BER.
- **Aceptación/prueba:** ruta de ganancia unitaria conserva señal; 20 dB deterministas dan amplitud .1 y potencia .01; absorción concuerda con `α·d_km`, dos llegadas suman complejo con fase y no potencia, retardo entero/fraccionario y respuesta impulsiva/frecuencial con fixtures analíticos. Guardas/colas y referencia temporal se verifican; resultados finitos en dominio y sin pérdida/fase duplicada. UI rotula modo/frecuencia/modelo y pérdida por contribución.
- **Rollback:** retirar solo transferencia/retardos, integración P2-02, tests/docs; P2-01 permanece.
- **Verificación observada:** `node canal-acustico.test.js` 15/15 (incluye RED inicial 8/14 por API ausente y una regresión RED 14/15 por fase derivada no finita, corregida con 15/15); los nueve runners P1 aprobaron 3, 7, 6, 7, 25, 7, 12, 14 y 4 casos; `node --test` 100/100; tres `node --check`, `git diff --check` y `git diff --cached --check` aprobados.
- **RDD:** assessment falló por declaración de archivos sin seguimiento requerida (`unassessable`, `review_due=true`); el STATUS canónico falló de forma tipada `operation_failed`, causa `read-only file system`, `mutation_outcome=not_started`. No se inventó aprobación ni se repitió el ciclo.
- **Forecast:** 350–500 líneas.

### P3-01 — Canal acústico SISO a ritmo de muestra y estado de paquete

- **Estado:** pendiente.
- **Ruta/evidencia:** escritor delegado; nuevo motor de forma de onda, adaptación de señal, estado entre lotes, interfaz y pruebas de integración.
- **Trabajo:** cadena acústica `bits → Gray QAM → RRC TX → canal ritmo de muestra → Rx` separada del `Numerico` convencional a ritmo de símbolo. Definir `Rs`, entero `sps`, `Fs=Rs·sps`, roll-off/extensión, energía de pulso, retardo de grupo, convención de fase/baseband, muestras por bloque y límites de cómputo. Reusar RRC solo si el contrato existente se verifica compatible; declarar diferencias. Retardos físicos fraccionarios por ruta a tasa de muestra. Conservar estado en streaming/lotes o usar guardas y marcar bloques independientes, sin pérdida escondida de cola o memoria. Determinista inicial, sin fading/ruido ni diversidad. La UI muestra forma de onda/IQ/pulsos/guardas, tiempo físico y de símbolo separados y ruta efectiva.
- **Preregistro/aceptación:** justificar límites computacionales antes de código; definir comparación de energía y varianza en punto de referencia. Ruta unitaria sin ruido/retardo recupera idealmente; retardo entero/fractional coincide con fixtures/interpolador; RRC ideal presenta delay/colas calculados; lotificar no cambia resultado respecto a procesamiento continuo bajo mismo estado o guardas documentadas; cancelar trabajo no bloquea navegación. No llamar al FIR convencional “canal físico”.
- **Rollback:** retirar solo motor/estado SISO y sus wiring/UI/tests/docs, conservando P2 determinista.
- **Forecast:** 350–550 líneas; no reducir precisión ni tests para aproximar 400.

### P3-02 — Fading, Doppler y ruido acústico reproducible

- **Estado:** pendiente; se ejecuta después de P3-01.
- **Ruta/evidencia:** escritor delegado; generadores/PSD/state, interfaz y pruebas estocásticas deben compartir preregistro.
- **Trabajo:** g=1, Rayleigh complejo unitario, Rician con K lineal/convenciones y media coherente, y correlación temporal (p. ej. AR(1) estacionaria solo con referencia/hipótesis explícitas); no asignar parámetros ambientales inventados. Doppler estrecho `fD≈(vr/c)fc`, signo acercándose positivo y, si se aprueba por ancho de banda/duración, escalamiento temporal o τ(t) variable sin doble conteo. AWGN y PSD tipo Wenz con componentes convertidas a potencia lineal y frecuencia válida positiva; ruido coloreado con normalización declarada al ritmo de muestra/RRC. Semillas/streams independientes de bits, canal, ruido y pilotos. No añadir RX diversity.
- **Preregistro/aceptación:** documentar distribución/PSD/energía/covarianza, convención de signo, rango y variación antes de las pruebas, con método y tolerancia estadística justificados. K=0 reproduce Rayleigh; la energía media unitaria se verifica con ensayo determinista justificable; `fc=20 kHz,c=1500,v=1 m/s` aproxima 13.3333 Hz y v=0 es identidad; componentes PSD suman linealmente; la misma semilla/configuración reproduce las mismas muestras; se comprueba la varianza tras el filtro de recepción sin convertir indebidamente SNR por muestra. Sin BER “física” ni datos ambientales calibrados.
- **Rollback:** retirar solo los modelos aleatorios, Doppler y ruido con su configuración/UI/tests/docs; conservar P3-01 determinista.
- **Forecast:** 350–550 líneas.

### P3-03 — Sincronización, CSI, ecualización y métricas SISO

- **Estado:** pendiente.
- **Ruta/evidencia:** escritor delegado; receptor, estimación, métricas y visualización requieren contrato conjunto y pruebas de recuperación/error.
- **Trabajo:** sincronía/alineación/compensación Doppler según modelo, filtro adaptado, muestreo, pilotos observados y presupuesto, CSI perfecta solo como hipótesis explícita, estimación/equalización sin usar bits útiles como referencia secreta. Comparar sin equalizador, ZF/FIR regularizado y MMSE únicamente cuando canal/covarianza/ruido/retardos están definidos; distinguir métodos. Mostrar CIR/TVIR, H(f), PDP, EVM, BER/SER, SNR/EsN0/EbN0 y tasa útil/overhead según referencias declaradas. Ceros reportados como 0/N con incertidumbre aplicable, nunca BER artificial. Aún SISO.
- **Aceptación/prueba:** caso ideal recupera entrada; ruta/ruido/eco analítico da salida esperada y evidencia ISI/ecualización; pilotos son realmente transmitidos/observados; no usa payload real como verdad; sincronización no duplica Doppler; resultados y exportaciones comparten misma configuración/semilla, N/errores/condición de modelo. Para BER preregistrar benchmark analítico y criterio estadístico antes de observar curvas; no declarar comparación externa si no es equivalente.
- **Rollback:** retirar receptor/estimación/métricas/UI/tests/docs, conservando motor SISO determinista/aleatorio de P3-01/02.
- **Forecast:** 350–550 líneas.

### P4-01 — Enlace óptico Beer–Lambert y OOK IM/DD independiente

- **Estado:** pendiente; independiente del procesamiento acústico P3.
- **Ruta/evidencia:** escritor delegado; motor óptico, formulario/presets espectrales, receptor real-valued y pruebas propias no deben mezclarse con detector QAM.
- **Trabajo:** presets a 532 nm con a/b [m⁻¹] editables y procedencia: marina muy clara (.053,.003), océano claro (.069,.080), costera (.088,.216), puerto turbio (.295,1.875); sin preset de río derivado de salinidad. Al cambiar λ, exigir parámetros/importación espectral correspondientes. Implementar κ=a+b, Beer–Lambert `Pt·Ggeo·exp(−κd)`, geometría de haz uniforme `r=r0+d tanθ`, apertura centrada `Ggeo=min(1,A_rx/(πr²))`, alineación [0,1], corte FOV explícito, latencia `d·n_refr/c_vac`; declarar aproximación/omisiones. OOK NRZ con potencia no negativa y detector real de corriente `I=responsividad·Pr`; implementar ruido solo con hipótesis/varianza eléctrica definida. No reutilizar α acústica ni detector QAM.
- **Preregistro/aceptación:** con a+b=.056 m⁻¹, d=10 m, G=1, transmisión = exp(−.56)≈.571209; d=0 y a=b=0 identidad del medio. Sin ruido y enlace no nulo, OOK recupera bits; corte FOV/alineación 0 no genera BER perfecta por ausencia de señal; geometría/potencia/umbral e histograma/texto utilizan mismos parámetros. Confirmar λ/unidades/semillas y que no exista QAM detector invocation.
- **Rollback:** retirar solo motor/rama óptica/OOK/UI/docs/tests; acústica y convencional quedan intactos.
- **Forecast:** 350–500 líneas.

### P5-01 — Recepción SIMO y geometría de ramas

- **Estado:** pendiente; depende de P3-03 y de interfaces de canal.
- **Ruta/evidencia:** escritor delegado; amplía configuración geométrica, respuesta por RX, preserva el flujo RX1 y agrega pruebas de no-regresión.
- **Trabajo:** 2–4 RX, posiciones propias dentro del dominio, distancia/rutas/CIR por receptor, correlación espacial como parámetro separado de correlación temporal y entre rutas. Determinar cómo la geometría cambia el canal por rama sin inferir independencia solo por distancia/salinidad. Preservar recepción RX1 al añadir ramas y explicar la potencia total TX fija; evitar que más ramas equivalgan accidentalmente a más energía TX. Alamouti no se habilita aún para canal selectivo/variable.
- **Preregistro/aceptación:** una rama reproduce exactamente P3 SISO; agregar RX conserva estímulo, canal, ruido y bits del receptor 1; con correlación ρ=1, el caso comparte la ganancia y las ramas independientes cumplen el modelo. La matriz/covarianza usada es PSD cuando sea general; no se introduce correlación de ruido cuando solo el desvanecimiento está correlacionado. Los controles y la visualización distinguen el número de trayectorias del número de receptores.
- **Rollback:** retirar solo el estado, la geometría y la recepción multirrama de P5-01; conservar SISO.
- **Forecast:** 300–450 líneas.

### P5-02 — Combinación y ecualización multicanal compatible

- **Estado:** pendiente; depende de P5-01.
- **Ruta/evidencia:** escritor delegado; SC/EGC/MRC en canal plano y combinación/ecualización en frecuencia requieren hipótesis distintas y cobertura numérica conjunta.
- **Trabajo:** SC, EGC y MRC solo cuando el canal efectivo es plano/compensado, y CSI y ruido satisfacen sus hipótesis. Para canal selectivo, usar combinación/ecualización por frecuencia o un método multicanal con regularización/covarianza declarada; no aplicar MRC escalar directamente a los taps. Alamouti convencional sigue deshabilitado para un canal selectivo sin algoritmo/condiciones demostrados. Separar ganancia de combinación y diversidad; mantener igual presupuesto de energía TX, pilotos/overhead, guardas y estimación.
- **Preregistro/aceptación:** para un RX, cada método compatible devuelve la misma salida compensada; dos ramas sin ruido recuperan la entrada aunque una esté anulada; el resultado concuerda con ecuaciones/fixtures y falla explícitamente con denominador/covarianza inválidos. El canal selectivo se prueba con respuestas/taps conocidos y sin usar el payload como oráculo. No afirmar ganancia BER ni umbral de diversidad hasta fijar pruebas estadísticas previas.
- **Rollback:** retirar solo los combinadores/ecualizadores y su interfaz/tests/docs; conservar SIMO básico.
- **Forecast:** 350–500 líneas.

### P5-03 — Barridos, comparación de coste y exportaciones

- **Estado:** pendiente; depende de P5-02.
- **Ruta/evidencia:** escritor delegado; barridos asíncronos/cancelables y snapshots/exportación añaden flujo de estado, rendimiento y pruebas.
- **Trabajo:** barrer L versus L−1 receptores con igual energía TX, canal base, presupuesto, ruido, estimador y método; mantener N observado, errores, réplicas, incertidumbre/cero-error 0/N, no extrapolar BER objetivo no alcanzado. Añadir límites de muestras/taps/operaciones/tiempo, procesamiento por lotes que cede control y cancelación; reportar coste estimado (operaciones/taps/guardas/latencia) sin afirmar consumo FPGA. Exportar configuración, semilla, perfiles editados, modelos, unidades, supuestos, versión, N/errores y resultados completos a JSON/CSV/SVG si extensión existente lo soporta; mismo snapshot para tabla/gráfico/export.
- **Preregistro/aceptación:** misma semilla y preset repiten barrido; cancelación no bloquea UI ni acepta resultados obsoletos; exportación coincide con valores visuales y puede validarse al reimportar; comparaciones respetan igualdad de presupuesto. BER=0/N no se dibuja como una medición positiva. Escenarios costosos permanecen pendientes honestamente cuando no se ejecuten.
- **Rollback:** retirar solamente barridos/comparación/exportación P5-03, conservando P5-01/02.
- **Forecast:** 350–500 líneas.

### P6-01 — Importación offline de rutas/TVIR y metadatos

- **Estado:** pendiente.
- **Ruta/evidencia:** escritor delegado; parser, esquema/validación, trazabilidad UI y pruebas de fixtures deben permanecer offline y junto al contrato documental.
- **Trabajo:** importar JSON/CSV de rutas y, si el formato/caso de prueba está autorizado, matrices complejas TVIR medidas. Registrar fuente, versión, licencia/procedencia disponible, frecuencia/banda, Fs, unidades, fase/convención, posición/condición de medición, tiempos, calibración y método; validar forma/dimensiones/tipos/valores finitos/duplicados/dominio e informar errores sin importación parcial silenciosa. Soportar importación de perfiles BELLHOP/KRAKEN solo mediante formatos definidos y casos permitidos, preservando unidades/fase/frecuencia. Marcar si los datos ya incluyen expansión, absorción, reflexión o ganancia; no multiplicar de nuevo pérdidas/Γ/propagación. No instalar dependencias externas.
- **Preregistro/aceptación:** casos analíticos de identidad/eco conocido se importan o exportan con resultados equivalentes; unidades o banda ausentes/ambiguas se rechazan o marcan no calculables conforme al contrato; datos malformados no alteran la sesión aplicada; el origen/modelo permanece exportable; se comprueba evitar pérdida doble con un factor conocido. No afirmar que los casos sintéticos son mediciones.
- **Dependencia:** el importador y los contratos analíticos pueden avanzar con casos sintéticos declarados; para afirmar contraste/calibración específica se necesitan datos medidos autorizados, licencias y metadatos.
- **Rollback:** retirar solo esquema/parser/UI de importación/tests/docs de P6-01.
- **Forecast:** 350–500 líneas.

### P6-02 — Matriz global, contraste y límites de calibración

- **Estado:** pendiente; depende de P6-01 para importaciones y de APIs anteriores para contraste.
- **Ruta/evidencia:** escritor delegado; cierre requiere consolidar pruebas cruzadas/documentación por fase, no alterar modelos para concordar retrospectivamente.
- **Trabajo:** mantener matriz requisito→fase→API/UI→prueba→evidencia/estado; comparar ecuaciones/casos analíticos vs fuentes NPL, reflexión/retardo vs casos analíticos, reproducibilidad estadística, OOK vs Beer–Lambert y resultados importados vs configuración/convenciones. Si datasets autorizados y suficientemente documentados se incorporan, reportar banda/tasa/convolución/condición y limitaciones por caso (Watermark solo dentro de bandas y condiciones fuente; no transferir validación marina a río). Contrastar otras herramientas es comparación sintética, no validación experimental. Dejar pendientes calibración de campo/ber contra literatura cuando los datos sean ausentes/no equivalentes; no ajustar modelos para forzar acuerdo. Incluir trazabilidad de toda técnica aún conceptual/no implementada y límites de ejecución/rendimiento/browser.
- **Aceptación/prueba:** mapa completo P2–P6 y estado de cada criterio; pruebas analíticas/entre fases ejecutables y resultados exactos; cada afirmación externa traza a conjunto de datos/versión/banda/unidades/configuración efectiva. Ausencia de datos produce estado explícito “no validado/no calibrado”, no dato fabricado ni PASS. Reejecutar matriz de pruebas disponible completa sin cambiar aserciones de la base.
- **Dependencia/alcance:** no hay datos de campo suministrados en esta preparación. Calibración empírica solo queda cerrada si datasets/metadatos autorizados llegan después; de lo contrario se cierra honestamente como pendiente y no se afirma.
- **Rollback:** retirar solo la matriz/reporte P6-02 y sus actualizaciones documentales/tests; no borrar artefactos de importación o fuentes.
- **Forecast:** 250–400 líneas.

## Comprobaciones por unidad

Cada escritor registra los comandos exactos y sus resultados, incluyendo RED, GREEN, refactor, errores corregidos y pruebas no ejecutadas. Base de regresión: ejecutar individualmente los 9 archivos P1 listados arriba y cualquier test nuevo; luego `node --test`, `node --check` para cada JS nuevo/modificado, `git diff --check` y `git diff --cached --check` antes de commit. Los archivos individuales determinan el conteo; el runner agregado determina archivos/casos que reporta, sin confundir ambos. Para render/UI, el DOM simulado cubre integración funcional solamente. Para función analítica, registrar resultados de los fixtures preregistrados antes de claims de concordancia. Costos altos/externos se reportan pendientes, no se sustituyen por un test más débil.

## Aceptación del programa P2–P6

- [ ] P2 determinista implementa rutas/reflexión, pérdidas y retardo fraccionario sin ocultar fase/potencia ni llamar a un motor de BER aún no construido.
- [ ] P3 demuestra una cadena acústica SISO a ritmo de muestra, estado/guardas, fading/Doppler/ruido reproducibles, sincronización/CSI/ecualización y métricas bajo contratos preregistrados.
- [ ] P4 calcula enlace OOK IM/DD independiente con Beer–Lambert, geometría de haz/FOV/ruido declarado y resultados compatibles con su configuración.
- [ ] P5 ofrece SIMO con rama RX1 preservada, métodos de combinación únicamente bajo hipótesis válidas, barridos/exportaciones reproducibles y costo honesto; no confunde multipath con diversidad.
- [ ] P6 valida importaciones/procedencia/unidades/banda/fase/no doble pérdida y deja matriz global rastreable; claims de calibración/medición se limitan a datasets autorizados y realmente evaluados.
- [ ] Cada unidad tiene un commit convencional, tests/docs, rollback, resultado real y ausencia de regresión en el simulador convencional; unidades completadas no implican revisión/recibo RDD.
- [ ] No hay push/PR/merge ni dependencias obligatorias; integración a `main` permanece decisión del usuario.

## Estado de preparación y siguiente paso

- **Base P1:** `f0563b1b0ed284b5f52f98a6203c8ddfa2963e2e` en `feat/aquatic-p1`; 80 casos individuales históricos, 9 archivos agregados, sin afirmar revisión aprobada para candidates que fueron explícitamente omitidos.
- **Branch de P2–P6:** `feat/aquatic-p2-p6`, creada localmente desde P1 cerrado. Preparación documental confirmada en `ded6dbf8673ff6e9d24f40df4cec602ce874afd8`.
- **Protecciones verificadas antes de crear:** `.atl/`, `Apuntes_HERMES_IEEE.pdf` y `Especificacion_Maestra_HERMES_62861_Canal_Acuatico.md` estaban sin seguimiento; deben seguir intactos y excluidos de staging.
- **Preparación observada:** ficha inicial escrita/leída y confirmada; espejo completo Engram `odd/aquatic-p2-p6/tasks` (#637) creado y leído antes de implementar. P2-01 y su corrección registradas arriba; sincronización de esta actualización se hace en el cierre del padre.
- **Siguiente unidad:** P2-02 — transferencia determinista y retardos fraccionarios; iniciada tras la decisión explícita de omitir la revisión nativa de P2-01. P3–P6 siguen pendientes y conservan su orden/dependencias.

## Estado de comprobación automática

- El modo RDD sigue globalmente ON; no fue desactivado. Las omisiones autorizadas para candidatas P1 no se trasladan a P2–P6.
- La candidata P2-01 se presentó al flujo nativo tras actualizar y sincronizar Gentle AI. El usuario respondió `declined` al consentimiento de esa candidata; se omite únicamente esa revisión, sin crear aprobación/recibo y sin desactivar RDD.
- P2-01 mantiene sus pruebas funcionales y verificación independiente focalizada. No se declara revisión automática aprobada ni P2 completa. Las fases posteriores continúan con los criterios funcionales y el RDD nativo sigue ON para candidatas futuras.
- No se hizo push, PR ni merge a `main`; archivos personales sin seguimiento intactos.

## Log

- **L1:** Solicitud original: completar las fases P2–P6 previamente autorizadas, mantener las validaciones y no publicar cambios remotamente sin autorización.
- **L2 — 2026-12-28:** El usuario respondió `declined` para el consentimiento nativo específico de P2-01. Se omite esa revisión, RDD permanece ON y el trabajo continúa bajo las comprobaciones funcionales ordinarias.
- **L3 — 2026-12-28:** Se inicia P2-02 conforme a su contrato existente; el escritor debe preregistrar fixtures/fuentes, observar RED, implementar GREEN y documentar resultados reales.
- **L4 — 2026-12-28:** Revisión del padre encontró que entradas finitas extremas podían producir `Infinity`/`NaN` al dividir distancias o formar `f·τ`. Se preregistró una regresión RED, se usó diferencia de logaritmos para el spreading y se añadieron rechazos estructurados para respuestas/sumas derivadas no finitas.
- **L5 — 2026-12-28:** P2-02 pasó las comprobaciones funcionales; la revisión nativa quedó pendiente porque Gentle AI no pudo abrir el checkout por `read-only file system`. Se conserva el cambio local y no se infiere PASS.
