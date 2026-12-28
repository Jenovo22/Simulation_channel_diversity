# P3-02 · Canal acústico perturbado y reproducible

**Preregistro TDD.** Por defecto se conserva P3-01 sin cambios numéricos. Al ejecutar un paquete, se aplican únicamente las perturbaciones seleccionadas. Los valores son supuestos sintéticos, no parámetros estimados del entorno.

**Uso:** aplique P1, calcule rutas P2 en banda estrecha y abra **P3-02 · Desvanecimiento, Doppler y ruido**. Ejecute el paquete con los controles y la semilla deseados. La ejecución captura la instantánea P1/P2/P3; un cambio solo en P3 requiere volver a ejecutar el paquete. La vista anterior permanece disponible si se cancela o se rechaza el nuevo cálculo. No hay exportación P3 en esta unidad.

## Canal a ritmo de muestra

- `y[n] = g[n] exp(j 2π fD n/Fs) yP2[n] + w[n]`, donde `yP2` es la suma compleja de rutas P3-01 con retardos y fase P2 fija. `g` es común a todas las rutas (perturbación plana del agregado), no un modelo de dispersión independiente por ruta. Ruido al RX antes del RRC, no pasa por fading ni Doppler.
- Identidad `g=1`; para Rayleigh se usa `z[n]`; para Rician `g[n]=√(K/(1+K)) + z[n]/√(1+K)`, K lineal finito no negativo, fase coherente cero respecto de P2. K=0 toma el mismo camino numérico de Rayleigh. Ambos tienen `E|g|²=1`, sin ajustar cada realización.
- `z[0] ~ CN(0,1)` y `z[n]=ρ z[n−1]+√(1−ρ²) ε[n]`, con innovaciones propias `CN(0,1)` y `0≤ρ<1`. Cada cuadratura tiene varianza 1/2. Por la recurrencia de varianza y las innovaciones independientes, el modelo es estacionario desde la primera muestra y la covarianza difusa a retardo ℓ es `ρ^|ℓ|` (dividida por `1+K` para Rician). AR(1) es un supuesto de memoria exponencial, no un espectro de Jakes ni una ley ambiental. Estado preservado en lotes, reiniciado entre paquetes.
- Doppler común `fD=fc·vr/c`, `vr>0` al acercarse; `c` procede de la geometría P1 aplicada en UI y `vr` es explícita. Con `vr=0` no se ejecuta rotación ni se imponen guardas Doppler. Para movimiento: `a=|vr/c|≤.01`, `B/fc≤.05` con `B=(1+β)Rs/2`, `B(1+a)+|fD|<Fs/2` y `a B Ncanal/Fs≤.05` ciclos (fase de envolvente omitida ≤0.1π al borde nominal durante el soporte). Son límites conservadores de diseño, no garantía de espectro estrictamente limitado para un RRC truncado ni para fading. No se escala el tiempo ni se varía `τ`, evitando doble fase; fuera de guardas se rechaza.
- Semilla `0..2³²−1`. Streams separados por etiquetas `p3-02/bits`, `p3-02/canal`, `p3-02/ruido`, `p3-02/pilotos` mediante `Numerico.derivar` y Mulberry32/Box–Muller existentes. Independencia como hipótesis de simulación: estados separados, no independencia matemática de un PRNG. Bits manuales y sin pilotos; ambas etiquetas quedan reservadas y no se consumen. Reproducción en el mismo motor/entorno a partir del snapshot P1/P2/P3 aplicado.

## Ruido y referencia de potencia

`P = E|w[n]|²` en I/Q relativas al alfabeto TX de `Es=1`. `0≤P≤10⁶` es un límite numérico de entrada, no ambiental; `P=0` omite el ruido. AWGN propio usa `√P·CN(0,1)`: ni `P` ni `P/2` se reinterpretan como Es/N₀ o como PSD acústica medida.

Para ruido coloreado se usan ajustes empíricos oceánicos de tipo Wenz, con `f` en kHz, actividad de tráfico `s∈[0,1]`, viento `u∈[0,30]` m/s, ambos supuestos editables:

| Componente | Nivel logarítmico |
|---|---|
| Turbulencia | `17−30 log10(f)` |
| Tráfico | `40+20(s−.5)+26 log10(f)−60 log10(f+.03)` |
| Viento | `50+7.5√u+20 log10(f)−40 log10(f+.4)` |
| Térmico | `−15+20 log10(f)` |

`S(f)=Σ 10^(L_i(f)/10)`. Referencias: G. M. Wenz (1962), [*Acoustic Ambient Noise in the Ocean*](https://doi.org/10.1121/1.1909155), antecedente conceptual; M. Stojanovic (2006), [*On the Relationship Between Capacity and Distance in an Underwater Acoustic Communication Channel*](https://doi.org/10.1145/1161039.1161049), referencia de los ajustes. [National Academies](https://www.nationalacademies.org/read/10564/chapter/15) se suministró como contexto de unidades físicas `dB re 1 µPa²/Hz`; la consulta directa devolvió HTTP 403. Las unidades de referencia no calibran el agua dulce ni el receptor. El simulador solo usa **forma relativa**, sin nivel físico absoluto, sensibilidad de sensor ni transferencia presión→I/Q. Dominio sintético explícito: banda completa de adquisición `[fc−Fs/2,fc+Fs/2] ⊂ [100,100000] Hz`; no es un intervalo de validez empírica certificado.

**Contraste documental posterior al preregistro:** el DOI de Stojanovic resolvió a la referencia bibliográfica. Las cuatro ecuaciones, sus parámetros y la suma lineal se cotejaron con la implementación pública [ns-3, `UanNoiseModelDefault::GetNoiseDbHz`](https://raw.githubusercontent.com/nsnam/ns-3-dev-git/master/src/uan/model/uan-noise-model-default.cc), que remite a R. J. Urick, *Principles of Underwater Sound*. Coinciden los coeficientes; no se incorporó código ni se usó ns-3 como dependencia o validación de campo.

Para `M` potencia de dos ≥ `Ncanal` (máximo 16384), usar frecuencias `fc + k_s Fs/M`, con `k_s=k` para `k<M/2` y `k−M` si no. Síntesis `w[n]=Σ_k √(P S_k/Σ S) Z_k exp(j 2πkn/M)` con `Z_k~CN(0,1)` independientes. Se recorta a `Ncanal`: es un bloque gaussiano de covarianza periódica, no streaming continuo. No se realimenta ruido ni se normaliza la potencia observada. FFT inversa sin `1/M`, coste `O(M log M)`, cediendo cada 256 bins o mariposas. No se modifica la convolución lineal de señal.

Para AWGN, un índice entero con soporte RRC completo tiene `VarC=P Σh²=P`. En la primera decisión fraccionaria con `δ` y soporte completo en ambos índices usados: `VarC=P[((1−δ)²+δ²)Σh²+2δ(1−δ)Σ h[j]h[j+1]]`. El término cruzado es necesario porque las muestras pos-RRC son correlacionadas. Las colas RX fuera de soporte completo no tienen esta varianza. Para ruido coloreado, la varianza depende de `S_k`, `|H_RRC(k)|²` y, si procede, `|(1−δ)+δ exp(j2πk/M)|²`; no se anuncia varianza coloreada en decisión.

## Criterios antes de RED

- Identidad exacta sin perturbaciones, K=0 idéntico en forma de onda a Rayleigh y reproducción exacta de ejecución drenada frente a lotes. Con ruido alternado o semilla modificada, estímulo fijo y streams que no se consumen mutuamente. Snapshot UI: replay, obsolescencia, rechazo/cancelación durante síntesis sin cambiar la última salida completa.
- Fading: `N=100000`, semilla 42, `ρ=.7`, también Rician `K=4`; tolerancia absoluta `.025` en potencia, covarianza Rayleigh de primer retardo y medias I/Q. Para Rayleigh, error típico de potencia ≤ `√((1+ρ²)/(1−ρ²)/N)≈.00541`, por covarianza de la potencia `ρ^(2ℓ)`; covarianza a un retardo tiene varianza asintótica ≤ la misma cota (Wick), y la media de cada cuadratura ≤ `√((1+ρ)/(2N(1−ρ)))≈.00533`. Rician a K=4 tiene menor varianza de potencia y de media. Inicio estacionario: comparar exactamente la primera muestra con la innovación inicial sin escalado.
- Doppler `fc=20 kHz,c=1500,vr=±1 m/s`; comparación compleja a lo largo del bloque con rotación analítica y `fD=±40/3 Hz`. Probar rechazos por fracción, banda estrecha, Nyquist y duración. Cota absoluta `1e−10` para operaciones dobles acotadas.
- PSD: `f=1 kHz,s=.5,u=0`; comprobar las cuatro fórmulas escalares y suma lineal, dominio y banda; comparar síntesis pequeña contra DFT directa usando los mismos gaussianos. Cota absoluta `1e−10` (≤256 términos) para I/Q y cota relativa `1e−12` para niveles/potencias analíticas.
- AWGN: ruta de ganancia cero, `P=.4`, semilla 42, 256 símbolos, `sps=8,span=2`, retardo entero o `.5` muestras; verificar convolución RRC e interpolación contra proyección directa (`1e−10`) y varianza mediante 64 realizaciones de semilla 42..105, tomando una de cada cuatro decisiones para soporte disjunto. Para 4096 muestras propias gaussianas independientes por hipótesis, error típico relativo `1/√4096`; tolerancia relativa 10% (6.4 errores típicos) en canal, decisión entera y fraccionaria. Comparar `Σh²` con 1 (`1e−12`).
