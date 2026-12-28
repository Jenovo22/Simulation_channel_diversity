# HERMES 62861 — Especificación maestra para ampliar el simulador con medios acuáticos
**Versión:** 1.0 · 27 de diciembre de 2026  
**Proyecto:** Development of FPGA-BASED channel modeling tools to support channel equalization in real time systems  
**Repositorio de destino:** https://github.com/Jenovo22/Simulation_channel_diversity/tree/main  
**Destinatario:** agente de desarrollo que opera sobre el repositorio local.  
**Estado:** especificación de diseño aprobada conceptualmente; implementación, revisión y validación pendientes.

## 0. Instrucción de trabajo al agente

Construye una ampliación incremental del simulador existente, no una aplicación nueva. Lee primero los archivos del repositorio, las instrucciones locales (incluido AGENTS.md si existe), el README, el prompt maestro vigente, los tests y las tareas de desarrollo. Inspecciona el estado de Git y conserva cambios locales del usuario. Presenta un plan de integración y una matriz de compatibilidad antes de editar; implementa por etapas cuando el usuario autorice la ejecución. No hagas push, commits remotos ni sustituyas código ajeno sin autorización. Esta especificación complementa, no invalida, el prompt maestro existente. Si detectas contradicciones, consulta al usuario y registra la resolución.

El propósito es estudiar cómo las propiedades físicas, geométricas y dinámicas del agua afectan las comunicaciones digitales, la ecualización y el beneficio marginal de diversidad. No afirmar que el software reproduce un lugar real ni que está validado experimentalmente sin evidencia. Mantén explícita la diferencia entre resultados sintéticos, contraste analítico, contraste con otro simulador y datos experimentales.

## 1. Arquitectura y preservación

El simulador previo no representa exclusivamente un cable: implementa modelos equivalentes de canal en banda base. Debe conservarse bajo la opción «Canal convencional». Añadir «Medio acuático», con ramas «Acústico» y «Óptico». Ninguna modificación debe eliminar, degradar o reinterpretar los canales ideal, AWGN, Rayleigh, Rician y FIR multitrayectoria existentes ni sus modulaciones QPSK, 8-QAM rectangular y 16-QAM. Conservar la experiencia inicial, diagrama navegable, estética académica, PRBS31, semillas, modos Didáctico / Simulación / Investigación, exportación JSON/CSV/SVG, pruebas y funcionamiento local por file:// sin servidor, internet ni dependencias obligatorias.

La inspección previa de main encontró: motor.js (alfabetos y detector), motor-numerico.js (Numerico.simular, Numerico.barrer, onda RRC ideal, FIR, combinación y Alamouti), interfaz.js (configuración, invalidación, ejecución), grafico.js (gráficos), docente.js (fichas), index.html, estilo.css, README.md, Prompt_Maestro_HERMES_62861.md y pruebas Node. Verifica estos nombres y contratos en el checkout actual; la copia local puede contener cambios posteriores. El FIR previo trabaja a ritmo de símbolo, taps estáticos conocidos y normalizados; la onda RRC previa es ideal y separada. No presentar ese FIR como canal físico acuático ni reutilizar su normalización para ocultar pérdidas de propagación.

Separar el motor físico de la interfaz. Se sugieren módulos canal-acustico.js, canal-optico.js y eventualmente medio-acuatico.js, con funciones puras verificables desde Node, manteniendo scripts clásicos compatibles con el patrón existente. Los nombres finales se adaptarán al código real. Un solo estado de configuración será la fuente de verdad para formularios, diagrama y cálculo. Reutilizar las funciones de modulación cuando sean compatibles, no forzar el motor I/Q al enlace de intensidad óptica.

## 2. Interfaz y experiencia de usuario

**UI-01:** selector de medio y tecnología; mostrar únicamente controles pertinentes. Mantener la configuración convencional al cambiar de medio y volver. Los controles acuáticos se organizan en seis paneles: medio, geometría, velocidad del sonido, absorción, canal acústico y canal óptico (los dos últimos son alternativos).

**UI-02:** perfiles Río, Lago, Mar costero, Océano profundo, Estuario y Personalizado. Todos los parámetros deben ser editables; al alterar un preset, identificarlo como modificado/personalizado, conservar procedencia y permitir restablecerlo. No convertir automáticamente salinidad en turbidez, fading, corriente o correlación.

**UI-03:** geometría numérica y gráfica con arrastre directo de TX/RX, controles accesibles por teclado y sincronización bidireccional. Superficie z=0; eje z positivo hacia abajo; H profundidad total; R separación horizontal. H, R, zTX y zRX editables. Validar H>0, R>0 y 0<zTX,zRX<H. La geometría de SIMO incluye posición de cada RX. Usar escala y unidades claras; señalar exageración vertical si se utiliza. Al cambiar H de modo incompatible, pedir ajuste o corregir con aviso explícito; no modificar valores silenciosamente. Mostrar rayos, puntos de reflexión y tabla de camino, longitud, ángulo, retardo absoluto/relativo, amplitud, fase y pérdidas.

**UI-04:** paneles didácticos de ecuaciones con significado de parámetros, unidades, sustitución, valores intermedios, límites, referencias y gráficos recalculados. Cada control debe afectar un cálculo real o estar rotulado «conceptual/no implementado». No mostrar curvas ficticias. Mostrar datos con precisión suficiente y convertir unidades al entrar/salir, no dentro de diferentes fórmulas de forma inconsistente.

**UI-05:** conservar invalidación de resultados cuando cambian parámetros; cancelar barridos obsoletos; recalcular visualizaciones pequeñas sin lanzar Monte Carlo; botón explícito para simulaciones intensivas. Mantener navegación por teclado, diseño adaptable, exportación y rendimiento.

## 3. Parámetros y perfiles

Todos los valores siguientes son **presets sintéticos iniciales**, no mediciones de lugares. No impongas esta combinación cuando el usuario seleccione personalizado.

| Perfil | T (°C) | S (ppt) | H (m) | pH | Fondo |
|---|---:|---:|---:|---:|---|
| Río | 20 | 0.1 | 5 | 7 | Rocoso |
| Lago | 15 | 0.1 | 30 | 7 | Lodoso |
| Mar costero | 20 | 35 | 50 | 8 | Arenoso |
| Océano profundo | 5 | 35 | 1000 | 8 | Lodoso |
| Estuario | 20 | 15 | 10 | 7.8 | Lodoso |

Variables comunes: T, S, pH, densidad del agua en kg/m³, H, zTX, zRX, R, tipo y propiedades del fondo, rugosidad/oleaje, velocidad y dirección de movimiento, corriente. No derivar una velocidad relativa solo de la corriente. Parámetros acústicos: fc (Hz), Rs (símbolos/s), sps entero, Fs=Rs*sps (Hz), roll-off, extensión RRC, factor de expansión k, modos de reflexión, número de trayectorias, K Rician, correlación temporal/espacial, Doppler, ruido y semilla. Parámetros ópticos: longitud de onda nm, a y b (m⁻¹), índice refractivo, potencia óptica, divergencia, apertura, alineación, campo de visión, responsividad, ancho de banda y ruido. Tasa de datos, potencia, perfiles y rangos deben declararse en configuración exportable. Valores iniciales adicionales propuestos: fc=20 kHz, Rs=1 ksym/s, sps=8, roll-off 0.35, span=10; son decisiones de arranque, no límites científicos.

## 4. Acústica: velocidad del sonido (AC-01)

Implementar Coppens [1]. T en °C, S en ppt, z en metros. Definir t=T/10, D=z/1000 en km.

$$c_0=1449.05+45.7t-5.21t^2+0.23t^3+(1.333-0.126t+0.009t^2)(S-35)$$
$$c=c_0+(16.23+0.253t)D+(0.213-0.1t)D^2+[0.016+0.0002(S-35)](S-35)tD$$

Salida m/s. Dominio documentado: 0≤T≤35 °C, 0≤S≤45 ppt, 0≤z≤4000 m. Rechazar entradas fuera del dominio o marcarlas como no calculables sin extrapolación oculta. D no es la profundidad total H: es la profundidad local del medio. Para el primer modelo homogéneo, usar una profundidad representativa explícita (por ejemplo promedio de TX/RX); documentar la aproximación. Un perfil c(z) con trayectorias refractadas es posterior; si se muestra un perfil sin usarlo en propagación, rotularlo como tal.

Gráficas c(T), c(S), c(z) con selección de eje y restantes parámetros fijos; marcador de configuración y comparación entre perfiles; latencia d/c y λ=c/fc. Documentar Mackenzie, UNESCO, Del Grosso y Leroy/NPL como alternativas no implementadas. No usar Mackenzie para extrapolar a agua dulce.

## 5. Acústica: absorción (AC-02)

Ainslie–McColm [2]. f en kHz, D en km, T en °C, S en ppt:
$$f_1=0.78\sqrt{S/35}\exp(T/26),\quad f_2=42\exp(T/17)$$
$$\alpha_B=0.106\frac{f_1f^2}{f_1^2+f^2}\exp((pH-8)/0.56)$$
$$\alpha_{Mg}=0.52(1+T/43)(S/35)\frac{f_2 f^2}{f_2^2+f^2}\exp(-D/6)$$
$$\alpha_W=0.00049 f^2\exp[-(T/27+D/17)]$$
$$\alpha=\alpha_B+\alpha_{Mg}+\alpha_W\quad[\mathrm{dB/km}]$$

NPL documenta comparación aproximada con François–Garrison en 0.1–1000 kHz, con intervalos de T −6 a 35 °C, S 5 a 50 ppt, pH 7.7 a 8.3 y D 0 a 7 km evaluados alrededor de condiciones de referencia (no garantía uniforme para todas las combinaciones). El dominio de Coppens restringe aún más el conjunto común. Para agua dulce o S<5, seleccionar explícitamente **aproximación viscosa de agua pura** αW, con advertencia sobre composición real y calibración pendiente. No presentar esta aproximación como modelo completo de un río. Permitir coeficiente adicional no negativo u obtención a partir de datos cuando exista justificación; registrar origen. En la transición de salinidad marcar qué modelo se aplica, no ocultar la discontinuidad de selección. No aplicar α marina a la propagación óptica. Documentar Thorp y François–Garrison como alternativas.

Gráficas dinámicas αB, αMg, αW y total frente a f; comparación de entornos, temperatura y otras variables con selector; pérdida por absorción α·d/1000 separada de pérdida total. Para banda base, frecuencia física f=(fc+ν)/1000 dentro del espectro ocupado y positiva. Si se usa α(fc) constante, mostrar aproximación de banda estrecha; la opción banda ancha calculará pérdida dependiente de frecuencia por cada ruta mediante filtrado de amplitud con fase/latencia documentadas. Evitar filtrado circular no intencional.

## 6. Acústica: reflexión y geometría (AC-03)

Modelo inicial: interfaces planas, homogéneas, reflexión especular y velocidad representativa constante. Definir Z=ρc. Para presión acústica a incidencia normal, Γ=(Z2−Z1)/(Z2+Z1). Para incidencia oblicua, ángulos medidos desde la normal:
$$\sin\theta_t=(c_2/c_1)\sin\theta_i$$
$$\Gamma=\frac{Z_2\cos\theta_i-Z_1\cos\theta_t}{Z_2\cos\theta_i+Z_1\cos\theta_t}$$
Usar raíz compleja física para la transmisión evanescente cuando |sin θt|>1; definir convención temporal y fase consistente, no descartar la fase ni producir NaN. En el caso fluido ideal sin pérdidas puede haber reflexión total; energía reflejada normalizada |Γ|². La contribución transmitida no se reduce a |1+Γ|² sin corrección de flujo de energía. En superficie ideal aire-agua usar Γ≈−1 o el modelo de impedancia según selector. Para fondo rocoso, aproximación fluida equivalente: no modela ondas de corte. Para pérdidas adicionales, un factor de amplitud por reflexión claramente configurable, no un coeficiente ficticio presentado como medido; rugosidad real queda para calibración. Documentar la extensión multicapa elástica y BELLHOP.

| Fondo | ρ (kg/m³) | c longitudinal (m/s) |
|---|---:|---:|
| Arcilla | 1500 | 1500 |
| Limo | 1700 | 1575 |
| Arena | 1900 | 1650 |
| Grava | 2000 | 1800 |
| Roca caliza | 2400 | 3000 |
| Basalto | 2700 | 5250 |

Referencias representativas [3]; editables. Aire: ρ=1.2, c=343 como aproximación; agua dulce: 1000 y marina 1025 kg/m³ como presets, no modelos de densidad. Gráfica de |Γ|², fase y pérdida de reflexión vs ángulo, comparación de materiales y diagrama incidente/reflejado/transmitido; no mostrar rayos de transmisión propagantes en un caso evanescente.

Fuentes imagen, H y z en m:
$$d_0=\sqrt{R^2+(z_{TX}-z_{RX})^2}$$
$$d_s=\sqrt{R^2+(z_{TX}+z_{RX})^2}$$
$$d_b=\sqrt{R^2+(2H-z_{TX}-z_{RX})^2}$$
Calcular ángulos y puntos especulares según la geometría. Comenzar con ruta directa y una reflexión en cada frontera, configurables; incorporar rebotes múltiples mediante imágenes con etiquetado y límite de complejidad. En ríos las orillas y fondo irregular no quedan representados por el modelo 2D plano; documentarlos como extensión. En océano profundo o estratificado no afirmar que los rayos rectos capturan refracción o zonas de sombra.

$$\tau_i=d_i/c,\quad \Delta\tau_i=\tau_i-\min_j\tau_j$$
$$TL_i(f)=10k\log_{10}(d_i/d_{ref})+\alpha(f)d_i/1000$$
$$A_i(f)=10^{-TL_i(f)/20}$$
d_ref=1 m por defecto, usar solo fuera de zona cercana donde este modelo sea razonable; k=2 esférico, k=1 cilíndrico, k=1.5 empírico configurable, sin asumir que k se obtiene solo de H. Para cada ruta multiplicar Γ por cada reflexión. La fase por propagación es exp(−j2πfcτ_i) en la convención analítica habitual. No duplicar fase, absorción o reflexión cuando se importen coeficientes físicos ya completos. Mostrar retardo absoluto como latencia, y permitir simular en referencia relativa a primera llegada para ahorrar memoria; conservar fase relativa y referencia temporal.

## 7. Acústica: estadística, Doppler y ruido (AC-04)

Modelo discreto de banda estrecha de referencia:
$$h_i[n]=A_i\left(\prod_r\Gamma_{i,r}\right)g_i[n]e^{-j2\pi f_c\tau_i}e^{j2\pi f_{D,i}n/F_s}$$
$$y[n]=\sum_i h_i[n]x[n-D_i]+w[n],\quad D_i=\Delta\tau_i F_s$$
Cada ruta tiene su propio retardo, fase y ganancia. g=1 (determinista); Rayleigh complejo de potencia unitaria; Rician con K lineal, media y componente difusa coherentes, E|g|²=1. Añadir correlación temporal configurable (p. ej. AR(1) complejo estacionario como aproximación exponencial), documentar que no reproduce necesariamente el proceso de Qarabaqi–Stojanovic [4]. Temas avanzados: correlación Bessel, log-normal de escala grande, Rician sombreado y Nakagami. No asignar K ni correlación a un ambiente sin mediciones. Semillas independientes de bits, canal, ruido, RX y pilotos. No normalizar ganancias deterministas en modo de potencia TX fija.

Doppler: v_r positivo al acercarse; f_D≈(v_r/c)fc para banda estrecha. Si el ancho de banda fraccional o la duración del paquete hacen insuficiente esta aproximación, emplear escalamiento temporal (1+ε), ε≈v_r/c, remuestreo y fase correspondiente en baseband. Alternativa exacta en el mismo modelo: retardo variable τ_i(t) y fase exp(−j2πfcτ_i(t)); no añadir otro término Doppler si ya está implícito en la evolución de τ. Movimiento por trayectoria y superficie variable podrán agregarse como parámetros de exceso Doppler, con límites. Mostrar desplazamiento, dispersión, retardo y constelación con/ sin compensación. Validar casos según [5].

Ruido: conservar AWGN y añadir espectro oceánico de referencia [6,7]. f en kHz, s actividad marítima 0..1, w viento m/s; expresiones de nivel PSD L en dB re 1 μPa²/Hz:
- Lt=17−30 log10(f)
- Ls=40+20(s−0.5)+26 log10(f)−60 log10(f+0.03)
- Lw=50+7.5 sqrt(w)+20 log10(f)−40 log10(f+0.4)
- Lth=−15+20 log10(f)

PSD total lineal S_n=Σ10^(L_i/10); Ltotal=10 log10(S_n). Limitar la evaluación a f>0 y banda validada; no confundir estas curvas tipo Wenz con ruido fluvial validado. Permitir espectro personalizado/importado de potencia no negativa; ruido impulsivo y biológico será extensión. Para simulación baseband generar ruido coloreado mediante filtrado o síntesis espectral bien escalada, normalizar al valor de potencia requerido según convención del receptor. Para AWGN complejo cada componente tiene varianza N0/2 en el equivalente al ritmo de símbolo, no trasladar esa fórmula sin verificar la escala a muestras RRC. Ruido independiente por RX como hipótesis inicial, distinta de fading correlacionado. Gráfica PSD de cada fuente y total.

## 8. Procesamiento de señal, SNR y ecualización

**Motor de referencia acuático a ritmo de muestra:** PRBS → mapeo Gray → RRC TX → canal complejo con retardos fraccionarios → ruido → sincronización y compensación Doppler → filtro adaptado → muestreo alineado → estimación/ecualización → detector → BER. Modelar retardos fraccionarios mediante interpolación/filtro con error documentado y conservar guardas/colas. Distinguir tiempo físico de símbolo T_sym=1/Rs de periodo muestral 1/Fs; no nombrarlos ambos Ts. Verificar energía y varianza tras filtro adaptado.

El equivalente a ritmo de símbolo solo es admisible si se deriva del canal/pulsos y se justifica en el régimen correspondiente; nunca redondear retardos físicos a símbolos como sustituto no declarado. Evitar pérdidas de memoria de canal en lotificación: preservar estados o usar guardas y etiquetar la simulación como bloques independientes, incluyendo su costo. Limitar muestras y taps, usar convolución dispersa/FFT si procede, ceder control al navegador y cancelar por lotes; no prometer rendimiento ni recursos FPGA sin mediciones.

Modos de comparación:
1. **SNR recibida de referencia controlada**: definir potencia media de referencia por realización/ensemble según protocolo fijo y no compensar cada muestra, fading ni cada rama de SIMO. Permite contraste de modulaciones; declarar si se controla ruido en banda o Es/N0 a salida del filtro de referencia.
2. **Energía TX y ruido fijos**: preservar las pérdidas físicas y usar referencia de potencia única. Inicialmente dominio normalizado; no convertir resultados a watts o dB re 1 µPa reales sin calibración del transductor, receptor y referencia.

Conservar Es/N0 y Eb/N0 con conversiones por bits útiles y sobrecarga cuando proceda; separar SNR instantánea de media y de la referencia. Indicar método de medición exacto y tasa útil.

Ecualización: sin ecualizador como diagnóstico; FIR regularizado con CSI ideal y MMSE cuando la matriz de canal y covarianzas/varianzas están definidas (distinguirlo del simple inverso ZF). Mitigar ISI y escalamiento; no usar bits verdaderos para decidir. Entrenamiento LMS con pilotos y validación independiente es fase posterior; RLS y DFE documentados. Cuando CSI sea perfecta declararla; pilotos deben ser observaciones reales de la transmisión, no utilizar símbolos útiles como referencia secreta. Mostrar constelación antes/después, EVM, BER, estimación de canal y realce de ruido.

## 9. Canal óptico (OP-01)

Rama separada, comparta bits, entorno y geometría pero no demodulador complejo. Primer alcance: línea de visión, Beer–Lambert para haz directo, IM/DD con OOK NRZ. Coeficientes a,b >=0 en m⁻¹:
$$\kappa=a+b,\quad P_r=P_t G_{geo}\exp(-\kappa d),\quad TL_{medio}=10\log_{10}(e)\kappa d$$
d = distancia directa en metros; G_geo en [0,1] separa pérdidas de haz, apertura y alineación. Implementar aproximación geométrica explícita con haz uniforme circular, semidivergencia θ, radio de emisión r0, r(d)=r0+d tan θ, G_geo=min(1,A_rx/(πr²)) para incidencia axial y apertura centrada. Permitir factor de alineación [0,1] configurable, FOV con corte explícito cuando no hay línea de visión dentro del campo de visión. No afirmar que esto representa el perfil gaussiano o captura luz dispersada. Latencia d·n_refr/c_vac. n_refr configurable. Modelos ópticos de Monte Carlo, radiativos, turbulencia y dispersión temporal quedan documentados para extender.

Presets representativos a 532 nm [8], independientes de los presets acústicos. Cada a y b editable. La longitud de onda es un parámetro; al cambiarla exigir a,b correspondientes o importar curva espectral; no reutilizar automáticamente valores de 532 nm como si fueran universales.

| Calidad óptica | a | b |
|---|---:|---:|
| Marina muy clara | .053 | .003 |
| Océano claro | .069 | .080 |
| Costera | .088 | .216 |
| Puerto turbio | .295 | 1.875 |

No hay preset óptico de río inferido de salinidad/pH/NTU. Permitir a,b personalizados o perfiles medidos. OOK: potencias 0 y P_on no negativas; P medio para bits equiprobables ≈P_on/2. Fotodetector: corriente I=responsividad·P_r, añadir corriente oscura, fondo y ruido si son parametrizados; limitar primera versión a AWGN eléctrico con varianza declarada, o modelo tiro/térmico cuando parámetros físicos/PSD sean definidos. Decisión por umbral coherente con hipótesis de ruido y priors; no aplicar detector QAM directamente a potencia óptica. Mostrar pulso TX/RX, histograma y umbral, potencia recibida y pérdidas vs distancia, retardo y BER. Documentar PPM, PAM, DCO-OFDM con QAM (simetría hermítica, sesgo DC y clipping), óptica coherente y diversidad híbrida como extensiones. No ofrecer BER QAM óptica sin una implementación real. La gráfica óptica y el cálculo de potencia deben corresponder al mismo modelo.

## 10. Diversidad en acústica (DV-01)

Primera etapa SISO; después SIMO 2–4 RX con posiciones configurables. Cada receptor tiene respuesta impulsiva propia; el número de rutas de multipath no equivale al orden de diversidad. Configurar correlaciones temporal, entre rutas y entre receptores como parámetros distintos; matriz válida PSD / semidefinida positiva si se usa covarianza general, preservar flujo RX1 al añadir ramas. Los números no derivan automáticamente de salinidad ni separación sin modelo empírico.

SC/EGC/MRC clásico solo cuando el canal efectivo es plano/compensado, CSI y ruido satisfacen hipótesis. En canal selectivo considerar combinación por frecuencia o ecualización multicanal: por ejemplo Z(ν)=Σ H_i*(ν)Y_i(ν)/(Σ|H_i(ν)|²+λ) con bloques protegidos y ruido blanco de igual varianza como caso base; ponderar por covarianza si no se cumple. No usar MRC escalar directamente sobre taps temporales como si fueran observaciones de un símbolo independiente. Alamouti convencional en canal selectivo variable no habilitar hasta implementar condiciones/algoritmo y pruebas. Explicar diversidad temporal, frecuencial, por trayectorias (ecos resolubles y combinación válida), cooperativa, híbrida acústica/óptica, como futuras si no hay procesamiento numérico comprobado.

Evaluar ganancia horizontal a BER objetivo para L vs L−1 con igual energía TX, mismo canal base, presupuesto, ruido y método de estimación. No extrapolar ni usar BER ficticia para cero errores. Mantener criterio de evidencia vigente y mostrar objetivo no resuelto. Reportar número de RX, guardas, pilotos, latencia, operaciones/taps estimados; no atribuir consumo FPGA no medido. Separar ganancia de combinación de ganancia de diversidad. Las comparaciones no deben eliminar errores en borrados.

## 11. Validación y métricas

Salidas: BER, SER, EVM (acústica), SNR según referencia, tasa útil, latencia absoluta, pérdidas por ruta, CIR/TVIR h(t,τ), respuesta frecuencial, PDP (potencias medias por retardo), retardo RMS, espectro y dispersión Doppler, coherencia temporal y de frecuencia con umbral definido, correlación de ramas. Óptica: potencia, BER y umbral, pérdidas parciales. Cada curva debe indicar si es sintética, teórica, de contraste o experimental, unidades y parámetros efectivos. Conservar N observado, número de errores, réplicas, incertidumbre según independencia y ceros como 0/N. Exportar semilla, versión, perfiles editados, modelo y supuestos.

Validar por niveles:
1. Ecuaciones vs NPL; pruebas de cálculo y dominio.
2. Reflexión/retardo/loss mediante casos analíticos.
3. Estadística, PSD y Doppler mediante casos reproducibles.
4. Recuperación ideal, ruido y ecualización. Comparar canal completo con herramientas especializadas, sin llamar validación experimental a una comparación sintética.
5. Importación offline de perfiles BELLHOP (refracción y batimetría) o KRAKEN (modos normales cuando proceda), conservando unidades, fase, frecuencia, fuente/versiones y no duplicando pérdidas. No incluir dependencias externas obligatorias. Exportar/leer JSON o CSV de rutas; en mediciones admitir matrices complejas TVIR y metadatos. Documentar alcance y diferencias.
6. Watermark [9] con canales medidos en 4–8, 10–18 y 32.5–37.5 kHz, respetar bandas, tasas, convolución variable en tiempo, procedencia y condiciones. No aplicar coeficientes de esos conjuntos a frecuencia fuera de su banda. Su validación marina no se transfiere a río. Contrastar parámetros de agua dulce con Sun et al. y el estudio de Wdzydze [10,11]; obtener datos medidos específicos cuando sea posible. No afirmar validación de BER contra literatura si modulaciones, energía, receptores o condiciones no son equivalentes. Importación/contraste externo es fase posterior, no simular que ya existe.
7. Futuro FPGA: FIR disperso, retardos fraccionarios, LUT/coeficientes precalculados, punto fijo y evaluación error cuantización, recursos/latencia/throughput medidos; no prometer hardware en esta tarea.

## 12. Etapas de entrega y criterios verificables

| Fase | Requisito de aceptación |
|---|---|
| P0 | Auditoría del checkout, baseline node --test y contrato existente; plan de integración |
| P1 | Selector y perfiles editables, geometría sincronizada, Coppens/Ainslie y gráficas calculadas |
| P2 | Canal determinista por rutas, reflexiones oblicuas, modo de atenuación física y retardos fraccionarios |
| P3 | Fading, Doppler, ruido, sincronización y ecualización, preservación de estados/guardas |
| P4 | Óptica OOK IM/DD con Beer–Lambert y geometría de haz |
| P5 | SIMO y diversidad compatible, barridos y exportaciones |
| P6 | Importación/contraste externo, documentación de hipótesis y verificación global |

Casos mínimos de prueba (tolerancias indicativas, ajustar justificadamente):
- Coppens T=20, z=5 m: S=0 → 1482.43553 m/s; S=35 → 1521.53368 m/s (tolerancia 0.01 m/s).
- Ainslie–McColm T=20, S=35, z=5 m, pH=8, f=20 kHz: 2.45898 dB/km; viscosa 0.09342 dB/km (tolerancia 0.001). Validar frecuencia en kHz versus Hz.
- Interfaces idénticas Γ=0; agua-aire a incidencia normal cercana a −1; límite de fondo fluido ideal con reflexión total conserva |Γ|=1; casos de ángulo crítico no NaN. Usar fase consistente.
- Geometría H=20, R=40, zTX=4, zRX=8: d0=sqrt(1616), ds=sqrt(1744), db=sqrt(2384) m; d0 menor que ambas reflejadas. Verificar puntos de rebote y ángulos.
- Ruta unitaria sin ruido ni retardo: recuperación ideal; con retardo entero/fraccionario validar impulso y alineación; eco de amplitud/fase conocidos, cancelación y respuesta en frecuencia. Sin normalización: 20 dB de pérdida produce factor amplitud 0.1 y potencia 0.01. Con dos rutas y misma llegada, sumar complejo no potencias.
- Doppler fc=20 kHz, c=1500, v=1 m/s aproximación estrecha → 13.3333 Hz; v=0 identidad. Validar signo y no doble Doppler.
- Ruido: componentes PSD sumadas linealmente y varianza tras RRC comprobada con Monte Carlo; reproducibilidad y preservación de RX1, coherencia y correlación verificadas.
- Óptica a+b=.056 m⁻¹, d=10 m, G_geo=1: transmisión relativa exp(−.56)=.571209. d=0 no tiene pérdida por medio; a=b=0 identidad del medio. OOK sin ruido y enlace no nulo recupera bits. Bloqueo total no debe producir BER perfecta.
- UI: arrastre cambia inputs, input cambia rayos; cambiar ambiente no bloquea edición; cambiar tecnología conserva configuración previa; dominio inválido impide simulación; gráficas usan resultados efectivos. Sin red; teclado y móvil comprobados si el entorno lo permite.
- Regresión: ejecutar node --test, node --check, revisar cambios y pruebas del navegador local si disponibles; no afirmar verificación visual si no se ejecutó. Escenarios pesados pueden quedar pendientes documentados. No eliminar ni debilitar tests previos para conseguir aprobación.

Entregar por fase: cambios, pruebas, capturas/resultado si disponibles, limitaciones, matriz requisito→prueba, documentación científica y estado real de cada técnica. No mostrar cualquier característica como implementada si solo existe un selector. En README incorporar fundamentos, bibliografía, rangos, limitaciones, instrucciones de ejecución y datos sintéticos vs medidos. Reportar decisiones técnicas no autorizadas explícitamente.

## 13. Referencias de diseño

[1] A. B. Coppens (1981), *Simple equations for the speed of sound in Neptunian waters*. NPL, ecuaciones y rangos: https://resource.npl.co.uk/acoustics/techguides/soundseawater/ ; implementación de referencia con profundidad en km: https://gorbatschow.github.io/SonarDocs/sound_speed_sea_coppens.en/

[2] M. A. Ainslie, J. G. McColm (1998), *A simplified formula for viscous and chemical absorption in sea water*. https://doi.org/10.1121/1.421258 ; NPL: https://resource.npl.co.uk/acoustics/techguides/seaabsorption/ y https://resource.npl.co.uk/acoustics/techguides/seaabsorption/physics.html

[3] *Understanding Ocean Acoustics by Eigenray Analysis*, J. Mar. Sci. Eng. (2019). https://doi.org/10.3390/jmse7040118 ; propiedades de sedimentos y reflexión: https://acousticstoday.org/wp-content/uploads/2018/08/Ballard.pdf ; tabla geoacústica de F. B. Jensen, *Acoustics, Shallow Water*, Encyclopedia of Ocean Sciences (2001), recogida en https://www.sciencedirect.com/topics/earth-and-planetary-sciences/sound-propagation

[4] P. Qarabaqi, M. Stojanovic (2013), *Statistical Characterization and Computationally Efficient Modeling of a Class of Underwater Acoustic Communication Channels*. https://doi.org/10.1109/JOE.2013.2278787 ; documentación del simulador: https://oalib-acoustics.org/website_resources/Rays/acoustic_channel_simulator_code/acoustic_channel_simulator_info.pdf

[5] B. Li et al. (2008), *Multicarrier Communication Over Underwater Acoustic Channels With Nonuniform Doppler Shifts*. https://doi.org/10.1109/JOE.2008.920471

[6] G. M. Wenz (1962), *Acoustic Ambient Noise in the Ocean: Spectra and Sources*. https://doi.org/10.1121/1.1909155

[7] M. Stojanovic, J. Preisig (2009), *Underwater Acoustic Communication Channels: Propagation Models and Statistical Characterization*. https://doi.org/10.1109/MCOM.2009.4752682 ; fórmulas de PSD recopiladas en https://doi.org/10.3390/jmse11040885

[8] *Underwater Optical Wireless Communications: Overview*, Sensors (2020). https://doi.org/10.3390/s20082261 ; N. Saeed et al. (2019), revisión UOWC, https://doi.org/10.1016/j.adhoc.2019.101935 ; Monte Carlo con turbulencia, https://www.sciencedirect.com/science/article/pii/S0030401820306313 ; IM/DD, https://ieeexplore.ieee.org/document/7450595

[9] P. van Walree et al. (2017), *The Watermark Benchmark for Underwater Acoustic Modulation Schemes*. https://doi.org/10.1109/JOE.2017.2699078 ; datos: https://www.ffi.no/en/research/watermark

[10] W. Sun et al., *Experimental Study on the Difference Between Acoustic Communication Channels in Freshwater Rivers/Lakes and in Oceans*, Asilomar 2014, publicación en registro institucional 2015. https://doi.org/10.1109/ACSSC.2014.7094457

[11] *Reliable OFDM Data Transmission with Pilot Tones and Error-Correction Coding in Shallow Underwater Acoustic Channel* (2020). https://doi.org/10.3390/app10062173

[12] G. Zhang, H. Dong (2011), *Spatial diversity in multichannel processing for underwater acoustic communications*. https://doi.org/10.1016/j.oceaneng.2011.07.023

[13] BELLHOP: https://oalib-acoustics.org/website_resources/AcousticsToolbox/manual/node61.html ; selección de modelos de propagación: https://dosits.org/science/advanced-topics/propagation-modeling/ ; comparación de BELLHOP/KRAKEN (2025): https://doi.org/10.3389/fmars.2025.1687199

[14] *Integrated sensing and communication for underwater acoustic networks: A multi-dimensional feature-driven adaptive modulation framework* (2026). https://doi.org/10.1016/j.oceaneng.2026.126618

Las fuentes se seleccionaron en una búsqueda exploratoria (no sistemática); varios registros se inspeccionaron por resúmenes o documentación técnica. Las especificaciones, defaults de ingeniería, esquema de haz, fases y pruebas indicativas son decisiones de HERMES, no resultados atribuidos a la literatura. La implementación, la calibración y la validación externa siguen pendientes.
