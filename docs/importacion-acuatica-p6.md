# Importación acústica offline P6-01

El contrato v1 importa conjuntos de rutas acústicas estáticas mediante JSON o CSV documentado. No convierte formatos nativos BELLHOP/KRAKEN, no procesa TVIR y no declara calibración ni medición cuando la fuente no lo demuestra.

## Flujo

1. Construir un objeto `acoustic-route-set` versión `1.0.0` con `metadata` y de 1 a 128 rutas.
2. Declarar frecuencia central y banda en Hz, Fs en Hz, retardos en segundos, amplitud compleja sin unidades (presión normalizada), fase y posición/condición. Si no se conoce la fuente, licencia, calibración u otra condición, escribir `unknown`; nunca dejar el campo ausente.
3. Establecer `responseSemantics: "complete-complex-amplitude"`: `re/im` son coeficientes complejos ya evaluados en la frecuencia declarada, incluido el retardo como una dimensión temporal separada. No volver a multiplicarlos por expansión, absorción, reflexión ni otra ganancia. Los indicadores `includes` deben estar presentes aunque sean `false`.
4. Importar a un valor nuevo. La validación es atómica: cualquier error devuelve `{ok:false, errors:[...]}` y no crea/actualiza estado de la aplicación.
5. Para procesar, exigir que la frecuencia solicitada coincida exactamente con la frecuencia central declarada (sin extrapolar dentro de la banda) y que Fs coincida exactamente. Aplicar la suma compleja de rutas con retardo lineal fraccionario; no hay pérdidas físicas adicionales en esta operación.

## Esquema JSON v1

```json
{
  "schema": "acoustic-route-set",
  "version": "1.0.0",
  "metadata": {
    "source": "synthetic analytic fixture",
    "sourceVersion": "1",
    "license": "not applicable (synthetic)",
    "provenance": "Analytic identity/echo test; not a measurement",
    "frequencyHz": 20000,
    "bandHz": [19000, 21000],
    "sampleRateHz": 8000,
    "amplitudeUnit": "normalized-pressure",
    "delayUnit": "s",
    "phaseConvention": "Re{P exp(+jωt)}; outgoing exp(-jkr)",
    "position": "synthetic one-dimensional link",
    "condition": "static analytic channel",
    "measurementTime": "not applicable",
    "calibration": "not calibrated",
    "method": "closed-form fixture",
    "responseSemantics": "complete-complex-amplitude",
    "includes": {"spreading": true, "absorption": true, "reflection": true, "otherGain": true}
  },
  "routes": [{"id":"direct", "delaySeconds":0, "re":1, "im":0}]
}
```

IDs must be unique; route values finite; delays nonnegative and no greater than 8 s; all coefficients have the declared normalized-pressure unit. The total parsed document is capped at 2 MiB, route count at 128, and output at 65,536 samples. A route coefficient is the complete complex response at the declared frequency; delay is applied exactly once by the sample operator. `includes` documents provenance and is never used to apply a second loss.

## CSV v1

CSV begins with one `#` line containing the same complete metadata JSON object, followed by exactly `id,delaySeconds,re,im` and one row per route. It has the same bounds and validation as JSON. Metadata omission, duplicate header/IDs, malformed quoting, extra columns, or non-finite numeric cells reject the whole file. The exporter writes UTF-8-compatible text and a final newline.

## API and limits

`ImportacionAcuatica.importarJSON(text)` and `.importarCSV(text)` return `{ok:true, value}` or `{ok:false, errors}`. `.exportarJSON(value)` and `.exportarCSV(value)` validate before producing text. `.aplicar(value, samples, {frequencyHz, sampleRateHz})` returns a fresh output and route-delay report, or rejects a band/Fs/domain mismatch. It performs only complex route summation and linear fractional delay; use it instead of, not in addition to, a physical-gain transfer calculation. No custom/vendor formats or real-world dataset are bundled.

## Preregistro y evidencia

- Identidad: una ruta (1+j0), retardo 0 → misma secuencia compleja.
- Eco conocido: directa 1 y eco 0.5 con retardo 1 ms a Fs=1 kHz → muestra 1 recibe suma 1.5; a 20 kHz con fase preincluida `-j` se conserva `-j` sin volver a evaluar fase de propagación.
- Exportar e importar JSON/CSV conserva el valor completo.
- Faltantes/ambigüedades de unidades, metadatos, banda, convención o flags; datos malformados, duplicados, dimensiones abusivas, frecuencia/Fs fuera de dominio → rechazo atómico.
- Las banderas `includes` se documentan y el operador no tiene ruta de ejecución que vuelva a calcular spreading, absorción o reflexión.

Fixtures sintéticos prueban el contrato analítico; no son mediciones ni calibración. Contrastar campo, Watermark o salidas BELLHOP/KRAKEN permanece pendiente de formatos autorizados, datos y metadatos adecuados.

## Integración y guardas previas al RED de interfaz

La mesa P6 importa texto JSON/CSV pegado o un archivo local de hasta 2 MiB, aplica el canal estático a una sonda compleja explícita de 1–256 muestras y muestra procedencia, tiempos y salida; no se presenta como cadena QAM ni como BER medida. La sonda inicial es un impulso sintético. Esta operación usa directamente los coeficientes importados y no llama al modelo de propagación P2. Las vistas y exportaciones pertenecen al mismo snapshot aplicado; ediciones, cambio de medio o una lectura local tardía invalidan el trabajo nuevo sin reemplazar la última salida completa. El texto de origen se representa con `textContent`, nunca HTML.

Criterios adicionales preregistrados: convención de fase exactamente `Re{P exp(+jωt)}; outgoing exp(-jkr)`; se rechaza cualquier otra sin convertirla implícitamente. Los coeficientes estáticos solo se aplican a su frecuencia central exacta y Fs declaradas; una banda no autoriza extrapolar fase/amplitud. Límite de texto medido en bytes UTF-8, no caracteres. IDs exportables a CSV no pueden incluir comillas, comas ni saltos. Celdas numéricas vacías o compuestas solo de espacios se rechazan. Impulso, eco, exportación JSON/CSV y rechazo atómico se comprueban en la API y el arnés DOM; una lectura asíncrona iniciada antes de otra edición no puede publicar datos obsoletos. Estas son guardas del esquema nuevo, no conversión de formatos de proveedores ni calibración.
