# ADR-0006: Producto configurable por clínica, sin código por cliente

Estado: Aceptado (2026-12-10)

## Contexto

El proyecto nació como trabajo práctico y pasó a ser un producto para clínicas reales. Cada clínica tiene su nombre, su logo, su horario, sus especialidades, sus obras sociales y sus reglas (cuánto antes se cancela, si los especialistas necesitan aprobación). Lo que el enunciado pedía para aprobar (accesos rápidos, captcha, datos de prueba) no siempre conviene en producción.

## Decisión

- **Configuración en la app, no en código.** `ClinicSettings` guarda marca, contacto, horario, zona horaria, idioma por defecto y reglas. El admin la edita desde la pantalla de configuración.
- **Catálogos editables:** especialidades, obras sociales y campos del registro clínico.
- **Infraestructura por variables de entorno:** cadena de conexión, SMTP, admin inicial, URL pública y modo demo (`Demo:Enabled`).
- **Modo demo:** con `Demo:Enabled=true` se cargan 60 días de datos y aparecen los accesos rápidos en el ingreso. Apagado por defecto en producción.
- **Marca:** el color de marca deriva todos los tonos con `color-mix`; el logo reemplaza al ícono de la app; el nombre aparece en la app, en los emails y en los PDF.

## Consecuencias

- Una misma imagen de contenedor sirve a cualquier clínica.
- Cada regla configurable tiene que respetarse en el backend (no solo ocultarse en el frontend) y tener tests.
