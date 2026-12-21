# HERMES 62861

Objetivo: que un estudiante pueda explicar la decisión sobre un grupo de bits y contrastar un caso individual con una tasa de errores. Alcance: prompt maestro completo, aplicación local en español sin dependencias de compilación. Conservar el documento original.

- [x] T1: recorrido ideal interactivo para los tres mapeos, pruebas P01/P02 y parte ideal de P03; mapa conceptual desde el inicio.
- [ ] T2: pulso RRC, AWGN, PRBS y teoría; P03/P04.
- [ ] T3: Rayleigh, diversidad RX y Alamouti con trazas reproducibles; P05/P06 y correlación de P07.
- [ ] T4: Rician y multitrayecto con ecualización; completar P07.
- [ ] T5: modos estadísticos, exportaciones, incertidumbre y verificación integrada P08–P10.

Ruta: escritor delegado por tarea (varios módulos, pruebas y documentación). Pruebas funcionales locales; no hay configuración TDD previa. Primera prueba: `node --test`. Estimación total superior a 400 líneas. Sin repositorio Git ni estrategia de PR aplicable por ahora. Siguiente paso: T2.

## Evidencia de T1

- Apertura: doble clic en `index.html`. Guía, especificación y matriz P01–P10 en `README.md`.
- `node --test`: antes, 0 pruebas; después, 7 aprobadas, 0 fallidas. Recuperación exacta de 12 bits, energía media, distancias, adyacencia Gray y conteos ideales comprobados.
- Smoke local: `chromium --headless --disable-background-networking --disable-sync --disable-gpu --no-first-run --dump-dom "file://$PWD/index.html"`. El DOM mostró «1/7 · Fuente y agrupación · símbolo 1: 10». No acredita navegación completa por teclado ni revisión visual móvil.
- Solo SISO ideal numérico; siete técnicas de diversidad conceptuales. Sin ruido, onda, diversidad numérica ni barridos. P03 queda parcial.
- Reversión de T1: retirar `index.html`, `estilo.css`, `motor.js`, `docente.js`, `grafico.js`, `interfaz.js`, `motor.test.js` y `README.md`; desmarcar T1 y retirar su evidencia en los registros. No modificar el prompt maestro.
