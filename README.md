# HERMES 62861 · Recorrido ideal

**Abra `index.html` con un navegador moderno** (doble clic o, en Linux, `xdg-open index.html`). Mantenga los archivos en la misma carpeta. No requiere internet, servidor ni instalación. Node solo se usa para verificar el motor: desde esta carpeta ejecute `node --test`.

## Guía de cinco minutos

1. **Siga el grupo `10`.** Al abrir, la fuente contiene `101100011101`. Pulse **Siguiente**: en QPSK el primer grupo ocupa (1, −1). Avance a normalización: ambas coordenadas se dividen entre √2.
2. **Prediga la decisión.** El canal entrega la misma muestra. Abra las operaciones por candidato: solo `10` tiene distancia cero. Llegue a evaluación y distinga 0/12 bits de 0/6 símbolos erróneos.
3. **Cambie la geometría.** Elija **8-QAM → Aplicar configuración**. Debe ver `101 | 100 | 011 | 101`: el primer grupo es (3, −1)/√6. Seleccione el segundo símbolo y observe el cambio de punto. Esta 8-QAM es rectangular, no 8-PSK; otras geometrías dan otras distancias.
4. **Compare con 16-QAM.** Aplique el cambio: ahora hay tres grupos de cuatro bits y se usa √10 como divisor. Pruebe una cadena propia; si no contiene grupos completos, la pantalla conserva la última ejecución válida y avisa del error.
5. **Explore la diversidad.** Elija espacial RX, observe el enlace adicional descrito y los bloques con contorno y etiqueta. ¿Cambió la decisión? No: cambió el mapa, no la simulación. Explique qué observación adicional necesitaría MRC y por qué este mensaje ideal no permite estimar una mejora en BER.

Use Tab para recorrer controles y Enter o Espacio para activar botones. Puede visitar los bloques en cualquier orden; **Reiniciar recorrido** vuelve al primer grupo sin modificar los parámetros.

## Especificación de T1

Entrada: 1–240 bits manuales, longitud múltiplo de k = log₂ M. Salida: para cada grupo, etiqueta, I/Q original, punto normalizado con la energía equiprobable completa, observación y distancias cuadráticas a todos los candidatos. En un empate se elige el primer índice binario. El detector no recibe la referencia. El evaluador compara todos los bits y símbolos sin relleno. La navegación no regenera datos.

`motor.js` define la traza; `docente.js`, las etapas y técnicas; `grafico.js`, la geometría; `interfaz.js`, la configuración y la navegación. El único modelo numérico es SISO ideal a ritmo de símbolo. Pulso, filtro y muestreo son equivalentes ideales, no señales temporales calculadas. No hay realizaciones aleatorias ni resultados de Monte Carlo.

## Matriz de verificación

| Requisito | Bloque y comprobación | Resultado T1 |
|---|---|---|
| P01 | Agrupación → demapeo, `motor.test.js` | Recuperación exacta; 6, 4 y 3 símbolos. |
| P02 | Tabla y normalización, enumeración de puntos y pares | Energía media 1; distancias mínimas 2/√2, 2/√6, 2/√10; vecinos Gray. |
| P03 | Evaluador, tres alfabetos | BER = SER = 0 en ideal; RRC y EVM residual pendientes (T2). |
| P04 | AWGN y teoría | Pendiente T2. |
| P05–P06 | Combinación y Alamouti | Pendientes T3; el mapa no sustituye la prueba. |
| P07 | Correlación, Rician y ecos | Pendiente T3–T4. |
| P08 | Reproducción estadística, cancelación, exportación | Pendiente T5. |
| P09 | Interfaz | Chromium local cargó el primer bloque por `file://`; no se verificaron teclado, móvil ni topologías numéricas. |
| P10 | Evaluador y mapa | Ceros ideales comprobados; técnicas identificadas como conceptuales. Verificación integrada de curvas pendiente T5. |
