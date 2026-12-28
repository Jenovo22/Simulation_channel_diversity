# Contrato preregistrado — geometría y reflexión P2-01

Este contrato se fijó antes de escribir o ejecutar los tests de P2-01. Define un modelo de trayectorias especulares deterministas en un medio homogéneo y un coeficiente complejo de **presión** en interfaces fluidas planas. No modela todavía spreading, absorción por ruta, retardos discretizados, fase portadora aplicada al waveform, respuesta impulsiva, ruido, BER ni refracción estratificada; esas funciones corresponden a P2-02/P3.

## Referencias y alcance de evidencia

- A. Snakowska y H. Idczak (2006), *The saddle point method applied to selected problems of acoustics*, *Archives of Acoustics* 31(1), 57–76, [artículo](https://acoustics.ippt.pan.pl/index.php/aa/article/download/657/576). La sección de interfaz fluido–fluido define el coeficiente de reflexión de presión para onda plana oblicua, identifica ángulo crítico y la raíz compleja. El artículo usa onda saliente `exp(+jkr)`; el signo de fase no se copia sin conversión a la convención de esta implementación.
- Cochrane y Moors-Murphy (2017), Fisheries and Oceans Canada, *Extraction of Vessel Acoustic Source Levels and Total Sound Exposure Levels…*, [informe técnico 3237](https://waves-vagues.dfo-mpo.gc.ca/library-bibliotheque/40631412.pdf). Contextualiza modelos de propagación/transmission loss; no se usa para calibrar los materiales representativos de este simulador.
- HERMES, `Especificacion_Maestra_HERMES_62861_Canal_Acuatico.md`, §§6 y 12: imagen especular, geometría y pruebas analíticas esperadas. Las densidades y velocidades de sedimentos son valores representativos editables, no mediciones del sitio.

## Coordenadas, imagen especular y caminos

La superficie es `z=0`; `z` positivo hacia abajo; el fondo es `z=H`. `R` es la separación horizontal. Para sensores interiores se exige `H>0`, `R>0` y `0<zTX,zRX<H`, todos finitos. Con una reflexión por frontera:

```text
directa:   d0 = hypot(R, zTX − zRX)
superficie: ds = hypot(R, zTX + zRX)
fondo:      db = hypot(R, 2H − zTX − zRX)
τi = di / c_aplicada       [s]
Δτi = τi − minj(τj)        [s]
```

Para extensiones de rebotes, una secuencia ordenada `b1…bN` (`bi ∈ {0,H}`) se construye reflejando la imagen del RX en orden inverso. En el despliegue, se parte de `y=z`, `s=+1`, `t=0`; para cada frontera de la secuencia directa `b`, su posición desplegada es `yb=s·b+t`, y luego la transformación del siguiente tramo cambia a `s'=-s`, `t'=2s·b+t`. El RX imagen final es `s·zRX+t`. El tramo recto desde `zTX` al RX imagen permite recuperar cada punto de rebote invirtiendo el plegado; se descartan secuencias que no cruzan las fronteras en orden con segmentos de longitud positiva. No se permite repetir una misma frontera consecutivamente: esa secuencia es tangencia/duplicación, no un nuevo rebote especular.

La cantidad de rebotes es un límite de complejidad de la enumeración y de la UI, no una hipótesis física. Se admite entero de 1 a 4, con valor inicial 1. Al alternar obligatoriamente entre las dos fronteras, hay como máximo 2 secuencias por nivel y `1+2N` rutas incluyendo la directa: como máximo 9 rutas para N=4. Cada ruta lleva secuencia de fronteras y rebotes indexada; no se combinan los caminos ni se aplica ganancia de spreading/absorción en P2-01.

El ángulo de incidencia se mide desde la normal: `θi=atan2(R, |Δzsegmento|)` y `0≤θi<π/2` en cada incidencia válida; un segmento tangente (`Δz=0`) no es incidente sobre esa frontera y se descarta. Se conservan longitudes, ángulos, puntos de rebote, retraso absoluto/relativo y coeficiente complejo de cada incidencia y el producto por camino. El cálculo de delay usa velocidad de sonido del mismo snapshot aplicado que P1 (Coppens y profundidad representativa existente); H no reemplaza la profundidad local.

## Coeficiente complejo de presión y convención

El estado P1 no deriva densidad del agua de salinidad ni del nombre del preset. P2 añade un dato explícito editable `ρagua [kg/m³]`; el valor inicial de 1000 kg/m³ es una hipótesis de agua dulce de referencia declarada. La frontera superior admite elección explícita entre terminación de presión liberada ideal (`Γ=-1`) e interfaz agua–aire con `ρaire=1.2 kg/m³`, `caire=343 m/s` como valores de referencia editables. El fondo selecciona material de una tabla de supuestos representativos editable (arcilla 1500/1500, limo 1700/1575, arena 1900/1650, grava 2000/1800, roca caliza 2400/3000, basalto 2700/5250; `ρ [kg/m³] / c [m/s]`) o personalizado. La selección de material P2 es independiente del campo descriptivo `fondo` P1 y no se infiere silenciosamente de este.

Para una onda plana desde el agua (medio 1) hacia el material (medio 2), `Zk=ρk ck`, `n=c1/c2`, `m=ρ2/ρ1` y ángulo medido desde la normal:

```text
sin θt = (c2/c1) sin θi
q = (c1/c2) cos θt = sqrt(n² − sin² θi)
Γp = (Z2 cos θi − Z1 q) / (Z2 cos θi + Z1 q)
```

La implementación usa la forma equivalente normalizada `m=ρ2/ρ1`: `Γp=(m cosθi−q)/(m cosθi+q)`, donde `q=(c1/c2)cosθt`; usar `q=cosθt` sin el factor de velocidad sería dimensionalmente inconsistente. Se fija el campo temporal `Re{P·exp(+jωt)}` y onda saliente `exp(−jkr)`. En la región evanescente (`n²−sin²θi<0`) la raíz física debe decaer hacia el medio 2: `q=−j·sqrt(sin²θi−n²)`, con parte imaginaria no positiva. Esta rama da la fase conjugada del artículo citado, coherente con la convención declarada; copiar su signo sin cambiar convención sería incorrecto. En igualdad exacta al crítico `q=0`; el denominador debe tratarse sin NaN. Si los materiales son idénticos, Γ=0. Para reflexión interna total ideal, `|Γ|=1` y la fase es finita. Un denominador nulo/no finito se rechaza como entrada/modelo no calculable en lugar de inventar valor.

Los resultados de esta fase son amplitud/fase de reflexión de presión, no pérdidas de intensidad de propagación ni TL total. No se multiplica `|Γ|²` como factor de presión, no se añade fase de propagación portadora aquí, y no se presentan propiedades de sedimento como valores calibrados. Rugosidad, ondas de corte, capas elásticas y bottom-loss empírica no se modelan. La pérdida de amplitud configurada adicional corresponde a P2-02: debe exponerse allí en `[0,1]`, identificarse como supuesto de usuario y no incluirse silenciosamente en Γ del material.

## Fixtures preregistrados y tolerancias

Los siguientes son cálculos analíticos/regresión geométrica con `16·Number.EPSILON·max(1,|x|)` para comparación interna de valores finitos, no tolerancia de medida ni precisión física. Antes de cambiarla se exige fundamento previo. Los valores de impedancia son supuestos matemáticos del fixture, no evidencia de campo.

| Fixture | Resultado | Criterio |
|---|---|---|
| `H=20,R=40,zTX=4,zRX=8` | `d0=√1616`, `ds=√1744`, `db=√2384`; `d0 < ds,db` | Distancias por geometría de imagen y orden correcto |
| Mismos valores, `c=1500 m/s` | `τi=di/1500`; cada `Δτi=τi−min(τ)` | Unidades s, primera llegada relativa cero |
| Interfaz idéntica (`ρ1=ρ2`, `c1=c2`) | `Γ=0` para normal y oblicua regular | Analítico; sin NaN |
| Presión liberada ideal | `Γ=−1` independiente del ángulo válido | Opción distinta de impedancia agua–aire |
| Normal, `ρ1=1000,c1=1500`, `ρ2=2000,c2=1800` | `Γ=(3.6×10⁶−1.5×10⁶)/(3.6×10⁶+1.5×10⁶)=0.411764705882353` | Convención de presión normal |
| Total interna: `ρ1=1000,c1=1500`, `ρ2=2000,c2=3000`, `θi=60°` | `n=0.5`, `q=−j√0.5`, `|Γ|=1`, fase finita | Raíz física con decaimiento en medio 2 bajo convención declarada |
| Ángulo crítico del caso anterior | `sinθi=n`, `q=0` y Γ finito | Límite sin NaN/Infinity; no se prueba región de onda lateral |
| Secuencia repetida/tangente o entrada no finita/fuera de dominio | Rechazo explícito/no calculable | Sin camino ficticio, silencioso o infinito |
| Tope de rebotes `N=4` | ≤9 caminos, secuencias identificadas | Bound algorítmico/UI, no predicción física de número de ecos |
| Identidad cerca del rasante: medios idénticos, `θ=π/2−10⁻⁸` | `Γ=0` | El seno puede redondear a 1; usar `q=cosθ` exactamente para `n=1`. Para otros `n`, factorizar `q²=(n−sinθ)(n+sinθ)` también estabiliza el crítico |
| Delay no representable: geometría válida y `c=Number.MIN_VALUE` | rechazo estructurado, sin τ infinito/NaN | El dominio de entradas no garantiza que `d/c` sea finito; validar valores derivados antes de publicar rutas |

## Exclusiones de P2-01

No calcular spreading, absorción `αd`, ganancias completas `A_i`, fase `exp(−j2πfcτi)`, muestras discretas, interpolación fraccionaria, suma `y[n]`, ruido, fading, Doppler, sincronización, ecualización ni BER. P2-02 añade transferencias/retardos fraccionarios. P3 implementa el motor de enlace SISO. No usar geometría de imagen para simular batimetría, refracción por perfil `c(z)`, orillas ni un sitio real.

## Contrato preregistrado — transferencia determinista P2-02

P2-02 amplía las rutas P2-01 sin cambiar geometría ni producto complejo `Γ`. Se declara propagación homogénea sobre longitud de ruta; cada ruta usa `d_ref=1 m` por defecto y exponente `k` explícito (esférico 2, cilíndrico 1, empírico 1.5). `H` describe geometría y nunca selecciona `k`. Para frecuencia `f`:

```text
TLspread_i = 10 k log10(d_i / d_ref)                 [dB]
TLabs_i(f) = α(f) d_i / 1000                         [dB], α [dB/km]
TLreflection_i = −20 log10(|Γ_i|)                    [dB]
TLtotal_i(f) = TLspread_i + TLabs_i(f) + TLreflection_i
A_i(f) = 10^(−TLtotal_i(f)/20) · Γ_i/|Γ_i|           [pressure amplitude]
H_i(f) = A_i(f) exp(−j 2π f τ_i)
```

For `Γ=0`, pressure contribution is exactly zero and reflection/total loss is represented as `null` with `zeroReflection: true`, rather than Infinity. The spreading term uses `log10(d_i)−log10(d_ref)` to avoid overflow in the intermediate ratio for finite distances; any non-finite derived absorption, loss, complex response, or summed power is rejected with a structured error. The route phase is applied once in the transfer API; `Γ` retains only boundary phase. Absorption comes from the declared P1 Ainslie–McColm or freshwater αW approximation at supplied frequency and environmental snapshot. This is analytical, not site calibration.

Narrowband mode returns one complex `H_i(f_c)` per route. Broadband mode explicitly returns per-route bins `H_i(f)` over caller-supplied positive frequencies; it does not claim a waveform convolution. If converted into a time response, convolution must be linear with explicit zero padding/guards and documented tail, never unpadded circular FFT multiplication. Deterministic narrowband sample application uses a complex envelope, linear two-point fractional-delay interpolation, and output length `N + ceil(max(τ_i Fs))`; outside-input samples are zero. Physical delay is never rounded to a symbol. Interpolation preregistration is a normalized complex-envelope band `0 ≤ f ≤ 0.05 Fs`; linear interpolation's worst-case magnitude error for a half-sample delay is `1−cos(π·0.05)=0.012312`, so acceptance is ≤0.013 magnitude error for the half-sample fixture; its symmetric two-tap response has exact half-sample linear phase in-band. No phase-error bound is claimed for arbitrary fractional offsets or above the declared band.

### Sources, domains, and fixtures

- Ainslie & McColm (1998), “A simplified formula for viscous and chemical absorption in sea water,” *JASA* 103(3), 1671–1672, DOI [10.1121/1.421258](https://doi.org/10.1121/1.421258): P1 absorption model and dB/km input; freshwater remains the explicitly limited αW approximation.
- Snakowska & Idczak (2006), linked above: complex pressure reflection and outgoing-wave convention. This phase is separate from geometric delay.
- Cochrane & Moors-Murphy (2017), linked above: transmission-loss context; not a calibration dataset.
- `f>0 Hz`; finite positive `d_ref`, `Fs`, and distances; `k ∈ {1, 1.5, 2}`; `α≥0 dB/km`; finite Γ components and delays. Frequency and mode are explicit. No noise, fading, Doppler, waveform detector, BER, external data, or empirical validation.
- Analytic fixtures: 20 dB gives amplitude `0.1` and power `0.01`; `α=2 dB/km, d=1500 m` gives `3 dB`; `d=d_ref, Γ=1, α=0` gives unit gain; complex path contributions add as pressure, not power; integer and half-sample delays preserve physical delay and zero-padded tails; broadband bins match the narrowband formula at the same frequency.
