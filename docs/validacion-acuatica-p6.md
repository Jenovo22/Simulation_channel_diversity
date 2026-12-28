# Evidencia y límites de HERMES acuático P2–P6

**Resultado:** se implementan modelos educativos calculables, no una calibración experimental. La revisión nativa RDD permanece pendiente por un colector no disponible; las comprobaciones funcionales no son un recibo de aprobación.

## Matriz requisito → implementación → prueba

| Unidad | Capacidad y contrato | API / interfaz | Pruebas y alcance |
|---|---|---|---|
| P2-01 | Rutas homogéneas, reflexión compleja y retardos | `CanalAcustico.calcularRutas`, tabla P2 | `canal-acustico.test.js`: geometría, interfaces, crítico/evanescente, finitud |
| P2-02 | Pérdidas conservadas, fase una vez, retardo fraccionario | `calcularTransferencia`, `aplicarBandaEstrecha` | `canal-acustico.test.js`; banda ancha solo respuesta por frecuencia, no waveform |
| P3-01 | TX/RX RRC a ritmo de muestra, guardas/colas | `EnlaceAcusticoMuestras.crearTarea`, panel P3 | `enlace-acustico-muestras.test.js`, paridad y procesamiento cooperativo |
| P3-02 | Rayleigh/Rician AR(1), Doppler estrecho y ruido relativo | `PerturbacionesAcusticas`, snapshot P3 | `perturbaciones-acusticas.test.js`; no PSD absoluta calibrada ni ruido ambiental fluvial inferido |
| P3-03 | CSI estática perfecta/pilotos reales, ZF/FIR/MMSE acotados | `ReceptorAcustico`, comparación SISO/JSON | `receptor-acustico.test.js`, `interfaz-acuatica.test.js`; sincronía asistida, no adquisición ciega |
| P4-01 | Beer–Lambert, haz/FOV y OOK IM/DD | `EnlaceOptico`, panel óptico | `enlace-optico.test.js`, arnés UI; presets no calibrados a 532 nm |
| P5-01 | 1–4 RX, TX/RX1 preservados, covarianza espacial declarada | `branches`, `spatialCorrelation`, geometría P5 | `enlace-acustico-muestras.test.js`; se rechazan planes que exigirían cambiar TX/guardas RX1 |
| P5-02 | SC/EGC/MRC tras compensación y LS/MMSE conjuntos | `CombinacionAcustica`, selector de comparación | `combinacion-acustica.test.js`, UI; estático, ≤16 símbolos, no Wenz ni Alamouti selectivo |
| P5-03 | Réplicas L/L−1 apareadas y coste estimado | `BarridoAcustico`, panel de barrido, JSON/CSV/SVG | `barrido-acustico.test.js`, cancelación/UI; no ganancia BER poblacional afirmada |
| P6-01 | JSON/CSV v1 de rutas estáticas y sonda offline | `ImportacionAcuatica`, mesa P6 | `importacion-acuatica.test.js`, `interfaz-importacion.test.js`; fase/Fs/frecuencia exactas y sin pérdida doble |
| P6-02 | Contraste analítico entre modelos y procedencia explícita | esta matriz y `validacion-acuatica.test.js` | waveform P3 frente a coeficientes P2 importados, roundtrip y óptica analítica |

## Criterios de contraste fijados antes de ejecutar

1. Construir dos rutas complejas con ganancias calculadas por P2, conservar exactamente su fase y sus retardos, exportarlas/importarlas con el esquema P6 y aplicar la sonda TX real de P3. La salida importada debe coincidir con `channelSamples` P3 con tolerancia absoluta 1e−10 (la cota acotada ya preregistrada para interpolación/suma compleja P2/P3), sin recalcular expansión, absorción o reflexión. JSON y CSV deben conservar el mismo valor completo.
2. La energía TX y el RX1 del mismo paquete deben permanecer idénticos al añadir un receptor. Comparación desactivada conserva la salida SISO; métodos no aplicables exponen motivo, no fabrican tasas.
3. En óptica, `T=exp(−(a+b)d)` con parámetros aplicados y ausencia de señal por FOV producen transmisión/ausencia compatibles con el contrato; `metadatosMedicion` continúa nulo. Las unidades acústicas no se mezclan con W/A del enlace óptico.
4. El origen de cada fixture es analítico y sintético. No se cambia ninguna tolerancia después de ver resultados. Esta matriz de pruebas no exige un RED artificial: valida APIs existentes, no modifica una regla de comportamiento.

## Estado de evidencia no obtenida

- **No validado en campo / no calibrado:** no se suministraron mediciones autorizadas con instrumentos, licencias, bandas y metadatos suficientes. Ningún preset o fixture sustituye esa evidencia.
- **No implementado en este corte:** TVIR importado, formatos nativos BELLHOP/KRAKEN, reproducción de Watermark, adquisición ciega, ecualización adaptativa con fading, ruido Wenz en MMSE, Alamouti en canal selectivo/variable. El importador no acepta esos formatos como si fueran rutas v1.
- **Pendiente de ejecución real:** navegador `file://`, revisión visual, teclado/foco/accesibilidad manual, perfil de rendimiento y coste/consumo FPGA. Node/DOM no certifica esos ámbitos.
- **Pendiente RDD:** el estado global sigue ON; P2-01 fue declinado solo para su candidata. No hay nueva aprobación nativa de P2–P6. La falta de `external.select_intended_untracked` no se elude seleccionando ni aprobando datos ficticios.
- **Entrega remota no realizada:** sin push/PR/merge ni integración en `main`. La implementación local y las pruebas no autorizan publicar.

## Reproducir

Desde la raíz del simulador: `node validacion-acuatica.test.js`, los runners focales de cada fila y `node --test`. Las cifras y fallos observados se anotan en la ficha `odd/tasks/aquatic-p2-p6.md`, no se deducen del número de archivos ni de esta tabla. Cada contrato en `docs/modelos-acusticos-p2.md`, `docs/modelos-acusticos-p3*.md`, `docs/modelos-acusticos-p5.md`, `docs/modelo-optico-p4.md` y `docs/importacion-acuatica-p6.md` conserva sus ecuaciones, referencias y límites.
