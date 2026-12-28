# P1 — Configuración acústica y geometría del medio acuático

Construir la base configurable y didáctica del medio acústico acuático sin alterar el simulador convencional ni afirmar que se ha implementado un canal de comunicación físico. Este documento es el registro recuperable del trabajo P1; la especificación acuática permanece como referencia complementaria y el prompt maestro consolidado será la guía principal.

## Objetivo, problema y motivo

El simulador actual modela canales convencionales en banda base, pero no ofrece una configuración física de entorno acuático ni cálculos acústicos gobernados por parámetros editables. P1 incorpora configuración/presets sintéticos con procedencia, geometría TX/RX manipulable y sincronizada, velocidad del sonido de Coppens y absorción de Ainslie–McColm (incluida la aproximación viscosa αW para agua dulce), junto con visualizaciones calculadas. La meta es establecer contratos explícitos y verificables para fases futuras, no simular todavía una comunicación acústica end-to-end.

## Alcance autorizado

- Conservar íntegro el modo «Canal convencional» y restaurar su configuración al alternar medio.
- Crear configuración acuática persistente en la sesión, presets sintéticos editables, procedencia, estado modificado y restablecimiento explícito.
- Incorporar geometría numérica/gráfica de TX/RX, controles de arrastre y teclado, sincronización bidireccional y validación visible.
- Implementar Coppens y Ainslie–McColm con unidades, dominios, rama explícita de αW para S < 5 ppt, validación y visualizaciones derivadas.
- Actualizar la guía principal y documentar contratos/limitaciones necesarios para P2+, sin comenzar esas fases.

## Fuera de alcance y restricciones

- No implementar forma de onda acústica, propagación/rutas, ecos/reflexión, ruido acústico, BER acústica, ecualización ni diversidad acuática.
- No implementar el canal óptico ni su detector.
- No inferir salinidad → turbidez, corriente, fading, velocidad relativa ni correlación; no presentar presets sintéticos como mediciones.
- No afirmar calibración de campo, validación experimental o umbrales no establecidos. Criterios numéricos, tolerancias y resultados de referencia deben fijarse antes de sus pruebas; cualquier límite todavía no fundamentado se registra como pendiente, no se inventa retrospectivamente.
- Mantener scripts clásicos, funcionamiento local `file://`, cero dependencias obligatorias y APIs numéricas convencionales sin cambios incompatibles.
- No tocar `.atl/`, `Apuntes_HERMES_IEEE.pdf` ni `Especificacion_Maestra_HERMES_62861_Canal_Acuatico.md`.
- No realizar operaciones remotas. Push, PR, integración/merge a `main` no están autorizados. P1 se acumula en esta rama; la integración se decide al cierre.

## Estado y estrategia

- Rama de trabajo: `feat/aquatic-p1`, creada desde `a898e56`.
- Rama base / límite inicial: `main` en `a898e56`.
- Ruta: ODD delegado; cada unidad no trivial toca múltiples archivos y/o requiere lectura preparatoria, por lo que un escritor delegado debe implementar cada unidad con su investigación acotada, pruebas y documentación correspondientes.
- TDD: activado por las instrucciones de sesión del usuario. Evidencia estricta RED → GREEN → REFACTOR; no se presume ni se inventa. Runner disponible declarado por el proyecto: `node --test` y pruebas individuales `node motor.test.js`, `node motor-numerico.test.js`, `node interfaz.test.js`, `node estilo.test.js`.
- Línea base suministrada: 37 pruebas individuales aprobadas en auditoría previa. No se reejecutaron en la preparación. Cada tarea deberá registrar su propio resultado observado; preservar los criterios de línea base de regresión.
- RDD: el usuario indicó revisión habilitada globalmente. El padre coordina evaluación/transacciones nativas por work-unit; trabajadores no ejecutan, reinician ni eluden RDD.
- Entrega: `ask-on-risk`; `feature-branch-chain` confirmado por el usuario. Esta decisión significa acumular P1 localmente y reservar la decisión de integración a `main` para el cierre; no autoriza publicar PRs ni remotos.
- Forecast de autoría (adiciones + eliminaciones, estimado, no medido): 1,350–2,040 líneas. Una sola pasada honesta de slicing; el presupuesto de ~400 líneas orienta límites de revisión, nunca reducción artificial de código. Las tareas siguientes son unidades candidatas; si una crece naturalmente, revisar su borde una vez y reportar excepción si no existe corte coherente.

## Tareas y criterios

### P1-01 — Consolidar la guía principal y contratos P1
- **Estado:** completado documentalmente en `6845f594c72d42d10d61af0e8e6f90a87c91c827`.
- **Checklist:**
  - [x] Ajustar jerarquía/autorización y contradicciones de flujo sin borrar requisitos previos.
  - [x] Añadir contrato acústico P1, separación de motores y tabla fase → alcance → prueba/evidencia.
  - [x] Comparar estructuralmente con la versión base `a898e56` y leer ambos documentos de vuelta.
  - [x] Registrar los checks documentales observados; queda pendiente asociar el hash de commit tras el cierre.
- **Ruta/evidencia:** escritor delegado; consolidar el documento maestro requiere preservar y reorganizar requisitos extensos, además de revisar la especificación complementaria.
- **Resultado:** `Prompt_Maestro_HERMES_62861.md` es la fuente principal, por fases autorizadas. Mantiene todas las modulaciones, modos, experimentos y criterios previos; el documento acuático continúa complementándolo. Se eliminan instrucciones que ordenen implementación irrestricta y se reemplazan por autorización por etapa.
- **Contrato P1:** define criterios y dominios que están justificados por la especificación, y marca explícitamente como futuro cualquier propagación, detección, umbral o validación no implementada.
- **Prueba/aceptación:** matriz requisito → etapa → evidencia; revisión de cobertura que compruebe que no se perdió contenido del prompt previo; lectura estructural de ambos documentos; sin cambios a la especificación complementaria.
- **Rollback:** revertir únicamente el cambio al prompt maestro.
- **Forecast:** 150–240 líneas.
- **Evidencia observada:** `git diff --check` pasó; comparación estructural comprobó que 146 líneas originales no sustituidas permanecen en el mismo orden y que continúan las secciones 1–8 y P01–P10. Se leyó de vuelta el contrato P1 y esta ficha. La especificación complementaria no se modificó.
- **Runtime harness:** N/A; cambio exclusivamente documental, no crea ni altera un runtime boundary.
- **Rollback exacto:** revertir solo `Prompt_Maestro_HERMES_62861.md`; mantener esta ficha y los archivos del usuario.
- **Commit identity:** `6845f594c72d42d10d61af0e8e6f90a87c91c827` — `docs: define aquatic P1 contracts` (201 adiciones + 4 eliminaciones = 205 líneas de autoría).

### P1-02 — Configuración de medio y presets acústicos
- **Estado:** completado.
- **Checklist:**
  - [x] Escribir tests de configuración y UI primero; observar RED.
  - [x] Implementar configuración discriminada, presets/procedencia, edición, validación, restablecimiento y transición segura de medio.
  - [x] Ejecutar pruebas nuevas, regresiones individuales y suite; documentar límites de runtime.
  - [x] Leer los cambios, fijar evidencia/rollback y cerrar commit convencional.
- **Ruta/evidencia:** escritor delegado; estado, formularios, pruebas y explicación de usuario son cambios no triviales en más de un archivo. `interfaz.test.js` conserva sus aserciones y criterios previos: solo amplía la carga de los dos scripts nuevos y compone listeners múltiples en el mock DOM, que antes se sobrescribían; no modifica umbrales ni aserciones de producto.
- **Resultado:** selector convencional/acuático; cambio de medio conserva/restaura el borrador convencional y su modo sin autoejecución. Presets Río, Lago, Mar costero, Océano profundo y Estuario son sintéticos, editables y con procedencia visible, estado modificado y restablecimiento explícito. La configuración personalizada no se sobreescribe silenciosamente. El cambio de medio cancela barrido en curso e invalida resultados convencionales; P1 acústica no llama al motor I/Q ni presenta canal/BER. El selector óptico permanece no disponible (P4). Campos no calculados están identificados como configuración futura.
- **Prueba/aceptación:** RED observado antes de implementación: `node medio-acuatico.test.js` falló al no existir `./medio-acuatico`; `node interfaz-acuatica.test.js` falló en sus 4 tests por módulo ausente. GREEN: `medio-acuatico.test.js` 5/5, `interfaz-acuatica.test.js` 5/5, `motor.test.js` 7/7, `motor-numerico.test.js` 12/12, `interfaz.test.js` 14/14, `estilo.test.js` 4/4, `node --test` 47/47 (37 existentes + 10 nuevas). `node --check` para los tres JS cambiados y `git diff --check`/`git diff --cached --check` pasaron. La suite usa DOM simulado; navegador real/visual: N/A, no verificado.
- **Rollback:** revertir este commit de P1-02; retira selector y estado acústico/UI de configuración y tests nuevos, conservando los commits anteriores y los archivos personales sin seguimiento.
- **Forecast:** 250–400 líneas (estimado original; no es límite).
- **Evidencia/commit:** `8dae097f5be7353cb03c2fbcb361cf801b0012db` — `feat(acoustics): add medium configuration and presets`; 428 adiciones + 16 eliminaciones = 444 líneas de autoría, unidad coherente sin recorte de pruebas. Total de las dos unidades: 649 líneas. RDD pertenece al padre.

### P1-03 — Modelos puros de velocidad y absorción
- **Estado:** implementación inicial en `ce637a8` más corrección acotada implementada/verificada; pendiente commit de corrección antes de P1-04. Continuación P1 autorizada; P1-01/P1-02 no se atribuyen como revisadas/aprobadas.
- **Checklist:**
  - [x] Registrar ecuaciones, fuentes, unidades, dominios y criterios numéricos preregistrados antes de los tests en `docs/modelos-acusticos-p1.md`.
  - [x] Añadir tests puros/UI antes de implementar; observar RED por ausencia del módulo `fisica-acustica.js`.
  - [x] Implementar Coppens y Ainslie–McColm/αW dulce; calcular resultados solo al aplicar configuración válida.
  - [x] Ejecutar pruebas iniciales nuevas, regresiones individuales, suite, sintaxis y diffs; leer cambios y registrar límites/rollback.
  - [x] Rechazar antes de aplicar cuando la profundidad representativa Coppens derivada excede 4000 m; preservar aplicación previa y salidas visibles.
  - [x] Repetir matriz tras corrección: config6/6, UI acuática8/8, suite57/57; pendiente commit convencional de corrección y hash del padre.
- **Ruta/evidencia:** escritor delegado; fórmulas, límites, selección de modelos, tests y exposición UI requieren varios archivos y análisis numérico.
- **Resultado:** funciones puras para Coppens y Ainslie–McColm. Coppens usa T [°C], S [ppt], z [m], calcula la profundidad representativa acordada y documenta que no es H. Dominio documentado: 0–35 °C, 0–45 ppt, 0–4000 m; entradas fuera de dominio se rechazan/no calculan, sin extrapolación oculta. Absorción marina usa αB+αMg+αW en dB/km con frecuencias/unidades declaradas. Para S<5 ppt se selecciona explícitamente la aproximación viscosa de agua pura αW con advertencia; no se presenta como modelo completo de río. La transición se hace visible. Sin aplicar absorción acústica al medio óptico.
- **Prueba/aceptación preregistrada:** antes de escribir/ejecutar tests, registrar en `docs/modelos-acusticos-p1.md` Coppens `T=20 °C,z=5 m,S=0 ppt → 1482.43553 m/s` y `S=35 ppt → 1521.53368 m/s` con `±0.01 m/s`; Ainslie–McColm `T=20 °C,S=35 ppt,z=5 m,pH=8,f=20 kHz → α=2.45898 dB/km` y `αW=0.09342 dB/km` con `±0.001 dB/km`. Son tolerancias documentales para redondeo/regresión, no precisión física. RED: `node fisica-acustica.test.js` observó `MODULE_NOT_FOUND ./fisica-acustica`; `node interfaz-acuatica.test.js` falló sus 5 pruebas preexistentes y la nueva integración al faltar el script cargado. GREEN inicial: `fisica-acustica.test.js` 6/6; `interfaz-acuatica.test.js` 7/7; tras la corrección `interfaz-acuatica.test.js` 8/8 y `medio-acuatico.test.js` 6/6; regresiones `medio-acuatico.test.js` 6/6, `motor.test.js` 7/7, `motor-numerico.test.js` 12/12, `interfaz.test.js` 14/14, `estilo.test.js` 4/4; `node --test` 57/57 (47 previas + 10 pruebas P1-03/corrección). `node --check fisica-acustica.js`, `node --check interfaz-acuatica.js`, `node --check medio-acuatico.js` y `git diff --check` pasaron. Dominios, selección de rama y conversión kHz probados. El resultado no es validación física externa.
- **Rollback:** revertir el commit de corrección revierte únicamente la validación de `z_representativa` en `medio-acuatico.js` y sus tests de configuración/UI; el commit P1-03 `ce637a8` permanece intacto. Revertir P1-03 completo además retira `fisica-acustica.js`/tests, resultados/script en `index.html`, integración en `interfaz-acuatica.js`, contrato documental y evidencia; preservar P1-01/P1-02 y archivos personales.
- **Forecast/real:** estimación inicial 300–450; diff staged observado: 229 adiciones + 8 eliminaciones = 237 líneas de autoría. La unidad queda dentro del estimado de trabajo con tests/documentación juntos; sin rebanar ni reducir artificialmente.
- **Runtime harness:** pruebas en DOM simulado; navegador real/visual N/A, no verificado ni reemplazado por localhost/headless/CDP.
- **Hallazgo corregido:** el estado validaba H y profundidades TX/RX individualmente, pero no el promedio que consume Coppens; H=10000, zTX=5000, zRX=6000 dejaba pasar la configuración y la UI lanzaba `RangeError` después de asignar el estado aplicado. Se validó `z_representativa=(zTX+zRX)/2` contra el dominio Coppens 0–4000 m dentro de `MedioAcuatico.validarValores`, antes de actualizar `aplicada`. El borrador inválido se conserva y las salidas/cálculo previo no cambian. La regresión observó el throw antes de la corrección; GREEN confirma error de validación visible, sin excepción no capturada ni sobrescritura.
- **Límite de unidad:** el contrato `f_kHz` se conserva como unidad canónica del estado/UI; las fórmulas reciben kHz directamente, mientras z en m se convierte una vez a `D` en km dentro del límite del modelo. La αW de agua pura se selecciona solo si `S < 5 ppt`, no usa pH ni suma términos marinos, y se etiqueta como aproximación de agua pura, no como río validado. Profundidad Coppens `z=(zTX+zRX)/2`, nunca H.

### P1-04 — Geometría TX/RX accesible y sincronizada
- **Ruta/evidencia:** escritor delegado; interacción, CSS, modelo de estado y pruebas de accesibilidad/integración son archivos no triviales múltiples.
- **Resultado:** H, R, zTX y zRX editables; superficie z=0, z positivo hacia abajo y restricciones documentadas. Arrastre gráfico y control por teclado/foco visible mantienen sincronización bidireccional con entradas numéricas. Cambios incompatibles de H se rechazan o se explican; no se corrigen silenciosamente. La geometría SIMO puede incluir ubicación por RX cuando aplique al contrato de UI, sin implicar soporte de canal/diversidad.
- **Prueba/aceptación:** pruebas de límites, sincronización en ambas direcciones y configuración inválida; lectura estructural de etiquetas/estados accesibles. El entorno de navegador real se informa como no verificado si sigue no disponible; no reemplazarlo por un servidor/headless/CDP no autorizado.
- **Rollback:** geometría y controles añadidos, sin retirar formularios convencionales.
- **Forecast:** 300–450 líneas.

### P1-05 — Gráficas calculadas e integración documental
- **Ruta/evidencia:** escritor delegado; acoplar el estado con fórmulas, gráficas, pruebas y guía cruza varias capas.
- **Resultado:** gráfica calculada c(T), c(S), c(z) con eje seleccionado, variables restantes fijas y marcadores de configuración; gráfica de αB, αMg, αW y total frente a frecuencia, unidades y entorno/modelo claramente rotulados. La gráfica se deriva de cálculos reales; los trazados futuros (rutas, propagación, constelaciones acústicas) se identifican como no implementados. Guía de uso y limitaciones alineada con conducta observada.
- **Prueba/aceptación:** fixtures numéricos fijados antes de la ejecución según las ecuaciones; ejes, unidades y series correctas, invariantes de config, invalidación/recalculo y no regresión convencional. Informar el comando ejecutado y resultado exacto; contrastar solo lo que las pruebas sostienen.
- **Rollback:** integración y trazados P1, guía asociada; no revertir tareas previas no relacionadas.
- **Forecast:** 350–500 líneas. Si supera el presupuesto, solo dividir una vez en visualización física y cierre/integración si cada corte conserva una unidad coherente.

## Secuencia de work units candidata

1. P1-01 guía principal y matriz P1 (150–240 líneas estimadas).
2. P1-02 configuración, presets y tests (250–400).
3. P1-03 modelos puros y tests numéricos (300–450).
4. P1-04 geometría accesible y tests de sincronización (300–450).
5. P1-05 gráficas e integración/docs (350–500).

Cada unidad deberá cerrar con un commit convencional en esta rama con pruebas y documentación junto al comportamiento, una frontera rollback explícita, comandos/resultados realmente observados y evaluación RDD gestionada por el padre. Los cortes son candidatos de cadena, no PRs creadas ni permiso para operaciones remotas.

## Aceptación final P1

- [ ] P1-01..P1-05 completadas con evidencia observada y criterios bloqueantes informados; cada work unit tiene commit identificado y sus pruebas/documentación.
- [ ] Modo convencional, canales y modulaciones previos conservados; inicialización `file://` sin dependencias obligatorias.
- [ ] Presets y procedencia editables, geometría accesible y sincronizada, Coppens y absorción con límites/selección explícitos, gráficas derivadas de los cálculos reales.
- [ ] Ningún dato sintético se presenta como medición; no se reclama propagación acuática, BER, diversidad, validación experimental ni funcionamiento óptico.
- [ ] Se informan los checks fallidos, omitidos o no disponibles. La visualización en navegador real permanece sin afirmar si el entorno sigue bloqueado.
- [ ] Se detiene el alcance en P1. P2+ requieren autorización posterior.
- [ ] No se hizo push, PR o merge; la decisión de integración a `main` queda para el usuario al cierre.

## Evidencia y progreso

- Base inicial: `a898e56`.
- Estado inicial auditado previo: 37 pruebas individuales aprobadas según contexto suministrado; no repetidas al crear este documento.
- Estado actual: P1-01 y P1-02 completadas; P1-03 y corrección derivada implementadas/verificadas, pendiente commit de corrección y bookkeeping de hash; P1-04/P1-05 pendientes. La candidata previa a P1-03 no se representa como aprobada.
- Checks de P1-01: `git diff --check` — pasó; comparación estructural original/base → documento — pasó (146 líneas originales retenidas en orden, secciones 1–8 y criterios P01–P10 presentes).
- Mirrors Engram: el padre informa que el espejo `odd/aquatic-p1/tasks` fue escrito y leído; reconciliado con este archivo al iniciar P1-01. Sincronización de los cambios finales de esta ficha queda pendiente del padre.
- Evaluación nativa P1-01: `gentle-ai.review-assessment/v1`, riesgo medium, 205 líneas, `review_due=false`, `under_budget`. Base pendiente para la siguiente unidad: `a898e5691e09b83009397138228ce6d54b697610`; no hay aprobación nativa atribuida. Archivos personales no rastreados excluidos explícitamente con inventario comprobado.
- Histórico independiente: la entrega glass anterior quedó bajo presupuesto desde `644a0a5`; no se convierte aquí en revisión aprobada.
- Continuación autorizada por el usuario: P1-03 sigue sobre la rama local; la candidata documental P1-01/P1-02 quedó en `f9ae329` sin revisión/aprobación nativa y el padre confirmó que no debe repetirse ahora su preflight ni inventarse una continuación. Esta autorización de alcance no es recibo RDD. El padre evaluará work units futuras según su procedimiento.
- Próximo paso: commit local de corrección de validación derivada P1-03; después P1-04 únicamente. No iniciar canal, diversidad, óptica ni gráficas P1-05 en esta unidad.
