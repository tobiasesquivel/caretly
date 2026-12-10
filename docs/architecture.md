# Arquitectura

La decisión de fondo está en [ADR-0001](adr/0001-monolito-modular-sin-bus.md) (un proceso, sin broker ni gateway) y [ADR-0002](adr/0002-vertical-slices-y-modulos-profundos.md) (vertical slices dentro de features que son módulos profundos). Las reglas para escribir código están en [conventions.md](conventions.md).

## Vista general

```text
Navegador ──► Angular (nginx en producción, ng serve en desarrollo)
                 │  /api/v1/*  (cookie de sesión + header X-XSRF-TOKEN)
                 ▼
          ASP.NET Core 10 (un proceso: Hosts/Monolith)
           ├─ Identity        cuentas y datos de la persona, sesiones, verificación, contraseñas, ingresos, usuarios
           ├─ Catalog         especialidades, prestaciones de cada especialista, obras sociales
           ├─ Clinic          configuración de la clínica
           ├─ Scheduling      agendas, horarios libres, turnos, registros clínicos, encuestas, informes de turnos
           ├─ Notifications   cola de emails y su envío
           ├─ Files           imágenes
           └─ Health          liveness y readiness
                 │  una conexión por request, compartida por todos los DbContext
                 ▼
          PostgreSQL 18 (un schema por feature)        SMTP (Mailpit en desarrollo)
```

## Forma del backend

```text
backend/
├── Clinica.slnx
├── Directory.Build.props        nullable, warnings como error, analyzers
├── Platform/                    Clinica.Platform.csproj: compila Infrastructure/ y Shared/
├── Hosts/Monolith/              Program.cs y Clinica.csproj: compila Features/
├── Infrastructure/              fontanería técnica; no nombra ninguna feature
├── Shared/                      tipos mínimos que usan varias features; no nombra ninguna
├── Features/<Feature>/
│   ├── <Feature>Feature.cs      implementa IFeature: registra DI y rutas
│   ├── <Feature>Module.cs       implementa I<Feature>Module (la puerta)
│   ├── <Feature>Errors.cs       errores de la feature (ErrorOr)
│   ├── Contracts/               lo único público: la puerta y sus datos
│   ├── Domain/                  entidades con invariantes, sin EF ni ASP.NET
│   ├── Persistence/             DbContext, configuraciones de EF y Migrations/
│   ├── Access/                  piezas internas que usan varias slices (Identity: sesión, contraseñas, códigos)
│   ├── Reactions/               IEventHandler<T> de eventos de otras features (Scheduling)
│   ├── Demo/                    seeders de datos de demostración (solo con Demo:Enabled)
│   └── <Slice>/                 un caso de uso o un recurso chico: Request, Validator, Handler, Endpoint(s), Response
└── Tests/                       xUnit + Testcontainers (PostgreSQL real)
```

- **Feature = módulo profundo.** Desde afuera se ve solo `Contracts/` (tipos `public`) y sus rutas HTTP. Todo lo demás es `internal`.
- **Slice = caso de uso.** El endpoint adapta HTTP y llama al handler. El handler hace el caso completo y devuelve `ErrorOr<T>`. No hay servicios ni repositorios intermedios.
- **El host descubre las features.** `AddFeatures` crea cada clase que implementa `IFeature` del ensamblado y `MapFeatures` mapea sus rutas. `Program.cs` no nombra features.
- **Registro automático.** `AddFeatures` también registra como `scoped` toda clase de `Features/` cuyo nombre termina en `Handler`, todo `IEventHandler<T>` y todo `IDatabaseSeeder`. Una slice nueva no toca el `<Feature>Feature.cs` salvo para mapear su endpoint.

## Qué feature es dueña de qué dato

| Feature | Schema | Tablas | Contrato (`Contracts/`) |
|---|---|---|---|
| Identity | `identity` | `accounts` (cuenta + datos de la persona), `sessions`, `verification_codes`, `login_events` | `IIdentityModule`: personas en lote (`GetPeopleAsync`) y personas activas de un rol (`ListActiveAsync`), como `PersonSummary`. Eventos `PersonRenamed` y `AccountDisabled` |
| Catalog | `catalog` | `specialties`, `specialist_specialties`, `insurances` | `ICatalogModule`: fijar las prestaciones de un especialista, leerlas en lote o de a una, nombres de obras sociales en lote, obras sociales activas |
| Clinic | `clinic` | `settings` | `IClinicModule`: reglas de la clínica (`ClinicRules`) |
| Scheduling | `scheduling` | `schedules`, `appointments`, `record_fields` | ninguno: nadie le pregunta nada. Atiende `PersonRenamed` y `AccountDisabled` |
| Notifications | `notifications` | `email_messages` | `INotificationsModule`: encolar emails |
| Files | `files` | `stored_files` | `IFilesModule`: guardar y borrar imágenes |
| (plataforma) | `platform` | `idempotency_keys` | — |

Quién usa la puerta de quién (medido con `grep` sobre `backend/Features`):

| Puerta | La usan |
|---|---|
| `IIdentityModule` | Catalog, Scheduling |
| `ICatalogModule` | Identity, Scheduling |
| `IClinicModule` | Identity, Catalog, Scheduling, Notifications |
| `IFilesModule` | Identity, Clinic |
| `INotificationsModule` | Identity, Scheduling |

Entre features no hay claves foráneas ni navegaciones: una entidad guarda solo el id de la otra.

## Cómo se hablan las features

Todas corren en el mismo proceso y la misma transacción, así que la regla es una sola:

- **Para decidir** con un dato de otra feature (¿este especialista atiende esta especialidad?), el handler llama a la puerta `I<Feature>Module` de la otra. Corre dentro de la misma transacción.
- **Para mostrar** datos de otra feature (el email de cada usuario en la lista de usuarios), se piden en **un lote por página**: una llamada con todos los ids de la página, nunca una por fila.
- **Para reaccionar** a un hecho de otra feature (alguien cambió su nombre), la feature dueña publica un evento de `Contracts/` con `IEventPublisher` y la otra lo atiende con `IEventHandler<T>`. El evento se entrega en el momento, dentro de la misma transacción: si el handler falla, todo vuelve atrás.
- **Copias deliberadas:** un turno guarda una foto de los nombres de paciente, especialista y especialidad (`PatientName`, `SpecialistName`, `SpecialtyName`). Así la búsqueda por texto y los informes no cruzan features. El evento `PersonRenamed` mantiene las fotos al día.
- **Eventos que existen hoy:**
  - `PersonRenamed`: lo publica Identity cuando alguien cambia su nombre; Scheduling actualiza las fotos de nombre de sus turnos en tandas de 500.
  - `AccountDisabled`: lo publica Identity cuando un admin deshabilita una cuenta; Scheduling cancela los turnos futuros pendientes o aceptados de esa persona y avisa por email a la otra parte.

## Transacción y conexión

- Cada request abre **una sola conexión** a PostgreSQL (`DbSession`, scoped) y todos los `DbContext` de las features la usan. Así una transacción abarca varias features sin transacciones distribuidas.
- Los endpoints que escriben llevan `.WithTransaction()`: el filtro abre la transacción antes del handler y la confirma si la respuesta es exitosa (status menor a 400). Si no, la deshace.
- `ModuleDbContext` (base de todos los contextos) se suma a la transacción abierta al guardar.
- Las carreras se cierran en la base: índices únicos (dos turnos en el mismo horario del mismo especialista, DNI repetido) y concurrencia optimista con `Version` en toda entidad editable.

## Altas idempotentes

Todo `POST` que crea un recurso acepta el header `Idempotency-Key` (un UUID que genera el frontend por intento). La primera respuesta se guarda en `platform.idempotency_keys` dentro de la misma transacción; un reintento con la misma clave recibe la misma respuesta con `Idempotent-Replayed: true`. Así un doble clic o un reintento por red no crea dos turnos. `IdempotencyJanitor` (un `BackgroundService`) borra cada hora las claves de más de un día.

## Listas

- Paginación **keyset**: el cliente manda `cursor` (opaco, base64) y `limit`; la respuesta trae `items`, `nextCursor` y `total` (un `COUNT` con los mismos filtros). Nunca `Skip`/`OFFSET`.
- En pantalla, una lista se recorre por páginas con "Anterior" y "Siguiente" (`pagedList` y `<app-pagination>`). El frontend guarda la pila de cursores visitados para volver atrás. Nunca scroll infinito.
- Las lecturas proyectan directo a la respuesta (`Select`) con `AsNoTracking`.
- La búsqueda de turnos usa una columna `search_text` (texto normalizado sin acentos con nombres, especialidad, estado, resumen de la consulta y campos clínicos) con índice trigram (`pg_trgm`).

## Sesión y seguridad

- La sesión es una cookie `HttpOnly`, `Secure`, `SameSite=Lax` (`clinica.session`). El ticket vive en `identity.sessions`: cerrar sesión, deshabilitar una cuenta o cambiar la contraseña la invalida en el servidor.
- Antiforgery por doble envío (`CsrfMiddleware`): cualquier `GET` a `/api` deja la cookie `XSRF-TOKEN` si falta (también `GET /api/v1/auth/csrf`, que no hace otra cosa). Angular la devuelve en `X-XSRF-TOKEN` en cada escritura; si no coinciden, `403 Csrf.Invalid`.
- Autorización por rol con políticas (`Policies.Admin`, `Policies.Specialist`, `Policies.Patient`, `Policies.Staff`) y, dentro del handler, chequeo de dueño (un paciente solo ve sus turnos).
- Rate limiting por IP en ingreso, registro, verificación y recuperación de contraseña.
- Cabeceras de seguridad (CSP, `X-Content-Type-Options`, `Referrer-Policy`) en toda respuesta.

## Hora y zona horaria

Los instantes se guardan en UTC (`timestamptz`). La agenda se define en hora local de la clínica (`ClinicSettings.TimeZone`, IANA, por defecto `America/Argentina/Buenos_Aires`). El cálculo de horarios libres convierte cada franja local a UTC día por día, así los cambios de horario de verano no corren los turnos. El reloj se inyecta con `TimeProvider` (los tests lo congelan).

## Emails

`INotificationsModule.EnqueueAsync` escribe el email en `notifications.email_messages` en la misma transacción que el hecho (outbox). `EmailDispatcher` (un `BackgroundService`) toma pendientes con `FOR UPDATE SKIP LOCKED`, los manda por SMTP con MailKit y reintenta con espera creciente. El email usa el idioma de la cuenta destinataria y la marca de la clínica. En desarrollo, Mailpit los muestra en `http://localhost:8025`.

## Archivos

Las imágenes viven en `files.stored_files` (bytea), con tipo validado por sus primeros bytes (JPEG, PNG o WebP) y máximo 2 MB. El frontend las achica antes de subir. `GET /api/v1/files/{id}` las sirve con caché inmutable. Guardar en la base evita volúmenes y backups aparte: la clínica respalda una sola cosa.

## Arranque

`DatabaseInitializer` toma un advisory lock, crea las extensiones (`pg_trgm`, `unaccent`), migra el contexto de cada feature (cada uno con su schema y su historial de migraciones) y corre los seeders: la configuración por defecto de la clínica, especialidades y obras sociales base, el admin inicial (`Bootstrap:AdminEmail` y `Bootstrap:AdminPassword`) y, solo si `Demo:Enabled=true`, los datos de demostración con 60 días de actividad.

## Forma del frontend

```text
frontend/src/
├── styles.css                    Tailwind v4: tokens del tema (@theme), claro/oscuro, movimiento
├── app/
│   ├── app.ts / app.config.ts / app.routes.ts
│   ├── core/                     transversal: session (sesión y guards), http, i18n, theme, clinic (marca), catalog,
│   │                             profile, files, format, motion, toast
│   ├── ui/                       sistema de diseño: componentes de presentación reutilizables
│   ├── layout/                   el marco de la app: barra lateral, barra inferior móvil, encabezado
│   └── features/<feature>/
│       ├── index.ts              lo único que importan las demás
│       ├── <feature>.routes.ts   sus rutas, sin guards
│       ├── api/                  cliente HTTP tipado y modelos (*Request, *Response)
│       └── <componente>/         un componente por carpeta, .ts + .html
```

Features del frontend y su ruta (las rutas están en español porque son lo que ve el usuario en la barra de direcciones):

| Feature | Ruta | Quién |
|---|---|---|
| `auth` | `/` (bienvenida), `/ingresar`, `/registro`, `/verificar`, `/recuperar`, `/restablecer`, `/cuenta-en-revision` | sin sesión |
| `dashboard` | `/app` | todos |
| `appointments` | `/app/turnos` | todos |
| `booking` | `/app/pedir-turno` | paciente, admin |
| `schedule` | `/app/agenda` (`semana`, `ausencias`, `duracion`) | especialista |
| `patients` | `/app/pacientes`, `/app/pacientes/:id` (historia clínica) | especialista; admin entra a `:id` desde Usuarios |
| `patients` | `/app/mi-historia` | paciente |
| `users` | `/app/usuarios` | admin |
| `reports` | `/app/informes` (`resumen`, `turnos`, `profesionales`, `pacientes`, `encuestas`, `ingresos`) | admin |
| `settings` | `/app/configuracion` (`clinica`, `contacto`, `region`, `horarios`, `turnos`, `especialidades`, `obras-sociales`, `registro-clinico`, `acceso`) | admin |
| `profile` | `/app/perfil` (`datos`, `especialidades` solo especialista, `seguridad`, `preferencias`) | todos |

Los guards por rol viven en `app.routes.ts` (`roleGuard`, `signedInGuard`, `guestGuard` de `core/session`). Un `*.routes.ts` de feature no lleva guards, salvo una sección interna que existe para un solo rol (`/app/perfil/especialidades`, solo especialista).

Una pantalla que junta temas distintos se parte en secciones con ruta propia, las que figuran entre paréntesis en la tabla. La ruta padre carga un layout con el título, la navegación de secciones (`ui/section-nav`) y un `<router-outlet>`; `''` redirige a la primera sección. Si varias secciones editan el mismo dato y se guardan juntas, el estado vive en un servicio con `@Service({ autoProvided: false })` que la ruta padre declara en `providers` (`ClinicDraft`, `ScheduleDraft`, `ReportRange`, `ProfileStore`). Así el borrador y la barra de "cambios sin guardar" sobreviven al pasar de una sección a otra, y se descartan al salir de la pantalla. La ruta padre lleva `data: { sections: true }`: `app.config.ts` lo usa para no animar la transición de página entre secciones de la misma pantalla.
