# Contrato numérico preregistrado — modelos acústicos P1

Este contrato fija casos de regresión, dominios y unidades antes de los tests y la implementación de P1-03. Verifica reproducción de ecuaciones y conversiones, no exactitud física ni calibración de campo.

## Fuentes y ecuaciones

- Coppens, A. B. (1981), *Simple equations for the speed of sound in Neptunian waters*. NPL, [ecuaciones/rangos](https://resource.npl.co.uk/acoustics/techguides/soundseawater/); contraste de la forma con profundidad en km: [implementación de referencia](https://gorbatschow.github.io/SonarDocs/sound_speed_sea_coppens.en/).
- Ainslie, M. A. y McColm, J. G. (1998), *A simplified formula for viscous and chemical absorption in sea water*, [DOI 10.1121/1.421258](https://doi.org/10.1121/1.421258); [NPL: fórmula](https://resource.npl.co.uk/acoustics/techguides/seaabsorption/) y [física/rangos](https://resource.npl.co.uk/acoustics/techguides/seaabsorption/physics.html).
- La especificación complementaria de HERMES reproduce estas ecuaciones y casos mínimos en sus secciones 4, 5 y 12; el prompt maestro principal las consolida en sus secciones 10.3–10.4.

### Coppens

Con `t=T/10`, `D=z/1000` km, entrada `T` °C, `S` ppt y `z` m:

```text
c0 = 1449.05 + 45.7t − 5.21t² + 0.23t³
     + (1.333 − 0.126t + 0.009t²)(S − 35)
c = c0 + (16.23 + 0.253t)D + (0.213 − 0.1t)D²
    + [0.016 + 0.0002(S − 35)](S − 35)tD
```

Dominio aceptado: `0≤T≤35 °C`, `0≤S≤45 ppt`, `0≤z≤4000 m`; todos los argumentos numéricos deben ser finitos. La UI usa profundidad representativa `z=(zTX+zRX)/2`, que no es H ni profundidad de ruta.

### Ainslie–McColm

Dominio marino común: `0.1≤f≤1000 kHz`, `0≤T≤35 °C`, `5≤S≤45 ppt`, `7.7≤pH≤8.3`, `0≤z≤4000 m`. Se reciben `f_kHz` y `z_m`; `D=z_m/1000` km se calcula una vez dentro del modelo.

```text
f1 = 0.78 sqrt(S/35) exp(T/26)
f2 = 42 exp(T/17)
αB  = 0.106 f1 f²/(f1²+f²) exp((pH−8)/0.56)
αMg = 0.52(1+T/43)(S/35) f2 f²/(f2²+f²) exp(−D/6)
αW  = 0.00049 f² exp(−(T/27 + D/17))
α   = αB + αMg + αW                         [dB/km]
```

Si `0≤S<5 ppt`, seleccionar explícitamente solo la aproximación viscosa de agua pura `αW`; informar advertencia de composición/calibración, no llamarla modelo completo de río. En esa rama pH no participa ni se valida para absorción. `S=5` pertenece a la rama marina y requiere pH dentro del dominio. No interpolar ni ocultar la discontinuidad de selección.

La NPL compara rangos con François–Garrison evaluados alrededor de condiciones de referencia; esto no garantiza error uniforme para cada combinación. El dominio de Coppens restringe adicionalmente el común. Esta implementación no importa registros, no realiza contraste externo automatizado y no afirma validación experimental.

## Criterios de regresión fijados antes de probar

| Modelo/caso | Salida esperada | Tolerancia preregistrada | Interpretación |
|---|---:|---:|---|
| Coppens T=20 °C, S=0 ppt, z=5 m | 1482.43553 m/s | ±0.01 m/s | Redondeo/regresión, no exactitud física |
| Coppens T=20 °C, S=35 ppt, z=5 m | 1521.53368 m/s | ±0.01 m/s | Redondeo/regresión, no exactitud física |
| Ainslie–McColm T=20 °C, S=35 ppt, z=5 m, pH=8, f=20 kHz: α | 2.45898 dB/km | ±0.001 dB/km | Redondeo/regresión, no exactitud física |
| Mismo caso marino: αW | 0.09342 dB/km | ±0.001 dB/km | Componente viscosa |

Además de los casos anteriores, verificar rechazos de tipos no numéricos, NaN/Infinity, valores fuera de dominio, kHz frente a Hz (20 kHz válido; 20000 como kHz inválido), frontera exacta `S=5`, rama dulce y metadatos; la suma marina debe ser la suma explícita de sus componentes. Las tolerancias no se cambiarán según resultados observados; cualquier cambio requiere fuente y justificación previa.

## Contrato preregistrado de curvas P1-05

Las gráficas derivan exclusivamente de snapshots aplicados y llaman las funciones escalares descritas arriba; no duplican ecuaciones ni representan propagación.

| Curva | Muestreo inclusivo | Variables fijas | Marcador |
|---|---|---|---|
| c(T) | 36 puntos, 0–35 °C | S y z representativa del snapshot | c(T aplicada) si T cae en el eje |
| c(S) | 46 puntos, 0–45 ppt | T y z representativa | c(S aplicada) si S cae en el eje |
| c(z) | 41 puntos, 0–4000 m | T y S | c(z representativa aplicada) |
| α(f) | 46 puntos, 0.1–1000 kHz | T, S, pH y z representativa | componentes calculados a f aplicada |

La razón entre extremos se distribuye uniformemente por índice. Cada punto debe coincidir con su API pura dentro de `16·Number.EPSILON·max(1,|y|)`, margen de redondeo IEEE-754 para la comparación interna, nunca tolerancia de exactitud física. Un parámetro fijo que no satisface el dominio del modelo invalida esa serie; no hay extrapolación ni unión de huecos. En S<5 ppt, αB=αMg=0 y solo se dibuja la aproximación αW que ya identifica el modelo; la rama se nombra en los datos. Cambiar el eje recalcula desde el mismo snapshot aplicado sin editarlo. Un borrador distinto marca como obsoletas las curvas anteriores; Apply inválido no reemplaza datos o marcador. Las series/tabla textual conservan unidades, parámetros, modelo y valores del marcador además del trazo SVG. Esto es trazabilidad de ecuaciones/regresión, no una afirmación de precisión, comparación empírica o validación en agua natural.
