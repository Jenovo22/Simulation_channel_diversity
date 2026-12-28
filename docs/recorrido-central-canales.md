# Un recorrido central, tres medios

Los canales conservan los 18 bloques de comunicación del recorrido convencional. La barra lateral configura; el panel central explica cada etapa y conserva diagramas, tablas y métricas de los motores existentes. Cambiar de etapa no vuelve a simular.

## Uso

1. Seleccione el medio en Experimento.
2. En acústico, aplique P1, calcule rutas P2 y ejecute el paquete. Para métricas del receptor, active su CSI antes de ejecutar. Los resultados físicos P1 ya se muestran al aplicar, sin fingir que existe un paquete P3.
3. En óptico, aplique y calcule el enlace OOK.
4. Seleccione un bloque y una observación; use Anterior/Siguiente o Reiniciar recorrido. Debajo están las evidencias completas de la misma realización.

## Qué cambia por medio

| Bloque | Convencional | Acústico | Óptico |
|---|---|---|---|
| Mapeo y señal | Gray QAM, I/Q | Gray QAM, I/Q | OOK, intensidad real; I/Q no aplica |
| Pulso | Referencia RRC ideal separada del canal a ritmo de símbolo | RRC TX y RX sobre canal a ritmo de muestra | NRZ, una observación por bit; RRC no aplica |
| Propagación | Modelo numérico seleccionado | Rutas, reflexión, spreading, absorción, retardo fraccionario | Beer–Lambert, haz, apertura, FOV |
| Recepción | CSI, compensación/combinar según técnica | CSI opcional y métodos con sus hipótesis | Fotodetección y umbral asistido por modelo |
| Evidencia | Conteos y métricas convencionales | Paquete y receptor opcional, comparación estática acotada | Observaciones, corriente, decisiones y BER si hay señal útil |

La referencia TX solo se usa para evaluación, no para corregir decisiones. Los cambios de configuración se identifican como pendientes u obsoletos; aplicar parámetros nuevos tampoco sustituye un paquete anterior. En recuperación óptica, la entrada son las decisiones RX, no la referencia TX. Los datos no calculados se muestran como pendientes/no aplicables, nunca como cero.

## Presentación y preservación

- `RecorridoAcuatico` reutiliza `Docente.etapas` y `Grafico.esc`; consume snapshots publicados. No invoca los modelos.
- Se conservan IDs y renderizadores de geometría, física, rutas, waveform, receptor, barridos e importación offline; solo cambia su ubicación.
- El recorrido convencional y los motores no se reemplazan. Los pasos ópticos incompatibles conservan su posición comparativa pero explican su alternativa física.
- La barra lateral pasa de 21 a 27 rem máximos en pantallas amplias. En móvil se apila. Las opciones seleccionadas se repiten completas como texto multilínea accesible porque los controles nativos no garantizan ajuste de línea.
- Las tablas anchas conservan desplazamiento horizontal sin ampliar la página.

## Verificación y límites

Pruebas: `node interfaz-acuatica.test.js`, `node recorrido-acuatico.test.js`, `node estilo.test.js` y `node --test`. Se comprueba navegación, snapshots inmutables, obsolescencia, distribución estructural y conservación del convencional. El DOM simulado y los contratos CSS no certifican render visual, teclado/lector de pantalla en navegador real ni ausencia de cortes en cada sistema operativo. Los modelos siguen siendo sintéticos/no calibrados.

Rollback: retirar `recorrido-acuatico.js` y sus hooks/estilos, restaurar únicamente la distribución de `index.html` y las pruebas del recorrido. No retirar motores ni resultados científicos.
