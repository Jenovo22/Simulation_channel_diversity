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
  - [x] Registrar los checks documentales observados y el hash de commit confirmado.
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
- **Prueba/aceptación:** RED observado antes de implementación: `node medio-acuatico.test.js` falló al no existir `./medio-acuatico`; `node interfaz-acuatica.test.js` falló en sus 4 tests por módulo ausente. GREEN: `medio-acuatico.test.js` 5/5, `interfaz-acuatica.test.js` 5/5, `motor.test.js` 7/7, `motor-numerico.test.js` 12/12, `interfaz.test.js` 14/14, `estilo.test.js` 4/4, 47/47 casos individuales (37 existentes + 10 nuevas); `node --test` pasó sus archivos agregados, no contabiliza esos casos individuales. `node --check` para los tres JS cambiados y `git diff --check`/`git diff --cached --check` pasaron. La suite usa DOM simulado; navegador real/visual: N/A, no verificado.
- **Rollback:** revertir este commit de P1-02; retira selector y estado acústico/UI de configuración y tests nuevos, conservando los commits anteriores y los archivos personales sin seguimiento.
- **Forecast:** 250–400 líneas (estimado original; no es límite).
- **Evidencia/commit:** `8dae097f5be7353cb03c2fbcb361cf801b0012db` — `feat(acoustics): add medium configuration and presets`; 428 adiciones + 16 eliminaciones = 444 líneas de autoría, unidad coherente sin recorte de pruebas. Total de las dos unidades: 649 líneas. RDD pertenece al padre.

### P1-03 — Modelos puros de velocidad y absorción
- **Estado:** completado en `ce637a859865429612dcd1bac471956a86220efb` y corrección `a1cfc33b460a76966b088e88771dc0ad4017736d`; verificación funcional independiente completada. P1-01/P1-02 permanecen sin revisión nativa por autorización explícita del usuario.
- **Checklist:**
  - [x] Registrar ecuaciones, fuentes, unidades, dominios y criterios numéricos preregistrados antes de los tests en `docs/modelos-acusticos-p1.md`.
  - [x] Añadir tests puros/UI antes de implementar; observar RED por ausencia del módulo `fisica-acustica.js`.
  - [x] Implementar Coppens y Ainslie–McColm/αW dulce; calcular resultados solo al aplicar configuración válida.
  - [x] Ejecutar pruebas iniciales nuevas, regresiones individuales, suite, sintaxis y diffs; leer cambios y registrar límites/rollback.
  - [x] Rechazar antes de aplicar cuando la profundidad representativa Coppens derivada excede 4000 m; preservar aplicación previa y salidas visibles.
  - [x] Repetir matriz tras corrección: config6/6, UI acuática8/8, 57 casos individuales; commits e identidades confirmados por el padre.
- **Ruta/evidencia:** escritor delegado; fórmulas, límites, selección de modelos, tests y exposición UI requieren varios archivos y análisis numérico.
- **Resultado:** funciones puras para Coppens y Ainslie–McColm. Coppens usa T [°C], S [ppt], z [m], calcula la profundidad representativa acordada y documenta que no es H. Dominio documentado: 0–35 °C, 0–45 ppt, 0–4000 m; entradas fuera de dominio se rechazan/no calculan, sin extrapolación oculta. Absorción marina usa αB+αMg+αW en dB/km con frecuencias/unidades declaradas. Para S<5 ppt se selecciona explícitamente la aproximación viscosa de agua pura αW con advertencia; no se presenta como modelo completo de río. La transición se hace visible. Sin aplicar absorción acústica al medio óptico.
- **Prueba/aceptación preregistrada:** antes de escribir/ejecutar tests, registrar en `docs/modelos-acusticos-p1.md` Coppens `T=20 °C,z=5 m,S=0 ppt → 1482.43553 m/s` y `S=35 ppt → 1521.53368 m/s` con `±0.01 m/s`; Ainslie–McColm `T=20 °C,S=35 ppt,z=5 m,pH=8,f=20 kHz → α=2.45898 dB/km` y `αW=0.09342 dB/km` con `±0.001 dB/km`. Son tolerancias documentales para redondeo/regresión, no precisión física. RED: `node fisica-acustica.test.js` observó `MODULE_NOT_FOUND ./fisica-acustica`; `node interfaz-acuatica.test.js` falló sus 5 pruebas preexistentes y la nueva integración al faltar el script cargado. GREEN inicial: `fisica-acustica.test.js` 6/6; `interfaz-acuatica.test.js` 7/7; tras la corrección `interfaz-acuatica.test.js` 8/8 y `medio-acuatico.test.js` 6/6; regresiones `medio-acuatico.test.js` 6/6, `motor.test.js` 7/7, `motor-numerico.test.js` 12/12, `interfaz.test.js` 14/14, `estilo.test.js` 4/4; 57/57 casos individuales (47 previas + 10 pruebas P1-03/corrección); `node --test` pasó 7 archivos agregados. `node --check fisica-acustica.js`, `node --check interfaz-acuatica.js`, `node --check medio-acuatico.js` y `git diff --check` pasaron. Dominios, selección de rama y conversión kHz probados. El resultado no es validación física externa.
- **Rollback:** revertir el commit de corrección revierte únicamente la validación de `z_representativa` en `medio-acuatico.js` y sus tests de configuración/UI; el commit P1-03 `ce637a8` permanece intacto. Revertir P1-03 completo además retira `fisica-acustica.js`/tests, resultados/script en `index.html`, integración en `interfaz-acuatica.js`, contrato documental y evidencia; preservar P1-01/P1-02 y archivos personales.
- **Forecast/real:** estimación inicial 300–450; diff staged observado: 229 adiciones + 8 eliminaciones = 237 líneas de autoría. La unidad queda por debajo del estimado de trabajo, con tests/documentación juntos; sin rebanar ni reducir artificialmente.
- **Runtime harness:** pruebas en DOM simulado; navegador real/visual N/A, no verificado ni reemplazado por localhost/headless/CDP.
- **Hallazgo corregido:** el estado validaba H y profundidades TX/RX individualmente, pero no el promedio que consume Coppens; H=10000, zTX=5000, zRX=6000 dejaba pasar la configuración y la UI lanzaba `RangeError` después de asignar el estado aplicado. Se validó `z_representativa=(zTX+zRX)/2` contra el dominio Coppens 0–4000 m dentro de `MedioAcuatico.validarValores`, antes de actualizar `aplicada`. El borrador inválido se conserva y las salidas/cálculo previo no cambian. La regresión observó el throw antes de la corrección; GREEN confirma error de validación visible, sin excepción no capturada ni sobrescritura.
- **Límite de unidad:** el contrato `f_kHz` se conserva como unidad canónica del estado/UI; las fórmulas reciben kHz directamente, mientras z en m se convierte una vez a `D` en km dentro del límite del modelo. La αW de agua pura se selecciona solo si `S < 5 ppt`, no usa pH ni suma términos marinos, y se etiqueta como aproximación de agua pura, no como río validado. Profundidad Coppens `z=(zTX+zRX)/2`, nunca H.

### P1-04 — Geometría TX/RX accesible y sincronizada
- **Estado:** completado funcionalmente con correcciones confirmadas hasta `c7d9b63`; revisión automática pendiente/no disponible, sin aprobación nativa atribuida.
- **Checklist:**
  - [x] Preregistrar dominio geométrico, vista SVG, transformaciones, pasos de teclado y límite de representación numérica antes de ejecutar pruebas.
  - [x] Añadir primero pruebas puras y de integración; observar RED por módulo geométrico ausente y helper omitido del harness.
  - [x] Implementar proyección y edición SVG bidireccional con la configuración existente, arrastre, teclado, rechazo visible y estado aplicado/borrador honesto.
  - [x] Hacer editable `fondo` como cadena de preset, manteniéndolo reservado/no influyente en los cálculos físicos P1.
  - [x] Corregir y verificar viewport horizontal estable durante arrastre con RED/GREEN; comprobar marcador tras dos movimientos y limpieza tras pointerup/cancel.
  - [x] Evitar desbordamiento visual al editar/aplicar R finito extremo y separar validación geométrica de errores de otros campos.
  - [x] Repetir matriz completa, sintaxis y diff; conservar resultados, límites del runtime y frontera de rollback.
- **Ruta/evidencia:** escritor delegado; el editor abarca estado compartido, helper puro, UI, estilos, integración y pruebas. `interfaz.test.js` solo amplía carga del nuevo script/helper y parsing de SVG; conserva las 14 aserciones y criterios anteriores. `interfaz-acuatica.test.js` agrega eventos/atributos SVG al DOM simulado y cuatro escenarios sin reemplazar sus ocho casos anteriores.
- **Contrato preregistrado:** dominio `H>0`, `R>0`, `0<zTX,zRX<H`; SVG `viewBox="0 0 640 360"`, área x=70..610, y=56..304. `xTX=70`, `xRX=70+(R/max(1,1.25R))*540`, `yTX=56+(zTX/H)*248`, `yRX=56+(zRX/H)*248`; fixture H=20,R=40,zTX=4,zRX=8 => TX(70,105.6), RX(502,155.2). Conversión cliente `(170,110)` con rectángulo left10/top20/320×180 => viewBox `(320,180)`. Teclas: ↑ resta 1 m a z, ↓ suma 1 m; en RX ←/→ resta/suma 1 m a R; TX no se desplaza horizontalmente. En arrastre se congela al inicio H y `xMax=max(1,1.25R)`: `Δz=Δy*H/248`, `ΔR=Δx*xMax/540`, y el mismo `xMax` congelado se usa también en la proyección hacia pantalla de cada actualización; no se recentra al cambiar R ni al soltar/cancelar el pointer. La vista horizontal es estado de presentación, no una segunda configuración física. Una edición numérica directa, un cambio de teclado, selección o restablecimiento de preset pueden ajustar la escala al `max(1,1.25R)` vigente antes de la acción. La vista es representable solo si `max(1,1.25R)`, coordenadas proyectadas y razón de escalas son finitas; ese chequeo es un requisito numérico de representación SVG, no un límite físico ni una distancia de propagación inventada. Un borrador que no pueda representarse se conserva pero no se aplica ni se usa para transformar; se informa y conserva la última aplicación. Los controles geométricos validan solo H,R,zTX,zRX, la profundidad representativa Coppens y representabilidad; T,S,pH,f_kHz/fondo se validan en la aplicación del formulario completo, no bloquean una edición geométrica válida. Candidatos geométricos inválidos no se limitan, sino que se rechazan con estado accesible. La relación de exageración se deriva de escalas SVG por metro. La conversión cliente↔viewBox/representación decimal admite a lo sumo `16·Number.EPSILON·max(1,|x|)` por redondeo binario IEEE-754; no es tolerancia física ni redondea la configuración.
- **Resultado:** `geometria-acuatica.js` expone proyecciones y deltas puros; la UI usa un solo `MedioAcuatico.acustico.borrador`. TX está anclado en x=0 y solo se mueve verticalmente; RX edita separación y profundidad. Los sensores son enfocables y anuncian instrucciones, el arrastre usa rectángulo renderizado y captura de puntero, y los campos numéricos siguen siendo una alternativa bidireccional. En edición inválida se conserva el valor numérico inválido y la última geometría aplicada se muestra explícitamente obsoleta/no calculable; los cálculos aplicados no se sobrescriben. No se representa propagación ni trayecto. `fondo` conserva tipo string, procedencia/reset y no se usa en c/α ni en reflexión.
- **RED/GREEN:** RED inicial: `node geometria-acuatica.test.js` observó `MODULE_NOT_FOUND ./geometria-acuatica`; `node interfaz-acuatica.test.js` observó 12 fallos de inicialización porque el helper aún no existía. Corrección 1 RED: con `R=41.25` el estado cambiaba, pero el `transform` permanecía en x=502 en vez de x=515.5; se corrigió en `5d926f2`. Corrección 2 RED: `R=1.6e308` disparó `RangeError` durante `input`, y una `T=36` impedía un ArrowRight geométricamente válido. GREEN: `esRepresentable` valida finitud de escala/coordenadas/razón sin inventar distancia física; UI conserva el borrador y rechaza Apply antes de asignar estado. `MedioAcuatico.validarGeometria` separa H/R/z/z representativa de otros campos. Un T inválido ya no bloquea editar R; Apply completo sigue rechazando T y conserva resultados hasta corregirla. La proyección estable sigue probando x=515.5 y x=529, y pointerup/cancel no produce salto ni gesto persistente. Durante GREEN se detectó y corrigió que los mocks no parseaban líneas/SVG y que la carga de scripts en `interfaz.test.js` no incluía el helper; no se eliminaron ni alteraron criterios previos. El primer caso final también detectó una desviación decimal de drag dentro de IEEE-754; la inspección posterior del padre encontró que el helper congelaba la escala solo en la conversión de arrastre, no en el render; se registró antes de repetirlo el límite ULP arriba y la aserción compara valor numérico, no formato visual.
- **Prueba/aceptación GREEN:** `geometria-acuatica.test.js` 7/7; `fisica-acustica.test.js` 6/6; `medio-acuatico.test.js` 7/7; `interfaz-acuatica.test.js` 14/14; `motor.test.js` 7/7; `motor-numerico.test.js` 12/12; `interfaz.test.js` 14/14; `estilo.test.js` 4/4. Total individual: 71/71 (57 previas preservadas + 14 P1-04 nuevas). `node --test` pasó 8 archivos agregados (los 71 casos se contabilizaron ejecutando los archivos individualmente); `node --check` para `geometria-acuatica.js`, `interfaz-acuatica.js`, `medio-acuatico.js`, `fisica-acustica.js` pasó; `git diff --check` pasó. También se probaron posición/teclado/arrastre, escala y rechazo, fondo string/reset y protección de config aplicada.
- **Runtime harness:** DOM simulado con eventos pointer/keyboard; no certifica navegador real, layout responsive real ni accesibilidad manual. Navegador real/visual: N/A; no se intentó localhost, headless ni CDP.
- **Rollback exacto:** revertir solo cambios P1-04 en `geometria-acuatica.js`, `geometria-acuatica.test.js`, `interfaz-acuatica.js`, `interfaz-acuatica.test.js`, `index.html`, `estilo.css`, `interfaz.test.js` y esta sección de la ficha; conservar los commits P1-01..03, APIs convencionales y archivos del usuario sin seguimiento.
- **Forecast/real:** estimación original 300–450 líneas; corrección 2: diff observado de 127 adiciones + 27 eliminaciones = 154 líneas de autoría, incluyendo pruebas y ficha. No se recortan pruebas ni contenido para ajustarse al presupuesto.
- **Commit identity:** implementación inicial `aa834ac6060713ca21f4c8ac65582dc78435c299`; primer commit correctivo `5d926f20f8d9104efbf7cb66ffa14de262a4a693`; segundo commit correctivo `c7d9b63e1f0f752a84865ec137e03e1d870415d4`. Relectura del padre y repetición de `node geometria-acuatica.test.js`: 7/7. Verificación independiente focalizada: geometría 7/7, medio 7/7, UI acuática 14/14; ambos hallazgos previos corregidos en los escenarios reproducidos, sin cambios a archivos.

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
- Estado actual: P1-01..P1-04 completadas funcionalmente; P1-05 pendiente. P1-04 incluye `aa834ac`, `5d926f2` y `c7d9b63`; matriz del escritor: 71/71 casos individuales, 8 archivos agregados, sintaxis/diffs correctos. La revisión automática sigue sin completarse; esto no es aprobación nativa.  P1-03: `ce637a8`, corrección derivada `a1cfc33`. Verificador funcional independiente confirmó 57 casos individuales y 7 archivos agregados en `node --test`, sin fallos, tres checks de sintaxis y diff correctos. Sin nuevo defecto reproducible dentro del alcance comprobado; no es contraste físico externo ni prueba de navegador real.
- Checks de P1-01: `git diff --check` — pasó; comparación estructural original/base → documento — pasó (146 líneas originales retenidas en orden, secciones 1–8 y criterios P01–P10 presentes).
- Mirrors Engram: el padre informa que el espejo `odd/aquatic-p1/tasks` fue escrito y leído; reconciliado con este archivo al iniciar P1-01. Sincronización de los cambios finales de esta ficha queda pendiente del padre.
- Evaluación nativa P1-01: `gentle-ai.review-assessment/v1`, riesgo medium, 205 líneas, `review_due=false`, `under_budget`. Base pendiente para la siguiente unidad: `a898e5691e09b83009397138228ce6d54b697610`; no hay aprobación nativa atribuida. Archivos personales no rastreados excluidos explícitamente con inventario comprobado.
- Histórico independiente: la entrega glass anterior quedó bajo presupuesto desde `644a0a5`; no se convierte aquí en revisión aprobada.
- Continuación autorizada por el usuario: P1-03 sigue sobre la rama local; la candidata documental P1-01/P1-02 quedó en `f9ae329` sin revisión/aprobación nativa y el padre confirmó que no debe repetirse ahora su preflight ni inventarse una continuación. Esta autorización de alcance no es recibo RDD. El padre evaluará work units futuras según su procedimiento.
- Evaluación de la nueva slice posterior al bloque explícitamente omitido: desde `f9ae329`, riesgo medium, 267 líneas, `review_due=false`, `under_budget`; base pendiente `f9ae329`, que NO es una aprobación ni límite revisado. P1-01/P1-02 no se reabren como candidatas revisadas.
- Próximo paso: resolver el check automático no disponible para la nueva slice antes de continuar P1-05 (gráficas calculadas). No iniciar P2, canal, diversidad ni óptica. La autorización para omitir revisión de `f9ae329` no se extiende a esta nueva candidata.

- Comprobación nativa posterior a geometría: en `5d926f2`, desde `f9ae329`, riesgo medium, 640 líneas, `review_due=true` por `slice_budget_reached`; el STATUS exacto pidió `intended_untracked_selection` mediante `external.select_intended_untracked`, operación no disponible. No hubo START, lineage ni consentimiento v3; no se inventó JSON ni se alteró el modo. El target cambiará tras la corrección `c7d9b63` y esta actualización documental; se registra solo como evidencia histórica.
