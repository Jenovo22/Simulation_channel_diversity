# HERMES 62861

Objetivo: que un estudiante pueda explicar la decisión sobre un grupo de bits y contrastar un caso individual con una tasa de errores. Alcance: prompt maestro completo, aplicación local en español sin dependencias de compilación. Conservar el documento original.

- [x] T1: recorrido ideal interactivo para los tres mapeos, pruebas P01/P02 y parte ideal de P03; mapa conceptual desde el inicio.
- [x] T2: pulso RRC, AWGN, PRBS y teoría; P03/P04.
- [x] T3: Rayleigh, diversidad RX y Alamouti con trazas reproducibles; P05/P06 y correlación de P07.
- [x] T4: Rician y multitrayecto con ecualización; completar P07.
- [ ] T5: modos estadísticos, exportaciones e incertidumbre implementados; verificación P08/P10 registrada, P09 real y aceptación final pendientes.

Ruta: escritor delegado por tarea (varios módulos, pruebas y documentación). Pruebas funcionales locales; TDD estricto activado por las instrucciones actuales (RED → GREEN → REFACTOR), ejecutor: `node --test`. Primera prueba: `node --test`. Estimación total superior a 400 líneas. Repositorio Git existente, base `6a1a721`. Integración local en `main` autorizada explícitamente; sin push ni PR. Siguiente paso: correcciones de auditoría.

## Evidencia de T1

- Apertura: doble clic en `index.html`. Guía, especificación y matriz P01–P10 en `README.md`.
- `node --test`: antes, 0 pruebas; después, 7 aprobadas, 0 fallidas. Recuperación exacta de 12 bits, energía media, distancias, adyacencia Gray y conteos ideales comprobados.
- Smoke local: `chromium --headless --disable-background-networking --disable-sync --disable-gpu --no-first-run --dump-dom "file://$PWD/index.html"`. El DOM mostró «1/7 · Fuente y agrupación · símbolo 1: 10». No acredita navegación completa por teclado ni revisión visual móvil.
- Solo SISO ideal numérico; siete técnicas de diversidad conceptuales. Sin ruido, onda, diversidad numérica ni barridos. P03 queda parcial.
- Reversión de T1: retirar `index.html`, `estilo.css`, `motor.js`, `docente.js`, `grafico.js`, `interfaz.js`, `motor.test.js` y `README.md`; desmarcar T1 y retirar su evidencia en los registros. No modificar el prompt maestro.


## Correcciones de auditoría — alcance autorizado

La revisión del 20 de diciembre de 2026 confirma T2–T5 pendientes en la base `6a1a721`.
Conservar las constelaciones, el detector independiente y el prompt maestro original.
Documento canónico: `odd/tasks/hermes.md`; la copia histórica `odd/hermes/tasks/hermes.md` no es fuente de progreso nuevo.

- [x] A1: motor compartido reproducible: PRBS31, RRC/filtro adaptado, AWGN, fading, diversidad RX/Alamouti, multitrayecto/ecualización, métricas y simulación estadística; pruebas deterministas.
- [x] A2: integrar cadena pedagógica, topologías correctas, visualizaciones específicas, controles de canal/diversidad y modos didáctico/estadístico/investigación con exportación.
- [x] A3: correcciones, verificación numérica integrada, matriz y documentación; A2+A3 integradas en main local. Revisión nativa final omitida por el usuario, no aprobada.
- [ ] V1 / P09: comprobar visualización, teclado y móvil en navegador real cuando la política lo permita; sin workaround.
- [ ] V2: ejecutar los perfiles estadísticos pesados completos antes de acreditar ese presupuesto.

Ruta por tarea: delegada (A1/A2: varios archivos y lógica nueva; A3: ejecución y verificación independiente).
Estimación: 2150–3350 líneas; 400 líneas es una guía, no un motivo para comprimir código u omitir pruebas.
Entrega: integración local en main solicitada por el usuario; no se crean PR ni se realizan operaciones remotas.
Aceptación: una sola fuente de cálculo, semilla reproducible, técnicas conceptuales identificadas, no inventar resultados BER ni evidencias visuales.
Comprobaciones: `node --test`, comprobaciones de sintaxis, humo de interfaz cuando el entorno lo permita. Registrar cada fallo y limitación.
RDD: activado globalmente; A1 revisada/aprobada con acknowledgement exacto consumido. Base revisada e integrada en main local: `23c5fd15569acac1dcc799af79e57385a81f6f0c`. El usuario pidió «Salta la revisión e integralo en el main»: revisión nativa final A2+A3 OMITIDA POR EL USUARIO, no aprobada. El orquestador ejecutó una sola vez el declive nativo y verificó declined_this_candidate para el objetivo exacto; futuras revisiones globales no cambiaron. Main local integrado hasta `91f15e8ade9e098df8458bddd844af6ce6abb25c`.
Próximo paso: el orquestador integra este cierre documental pasivo; V1/P09, V2 y la aceptación total permanecen abiertos. No hay push autorizado/realizado en este cierre.

## Evidencia A1

- Ruta: delegada, motor numérico nuevo + pruebas + documentación (varios archivos/lógica nueva); no se modificó la interfaz ni el prompt maestro.
- RED: `node --test` observó 7 pruebas legadas aprobadas y fallo por ausencia de `motor-numerico.js`. Segundo RED de metadatos: 18 aprobadas, 1 fallida (defaults efectivos omitidos en exportación).
- GREEN: `node --test`: 19 aprobadas, 0 fallidas. Incluye tres semillas por modulación AWGN de 120 000 bits, momentos y comparación SISO/MRC de 120 000 bits. `node --check motor-numerico.js`, `node --check motor-numerico.test.js` y `git diff --check`: sin errores.
- Capacidades: PRBS31 por estado, streams independientes, RRC ideal alineado, cinco canales a ritmo de símbolo, SC/EGC/MRC/Alamouti, LS plano, FIR estático SISO, relleno/métricas, barridos cancelables y exportación. No hay detector ni estimador oráculo.
- Límites explícitos: onda solo ideal; selectivo solo SISO con taps estáticos conocidos, guardas/transitorios y FIR limitado a 64 taps; tasa piloto asintótica. Técnicas conceptuales se rechazan. No se acreditan teclado/móvil, GUI completa ni bibliografía externa en A1.
- Humo de ejecución: API CommonJS ejecutada por pruebas, incluido barrido asíncrono cancelado; navegador pendiente de A2/A3 porque el motor aún no está conectado.
- Reversión: retirar `motor-numerico.js` y `motor-numerico.test.js`, sección Motor numérico A1 de README y esta evidencia; el motor ideal y toda T1 permanecen intactos.
- Commit A1: `23c5fd15569acac1dcc799af79e57385a81f6f0c`, `feat(engine): add reproducible communication simulation core`. El orquestador confirmó revisión aprobada, acknowledgement exacto consumido y fast-forward de main local a este commit; luego volvió a fix/hermes-audit. Sin operaciones remotas.

## Evidencia A2 — instantánea histórica antes del cierre A3

- Ruta delegada: interfaz/configuración/docencia/gráficos con lógica nueva en varios archivos. A2 implementa la superficie completa del motor soportado; no declara completa la auditoría integrada.
- TDD estricto: RED inicial observó 5 fallos del nuevo harness/UI y del límite de lote. Regresiones posteriores fallaron por publicación tardía al cambiar de modo, pérdida de la marca de caso seleccionado y falta de indicación visible de obsolescencia; cada una se corrigió antes del GREEN.
- GREEN observado con Node v24.18.0: `node --test`, 31 pruebas aprobadas, 0 fallidas. Los 19 casos numéricos/legados se conservan y hay 12 casos DOM/UI. `node --check` de motor-numerico.js, docente.js, grafico.js, interfaz.js e interfaz.test.js y `git diff --check`: sin errores. No se equipara un resumen por archivos de otro ejecutor con este conteo individual.
- Accesible en UI: 18 fichas con datos reales/código/preguntas, fuentes, pulso/retardos y TX Alamouti, canales, CSI, diversidad/FIR, decisión manual separada, caso profundo semilla79, tres modos, progreso/cancelación, comparación de recursos/ρ/K, ganancias objetivo y exportación con procedencia. Cambiar bloque no regenera aleatoriedad.
- R3-001 de A1: regresión RED prueba que la coherencia no puede agrandar ilimitadamente loteBits; el barrido rechaza una coherencia que no cabe. No se reabrió la revisión consumida.
- Humo de ejecución: arranque de los scripts reales y eventos en DOM simulado; 18 etapas, Alamouti, LS, FIR, comparación y exportaciones. **Navegador real no disponible:** el intento del orquestador fue bloqueado por política de file://; no se usó servidor/headless/CDP ni otra superficie para eludirlo. Teclado/visual móvil reales quedan sin verificar.
- Pendientes exactos de A3/T5: bibliografía primaria verificada y auditoría independiente final; limitación explícita de P09 real (no cerrar como aprobada), comprobación de entrega/candidato y registro del commit. Los perfiles pesados completos no se ejecutaron. Onda ruidosa sobremuestreada, diversidad selectiva y estimación selectiva siguen fuera del modelo numérico declarado.
- Reversión: revertir esta unidad A2 restaura index.html, estilo.css, interfaz.js, docente.js, grafico.js y README, retira interfaz.test.js y el guard de tamaño de lote en motor-numerico.js; conserva íntegra A1. Reconciliar estas casillas al revertir.
- Commit A2: `11bf1abd44c5d50c3c7616cd82d30951886158f2`, `feat(lab): connect pedagogical and statistical workflows`. En esa instantánea la revisión/integración estaba pendiente; estado vigente: integrada con A3 en main local a `91f15e8ade9e098df8458bddd844af6ce6abb25c`, con revisión nativa final omitida por el usuario.

## Evidencia A3 — corrección, documentación e integración local

- Ruta: delegada como escritor acotado para dos hallazgos del verificador independiente y documentación. No se ejecuta revisión nativa ni merge desde este escritor.
- Evidencia independiente informada sobre A2: 31 casos individuales pasan (12 UI + 12 numéricos + 7 legados; el ejecutor global puede resumir tres archivos), 63 combinaciones numéricas soportadas finitas/con recuperación sin ruido, 15 comparaciones de lotificación coincidentes y 30 casos Alamouti exactos. Estos ensayos no acreditan navegador real ni streaming arbitrario.
- RED A3 observado: `node --test` mostró 31 aprobadas y 2 fallidas: fuente didáctica inválida bloqueaba estadísticas PRBS; ficha Alamouti usaba ecuación SIMO en vez de suma temporal de TX.
- Correcciones: validación común independiente de bits/onda didácticos para barridos, exportación asociada a su semilla actual, conservación de la traza didáctica obsoleta sin rerolls y ecuación y[t]=h₁X[t,1]+h₂X[t,2]+n[t] con sustituciones numéricas para ambos tiempos. Detector y LS siguen usando únicamente sus entradas previstas, no bits verdaderos.
- GREEN A3 observado con Node v24.18.0: `node --test` aprobó 33 casos, 0 fallos. Ejecución directa: `node interfaz.test.js` 14/14, `node motor-numerico.test.js` 12/12 y `node motor.test.js` 7/7. `node --check` para todos los archivos JS y `git diff --check`: sin errores.
- Documentación: fuentes primarias y conceptos mapeados en README, con apertura incompleta del PDF original Alamouti declarada. El umbral de 30 réplicas no se presenta como garantía de normalidad. API crearEstado conserva RNG/PRBS, no fading parcial ni memoria FIR; no se promete streaming arbitrario. La copia histórica de tareas ahora apunta al documento canónico; se preservó aquí toda evidencia histórica T1.
- Pendiente real: V1/P09 de navegador/teclado/móvil bloqueado por política sin workaround y V2 de perfiles pesados no ejecutados. Implementación e integración A3 completas dentro del modelo declarado; T5/aceptación total siguen abiertas por esas comprobaciones, no por una revisión que el usuario decidió omitir.
- Reversión acotada: revertir esta unidad restaura la validación/ficha previas de interfaz.js/docente.js y retira las dos regresiones nuevas; restaura README y ambos documentos de tareas. No revierte motor, A1 ni toda la UI A2.
- Commit A3: `91f15e8ade9e098df8458bddd844af6ce6abb25c`, `fix(lab): isolate statistical inputs and document verification`; integrado por fast-forward en main local, incluyendo A2 `11bf1abd44c5d50c3c7616cd82d30951886158f2`. Revisión nativa final OMITIDA POR EL USUARIO; no se atribuye aprobación.

## Cierre documental pasivo

- El orquestador confirmó verificación independiente final: 33 casos individuales aprobados, 0 fallos (14 UI + 12 numéricos + 7 legados); sintaxis de todos los JS y diff correctos. Evidencia funcional previa, no una nueva prueba semántica de este cambio documental.
- Solo README y este documento cambian: lectura estructural y `git diff --check`; sin código ejecutable, nueva revisión nativa ni pruebas funcionales artificiales.
- Reversión: revertir únicamente este cierre restaura ambos documentos a su instantánea anterior; no revierte implementación ni integración del código.
- No se realizó push ni operación remota. El orquestador realiza el fast-forward final de esta documentación; V1/V2 siguen pendientes y los límites científicos no cambian.
