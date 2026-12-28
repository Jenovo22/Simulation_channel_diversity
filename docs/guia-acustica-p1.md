# Guía breve — medio acústico P1

P1 configura un escenario sintético y calcula propiedades escalares. **No es un simulador de enlace acústico**: no produce onda acústica, trayectos, ecos, ruido, recepción, BER ni diversidad. La opción óptica sigue reservada para una etapa futura.

## Uso rápido

1. En **Medio**, elegí «Medio acuático · acústico».
2. Elegí un perfil sintético o editá temperatura, salinidad, pH, geometría, frecuencia y fondo. El fondo se guarda como configuración, pero no altera los modelos P1.
3. Usá los campos numéricos o el diagrama TX/RX para geometría. TX permanece en el origen; RX edita separación R y profundidad. Las flechas ofrecen una alternativa al arrastre. El diagrama no dibuja rayos.
4. Seleccioná c(T), c(S) o c(z). Los parámetros que no varían quedan fijados a la última configuración aplicada. La tabla accesible contiene los puntos numéricos y el marcador de esa configuración.
5. Pulsá **Aplicar configuración** para validar el borrador y calcular Coppens y absorción. Editar después deja las curvas anteriores visibles como obsoletas; una aplicación inválida conserva los resultados previos.

## Qué significan las curvas

- **c(T), c(S), c(z):** ecuación escalar de Coppens. La profundidad del modelo es `z=(zTX+zRX)/2`, no la profundidad total H. c(z) es una sensibilidad matemática en el dominio Coppens completo (0–4000 m), no un perfil/columna del agua limitado por H.
- **αB, αMg, αW y αtotal:** fórmula de Ainslie–McColm en dB/km para S≥5 ppt y pH dentro del dominio. Para S<5 ppt, solo se calcula αW viscosa como aproximación de agua pura; αB y αMg son cero y pH no interviene. No es un modelo completo de río.
- Los rangos, ecuaciones y casos de regresión están en [contrato numérico P1](modelos-acusticos-p1.md). Sus tolerancias reproducen ecuaciones/redondeo: no son precisión física ni contraste experimental.

## Límites y evidencia

Los presets son sintéticos con procedencia, no mediciones. Densidad, fondo, corriente, oleaje, rutas, ruido, fading, Doppler y diversidad no intervienen. La UI usa SVG más una tabla de datos; pruebas Node con DOM simulado verifican cálculo, unidades, estado aplicado/borrador e integración, pero **no sustituyen** la inspección visual o accesibilidad manual en navegador real. No se afirma una auditoría WCAG ni calibración de campo.
