# ADR-0004: Frontend Angular zoneless con signals y Tailwind v4

Estado: Aceptado (2026-12-09)

## Contexto

La primera versión usaba Angular 19 con Supabase, NgModules mezclados con standalone y CSS por componente. El template de origen ya usa Angular moderno.

## Decisión

- Angular 22 sin zone.js (detección de cambios por signals), componentes standalone y `OnPush`.
- Estado con signals; datos remotos con `resource`/`httpResource`; formularios con Signal Forms.
- Tailwind v4 con tokens propios en `styles.css` (`@theme`). Sin CSS por componente.
- Animaciones con CSS (transiciones con curvas de resorte `linear()`, `@starting-style`, View Transitions) y WAAPI para FLIP. Sin librería de animación: lo que hace falta lo resuelve la plataforma y pesa cero.
- Gráficos SVG propios (barras, línea, dona) en vez de una librería de charts: pesan poco, siguen el tema y se animan igual que el resto.
- i18n en tiempo de ejecución (un servicio con signals y diccionarios por idioma) para cambiar de idioma sin recargar.

## Consecuencias

- Bundle chico y sin dependencias de UI de terceros.
- Los componentes de `ui/` hay que mantenerlos nosotros. A cambio, se ven y se mueven como dice [DESIGN.md](../../DESIGN.md).
