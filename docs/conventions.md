# Convenciones de código

Reglas para escribir código en este repo. Las reglas generales (sin comentarios, un tipo por archivo, sin N+1) están en [AGENTS.md](../AGENTS.md).

## Backend (C#)

### Estructura de una slice

Una carpeta por caso de uso dentro de su feature: `Features/Scheduling/BookAppointment/`.

| Archivo | Qué tiene |
|---|---|
| `BookAppointmentRequest.cs` | El cuerpo HTTP (`record`), tal como lo describe [api.md](api.md). |
| `BookAppointmentValidator.cs` | `AbstractValidator<BookAppointmentRequest>`: forma del dato (obligatorios, largos, rangos). |
| `BookAppointmentHandler.cs` | El caso completo. Devuelve `ErrorOr<T>`. Reglas de negocio, permisos de dueño, persistencia. |
| `BookAppointmentEndpoint.cs` | `static class` con `Map(RouteGroupBuilder)`: ruta, política, filtros y adaptación de HTTP al handler. |

- El handler se registra como `scoped` y se inyecta en el endpoint. No hay mediator.
- Validación de forma en el validator (filtro `.Validate<T>()`); reglas de negocio en el handler o en el dominio.
- Errores con nombre en `<Feature>Errors.cs` (`AppointmentErrors.SlotTaken`). El código del error viaja en el ProblemDetails (`code`).
- Lecturas: `AsNoTracking` y proyección con `Select` directo a la respuesta.
- Escrituras: `.WithTransaction()` en el endpoint. Altas: además `.WithIdempotency()`.
- La hora sale de `TimeProvider`, nunca de `DateTime.UtcNow`.

### Visibilidad y nombres

- Todo `internal sealed` salvo lo que está en `Contracts/`.
- Records para requests, respuestas y datos de contratos. Clases con setters privados para entidades.
- Namespaces = carpetas (`Clinica.Features.Scheduling.BookAppointment`).
- Nombres del dominio de [CONTEXT.md](../CONTEXT.md).
- Async con `CancellationToken` en toda la cadena.

### Persistencia

- Un `DbContext` por feature, hereda `ModuleDbContext`, con su schema (`HasDefaultSchema`) y su tabla de historial de migraciones en ese schema.
- Nombres en `snake_case` (EFCore.NamingConventions).
- Entidad editable: implementa `IVersioned` (`Version` como token de concurrencia, lo incrementa `ModuleDbContext` al guardar).
- Migraciones: `node tools/add-migration.mjs <Nombre> [<Feature> ...]`. Genera la migración de cada contexto (o solo de las features nombradas) en `Features/<Feature>/Persistence/Migrations/`. Detalle en [development.md](development.md#migraciones).

### Tests

- xUnit v3 con PostgreSQL real (Testcontainers). Una clase por flujo de negocio, nombrada por lo que prueba (`BookingTests`).
- Se prueba por HTTP, como lo usa el frontend: request, status, cuerpo, y el estado observable después.
- `QueryCounter` cuenta los comandos SQL de un request para vigilar N+1.

## Frontend (Angular + TypeScript)

### Estructura

- `core/`: servicios transversales (sesión, http, i18n, tema, clínica, toasts). Se importan desde cualquier feature.
- `ui/`: componentes de presentación sin dependencias de features. Entradas con `input()`, salidas con `output()` o `model()`.
- `layout/`: el marco (barra lateral, barra inferior, encabezado).
- `features/<feature>/`: componentes ruteados, su cliente HTTP en `api/` y sus modelos. Otra feature solo importa su `index.ts`.

### Nombres

- Archivos en kebab-case y por intención, sin sufijos: `session.ts` exporta `Session`, `booking-page.ts` exporta `BookingPage`.
- Componente: `nombre.ts` + `nombre.html`. Sin CSS de componente; las clases de Tailwind van en el template.
- Modelos de API con sufijo de su rol: `AppointmentResponse`, `BookAppointmentRequest`.

### Reglas

- Standalone, `ChangeDetectionStrategy.OnPush`, zoneless.
- Estado con signals: privados (`#state = signal(...)`) y expuestos con `computed` o `asReadonly()`.
- Datos remotos con `loader()` de `core/http/loader.ts` (envuelve `rxResource`: si el pedido falla, `value()` da `undefined` en vez de tirar una excepción) o servicios con signals. Ningún `subscribe` sin `takeUntilDestroyed`.
- Formularios con Signal Forms (`@angular/forms/signals`).
- Control flow nuevo (`@if`, `@for` con `track`, `@switch`, `@defer`).
- `inject()` en vez de constructor.
- Rutas perezosas por feature (`loadChildren` / `loadComponent`). Guards por rol en `app.routes.ts`.
- Textos visibles siempre por `i18n` (`{{ 'appointments.title' | t }}`), nunca en duro.
- Prettier: 100 columnas, comillas simples.

### Tests

- Vitest para lógica (servicios, pipes, utilidades) y componentes con estado.
- Playwright para flujos completos (`frontend/e2e/`), contra una copia propia de la app que levanta `playwright.config.ts` ([docs/development.md](development.md#e2e)).
