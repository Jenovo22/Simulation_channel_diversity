# HERMES 62861

Objetivo: que un estudiante pueda explicar la decisión sobre un grupo de bits y contrastar un caso individual con una tasa de errores. Alcance: prompt maestro completo, aplicación local en español sin dependencias de compilación. Conservar el documento original.

- [x] T1: recorrido ideal interactivo para los tres mapeos, pruebas P01/P02 y parte ideal de P03; mapa conceptual desde el inicio.
- [ ] T2: pulso RRC, AWGN, PRBS y teoría; P03/P04.
- [ ] T3: Rayleigh, diversidad RX y Alamouti con trazas reproducibles; P05/P06 y correlación de P07.
- [ ] T4: Rician y multitrayecto con ecualización; completar P07.
- [ ] T5: modos estadísticos, exportaciones, incertidumbre y verificación integrada P08–P10.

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
- [ ] A2: integrar cadena pedagógica, topologías correctas, visualizaciones específicas, controles de canal/diversidad y modos didáctico/estadístico/investigación con exportación.
- [ ] A3: verificación integrada, matriz de auditoría, documentación y revisión nativa; integrar commits verificados en main local.

Ruta por tarea: delegada (A1/A2: varios archivos y lógica nueva; A3: ejecución y verificación independiente).
Estimación: 2150–3350 líneas; 400 líneas es una guía, no un motivo para comprimir código u omitir pruebas.
Entrega: integración local en main solicitada por el usuario; no se crean PR ni se realizan operaciones remotas.
Aceptación: una sola fuente de cálculo, semilla reproducible, técnicas conceptuales identificadas, no inventar resultados BER ni evidencias visuales.
Comprobaciones: `node --test`, comprobaciones de sintaxis, humo de interfaz cuando el entorno lo permita. Registrar cada fallo y limitación.
RDD: activado globalmente; consentimiento por candidato aún pendiente. Base de revisión: `6a1a721`.
Próximo paso: A2, conectar el motor compartido sin inventar capacidades de onda no implementadas.

## Evidencia A1

- Ruta: delegada, motor numérico nuevo + pruebas + documentación (varios archivos/lógica nueva); no se modificó la interfaz ni el prompt maestro.
- RED: `node --test` observó 7 pruebas legadas aprobadas y fallo por ausencia de `motor-numerico.js`. Segundo RED de metadatos: 18 aprobadas, 1 fallida (defaults efectivos omitidos en exportación).
- GREEN: `node --test`: 19 aprobadas, 0 fallidas. Incluye tres semillas por modulación AWGN de 120 000 bits, momentos y comparación SISO/MRC de 120 000 bits. `node --check motor-numerico.js`, `node --check motor-numerico.test.js` y `git diff --check`: sin errores.
- Capacidades: PRBS31 por estado, streams independientes, RRC ideal alineado, cinco canales a ritmo de símbolo, SC/EGC/MRC/Alamouti, LS plano, FIR estático SISO, relleno/métricas, barridos cancelables y exportación. No hay detector ni estimador oráculo.
- Límites explícitos: onda solo ideal; selectivo solo SISO con taps estáticos conocidos, guardas/transitorios y FIR limitado a 64 taps; tasa piloto asintótica. Técnicas conceptuales se rechazan. No se acreditan teclado/móvil, GUI completa ni bibliografía externa en A1.
- Humo de ejecución: API CommonJS ejecutada por pruebas, incluido barrido asíncrono cancelado; navegador pendiente de A2/A3 porque el motor aún no está conectado.
- Reversión: retirar `motor-numerico.js` y `motor-numerico.test.js`, sección Motor numérico A1 de README y esta evidencia; el motor ideal y toda T1 permanecen intactos.
- Commit: pendiente de registrar identidad después de crear la unidad `feat(engine): add reproducible communication simulation core`. Revisión nativa pendiente del orquestador; sin integración main ni operaciones remotas desde A1.
