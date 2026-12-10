<div align="center">

<img src="frontend/public/favicon.svg" width="72" height="72" alt="">

# Plataforma Integral de Gestión Médica

**Turnos, agendas, historia clínica, encuestas e informes para clínicas.**
Una sola app web para pacientes, especialistas y administración, lista para instalar con Docker.

[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![PostgreSQL 18](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](compose.yaml)
[![Idiomas](https://img.shields.io/badge/idiomas-es%20%C2%B7%20en%20%C2%B7%20pt-0EA5E9)](frontend/src/app/core/i18n/messages)

[Empezar](#empezar-en-5-minutos) · [Funciones](#qué-hace) · [Capturas](#capturas) · [Configuración](#configurable-por-cada-clínica) · [Arquitectura](#arquitectura) · [Documentación](#documentación)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dashboard-patient-dark.png">
  <img src="docs/screenshots/dashboard-patient-light.png" alt="Inicio del paciente: próximo turno, accesos y resumen de turnos" width="100%">
</picture>

</div>

## Por qué

Una clínica chica o mediana suele repartir su día entre una agenda en papel, un WhatsApp y una planilla. Esta plataforma junta todo en un lugar:

- **El paciente** pide su turno solo, en cualquier momento, y ve su historia clínica.
- **El especialista** arma su agenda una vez y atiende con el registro clínico a mano.
- **La administración** aprueba profesionales, ve todos los turnos y mide cómo trabaja la clínica.

Cada clínica la adapta desde la propia app: nombre, logo, color, horarios, reglas de reserva y qué datos clínicos se cargan. Sin tocar código.

## Qué hace

<table>
<tr>
<td width="33%" valign="top">

### Paciente

- Registro con código de verificación por email
- Pedido de turno por pasos: especialidad, profesional, día y horario libre
- Cancelación con la anticipación que define la clínica
- Calificación y encuesta de satisfacción después de cada consulta
- Historia clínica completa, descargable en PDF
- Perfil con obra social e imágenes

</td>
<td width="33%" valign="top">

### Especialista

- Agenda semanal por especialidad, con ausencias (vacaciones, congresos)
- Aceptar, rechazar o cancelar turnos pedidos
- Finalizar la consulta con reseña y registro clínico: signos vitales, datos libres y campos propios de la clínica
- Lista de pacientes atendidos con su historia clínica
- Duración de turno propia por especialidad

</td>
<td width="33%" valign="top">

### Administración

- Alta de usuarios de cualquier rol y aprobación de especialistas
- Deshabilitar una cuenta cancela sus turnos futuros y avisa a la otra parte
- Todos los turnos de la clínica, con búsqueda y filtros
- Pedir turnos en nombre de un paciente (recepción)
- Informes: turnos por especialidad, por día, por estado, por médico, visitas, encuestas e ingresos al sistema. En Excel, PDF o imagen
- Configuración de la clínica

</td>
</tr>
</table>

**En todas las pantallas:** tema claro y oscuro, español, inglés y portugués, diseño para celular, cargas con skeletons (sin saltos de contenido) y acciones optimistas que se deshacen solas si el servidor dice que no. Los emails (verificación, turno pedido, aceptado, rechazado o cancelado, cuenta aprobada) salen con la marca de la clínica y en el idioma de cada persona.

## Capturas

Cada captura se ve en el tema de tu sistema (claro u oscuro).

<table>
<tr>
<td width="50%">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/welcome-dark.png">
  <img src="docs/screenshots/welcome-light.png" alt="Bienvenida con la marca de la clínica">
</picture>
<p align="center"><b>Bienvenida</b> con la marca de la clínica</p>
</td>
<td width="50%">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/login-dark.png">
  <img src="docs/screenshots/login-light.png" alt="Ingreso">
</picture>
<p align="center"><b>Ingreso</b>, con accesos rápidos en modo demo</p>
</td>
</tr>
<tr>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/booking-dark.png">
  <img src="docs/screenshots/booking-light.png" alt="Pedido de turno por pasos">
</picture>
<p align="center"><b>Pedir turno</b>: especialidad, profesional, día y horario</p>
</td>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/appointments-dark.png">
  <img src="docs/screenshots/appointments-light.png" alt="Lista de turnos">
</picture>
<p align="center"><b>Turnos</b> con búsqueda, filtros y acciones</p>
</td>
</tr>
<tr>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/schedule-dark.png">
  <img src="docs/screenshots/schedule-light.png" alt="Agenda semanal del especialista">
</picture>
<p align="center"><b>Agenda</b> semanal del especialista</p>
</td>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/history-dark.png">
  <img src="docs/screenshots/history-light.png" alt="Historia clínica">
</picture>
<p align="center"><b>Historia clínica</b>, exportable a PDF</p>
</td>
</tr>
<tr>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dashboard-admin-dark.png">
  <img src="docs/screenshots/dashboard-admin-light.png" alt="Inicio de la administración">
</picture>
<p align="center"><b>Inicio de la administración</b></p>
</td>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/reports-dark.png">
  <img src="docs/screenshots/reports-light.png" alt="Informes con gráficos">
</picture>
<p align="center"><b>Informes</b> con gráficos y descargas</p>
</td>
</tr>
<tr>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/settings-dark.png">
  <img src="docs/screenshots/settings-light.png" alt="Configuración de la clínica">
</picture>
<p align="center"><b>Configuración</b>: marca, horarios y reglas</p>
</td>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dashboard-patient-dark.png">
  <img src="docs/screenshots/dashboard-patient-light.png" alt="Inicio del paciente">
</picture>
<p align="center"><b>Inicio del paciente</b></p>
</td>
</tr>
</table>

### En el celular

<p align="center">
  <img src="docs/screenshots/mobile-dashboard-light.png" alt="Inicio en el celular" width="30%">
  &nbsp;
  <img src="docs/screenshots/mobile-booking-light.png" alt="Pedido de turno en el celular" width="30%">
  &nbsp;
  <img src="docs/screenshots/mobile-appointments-dark.png" alt="Turnos en el celular, tema oscuro" width="30%">
</p>

## Empezar en 5 minutos

Solo necesitás [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/tobiasesquivel/plataforma_integral_de_gestion_medica.git
cd plataforma_integral_de_gestion_medica
cp .env.example .env
```

Para probarla con datos de ejemplo, poné `DEMO_ENABLED=true` en `.env`. Después:

```bash
docker compose up --build -d
```

Abrí <http://localhost:8080>. Con la demo prendida, el ingreso muestra accesos rápidos a un paciente, un especialista y un admin (clave `Demo1234`), con 60 días de turnos, encuestas e informes cargados. Los emails se ven en Mailpit, <http://localhost:8025>.

Para instalarla en una clínica real, dejá `DEMO_ENABLED=false`, completá `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `POSTGRES_PASSWORD`, `PUBLIC_URL` y el servidor de correo (`SMTP_*`). La [guía de desarrollo](docs/development.md#todo-en-contenedores) explica cada variable.

## Configurable por cada clínica

Todo esto se cambia desde **Configuración**, con la app andando:

| Qué | Opciones |
|---|---|
| Marca | Nombre, lema, logo y color principal. La app y los emails los usan. |
| Contacto | Dirección, teléfono, email y web |
| Horario de atención | Por día de la semana. Ninguna agenda puede salir de él. |
| Región | Zona horaria (cualquier zona IANA) e idioma por defecto (es, en, pt) |
| Reglas de turnos | Duración mínima, cuántos días hacia adelante se reserva, anticipación para cancelar |
| Acceso | Registro abierto o cerrado para pacientes y para especialistas, verificación por email, aprobación de especialistas, captcha |
| Catálogos | Especialidades (con ícono y duración), obras sociales |
| Registro clínico | Campos propios: texto, número, rango 0 a 100 o sí/no |

Cada persona elige además su idioma y su tema (claro, oscuro o el del sistema).

## Arquitectura

Un **monolito modular**: un solo proceso ASP.NET Core 10, sin broker ni gateway, dividido en features que se comportan como módulos independientes. Cada feature es dueña de su schema en PostgreSQL y solo expone un contrato chico a las demás.

```text
Navegador ──► Angular 22 (nginx)
                 │  /api/v1  (cookie de sesión + token antiforgery)
                 ▼
          ASP.NET Core 10, un proceso
           ├─ Identity        cuentas, personas, sesiones, verificación, usuarios
           ├─ Catalog         especialidades, prestaciones, obras sociales
           ├─ Clinic          configuración de la clínica
           ├─ Scheduling      agendas, turnos, registro clínico, encuestas, informes
           ├─ Notifications   cola de emails (outbox) y envío por SMTP
           ├─ Files           imágenes
           └─ Health          liveness y readiness
                 ▼
          PostgreSQL 18, un schema por feature
```

Decisiones que sostienen la calidad del producto:

- **Sin carreras.** Un turno tomado dos veces choca contra un índice único; toda edición lleva versión (concurrencia optimista); todo alta acepta `Idempotency-Key`, así un doble clic no crea dos turnos.
- **Sin N+1.** Cada lista hace una consulta por página y pide los datos de otras features en lote. Un test de integración cuenta las consultas SQL.
- **Todo o nada.** Una conexión y una transacción por request, compartidas por todas las features. Registrar un especialista escribe cuenta, prestaciones, imágenes y email, o no escribe nada.
- **Sesión en el servidor.** Cookie `HttpOnly` con ticket en la base: cerrar sesión, deshabilitar una cuenta o cambiar la clave la corta al instante.
- **Frontend moderno.** Angular zoneless con signals y Signal Forms, Tailwind v4, View Transitions y curvas de resorte propias, con `prefers-reduced-motion` respetado.

El detalle está en [docs/architecture.md](docs/architecture.md) y el porqué de cada decisión en los [ADR](docs/adr/).

## Stack

| Capa | Tecnología |
|---|---|
| Backend | ASP.NET Core 10 (Minimal APIs), EF Core con Npgsql, FluentValidation, ErrorOr, Serilog, MailKit, ClosedXML |
| Base de datos | PostgreSQL 18 con `pg_trgm` para búsqueda |
| Frontend | Angular 22 zoneless, signals, Signal Forms, Tailwind CSS v4, gráficos SVG propios, jsPDF |
| Pruebas | xUnit v3 con Testcontainers (PostgreSQL real), Vitest, Playwright |
| Despliegue | Docker Compose: PostgreSQL, API, nginx con el frontend y Mailpit |

## Desarrollo

```bash
docker compose up -d db mailpit                  # base y correo
dotnet run --project backend/Hosts/Monolith      # API en :8080, con demo
cd frontend && npm install && npm start          # web en :4300
```

Verificación completa (build, tests de integración, formato, build y tests del frontend):

```bash
node tools/verify.mjs          # agregá --e2e para correr Playwright
```

En desarrollo, la referencia interactiva de la API está en <http://localhost:8080/api/docs>. Todo lo demás (migraciones, cuentas de la demo, problemas comunes) está en [docs/development.md](docs/development.md).

## Documentación

| Documento | Qué tiene |
|---|---|
| [docs/development.md](docs/development.md) | Levantar, verificar, migrar y resolver problemas comunes |
| [docs/architecture.md](docs/architecture.md) | Dónde vive cada pieza y cómo se hablan las features |
| [docs/api.md](docs/api.md) | El contrato HTTP completo |
| [docs/conventions.md](docs/conventions.md) | Cómo se escribe el código, backend y frontend |
| [DESIGN.md](DESIGN.md) | Sistema de diseño: color, tipografía, movimiento, componentes |
| [CONTEXT.md](CONTEXT.md) | Vocabulario del dominio en español y su nombre en código |
| [docs/adr/](docs/adr/) | Decisiones de arquitectura |
| [docs/decisions.tsv](docs/decisions.tsv) | Decisiones chicas de diseño, una por fila |

## Contribuir

El repo está preparado para trabajar con personas y con agentes de IA a la vez. Antes de tocar código, leé [AGENTS.md](AGENTS.md): reglas de trabajo, qué leer y cómo verificar. Dos guías paso a paso:

- [agregar-feature](.agents/skills/agregar-feature/SKILL.md): sumar un endpoint, una pantalla o una feature completa.
- [verificar-clinica](.agents/skills/verificar-clinica/SKILL.md): probar la app en el navegador como un usuario real.

Un cambio de contrato HTTP lleva backend, frontend, [docs/api.md](docs/api.md) y tests en el mismo commit. Ningún cambio se da por terminado sin la salida de `node tools/verify.mjs`.

## Licencia

El repositorio todavía no tiene licencia. Hasta que la tenga, el código es de su autor y no se puede reutilizar sin permiso.
