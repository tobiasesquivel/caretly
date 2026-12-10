---
name: agregar-feature
description: Suma una feature o una slice (caso de uso) a la plataforma, de punta a punta, backend .NET, frontend Angular, contrato y tests. Usar al agregar un endpoint, una pantalla nueva, una feature nueva del backend o del frontend, o al mover datos entre features.
---

# Agregar una feature o una slice

Una **slice** es un caso de uso (pedir un turno, cambiar la clave). Una **feature** es un módulo profundo que agrupa slices y es dueño de sus tablas. Casi todo trabajo nuevo es una slice dentro de una feature que ya existe. Una feature nueva solo se justifica con datos propios que ninguna otra feature debería tener.

Antes de empezar, leé las partes de [docs/architecture.md](../../../docs/architecture.md) que tocás ("Qué feature es dueña de qué dato" y "Cómo se hablan las features") y el vocabulario de [CONTEXT.md](../../../CONTEXT.md). Los nombres del código salen de ahí.

## Pasos

### 1. Contrato

Escribí la ruta en [docs/api.md](../../../docs/api.md), en la sección de la feature dueña: método, ruta, quién, cuerpo, respuesta y errores con su `code`. Seguí sus "Reglas comunes" (camelCase, `version` en ediciones, `Idempotency-Key` en altas, paginación por cursor).

Listo cuando: la fila existe y cada tipo de respuesta nuevo tiene su línea de campos.

### 2. Backend

En `backend/Features/<Feature>/<Slice>/`, un archivo por tipo:

| Archivo | Qué hace |
|---|---|
| `<Slice>Request.cs` | `internal sealed record` con el cuerpo, igual a api.md |
| `<Slice>Validator.cs` | `AbstractValidator<…Request>`: solo forma del dato |
| `<Slice>Handler.cs` | El caso completo; devuelve `ErrorOr<T>`. Se registra solo por terminar en `Handler` |
| `<Slice>Endpoint.cs` | `static class` con `Map(RouteGroupBuilder)`: ruta, política, `.Validate<T>()`, `.WithTransaction()` si escribe, `.WithIdempotency()` si crea |
| `<Slice>Response.cs` | La respuesta, igual a api.md |

Después llamá a `<Slice>Endpoint.Map(...)` desde `MapEndpoints` de `<Feature>Feature.cs`.

Reglas que más se rompen (todas en [docs/conventions.md](../../../docs/conventions.md)):

- **Datos de otra feature**: solo por su `Contracts/` (`I<Feature>Module`, eventos). Para una lista, una sola llamada en lote con los ids de la página.
- **Lecturas**: `AsNoTracking` y `Select` directo a la respuesta.
- **Errores**: con nombre en `<Feature>Errors.cs`, `code` = `<Entidad>.<Motivo>`.
- **Hora**: `TimeProvider`, nunca `DateTime.UtcNow`.
- **Carreras**: índice único en la base o `IVersioned`, no un chequeo previo en memoria.
- **Entidad nueva o cambiada**: `node tools/add-migration.mjs <Nombre> <Feature>` y revisá la migración generada.

Feature nueva: copiá la forma de `Features/Clinic` (la más chica): `<Feature>Feature.cs` que implementa `IFeature`, `<Feature>DbContext` que hereda `ModuleDbContext` con su schema, y `Contracts/` solo si otra feature la necesita. El host la descubre sola. Sumá su schema y sus tablas a la tabla de dueños de architecture.md.

Listo cuando: `dotnet build backend/Clinica.slnx` pasa sin warnings.

### 3. Tests del backend

En `backend/Tests/`, una clase por flujo de negocio, por HTTP como lo usa el frontend, con `ClinicHarness` (`Tests/Support/`) para preparar cuentas, especialidades y agendas. Cubrí el camino feliz, cada error con nombre que agregaste y quién no puede. Si es una lista, sumá un caso a `QueryCountTests` que pruebe que la cantidad de consultas no crece con el tamaño de la página.

Listo cuando: `dotnet test --solution backend/Clinica.slnx` pasa.

### 4. Frontend

- **Cliente HTTP y modelos**: en `frontend/src/app/features/<feature>/` (archivo `*-api.ts` o carpeta `api/`), con los mismos nombres que api.md (`…Request`, `…Response`).
- **Pantalla**: un componente por carpeta (`nombre.ts` + `nombre.html`), standalone, `OnPush`, estado en signals, Signal Forms, clases de Tailwind en el template. Componentes de `ui/` antes que markup propio.
- **Ruta**: en `<feature>.routes.ts`, exportada por `index.ts`. Feature nueva: sumala a `app.routes.ts` con su `roleGuard`, y al menú en `layout/nav/nav-items.ts`.
- **Textos**: todos por i18n, en los tres idiomas (`core/i18n/messages/`: es, en, pt).
- **Estados**: skeleton con el tamaño final mientras carga, UI optimista con reversión en cada acción, sin layout shift (reglas en [DESIGN.md](../../../DESIGN.md), "Estados y UX").

Listo cuando: `npm run build`, `npm test` y `npm run format:check` pasan en `frontend/`.

### 5. Verificar y anotar

1. Corré `node tools/verify.mjs` y reportá cada etapa con `PASS`, `FAIL` o `NOT_RUN`.
2. Si cambió la UI, probala en el navegador con la skill [verificar-clinica](../verificar-clinica/SKILL.md).
3. Anotá cada decisión de diseño en [docs/decisions.tsv](../../../docs/decisions.tsv) (fecha, área, decisión, porqué). Si cambia la arquitectura, un ADR nuevo en `docs/adr/`.
4. Contrato, backend, frontend y tests van en el mismo commit.

Listo cuando: las etapas pasan y la evidencia está en el reporte.
