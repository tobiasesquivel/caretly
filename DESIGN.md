# Sistema de diseño

Cómo se ve, se mueve y se comporta la interfaz. Los valores viven en `frontend/src/styles.css` (tokens de Tailwind v4); este archivo explica el porqué y las reglas. Si un valor cambia, cambia en los dos.

## Principios

1. **Blanco primero, azul clínico.** La app se siente como una clínica limpia: fondo casi blanco, tarjetas blancas, un solo azul de marca y celeste como acento. El color se usa para significar (estado, acción principal), no para decorar.
2. **Respuesta inmediata.** Todo control reacciona al apretar (`pointerdown`), no al soltar. Toda acción se ve hecha al instante (UI optimista) y se revierte si el servidor dice que no.
3. **Movimiento con física.** Las transiciones usan resortes (curvas `linear()` generadas por `tools/springs.mjs`) que arrancan desde donde está el elemento. Nada rebota sin motivo: el resorte por defecto es críticamente amortiguado.
4. **Nada salta.** Las cargas reservan el espacio final con skeletons; los números usan cifras tabulares; las imágenes tienen tamaño fijo. Cero layout shift.
5. **Configurable sin romperse.** El color de marca lo elige la clínica; todos los tonos derivados salen de él con `color-mix`, así cualquier azul, verde o violeta se ve bien en claro y en oscuro.

## Marca

- **Logo de Caretly:** una C gruesa sobre un cuadrado de esquinas redondeadas color `ink`, con un punto `brand` que cierra el círculo (el turno que se completa). Salió del prototipo de cinco variantes (rama `prototipo/logo-caretly`); Tobi eligió esta.
- **Tema:** el cuadrado es `ink` y la C es `canvas`, así que en oscuro se invierte sola (cuadrado claro, C oscura). El punto siempre es `brand`.
- **Color de la clínica:** dentro de la app el punto usa `--brand`, entonces sigue el color que elige la clínica. Los archivos estáticos (favicon, ícono de Apple) usan el azul por defecto `#0A6CF1`, porque se cargan antes que la configuración de la clínica.
- **Logo propio:** si la clínica sube un logo, se muestra ese en lugar de la marca, en la app y en el PDF.
- **Dónde vive:** `ui/brand-mark` (componente y forma). La usan `app-clinic-mark` (landing, barra lateral, barra de celular, ingreso y registro), la vista previa de Configuración y el PDF de la historia clínica. Los correos no llevan logo: solo el nombre de la clínica.
- **Favicon:** `favicon.svg` trae un `@media (prefers-color-scheme: dark)` adentro que invierte los colores, así se ve en pestañas claras y oscuras. `favicon.ico` (32 px) y `apple-touch-icon.png` (180 px, fondo `ink` y 20 px de margen) son el respaldo y se regeneran con `node frontend/scripts/icons.mjs`.

## Color

Los nombres son semánticos: un componente nunca usa un color crudo.

| Token (clase Tailwind) | Claro | Oscuro | Uso |
|---|---|---|---|
| `canvas` | `#F5F7FA` | `#0A0D14` | Fondo de la app |
| `surface` | `#FFFFFF` | `#121722` | Tarjetas, hojas, menús |
| `sunken` | `#EEF2F7` | `#1A2030` | Campos, pistas de segmented control, skeleton |
| `line` | `rgb(15 23 42 / 0.08)` | `rgb(255 255 255 / 0.08)` | Bordes y separadores |
| `ink` | `#0B1220` | `#F2F5FA` | Texto principal |
| `ink-2` | `#566074` | `#A2ACBE` | Texto secundario |
| `ink-3` | `#8A94A6` | `#6E7890` | Texto terciario, placeholders |
| `brand` | `var(--brand)`, por defecto `#0A6CF1` | el mismo, aclarado 15% | Acción principal, foco, selección |
| `brand-soft` | brand al 10% sobre blanco | brand al 18% sobre negro | Fondos de selección |
| `sky` | `#0EA5E9` | `#38BDF8` | Acento: gráficos secundarios, ilustraciones |
| `success` / `success-soft` | `#12A150` | `#34D399` | Realizado, aceptado, guardado |
| `warning` / `warning-soft` | `#D97706` | `#FBBF24` | Pendiente, por vencer |
| `danger` / `danger-soft` | `#DC2626` | `#F87171` | Cancelar, rechazar, errores |

- **Estados de turno:** `pending` = warning, `accepted` = brand, `completed` = success, `cancelled` = ink-3 (gris), `rejected` = danger. Siempre con texto, nunca solo color.
- **Contraste:** texto sobre `surface` cumple WCAG AA (4.5:1). `ink-3` solo para texto no esencial.
- **Tema:** claro en la primera visita, incluso si el dispositivo está en oscuro. La persona puede elegir claro, oscuro o sistema. La elección se guarda en el navegador y se aplica antes del primer pintado (script inline en `index.html`), así no hay destello.
- **Color de marca de la clínica:** `--brand` se reemplaza en `:root` al cargar `GET /clinic`. El texto sobre brand es blanco; si la clínica elige un color muy claro, el frontend calcula el contraste y usa `ink`.

## Tipografía

- **Fuente:** Inter variable, servida desde la app (sin CDN). Respaldo: `-apple-system, "SF Pro Text", "Segoe UI", system-ui`.
- **Escala:** 12 (pie), 13 (secundario), 15 (cuerpo), 17 (destacado), 20 (título de tarjeta), 28 (título de página), 34 (título grande de pantalla).
- **Tracking:** negativo en tamaños grandes (`-0.022em` en 28 y 34, `-0.011em` en 20), cero en cuerpo.
- **Peso:** 400 cuerpo, 500 etiquetas, 600 títulos. Nunca 800 o 900.
- **Números:** `tabular-nums` en horas, fechas, contadores y tablas.

## Forma y profundidad

- **Radios:** 20 px tarjetas y hojas, 14 px controles grandes, 12 px campos y botones, 999 px pills y avatares.
- **Sombras:** suaves y en capas. `shadow-card` (reposo), `shadow-raised` (menús, popovers), `shadow-overlay` (diálogos). En oscuro, la profundidad sale del tono de la superficie, no de la sombra.
- **Material:** la barra lateral, la barra inferior móvil y el encabezado fijo usan blanco translúcido con `backdrop-filter: blur(20px) saturate(180%)`. Nunca dos capas translúcidas apiladas. Con `prefers-reduced-transparency` pasan a sólido.
- **Espaciado:** múltiplos de 4. Contenido con márgenes de 16 px en móvil, 24 px en tablet, 32 px en escritorio. Ancho máximo de lectura 1120 px.

## Movimiento

Los resortes se generan con `node tools/springs.mjs` y se pegan en `styles.css`.

| Token | Resorte | Duración | Uso |
|---|---|---|---|
| `--ease-spring-snappy` | respuesta 0.30 s, amortiguación 1 | 405 ms | Controles: pill de segmented, switch, check, presión |
| `--ease-spring-smooth` | respuesta 0.42 s, amortiguación 1 | 570 ms | Paneles, hojas, acordeones, cambio de ruta |
| `--ease-spring-bouncy` | respuesta 0.40 s, amortiguación 0.78 | 505 ms | Solo celebraciones: turno reservado, código verificado |
| `--ease-spring-gentle` | respuesta 0.55 s, amortiguación 0.9 | 510 ms | Entradas de contenido (blur-in, listas escalonadas) |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | 150 a 250 ms | Opacidad y color |

Reglas:

- **Qué se anima:** `transform`, `opacity` y `filter`. Nunca `width`, `height`, `top` ni `left` (salvo `height: auto` con `interpolate-size`, en acordeones).
- **Presión:** botones, tarjetas clicables y filas hacen `scale(0.97)` en `:active` con `snappy`. Sin retardo.
- **Origen:** un menú o popover crece desde su disparador (`transform-origin` en el borde del botón). Una hoja móvil sube desde abajo.
- **Todo lo que entra, sale.** Nada que aparece con animación se va de golpe. La salida es más corta y más simple que la entrada, como en iOS: menos desplazamiento, sin blur y con la curva más rápida (`snappy` o `--ease-out` de 150 a 200 ms). El fondo oscurecido sale junto con el contenido, y el contenido se queda montado hasta que termina la salida.
  - **Hoja (`sheet`):** en móvil baja con `snappy`; en escritorio se funde con `scale(0.98)` en 150 ms. Escape, el toque en el fondo, la X y el arrastre usan la misma salida. Donde el navegador anima `overlay` (Chromium) se cierra al instante y la transición CSS hace la salida, así la página responde enseguida y se puede reabrir a mitad del cierre; donde no (Safari, Firefox) se marca `data-closing`, se espera la animación y recién ahí se llama a `close()`, para que el fondo no desaparezca antes. El foco vuelve al botón que la abrió.
  - **Popover:** fundido con `scale(0.98)` en 150 ms hacia su disparador. Escape, clic afuera y el botón animan igual.
  - **Avisos, barra de guardar, filas que se borran:** `animate.leave` de Angular con `toast-leave` o `item-leave`.
  - **Mensajes dentro del flujo** (error de un formulario, una fila de campos que depende de una opción): `banner-leave` cierra el alto con `interpolate-size` en 200 ms, así lo de abajo sube sin salto. El error de un campo se funde en su lugar (`fade-leave`), porque su alto ya está reservado.
  - **No tienen salida a propósito:** skeletons (el contenido entra con fundido sobre su lugar; dos capas a la vez correrían el diseño), tooltips de gráficos (se mueven con el puntero) y el paso que se va en una secuencia (el nuevo entra con desplazamiento).
- **Entradas:** `@starting-style` para aparecer (opacidad 0, `translateY(8px)`, `blur(6px)`). Las listas entran escalonadas 30 ms por ítem, máximo 8 ítems escalonados, solo con opacidad y desplazamiento: el blur queda para elementos sueltos (la página, un aviso), porque varias tarjetas con blur a la vez obligan a la GPU a redibujarlas en cada frame.
- **Fondo de hojas:** la hoja oscurece el fondo sin blur, como las hojas de iOS. El blur de pantalla completa era lo único caro medido al abrirla.
- **Cambio de ruta:** View Transitions de Angular (`withViewTransitions`). El contenido sale con fade corto (120 ms) y entra con desplazamiento de 12 px y blur, con `smooth`. La barra lateral queda quieta (`view-transition-name` propio).
- **De la fila al encabezado:** al tocar un paciente en Pacientes, su avatar y su nombre viajan hasta el encabezado de la Historia clínica, y al volver (flecha "Pacientes" o botón atrás del navegador) hacen el camino inverso. Es la misma view transition del cambio de ruta: la directiva `appShared` marca el avatar y el nombre con la URL de la historia, y `SharedElements` les pone `view-transition-name` (`shared-avatar`, `shared-name`) solo al elemento tocado, y se los saca cuando termina el viaje. El viaje dura `snappy` (405 ms), sin blur, porque el especialista lo ve muchas veces por día. El texto que viaja mide lo que mide su texto (`w-fit`), así la imagen no se estira. Si del otro lado no hay pareja (la lista todavía no cargó, o se navegó a otra sección), el avatar y el nombre salen o entran con el mismo fundido de la página. La lista recuerda la última página y la búsqueda de la cuenta actual: la historia toma de ahí el nombre y el avatar mientras el resto carga con skeleton, y al volver la fila ya está en pantalla. Si otro cambio de ruta corta el viaje, el nuevo arranca desde la posición que se veía en ese momento, no desde el final. Con movimiento reducido el cambio de ruta es instantáneo, como el resto.
- **Vibración:** solo en momentos de resultado y en el mismo momento que la animación: un toque corto (14 ms) cuando el turno queda reservado, un doble toque (12-70-12 ms) cuando el código de verificación es correcto y tres pulsos (40-50-40-50-40 ms) junto con la sacudida cuando es incorrecto. Usa `navigator.vibrate` donde existe y la pantalla es táctil (Android; Safari no la tiene). No vibra con movimiento reducido ni si la persona la apagó en Preferencias ("Vibración", guardado en el navegador como el tema). No se suma vibración a toques comunes: si vibra todo, nadie la nota.
- **Cambio de tema:** el tema nuevo se expande en círculo desde la opción tocada (Claro, Oscuro o Sistema) hasta cubrir la pantalla, con `smooth`. Es una view transition: `clip-path: circle()` sobre la imagen nueva de la página y de cada popover u hoja abierta, así el menú queda visible y se pinta con el mismo círculo. Si el tema cambia sin botón (lo cambió el sistema), fundido de 240 ms.
- **Layout:** cuando una fila se mueve de grupo (turno pasa de "Pendientes" a "Aceptados"), la directiva `flip` anima su posición con WAAPI desde donde estaba.
- **Fila recién cambiada:** cuando una acción cambia el estado de un turno (aceptar, rechazar, cancelar, finalizar, ausente), su fila se pinta `brand-soft` y se apaga en 1,2 s (240 ms quieta y después `--ease-out`), con la directiva `appMarkChanged` y `ChangeMark` (`core/motion`). La marca espera a que la hoja del turno se cierre, porque detrás de la hoja no se ve. Si el servidor rechaza el cambio, la hoja emite `reverted` y la marca se corta en el acto: nunca queda pintada una fila que volvió atrás. Es solo color, así que se mantiene igual con movimiento reducido.
- **Resumen que se completa:** en Pedir turno, al tocar una hora el resumen de arriba de la grilla pasa de "Martes, 14 de mayo" a "Martes, 14 de mayo · 10:30". La fecha no se mueve: la hora ya ocupa su lugar invisible desde el principio (sin layout shift) y entra con opacidad y `scale(0.9)` a 1 desde la izquierda, con `snappy`. El paso de confirmar llega 320 ms después, el tiempo de leer la hora. El tamaño de letra nunca se anima. Movimiento reducido: solo fundido de 150 ms.
- **Borde de scroll:** un contenedor con scroll muestra arriba una línea `line-strong` con una sombra corta cuando hay contenido escondido por encima, y abajo lo mismo cuando queda contenido por debajo. Aparecen y se apagan siguiendo el scroll (`animation-timeline: scroll()`, rango de 24 px), sin JS: clase `scroll-edge` (la usa el cuerpo de `sheet`; `--scroll-edge-inset` estira la línea sobre el padding). Una fila horizontal con scroll (los días de Pedir turno) usa `scroll-fade-x`: los bordes del contenido se desvanecen con una máscara. Sin soporte de animaciones guiadas por scroll no aparece nada, como antes. No es movimiento propio (sigue al dedo), así que no cambia con movimiento reducido.
- **Indicadores deslizantes:** el pill de segmented controls, tabs y selector de días se mueve con `snappy`, nunca salta.
- **Números:** contadores y totales cambian con rueda de dígitos (`number-roll`), cada dígito con `snappy`.
- **Interrupción:** toda animación se puede interrumpir. Las transiciones CSS lo hacen solas; las de WAAPI leen la posición actual antes de arrancar la nueva.
- **Medición:** `node frontend/scripts/motion.mjs [--mobile]` mide frames y layout shift de cada interacción clave con la GPU real, en primera visita y en caliente; `node frontend/scripts/tour.mjs` recorre cada pantalla por rol, tema y tamaño y reporta CLS, desbordes horizontales y errores de consola. `node frontend/scripts/close.mjs [--no-overlay]` cierra cada hoja y popover de todas las formas (Escape, clic afuera, X, arrastre, reabrir a mitad, durante el círculo del tema), con capturas a mitad del cierre, frames y foco; `--no-overlay` simula Safari y Firefox. `node frontend/scripts/theme-switch.mjs` prueba el cambio de tema en escritorio, móvil, movimiento reducido y sin View Transitions, con capturas a mitad del círculo y frames medidos. `node frontend/scripts/shared-trip.mjs` prueba el viaje de la fila al encabezado (ida, atrás del navegador, flecha, interrupción, historia lenta, tema y movimiento reducido) en escritorio y celular, claro y oscuro, con capturas a mitad del viaje y frames; `node frontend/scripts/haptics.mjs` prueba la vibración con un `navigator.vibrate` falso que anota cada llamada (también lee `MAILPIT_URL`). Todos leen `BASE_URL`.
- **Movimiento reducido:** con `prefers-reduced-motion` todo pasa a fundido de 150 ms sin desplazamientos, sin blur y sin rueda de dígitos; las salidas también son fundidos cortos y los mensajes del flujo se van sin animación; el cambio de tema es instantáneo.

## Componentes (`frontend/src/app/ui/`)

| Componente | Qué es |
|---|---|
| `button` | Botón con variantes `primary` (brand), `secondary` (sunken), `ghost`, `danger`; tamaños `sm`, `md`, `lg`; estado `pending` que conserva el ancho. |
| `field`, `text-input`, `textarea` | Etiqueta arriba, ayuda o error abajo con altura reservada. El error aparece al salir del campo, no mientras escribís. |
| `segmented` | Control de opciones excluyentes con pill deslizante. Reemplaza selects de 2 a 5 opciones. |
| `section-nav` | Navegación entre las secciones de una pantalla, cada una con su ruta. Pestañas con subrayado deslizante arriba del contenido; con `vertical`, en escritorio pasa a una columna a la izquierda con grupos y un fondo que se desliza. En móvil siempre es una fila con scroll horizontal. |
| `chip-group` | Selector de chips (días, especialidades, filtros) con selección deslizante. |
| `switch`, `checkbox`, `slider`, `stars` | Controles con animación de estado. |
| `otp-input` | Seis casillas para el código de verificación, con pegado, rueda de dígitos y reenvío con cuenta regresiva. |
| `avatar` | Imagen redonda con iniciales de respaldo y tamaño fijo. |
| `status-pill`, `status-glyph` | Estado de un turno o una cuenta: glifo de 14 px con forma propia por estado (círculo punteado = espera, anillo con centro = confirmado, círculo lleno con check = hecho, anillo tachado = cancelado, círculo lleno con cruz = rechazado) y texto `ink-2`. Sin fondo ni forma de pastilla. |
| `card`, `section` | Contenedores con radio 20 y título. |
| `skeleton` | Bloque con brillo que ocupa el tamaño final del contenido. |
| `sheet` | Diálogo nativo (`<dialog>`) que en móvil es hoja inferior y en escritorio es diálogo centrado. |
| `menu` | Popover nativo (`popover`) anclado al disparador. |
| `toast` | Avisos abajo al centro, con acción "Deshacer" para acciones destructivas. |
| `empty-state` | Ícono, título, explicación y una acción. |
| `accordion` | Sección plegable con altura animada. |
| `number-roll` | Número con rueda de dígitos. |
| `copy-button` | Botón que se transforma en "Copiado" con check. |
| `chart-bar`, `chart-line`, `chart-donut` | Gráficos SVG propios, con tooltip, animación de entrada y exportación a PNG. |
| `captcha` | Desafío de la clínica con botón para pedir otro. |
| `image-picker` | Elegir, recortar al cuadrado y achicar una imagen antes de subirla. |
| `icon` | Set de íconos SVG en línea (trazo 1.75, 24 px). |
| `brand-mark` | Logo de Caretly en SVG en línea: cuadrado `ink`, C `canvas` y punto `brand` (o el color que se le pase). |

## Estados y UX

- **Carga:** skeleton con la forma final. Nunca un spinner de página. Un botón que envía muestra un indicador dentro y conserva su ancho.
- **Cambio de filtro, pestaña, búsqueda o rango:** la lista o el gráfico que ya se ve queda quieto hasta que llegan los datos nuevos (= `keepPreviousData` de TanStack Query) y se reemplaza de una vez, sin animación de entrada de filas ni de secciones. Si la respuesta tarda más de 150 ms, el contenido viejo se atenúa (`opacity-60`). El skeleton sale solo la primera vez que se entra a la pantalla. Si dos pedidos se cruzan, gana el último filtro elegido. Las animaciones de alta, baja y cambio de grupo de una fila siguen igual. En código: `pagedList` (`initialLoading`, `stale`, `replaced`) y `loader({ keepPrevious: true })`.
- **UI optimista:** aceptar, rechazar, cancelar, calificar, cambiar estado de usuario y guardar configuración se ven aplicados al instante. Si el servidor falla, el cambio vuelve atrás con un toast que explica por qué.
- **Deshacer en vez de confirmar:** acciones reversibles (deshabilitar un usuario, desactivar una especialidad) se hacen ya y ofrecen "Deshacer" 5 segundos. Acciones irreversibles (cancelar un turno, rechazarlo) piden el motivo en una hoja, que ya funciona como confirmación.
- **Errores:** cerca de donde ocurrieron. Validación en línea por campo; errores del servidor en el formulario con el texto del `code` traducido; errores de red en toast con "Reintentar".
- **Vacíos:** cada lista vacía dice qué falta y ofrece la acción para resolverlo ("Todavía no tenés turnos. Pedí uno").
- **Carreras:** cada pedido que puede quedar viejo se cancela al pedir el siguiente (`switchMap`, `resource`). Los botones de envío se bloquean mientras envían y los altas llevan `Idempotency-Key`.
- **Orientación:** título grande por pantalla, migas en pantallas de detalle, la pestaña activa marcada en la navegación.
- **Sin AI slop:** nada de pastillas de estado con punto y fondo teñido, manchas de gradiente difuso de fondo, íconos dentro de círculos o cuadrados teñidos, etiquetas-pastilla sobre títulos, tarjetas que flotan en bucle, ni el ícono `sparkles` fuera de algo hecho por IA. El estado se lee por forma y texto; un dato secundario va como texto o en una lista de definición, no en una pastilla. Las únicas pastillas son controles (chips que se pueden tocar).
- **Cursor:** todo lo pulsable (botones, enlaces, `label` de checkbox o archivo, roles `button`, `tab`, `option`, `switch`) muestra la mano; lo deshabilitado muestra `not-allowed`. La regla vive en `styles.css`, capa `base`, así que un componente nuevo no la repite.

## Accesibilidad

- Navegable con teclado: foco visible (anillo brand de 2 px con separación), orden lógico, `Escape` cierra hojas y menús.
- Roles y etiquetas ARIA en controles propios (`radiogroup` para segmented, `switch`, `slider`).
- Objetivos táctiles de 44 px como mínimo.
- `prefers-reduced-motion`, `prefers-reduced-transparency` y `prefers-contrast: more` respetados.
- Textos traducidos en español, inglés y portugués; fechas y números con el formato del idioma y la zona horaria de la clínica.
