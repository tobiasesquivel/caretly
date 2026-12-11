# Caretly

Instrucciones para agentes de IA que trabajan en este repo. `CLAUDE.md` importa este archivo: es la única fuente. Si una regla cambia, cambia acá.

## Qué es

**Caretly** es un producto para clínicas: turnos, agenda de profesionales, historia clínica, encuestas, informes y configuración de la clínica. Lo usan tres roles: paciente, especialista y administrador.

Caretly es la marca que ve la gente (README, título de la app, pie de la bienvenida). Adentro del código el nombre interno sigue siendo `Clinica` (namespaces `Clinica.*`, base `clinica`, claves `clinica.*` del navegador): no lo cambies sin un ADR ([decisión](docs/decisions.tsv) del 2026-12-11).

- **Backend:** ASP.NET Core 10, monolito modular, PostgreSQL. Vertical slices dentro de features que funcionan como módulos profundos ([ADR-0001](docs/adr/0001-monolito-modular-sin-bus.md), [ADR-0002](docs/adr/0002-vertical-slices-y-modulos-profundos.md)). Sin broker, sin gateway: un solo proceso.
- **Frontend:** Angular 22 zoneless con signals, Signal Forms y Tailwind v4 ([ADR-0004](docs/adr/0004-frontend-angular-signals-tailwind.md)). Diseño blanco primero con azul clínico, tema oscuro opcional ([DESIGN.md](DESIGN.md)).
- **Origen:** la arquitectura sale del template de Tobi, [full-stack-template](https://github.com/tobiasesquivel/full-stack-template), adaptado: sin RabbitMQ, sin Wolverine, sin gateway ni procesos propios.

## Qué leer antes de tocar código

| Archivo | Para qué |
|---|---|
| [CONTEXT.md](CONTEXT.md) | Vocabulario del dominio: cada término en español y su nombre en código. Usá esos nombres. |
| [docs/architecture.md](docs/architecture.md) | Dónde vive cada pieza, qué feature es dueña de qué dato y cómo se hablan las features. |
| [docs/conventions.md](docs/conventions.md) | Reglas para escribir código, backend y frontend. |
| [docs/api.md](docs/api.md) | El contrato HTTP completo. Backend y frontend lo cumplen igual. |
| [DESIGN.md](DESIGN.md) | Sistema de diseño: colores, tipografía, movimiento, componentes y reglas de UX. |
| [docs/adr/](docs/adr/) | Decisiones de arquitectura con su porqué. |
| [docs/decisions.tsv](docs/decisions.tsv) | Decisiones chicas de diseño, una por fila. |
| [docs/development.md](docs/development.md) | Cómo levantar todo, migraciones, datos de demo y problemas comunes. |
| [docs/requisitos/enunciado-tp-clinica-online.pdf](docs/requisitos/enunciado-tp-clinica-online.pdf) | De dónde salieron los primeros requisitos. Es historia: el producto ya no es un trabajo práctico (abajo). |

## Permisos que dio Tobi

- 2026-12-09, Tobi: "no me preguntes nada, trabajas autonomo, definis vos todas las decisiones." Vale para este repo: el agente elige herramientas, librerías y diseño con su recomendación, y anota cada decisión en `docs/decisions.tsv` (o en un ADR si cambia la arquitectura). No frena a preguntar.
- 2026-12-09, Tobi: "busca las mejores practicas para hacer todo y trabaja autonomo." Antes de una decisión de diseño no trivial, el agente consulta fuentes primarias o las skills de UI instaladas y deja el porqué escrito.
- 2026-12-09, Tobi: "esto ya no es mas un tp, es un proyecto real". Cada decisión se toma pensando en una clínica que lo usa en producción: lo que el enunciado pedía para aprobar (accesos rápidos, captcha, datos de prueba) existe como opción configurable, apagada o encendida según convenga a una clínica real.
- Lo irreversible sigue pidiendo confirmación: force-push a `main`, borrar datos de un entorno real, publicar algo afuera.

## Reglas de trabajo

1. **Un cambio de contrato HTTP va completo.** Backend, frontend, [docs/api.md](docs/api.md) y tests en el mismo commit.
2. **Ningún cambio cierra sin evidencia.** Reportá cada etapa de la verificación por separado: `PASS`, `FAIL` o `NOT_RUN`. Nunca un "anda" global.
3. **No cambies un test para tapar una falla.** Cambialo solo si el comportamiento esperado cambió, y decilo.
4. **Una feature solo usa el `Contracts/` de otra.** Nunca su base, su `Domain` ni sus slices. Detalle en [docs/architecture.md](docs/architecture.md).
5. **Sin comentarios en el código.** El porqué va en un ADR, en `docs/` o en el commit. Excepción: migraciones generadas.
6. **Un archivo, un tipo.** En C# y en TypeScript. Un tipo auxiliar privado puede quedar en el archivo de quien lo usa.
7. **Nada de layout shift ni spinners de página.** Las cargas usan skeletons con el tamaño final; las acciones usan UI optimista con reversión ([DESIGN.md](DESIGN.md), "Estados y UX").
8. **Sin N+1.** Una lista hace una consulta para su página y, si muestra datos de otra feature, una llamada en lote a su contrato. Los tests de integración lo vigilan.
9. **Toda decisión de diseño se anota** en `docs/decisions.tsv` con fecha, decisión y porqué.
10. **Commits y PRs llevan solo la autoría de Tobi.** Sin trailers `Co-Authored-By` ni líneas "Generated with".

## Trabajo en paralelo con varios agentes

El repo está armado para que varios agentes trabajen a la vez sin pisarse:

- **Backend:** cada feature es una carpeta `backend/Features/<Feature>/`. El host descubre cada `<Feature>Feature` solo, así que una feature nueva no toca archivos compartidos.
- **Frontend:** cada feature es una carpeta `frontend/src/app/features/<feature>/` con su `index.ts` y su `<feature>.routes.ts`. `app.routes.ts` ya compone todas las rutas.
- **Contratos entre features:** viven en `Contracts/` y en [docs/api.md](docs/api.md). Si tu trabajo necesita cambiar un contrato ajeno, hacelo en un commit aparte y avisalo en tu reporte.
- **Un agente por feature vertical** (backend + frontend + tests de esa feature). Así el contrato HTTP cambia completo (regla 1).

Para sumar una feature o una slice seguí la skill [agregar-feature](.agents/skills/agregar-feature/SKILL.md). Para probar la app en el navegador como un usuario, la skill [verificar-clinica](.agents/skills/verificar-clinica/SKILL.md).

## Comandos

Desde la raíz del repo. La guía completa está en [docs/development.md](docs/development.md).

| Qué | Comando |
|---|---|
| Base de datos y correo de desarrollo | `docker compose up -d db mailpit` |
| Backend (puerto 8080) | `dotnet run --project backend/Hosts/Monolith` |
| Frontend (puerto 4300) | `cd frontend && npm start` |
| Todo en contenedores | `docker compose up --build -d` |
| Verificación completa | `node tools/verify.mjs` |

## Verificación

`node tools/verify.mjs` corre, en orden y con un `PASS`/`FAIL` por etapa:

1. `backend-build`: `dotnet build` del backend.
2. `backend-tests`: tests de integración con PostgreSQL real (Testcontainers; necesita Docker).
3. `frontend-format`: Prettier.
4. `frontend-build`: build de producción de Angular.
5. `frontend-tests`: Vitest.
6. `e2e` (solo con `--e2e`): Playwright contra una copia propia de la app que levanta y baja sola: base y Mailpit descartables (`docker compose -p clinica-e2e`, necesita Docker), API en 8151 y web en 4351. No usa ni frena la app de desarrollo ni escribe en su base. Igual corre solo desde `frontend` con `npm run e2e`.

Un cambio de UI además se prueba en el navegador con la skill `verificar-clinica`: capturas en `artifacts/` y, si hay movimiento, una medición de frames.
