# Desarrollo

Cómo levantar la plataforma en tu máquina, trabajar en ella y verificar un cambio. Todos los comandos van desde la raíz del repo salvo que diga otra cosa.

## Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| .NET SDK | 10 | Backend |
| Node.js y npm | Node 24 (la del `Dockerfile` del frontend) | Frontend, scripts de `tools/` |
| Docker | con Compose v2 | PostgreSQL y Mailpit en desarrollo; los tests de integración (Testcontainers) |
| `dotnet-ef` | 10 | Solo para crear migraciones: `dotnet tool install --global dotnet-ef` |

## Levantar en modo desarrollo

1. Base de datos y correo:

   ```bash
   docker compose up -d db mailpit
   ```

   PostgreSQL queda en `localhost:5432` (usuario, clave y base `clinica`). Mailpit muestra los emails en <http://localhost:8025>.

2. Backend (puerto 8080):

   ```bash
   dotnet run --project backend/Hosts/Monolith
   ```

   En el primer arranque migra la base y carga los datos base. Con el entorno `Development` (el que usa `dotnet run`) además:
   - crea el admin `admin@clinica.local` con clave `Admin1234`;
   - carga la demo: 60 días de turnos, encuestas e ingresos, y cuentas de prueba con clave `Demo1234`;
   - publica la referencia de la API en <http://localhost:8080/api/docs> (Scalar) y el OpenAPI en `/openapi/v1.json`.

3. Frontend (puerto 4300):

   ```bash
   cd frontend
   npm install
   npm start
   ```

   `ng serve` manda `/api` al backend con `proxy.conf.mjs` (a `http://localhost:8080`, o a la URL de la variable `API_URL`). Abrí <http://localhost:4300>.

### Cuentas de la demo

Con la demo prendida, la pantalla de ingreso muestra accesos rápidos. Todas usan la clave `Demo1234`.

| Rol | Email |
|---|---|
| Admin | `admin@demo.clinica` |
| Especialista | `lucia.fernandez@demo.clinica` (Cardiología y Clínica médica) |
| Especialista | `martin.gomez@demo.clinica` (Pediatría) |
| Especialista pendiente de aprobación | `tomas.medina@demo.clinica` |
| Paciente | `sofia.martinez@demo.clinica` |
| Paciente | `juan.lopez@demo.clinica` |

La lista completa está en `backend/Features/Identity/Demo/DemoPeople.cs`.

### Códigos de verificación

El registro y "olvidé mi contraseña" mandan un código de 6 dígitos por email. En desarrollo llega a Mailpit: abrí <http://localhost:8025> y copiá el código del último mensaje.

## Todo en contenedores

Es como lo instala una clínica. Levanta base, Mailpit, API y web (nginx) con un comando:

```bash
cp .env.example .env      # completá ADMIN_PASSWORD y POSTGRES_PASSWORD
docker compose up --build -d
```

La web queda en <http://localhost:8080> (variable `WEB_PORT`). nginx sirve el frontend y manda `/api` al contenedor de la API. El contenedor `api` corre en `Production`: sin Scalar, sin demo salvo `DEMO_ENABLED=true`.

### Variables de entorno

Todas están en [`.env.example`](../.env.example) con su explicación. Las que importan para una clínica:

| Variable | Qué hace |
|---|---|
| `CLINIC_NAME`, `CLINIC_TIMEZONE` | Nombre y zona horaria (IANA) de la clínica en el primer arranque. Después se cambian desde Configuración. Sin nombre, la clínica se llama "Mi clínica" (con la demo prendida, "Clínica del Parque"). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Primer administrador. Se crea solo si no hay ninguno. |
| `POSTGRES_PASSWORD` | Clave de la base. |
| `DEMO_ENABLED` | `true` carga datos de demostración y muestra accesos rápidos en el ingreso. En una clínica real va `false`. |
| `PUBLIC_URL` | URL pública de la web; se usa en los links de los emails. |
| `SMTP_*` | Servidor de correo saliente. Por defecto Mailpit, que no manda nada afuera. |

En el backend cada variable de Compose es una clave de configuración de ASP.NET Core (`Smtp__Host` = `Smtp:Host` de `appsettings.json`). Así también se configura sin Docker.

## Una segunda copia en la misma máquina

Para levantar otra copia (otro worktree, otro agente) sin pisar la primera, cada puerto sale de una variable:

| Pieza | Variable | Por defecto |
|---|---|---|
| PostgreSQL de Compose | `DB_PORT` | `5432` |
| Mailpit (web y SMTP) | `MAILPIT_UI_PORT`, `MAILPIT_SMTP_PORT` | `8025`, `1025` |
| Backend | `ASPNETCORE_URLS`, `ConnectionStrings__Clinica`, `Smtp__Port` | `http://localhost:8080`, base en `5432`, SMTP en `1025` |
| Proxy de `ng serve` | `API_URL` | `http://localhost:8080` |

Con `docker compose -p <otro-nombre>` la segunda base y su Mailpit quedan en contenedores y volúmenes propios. El puerto de `ng serve` se cambia con `npm start -- --port 4400`.

## Verificar un cambio

```bash
node tools/verify.mjs           # build, tests, formato
node tools/verify.mjs --e2e     # además Playwright, en una copia aislada de la app
```

Imprime `PASS` o `FAIL` por etapa; las etapas están en [AGENTS.md](../AGENTS.md#verificación). Para correr una etapa sola:

| Etapa | Comando |
|---|---|
| Build del backend | `dotnet build backend/Clinica.slnx` |
| Tests de integración | `dotnet test --solution backend/Clinica.slnx` (necesita Docker: cada corrida levanta un PostgreSQL 18 descartable) |
| Formato del frontend | `cd frontend && npm run format:check` (arreglar: `npm run format`) |
| Build del frontend | `cd frontend && npm run build` |
| Tests del frontend | `cd frontend && npm test` |
| E2E | `cd frontend && npx playwright install chromium` (una vez) y `npm run e2e` (detalle abajo) |

### E2E

Los tests de punta a punta (`frontend/e2e/`) no usan tu app de desarrollo ni tu base. `npm run e2e` (o `node tools/verify.mjs --e2e`) levanta una copia propia, corre los tests y la baja:

| Pieza | Puerto | Cómo |
|---|---|---|
| PostgreSQL | 5451 | `docker compose -p clinica-e2e` con el mismo `compose.yaml`: contenedor y volumen propios, borrados al empezar y al terminar |
| Mailpit (web y SMTP) | 8051 y 1051 | El mismo proyecto de Compose. El registro lee el código de verificación de acá |
| API | 8151 | `dotnet build` a `artifacts/e2e/api-bin` y `dotnet Clinica.dll` en `Development`, con la demo |
| Web | 4351 | `ng serve --port 4351` con `API_URL` apuntando a la API de arriba |

- Cada corrida arranca con la base vacía: migra y carga la demo de nuevo, por eso tarda más en arrancar que la app de desarrollo ya levantada.
- La API se compila a su propia carpeta, así que no choca con una API que corre desde `bin/` o desde otra carpeta, ni la frena.
- Necesita Docker, y que esos cinco puertos estén libres. Si alguno está ocupado, la corrida falla al arrancar y no corre ningún test: nunca reutiliza una app que encuentra en esos puertos.
- Dos corridas de e2e a la vez en la misma máquina (por ejemplo, desde dos worktrees) chocan por los puertos y el nombre del proyecto de Compose. Corré una por vez.
- Si una corrida se corta a la mitad, la próxima borra lo que quedó. Para bajarlo a mano: `docker compose -p clinica-e2e down -v`.
- La configuración vive en `frontend/playwright.config.ts` (puertos y servidores) y `frontend/scripts/e2e-stack.mjs` (base, Mailpit y API).

Los informes de Playwright y las capturas de verificación quedan en `artifacts/`, que git ignora.

Un cambio de UI se prueba además en el navegador con la skill [verificar-clinica](../.agents/skills/verificar-clinica/SKILL.md).

## Migraciones

Cada feature tiene su `DbContext`, su schema y su historial de migraciones. Después de cambiar una entidad o su configuración de EF:

```bash
node tools/add-migration.mjs AgregaTelefonoAlTurno Scheduling
```

- Sin nombres de feature, genera una migración para cada contexto (incluido `PlatformDbContext`). Las que salgan vacías se borran con `dotnet ef migrations remove`.
- Las migraciones se aplican solas al arrancar el backend (`DatabaseInitializer`, con un advisory lock para que dos instancias no migren a la vez).
- Una migración generada es la única excepción a "sin comentarios en el código".

## Datos y base

- Para empezar de cero: `docker compose down -v` borra el volumen de la base. **Borra todos los datos.**
- Para entrar a la base: `docker compose exec db psql -U clinica -d clinica`. Cada feature tiene su schema: `identity`, `catalog`, `clinic`, `scheduling`, `notifications`, `files` y `platform`.

## Capturas del README

Las capturas de [`docs/screenshots/`](screenshots/) salen de la app con la demo prendida. `frontend/scripts/shots.mjs` toma capturas de rutas con Playwright:

```bash
cd frontend
node scripts/shots.mjs --as=sofia.martinez@demo.clinica --theme=dark /app /app/turnos
node scripts/shots.mjs --mobile --as=sofia.martinez@demo.clinica /app
```

Deja los PNG en `artifacts/shots/` (otra carpeta con `OUT=`).

Para rehacer todas las capturas del README de una vez, con la app levantada:

```bash
cd frontend
node scripts/readme-shots.mjs
```

Escribe en `docs/screenshots/` las de escritorio en tema claro (`<pantalla>-light.png`), dos muestras en tema oscuro (`dashboard-patient-dark.png` y `reports-dark.png`) y las de celular en tema claro (`mobile-<pantalla>-light.png`), con los mismos nombres que usa el README. El tema claro es el principal, por eso el README muestra ese.

## Problemas comunes

| Qué ves | Por qué pasa | Qué hacer |
|---|---|---|
| `docker compose up` falla con "port is already allocated" en 5432 | Ya tenés otro PostgreSQL en ese puerto | `DB_PORT=5433 docker compose up -d db` y cambiá `ConnectionStrings:Clinica` (o la variable `ConnectionStrings__Clinica`) a ese puerto |
| `dotnet run` falla con "address already in use" en 8080 | El stack completo de Compose publica la web en 8080 | Bajá el stack (`docker compose stop web api`) o publicá la web en otro puerto con `WEB_PORT` |
| La app carga pero toda llamada da 502 o error de red | El backend no está levantado o no terminó de migrar | Mirá la consola de `dotnet run`; `GET /api/v1/health/ready` responde `200` cuando está listo |
| Una escritura da `403` con code `Csrf.Invalid` | Faltaba la cookie `XSRF-TOKEN` o no coincidía con el header `X-XSRF-TOKEN` (por ejemplo, un script que hace `POST` sin un `GET` antes) | Hacé un `GET` a `/api/...` primero: si falta la cookie, el servidor la deja. La respuesta `403` también la deja, así que el reintento pasa |
| No llega el código de verificación | En desarrollo los emails no salen | Abrilos en Mailpit, <http://localhost:8025> |
| No aparecen los accesos rápidos en el ingreso | La demo está apagada | `Demo:Enabled=true` (en Compose, `DEMO_ENABLED=true`) y reiniciá el backend |
| Los tests de integración fallan al arrancar | Docker no está corriendo | Levantá Docker Desktop; Testcontainers lo necesita |
| `dotnet ef` no existe | Falta la herramienta global | `dotnet tool install --global dotnet-ef` |
