# Prompt maestro para el agente de desarrollo
## HERMES 62861 · Laboratorio interactivo de modulación y diversidad

Actúa como desarrollador de software científico, ingeniero de comunicaciones y docente de pregrado. Construye y prueba un simulador web funcional en español para estudiantes de Ingeniería Electrónica de la Universidad Nacional de Colombia, Sede Manizales. Trabaja desde el resultado de aprendizaje hacia la implementación. Entrega la aplicación ejecutable, además de su documentación y pruebas.

## 1. Experiencia que debe lograr el estudiante

Al abrir la aplicación, el estudiante encontrará una cadena de comunicación en funcionamiento. Podrá elegir un grupo de bits, ver qué punto ocupa en una constelación, seguirlo por el canal, observar qué decide el receptor y explicar un posible error. Al activar una diversidad podrá identificar qué bloques cambian, qué observaciones adicionales aparecen, cómo se combinan y qué recursos se requieren.

La primera experiencia guiada parte de 101100011101 en QPSK y canal ideal. Resalta el primer par 10 y sigue su recorrido. Después permite añadir ruido, pasar a Rayleigh y comparar una antena receptora con dos usando MRC. Conserva los bits, el canal y el ruido de la primera rama al añadir la segunda. Ofrece un ejemplo reproducible de desvanecimiento profundo, identificado como caso didáctico seleccionado. No mezcles ese caso con la estadística de Monte Carlo.

Al terminar el recorrido pregunta al estudiante qué cambió al añadir una antena, por qué se corrigió o persistió el error y si un solo símbolo permite concluir que mejoró la BER. Permite revelar una explicación basada en los datos actuales.

## 2. Tecnología y desarrollo por especificaciones

- Usa HTML semántico, CSS y JavaScript modular en el navegador. La primera versión debe funcionar sin Python, backend, instalación de paquetes ni compilación. Si los módulos requieren HTTP local, documenta cómo servir los archivos estáticos. Mantén las dependencias necesarias disponibles localmente.
- Reserva Python para una decisión posterior, solo si se justifica una validación numérica independiente o una necesidad computacional concreta. No lo incorpores como dependencia actual.
- Inspecciona el proyecto existente y conserva el trabajo útil. Escribe una especificación breve y una matriz que relacione requisito, bloque, prueba y resultado. Continúa con la implementación sin detenerte en el plan.
- Separa el motor matemático, la configuración, las trazas de símbolos, el contenido docente, los gráficos y las pruebas. Usa el mismo motor para los tres modos. Ejecuta barridos pesados en un Web Worker o por lotes cancelables. Evita almacenar millones de muestras para dibujar una constelación.
- Una ejecución debe quedar identificada por parámetros, semilla y versión del motor. Cambiar de bloque, abrir una ecuación o navegar hacia atrás conserva la realización aleatoria. Cambiar un parámetro invalida resultados obsoletos. Incluye una acción explícita para generar otra realización.

## 3. Interfaz y diagrama navegable

Usa fondo claro, tipografía legible y una estética académica inspirada en la Universidad Nacional de Colombia. Emplea verde y gris como base, colores distinguibles para transmisor, canal y receptor, y un contorno más una etiqueta para diversidad. Usa emblemas oficiales únicamente si se proporcionan como recursos autorizados. No presentes el prototipo como producto institucional aprobado.

Da prioridad al diagrama. En escritorio sitúa los controles en una columna, la cadena en el área principal y el detalle del bloque seleccionado en un panel que pueda ampliarse. En móvil apila las etapas verticalmente. Ofrece navegación por teclado, foco visible, controles de zoom, paso anterior, siguiente, reproducir, pausar y reiniciar. Respeta la preferencia de movimiento reducido. Evita depender solo del color.

### Cadena de referencia

1. **Transmisor** — Fuente PRBS o bits manuales → agrupación → mapeo Gray y símbolo I/Q → normalización → codificación de diversidad TX si aplica → conformación de pulso por antena.
2. **Canal** — Propagación por enlace → suma de contribuciones en cada receptor → adición de ruido independiente por receptor.
3. **Receptor** — Filtro adaptado por rama → muestreo alineado → conocimiento o estimación del canal → combinación, decodificación y compensación según la técnica → decisión de símbolo → demapeo.
4. **Evaluación** — Compara bits y símbolos recuperados con la referencia transmitida, alineada y sin relleno. Dibuja el enlace de referencia como una línea discontinua que solo llega al evaluador.

Adapta el diagrama al modelo real. En banda base a ritmo de símbolo identifica las etapas de pulso y muestreo como equivalentes ideales. En la vista de onda muéstralas explícitamente. Cuando el combinador ya compense el canal, integra las funciones en un bloque y evita una segunda división por h. Las flechas deben mostrar qué viaja por ellas y en qué unidades.

### Contrato de cada bloque al hacer clic

Cada bloque, incluidos los de evaluación, debe responder en este orden y con profundidad matemática intermedia:

1. **Objetivo.** Una frase que explique el problema que resuelve.
2. **Entrada.** Muestra los valores reales recibidos, su tipo, dimensiones y unidades.
3. **Concepto.** Explica intuitivamente qué cambia, qué se conserva y qué ocurriría al omitir la etapa.
4. **Cálculo.** Presenta la ecuación renderizada, define cada variable, sustituye los valores del ejemplo y muestra el resultado. Permite expandir las operaciones intermedias.
5. **Visualización.** Compara antes y después sobre ejes consistentes. Resalta el símbolo elegido y permite inspeccionar valores.
6. **Salida.** Identifica el siguiente bloque y el dato exacto que recibe.
7. **Diversidad.** Indica si se introduce, atraviesa, aprovecha o evalúa allí. Si no interviene, explica brevemente por qué.
8. **Código y comprensión.** Permite desplegar la función JavaScript que efectivamente realiza el cálculo, comentada en español. Incluye una pregunta breve con respuesta razonada.

Ejemplo de la ficha de agrupación para 8-QAM: al ingresar 101100011101 deben verse 101 | 100 | 011 | 101. Al seleccionar 101, ilumina sus tres bits, el punto (3,−1), el símbolo normalizado (3−j)/√6 y luego su decisión final. No uses ejemplos estáticos cuando cambie la configuración.

## 4. Motor de modulación y recepción

- Genera PRBS31 con LFSR, polinomio x³¹+x²⁸+1, semilla no nula y convención de desplazamiento, salida y taps documentada. Mantén el estado entre bloques. Para aprendizaje permite una secuencia corta editable. Valida caracteres y longitud.
- Agrupa k = log₂(M) bits por símbolo. Usa 12 000 bits como mínimo predeterminado por iteración estadística, divisible entre 2, 3 y 4. Si se requiere relleno, marca las posiciones y exclúyelas de BER. Para Alamouti asegura pares completos.
- Mantén las siguientes tablas Gray en todas las vistas y genera el demapeo desde la misma definición. Las coordenadas indicadas preceden a la normalización.

| Modulación | Regla de mapeo | Energía media original | Distancia mínima normalizada |
|---|---|---:|---:|
| QPSK | 00 → (1,1), 01 → (−1,1), 11 → (−1,−1), 10 → (1,−1) | 2 | √2 |
| 8-QAM rectangular 4×2 | Primeros dos bits para I en orden 00, 01, 11, 10 → −3, −1, 1, 3. Último bit para Q, 0 → 1 y 1 → −1 | 6 | 2/√6 |
| 16-QAM cuadrada | Primer par para I como en 8-QAM. Segundo par 00, 01, 11, 10 → 3, 1, −1, −3 para Q | 10 | 2/√10 |

Explica que 8-QAM admite otras geometrías y que los resultados corresponden a la rectangular elegida. No sustituyas 8-QAM por 8-PSK. Normaliza mediante x = (I+jQ)/√E_media usando la constelación equiprobable completa. Evita renormalizar cada símbolo o cada muestra corta. Muestra amplitud, fase con atan2, energía, vecinos y fronteras de decisión.

- Implementa una vista de onda con sobremuestreo, inserción de ceros, pulso raíz de coseno alzado (RRC) de energía unitaria y filtro adaptado. Como valores iniciales usa 8 muestras por símbolo, roll-off 0,35 y extensión de 10 símbolos. Trata singularidades, retardo de grupo y transitorios. Enseña las componentes I(t) y Q(t), las muestras de decisión y la contribución del pulso seleccionado superpuesta a las demás. Si dibujas una portadora ilustrativa, explica su relación con I(t)cos(2πfct) − Q(t)sen(2πfct).
- Para los barridos usa el modelo equivalente a ritmo de símbolo cuando corresponda. Señala dónde deja de ser válido. No apliques directamente la SNR por muestra a una onda sobremuestreada sin comprobar la varianza a la salida del filtro.
- Decide por mínima distancia cuadrática a los puntos normalizados tras compensar el canal. Muestra las distancias y el candidato ganador. Con CSI perfecta identifica h como dato conocido por hipótesis. Si se implementa estimación por pilotos, muestra h estimado, presupuesto de pilotos y error. No alimentes al detector con bits verdaderos para corregir fallos.

## 5. Modelos de canal

Implementa los cinco por etapas. El primero sirve de prueba sin ruido. Usa banda base compleja y define el intervalo durante el cual se conserva cada coeficiente.

| Canal | Modelo y visualización |
|---|---|
| Ideal | y = x. Desactiva ruido y desvanecimiento. Muestra coincidencia entre símbolos. |
| AWGN | y = x + n. Dibuja el vector de ruido y la dispersión I/Q. |
| Rayleigh plano | y = hx + n, h = (u+jv)/√2 con u,v normales estándar independientes. Muestra rotación, atenuación y SNR instantánea. |
| Rician plano | h = √(K/(K+1)) exp(jφ) + √(1/(K+1)) g, con g Rayleigh complejo normalizado y K lineal. Convierte K en dB antes de usarlo. Ofrece K = 0 lineal para comprobar el límite Rayleigh. |
| Multitrayecto | y[m] = Σ hₗ x[m−dₗ] + n[m]. Usa una respuesta impulsional configurable, retardos con unidades y potencias medias normalizadas. Visualiza ecos e interferencia entre símbolos. Incluye un caso SISO con ecualizador lineal FIR y alineación documentada. |

Usa por defecto γs = Es/N₀ = 10^(SNR_dB/10), Es = 1 y n = √(N₀/2)(u+jv), con nuevas variables gaussianas independientes. Explica por qué se divide entre dos mostrando que las varianzas de I y Q suman N₀. A 10 dB debe obtenerse σ ≈ 0,2236 por componente. No ajustes el ruido a la potencia instantánea tras el desvanecimiento.

Permite alternar Es/N₀ y Eb/N₀. Para los esquemas sin redundancia y de tasa unitaria usa Es/N₀[dB] = Eb/N₀[dB] + 10 log₁₀(k). Para otras tasas calcula la energía total por bit útil e incluye la sobrecarga correspondiente. Identifica siempre el eje y la convención.

## 6. Mapa interactivo de diversidad

Desde la primera entrega incluye un selector «¿Dónde interviene la diversidad?». Al elegir una técnica, resalta todos los bloques afectados, dibuja las ramas o recursos, explica qué debe variar entre observaciones y muestra su costo. Al seleccionar un bloque permite consultar las técnicas relacionadas. Distingue con claridad «Simulable» y «Recorrido conceptual». No generes curvas para técnicas pendientes.

| Técnica | Dónde se introduce | Qué ocurre en el canal | Dónde se aprovecha |
|---|---|---|---|
| Espacial RX | Un transmisor y varias antenas receptoras | Una ganancia por enlace | SC, EGC o MRC antes de decidir |
| Espacial TX | Alamouti entre mapeo normalizado y pulsos por antena | Dos enlaces por receptor y dos instantes | Decodificación conjunta antes de decidir |
| Temporal | Repetición o codificación con intercalado en TX | Intervalos con baja correlación temporal | Alineación, desintercalado y combinación o decodificación |
| Frecuencial | Distribución redundante o codificada sobre varias frecuencias | Ganancias dependientes de la frecuencia | Ecualización por componente y combinación o decodificación |
| Polarización | Antenas con polarizaciones distintas | Acoplamiento y correlación entre polarizaciones | Separación y combinación de ramas |
| De trayectoria | Señal con resolución temporal suficiente, por ejemplo espectro ensanchado | Réplicas con retardos resolubles | Correladores alineados y combinación RAKE |
| Cooperativa | Fuente y retransmisor AF o DF | Enlaces directo y vía relé | Sincronización y combinación en destino |

Explica que la independencia depende del canal. El intercalado por sí solo no introduce redundancia. Un canal multitrayecto puede generar interferencia y no garantiza diversidad aprovechable. En AWGN con varias observaciones puede aparecer ganancia de combinación sin diversidad frente al desvanecimiento.

### Primera implementación numérica de diversidad

Incluye SISO, SIMO con 1 a 4 ramas y Alamouti 2×1 para las tres modulaciones. Empieza con CSI perfecta, ruido independiente de igual varianza y canal plano. Usa yᵢ = hᵢx + nᵢ.

- **SC** selecciona la mayor |hᵢ|²/N₀ y compensa solo la rama escogida.
- **EGC** alinea las fases y divide la suma por Σ|hᵢ| para recuperar la escala de QAM.
- **MRC** calcula z = Σconj(hᵢ)yᵢ / Σ|hᵢ|². Muestra aportes, pesos y SNR combinada en escala lineal. Gestiona denominadores nulos como observaciones sin información y registra el criterio de decisión.
- **Alamouti** transmite (x₁,x₂)/√2 y (−conj(x₂),conj(x₁))/√2 en tiempos consecutivos. Conserva h₁ y h₂ durante el par. Con D = |h₁|² + |h₂|² recupera z₁ = √2[conj(h₁)y₁ + h₂conj(y₂)]/D y z₂ = √2[conj(h₂)y₁ − h₁conj(y₂)]/D. Representa la matriz con filas de tiempo y columnas de antena. Al elegir un símbolo muestra también su compañero.

Mantén fija la energía total transmitida por uso del canal. En SIMO distingue ganancia por más energía recibida de ganancia por independencia de desvanecimientos. Para estudiar correlación Rayleigh usa hᵢ = √ρ g₀ + √(1−ρ) gᵢ con gaussianas complejas independientes de potencia unitaria y ρ entre 0 y 1. Muestra qué cambia cuando ρ llega a 1. No confundas ramas correlacionadas con ruido correlacionado.

Para combinaciones todavía incompatibles, como Alamouti clásico y un canal selectivo sin tratamiento adicional, desactiva la ejecución y explica la hipótesis que falta. Mantén disponible la explicación conceptual.

## 7. Tres modos conectados

**Didáctico.** Pasos cortos, parámetros editables y una sola realización rastreable. Muestra por defecto el objetivo, el dato y la gráfica. Deja la derivación y el código desplegables. Permite elegir un error real y retroceder hasta su causa.

**Simulación.** Compara QPSK, 8-QAM y 16-QAM. Usa de inicio 10 a 22 dB con paso de 1 dB y 100 iteraciones de 12 000 bits por punto y modulación. Ofrece un perfil de alta precisión con 100 bloques de 100 000 bits útiles y tratamiento del relleno. Permite ampliar el rango y ajustar el presupuesto. Muestra progreso, cancelación, conteo de errores y datos procesados. Mantén independientes las realizaciones de ruido entre iteraciones.

**Investigación.** Permite fijar la modulación y variar técnica, número de ramas, correlación y canal bajo condiciones comparables. Exporta CSV de resultados, JSON de parámetros y gráficos. Calcula la ganancia horizontal para una BER objetivo y el ahorro adicional de SNR al pasar de L−1 a L ramas. Interpola en log BER solo entre puntos positivos fiables que encierren el objetivo. Si faltan datos indica «Objetivo sin resolver». Reporta el costo en antenas, usos de canal y tasa útil. No atribuyas consumo de FPGA sin mediciones.

### Métricas y lectura de resultados

- BER = bits útiles erróneos / bits útiles evaluados. SER = símbolos erróneos / símbolos evaluados. Reporta por separado cualquier símbolo parcial.
- EVM RMS = √(Σ|z−x|² / Σ|x|²) antes de decidir y tras compensar. Indica el punto exacto de medida.
- Dibuja BER y SER en escala logarítmica. Diferencia teoría, simulación y cero errores. Ante cero errores informa 0/N y, si procede bajo independencia, el límite superior unilateral del 95 % dado por 1−0,05^(1/N). No lo dibujes como BER medida. Advierte cuando los errores estén agrupados por bloques de fading y usa réplicas independientes para estimar incertidumbre.
- Superpone teoría AWGN equiprobable con Q(t) como cola normal estándar. Para QPSK usa Q(√γs). Para 16-QAM define F(a) = [3Q(a)+2Q(3a)−Q(5a)]/4 y usa F(√(γs/5)). Para la 8-QAM rectangular aquí elegida usa [2F(a)+Q(a)]/3 con a = √(γs/3). Explica la ponderación de dos bits de 4-PAM y uno de 2-PAM. Verifica numéricamente las expresiones y documenta la derivación.
- Incluye bibliografía primaria comprobada con DOI o URL y vincula cada referencia al concepto que sustenta. Distingue derivaciones propias de valores publicados. No inventes citas, validaciones ni resultados.

## 8. Orden de entrega y pruebas

Primero entrega un recorrido completo sin ruido con los tres mapeos. Después incorpora onda y AWGN, luego Rayleigh y diversidad espacial, y finalmente Rician, multitrayecto SISO y comparación de investigación. Completa todas estas etapas en el alcance actual. Las diversidades temporal, frecuencial, de polarización, de trayectoria y cooperativa requieren recorridos conceptuales desde el inicio. Su simulación numérica queda para una ampliación posterior.

Prueba y registra al menos lo siguiente:

| ID | Condición verificable |
|---|---|
| P01 | Los 12 bits iniciales producen 6, 4 y 3 símbolos respectivamente. El demapeo ideal recupera exactamente la cadena. |
| P02 | Enumerar todos los puntos confirma energía media unitaria, distancias mínimas de la tabla y un bit distinto entre vecinos horizontales o verticales inmediatos. |
| P03 | En el canal ideal, BER y SER valen cero. El recorrido RRC recupera los símbolos tras compensar el retardo y reporta la EVM residual por truncamiento. |
| P04 | A 10 dB de Es/N₀, la teoría AWGN da aproximadamente 7,827×10⁻⁴ para QPSK y 5,899×10⁻² para 16-QAM. Contrasta las tres modulaciones con sus referencias mediante varias semillas y tolerancias estadísticas justificadas. |
| P05 | Con una rama y h distinto de cero, SC, EGC y MRC recuperan la misma salida compensada. En dos ramas sin ruido recuperan la entrada incluso si una está anulada. |
| P06 | Alamouti recupera pares complejos sin ruido para varios canales no nulos y conserva la energía total por par. |
| P07 | Con ρ = 1 las ganancias de las ramas coinciden. Con K = 0 lineal, Rician reproduce Rayleigh. Un solo trayecto unitario sin retardo reproduce el canal plano correspondiente. |
| P08 | La misma semilla y configuración reproducen la traza y conteos. El barrido se cancela sin bloquear la interfaz. La exportación coincide con la tabla. |
| P09 | Todos los bloques abren su contenido por ratón y teclado. Cambiar de SISO a SIMO y a Alamouti modifica la topología y conserva la identidad de los bits. Verifica escritorio y móvil. |
| P10 | Ningún cero se reemplaza por una BER ficticia. Ninguna técnica conceptual presenta resultados numéricos como si estuviera implementada. |

Entrega código fuente organizado, instrucciones de ejecución, guía de cinco minutos para el estudiante, pruebas reproducibles, matriz de verificación y limitaciones pendientes. Informa qué ejecutaste realmente y qué quedó sin comprobar. El criterio final de éxito es que el estudiante pueda explicar el recorrido de un símbolo, identificar dónde se introduce y aprovecha cada diversidad y defender con datos por qué cambia la tasa de errores.
