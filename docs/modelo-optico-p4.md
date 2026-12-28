# P4-01 · Enlace óptico OOK IM/DD

Seleccione **Medio acuático · óptico**, ajuste el borrador y pulse **Aplicar y calcular enlace**. El resultado describe una realización sintética de una sola trayectoria, independiente de acústica e I/Q. La tabla y el histograma se generan desde la misma configuración aplicada; una edición o un intento inválido no sustituyen esa salida.

## Procedencia y dominio espectral

| Preset del plan | λ [nm] | a [m⁻¹] | b [m⁻¹] |
|---|---:|---:|---:|
| Marina muy clara | 532 | 0.053 | 0.003 |
| Océano claro | 532 | 0.069 | 0.080 |
| Costera | 532 | 0.088 | 0.216 |
| Puerto turbio | 532 | 0.295 | 1.875 |

Fuente de esos valores y del modelo: [ficha local P4-01](../odd/tasks/aquatic-p2-p6.md#p4-01--enlace-óptico-beerlambert-y-ook-imdd-independiente). Son presets del plan no calibrados, sin fuente experimental pública verificada para esta unidad. Valen únicamente en el punto nominal de 532 nm, no constituyen un espectro. Cambiar λ borra ambos coeficientes: introduzca a y b propios correspondientes a la nueva λ o vuelva a seleccionar un preset para restaurar 532 nm y su par. No se interpola ni se deducen coeficientes de salinidad. Los valores personalizados se tratan como supuestos; el snapshot separa su procedencia de `metadatosMedicion: null`. Una medición exigiría fuente, lugar/condiciones, instrumento, calibración, banda y método; no se importan ni se validan mediciones en P4.

## Contrato preregistrado

| Magnitud | Ecuación y convención |
|---|---|
| Medio homogéneo | κ = a+b; T = exp(−κd). La dispersión se cuenta como pérdida del haz directo, no como energía recuperada. |
| Haz y apertura | r = r₀ + d·tan θ; Ggeo = min(1, Aᵣₓ/(πr²)). Cono uniforme, apertura equivalente centrada; θ es semiángulo de divergencia. |
| Apuntamiento | G = Ggeo·alineación·1[incidencia ≤ semi-FOV], con alineación [0,1]. El borde del FOV se incluye; la incidencia es el ángulo respecto al eje del receptor, independiente de la alineación escalar. |
| Potencia y latencia | Pᵣₓ,₁ = PₜG T [W]; Pᵣₓ,₀ = 0. τ = d·n/299792458 [s], tiempo de vuelo geométrico incluso si el haz se bloquea, no retardo de adquisición. Los grados se convierten internamente a radianes. |
| OOK NRZ / IM/DD | Cada bit mantiene su potencia durante 1/Rb; una observación real ideal por bit, en el centro de su intervalo recibido (τ+(i+½)/Rb). I₁ = responsividad·Pᵣₓ,₁, I₀ = 0 [A]. Umbral conocido I₁/2, decisión 1 si y ≥ umbral; no se estima desde el payload. |
| Ruido | Entrada eléctrica aditiva gaussiana de media cero y varianza explícita σ² [A²] por observación; no depende de potencia óptica, tasa ni distancia. σ²=0 es determinista. Cuando es positiva, LCG uint32 (1664525, 1013904223, módulo 2³²), u=(estado+½)/2³², dos uniformes por observación y Box–Muller coseno. La semilla no altera el patrón manual. Corrientes observadas pueden ser negativas; las potencias ópticas no. |
| Ausencia de señal | Si I₁ o el umbral no son positivos (incluida subrepresentación), se conservan observaciones e histograma, pero no se decide ni se publican errores/BER. Con señal se reportan errores/N del paquete, no una predicción de campo. |

Guardas del simulador (no rangos medidos): λ ∈ (0, 10⁶] nm; d ∈ [0, 10⁶] m; a, b ∈ [0, 10⁶] m⁻¹; r₀ ∈ [10⁻¹², 10⁶] m; Aᵣₓ ∈ [0, 10⁶] m²; θ ∈ [0, 90)°; incidencia y semi-FOV ∈ [0, 90]°; n ∈ [1, 10]; Pₜ y responsividad ∈ [0, 10⁶] en W y A/W; Rb ∈ [1, 10⁹] bit/s; σ² ∈ [0, 10⁶] A² y semilla uint32 cuando σ² > 0. Se rechazan entradas no finitas. A lo sumo 4096 bits binarios sin espacios, cálculo sin colas en O(N), tabla de las primeras 16 observaciones. Histograma de todas las observaciones: ocho intervalos iguales entre mínimo y máximo, último cerrado a la derecha; un solo intervalo puntual cuando mínimo = máximo.

No se modelan dispersión múltiple, trayectorias indirectas, refracción angular, turbulencia, luz ambiente, ruido de disparo/térmico calibrado, ancho de banda, sincronización adquirida ni respuesta temporal del instrumento. No se elimina ni se sustituye la cancelación asíncrona de los otros medios al navegar.

## Criterios y fixtures antes de RED

- Coeficientes y etiquetas exactos; λ no coincidente con la procedencia se rechaza. En UI se exigen ambos coeficientes tras editar λ, incluso sin confirmación automática del borrador.
- A 10 m con marina muy clara y apertura centrada saturada, T=exp(−0.56)≈0.571209; se compara contra la expresión completa, no contra el redondeo. Distancia cero o a=b=0 implica identidad **del medio**, no necesariamente de la geometría. Segundo caso: r₀=1 m, d=1 m, θ=45°, Aᵣₓ=π m² → r=2 m, Ggeo=¼; alineación ½ e incidencia igual al semi-FOV → ⅛. Justo fuera del FOV se bloquea; τ=n/299792458 s en ese caso de 1 m.
- Con d=0, G=1, Pₜ=2 W, responsividad 0.5 A/W, Rb=2 bit/s y `0101`, niveles [0,1] A y umbral 0.5 A dan exactamente 0/4 errores; primera y última observación en 0.25 y 1.75 s. Variante sin señal por FOV/alineación/atenuación no reporta BER; histograma conserva N.
- Prueba reproducible de ruido: semilla 0, primeros estados 1013904223 y 1196435762, primera corriente del bit 0 igual a `sqrt(σ²)·sqrt(−2 ln u₁)·cos(2πu₂)`; σ²=4 y σ²=1 escalan por 2; repetir configuración reproduce todas las observaciones y cambiar semilla las altera. El recuento se verifica comparando decisiones con los bits, sin ajuste estadístico ni inferencia de BER poblacional.
- Tolerancia numérica relativa `10⁻¹²` para fórmulas suaves con pocas operaciones (margen sobre el redondeo binario64); ceros, conteos, decisiones y datos nominales se comprueban exactamente. Los fixtures de interfaz comparan formatos redondeados contra el resultado aplicado. P1/P2/P3 y convencional conservan sus pruebas; el arnés verifica cambio de medio, bloqueo de I/Q, cancelación preexistente y persistencia de los snapshots.
- Ampliación posterior al primer GREEN: introducir el lexema `0.120` en el coeficiente propio no debe reescribir el control activo como `0.12` al editar; la aplicación sí usa el valor numérico. También se instrumentan los puntos de entrada de QAM y de la cadena acústica para que fallen si el cálculo óptico los invoca.

## Evidencia local

| Paso | Comando y resultado |
|---|---|
| Línea base | `node --test --test-reporter=dot` → 130/130; `node --test --test-reporter=dot interfaz-acuatica.test.js medio-acuatico.test.js` → 38/38. |
| RED | `node --test --test-reporter=dot enlace-optico.test.js interfaz-acuatica.test.js` → 30 casos previos pasan; un archivo falla por `MODULE_NOT_FOUND` y tres casos UI fallan por opción, estado y cancelación ópticos ausentes. El primer intento fue interrumpido: la prueba esperaba una promesa de cancelación no resuelta antes de comprobar el estado. Se invirtió el orden del arnés sin cambiar el criterio. |
| GREEN | `node --test --test-reporter=spec enlace-optico.test.js` → 6/6. El primer pase con UI quedó 59/60: el render del panel acústico oculto sobrescribía el aviso de cancelación. Tras omitir ese render al entrar en óptica, `node --test --test-reporter=dot enlace-optico.test.js interfaz-acuatica.test.js medio-acuatico.test.js interfaz.test.js` → 60/60. |
| REFACTOR | `node --test --test-name-pattern='P4 aplica OOK' interfaz-acuatica.test.js` → 0/1 antes de separar la escritura del selector/coeficientes de la edición; luego pasó en la matriz focal, sin relajar aserciones. |
| Verificación final | `node --test` → 138/138; `node --test --test-reporter=spec enlace-optico.test.js` → 6/6; `node --test --test-reporter=spec interfaz-acuatica.test.js medio-acuatico.test.js` → 40/40. |
| Sintaxis y diff | `node --check` individual en `enlace-optico.js`, `enlace-optico.test.js`, `interfaz-optica.js`, `interfaz-acuatica.js`, `interfaz-acuatica.test.js`, `interfaz.js`, `interfaz.test.js` y `medio-acuatico.js`; `git diff --check` y `git diff --cached --check` → salida 0. |

Además se ejecutaron individualmente los nueve runners de P1 con `node --test --test-reporter=tap <archivo>`: `graficas-acusticas.test.js` 3/3, `geometria-acuatica.test.js` 7/7, `fisica-acustica.test.js` 6/6, `medio-acuatico.test.js` 7/7, `interfaz-acuatica.test.js` 33/33, `motor.test.js` 7/7, `motor-numerico.test.js` 12/12, `interfaz.test.js` 14/14 y `estilo.test.js` 4/4.

El arnés de Node carga los scripts clásicos en un DOM simulado. Comprueba controles, cambios de medio, cancelación acústica con turnos simulados, conservación de snapshots y contenido generado para tablas/histograma. No certifica la ejecución real en navegador con `file://`, el render, el foco, la accesibilidad manual, el rendimiento ni la calibración física. No se usaron navegador, localhost, CDP ni red; no se añadió ninguna dependencia.

## Corte y rollback

1. **Motor independiente:** `enlace-optico.js` y `enlace-optico.test.js`. Pueden verificarse sin cargar P3 ni la UI.
2. **Integración y evidencia:** `interfaz-optica.js`, los cambios completos de `medio-acuatico.js`, `interfaz.js` e `interfaz.test.js`, y solo los hunks ópticos en `index.html` (script independiente, opción del medio y `article#panelOptico`), `interfaz-acuatica.js` (`cambiarMedio` e inicialización `InterfazOptica.iniciar`) e `interfaz-acuatica.test.js` (carga de dos scripts, expectativa óptica explícitamente reemplazada y dos casos P4). Esta segunda parte incluye este contrato y el estado, la aceptación P4 y el siguiente paso de la ficha.

Para revertir, retire primero la integración P4 y luego los archivos nuevos del motor. Conserve la línea de scripts P3 en HTML, `cancelarPaquete` y el mensaje acústico de P3 en `cambiarMedio`, el reloj y los scripts P3 del arnés, los casos P3 y las secciones P3 de la ficha. Restaure la expectativa anterior de opción deshabilitada solo si revierte la activación óptica; la aserción legacy de rotulado P1 no cambió. No haga un descarte global desde `HEAD`; los cambios P3 de partida no están en ese commit.

## Referencia bibliográfica y alcance del contraste

F. Jasman, R. J. Green y M. S. Leeson, «Impact of receiver field of view on underwater optical wireless communications», *Microwave and Optical Technology Letters*, 59(4), 837–840, 2017, DOI [10.1002/mop.30410](https://doi.org/10.1002/mop.30410), [manuscrito en el repositorio de sus autores](https://wrap.warwick.ac.uk/id/eprint/89854/8/WRAP-impact-receiver-field-view-Leeson-2017.pdf). Se consultaron §II.B, ecuaciones (1)–(2): atenuación exponencial y suma a+b. La fuente advierte que no recuperar luz dispersada limita el modelo LOS, especialmente en agua turbia. No se reproducen sus curvas ni se atribuyen sus coeficientes a nuestros presets a 532 nm (el artículo trabaja con otros parámetros). La apertura uniforme, alineación escalar y umbral ideal de nuestro contrato son simplificaciones geométricas/instrumentales declaradas, no una implementación de su simulación Monte Carlo ni una calibración experimental.
