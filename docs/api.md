# Contrato HTTP

Prefijo de todas las rutas: `/api/v1`. Backend y frontend cumplen este archivo igual; un cambio acá va con su backend, su frontend y sus tests ([AGENTS.md](../AGENTS.md), regla 1).

## Reglas comunes

- **JSON** en camelCase. Los enums viajan como texto en camelCase (`"pending"`, `"specialist"`).
- **Fechas:** un instante es ISO 8601 en UTC (`"2026-12-10T12:30:00Z"`). Una fecha local es `"2026-12-10"`. Una hora local es `"09:30"`. Los días de la semana van de `0` (domingo) a `6` (sábado).
- **Sesión:** cookie `clinica.session`. Toda escritura manda `X-XSRF-TOKEN` (Angular lo hace solo con la cookie `XSRF-TOKEN`).
- **Errores:** `application/problem+json` con `status`, `title`, `detail` y `code` (por ejemplo `Appointment.SlotTaken`). Un 400 de validación trae además `errors: { campo: [mensajes] }` y `code: "Validation.Failed"`. `401` = sin sesión. `403` = sin permiso. `404` = no existe o no es tuyo. `409` = conflicto (versión vieja o dato tomado). `429` = demasiados intentos, con `Retry-After`.
- **Listas paginadas:** `?cursor=&limit=` (limit 1 a 100, por defecto 20). Respuesta `{ "items": [...], "nextCursor": "..." | null }`.
- **Altas idempotentes:** todo `POST` que crea algo acepta `Idempotency-Key: <uuid>`. Un reintento con la misma clave devuelve la misma respuesta y `Idempotent-Replayed: true`.
- **Ediciones:** llevan `version` en el cuerpo. Si no coincide con la guardada: `409` con code `<Entidad>.Conflict`. Toda respuesta de un recurso editable trae su `version`.
- **Exportar:** los informes y la lista de usuarios aceptan `?format=xlsx` y responden un Excel.
- **Captcha:** donde se pide, va como `captcha: { "token": "...", "answer": "12" }` (o los campos `captchaToken` y `captchaAnswer` en un formulario multipart). Si la clínica lo tiene apagado, se ignora.

## Identity (`Features/Identity`)

| Método y ruta | Quién | Cuerpo | Respuesta |
|---|---|---|---|
| `GET /auth/csrf` | cualquiera | — | `204`, deja la cookie `XSRF-TOKEN` |
| `GET /auth/captcha` | cualquiera | — | `{ token, question }` (`question` como `"7 + 5"`) |
| `POST /auth/register` | cualquiera | multipart, ver abajo | `201 RegistrationResponse` |
| `POST /auth/login` | cualquiera | `{ email, password }` | `200 MeResponse`; `401 Auth.InvalidCredentials`; `403 Auth.EmailNotVerified`, `Auth.PendingApproval` o `Auth.Disabled` |
| `POST /auth/logout` | con sesión | — | `204` |
| `GET /auth/session` | cualquiera | — | `200 { me: MeResponse \| null }` (lo usa el frontend al arrancar, sin 401) |
| `GET /auth/me` | con sesión | — | `200 MeResponse` |
| `POST /auth/verification/resend` | cualquiera | `{ email }` | `202` siempre (no revela si existe); `429` si pasaron menos de 30 s |
| `POST /auth/verification/confirm` | cualquiera | `{ email, code }` | `200 RegistrationResponse`; `400 Auth.InvalidCode` |
| `POST /auth/password/forgot` | cualquiera | `{ email }` | `202` siempre |
| `POST /auth/password/reset` | cualquiera | `{ email, code, newPassword }` | `204`; `400 Auth.InvalidCode` |
| `PUT /auth/me/password` | con sesión | `{ currentPassword, newPassword }` | `204`; `400 Auth.WrongPassword` |
| `PUT /auth/me/language` | con sesión | `{ language: "es" \| "en" \| "pt" }` | `204` |
| `GET /auth/demo-accounts` | cualquiera | — | `200 DemoAccountResponse[]`; `404` si la demo está apagada |
| `POST /users` | admin | multipart como el registro, con `role` que acepta `admin` y sin captcha | `201 UserRowResponse` (cuenta activa y verificada) |
| `PUT /users/{id}/status` | admin | `{ status: "active" \| "disabled" }` | `200 UserRowResponse`; habilitar a un especialista pendiente es pasarlo a `active` |
| `GET /reports/logins` | admin | `?from=&to=&cursor=&limit=&format=` | `Page<LoginEventResponse>` o Excel |

**Registro (multipart):** `role` (`patient` o `specialist`), `firstName`, `lastName`, `nationalId` (7 a 9 dígitos), `birthDate`, `email`, `password` (mínimo 8, con letra y número), `language`, `captchaToken`, `captchaAnswer`, `avatar` (imagen, obligatoria). Paciente: `insuranceId`, `insuranceNumber` (opcional) y `secondImage` (obligatoria). Especialista: `specialties` (JSON `[{ "specialtyId": "..." }]` o `[{ "name": "Nueva" }]` para sumar una que no está), `bio` (opcional).

- `RegistrationResponse`: `{ status: "active" | "pendingVerification" | "pendingApproval", email, me: MeResponse | null }`. Con `active` la sesión queda abierta.
- `MeResponse`: `{ id, email, role, status, language, firstName, lastName, fullName, avatarUrl }`.
- `DemoAccountResponse`: `{ email, password, role, fullName, avatarUrl }`.
- `LoginEventResponse`: `{ id, occurredAt, email, fullName, role, succeeded, ipAddress, userAgent }`.

## Directory (`Features/Directory`)

| Método y ruta | Quién | Cuerpo | Respuesta |
|---|---|---|---|
| `GET /specialties` | cualquiera | `?includeInactive=true` (solo admin) | `SpecialtyResponse[]` |
| `POST /specialties` | admin | `{ name, description, icon, defaultMinutes }` | `201 SpecialtyResponse` |
| `PUT /specialties/{id}` | admin | `{ name, description, icon, defaultMinutes, isActive, version }` | `200 SpecialtyResponse` |
| `GET /insurances` | cualquiera | `?includeInactive=true` (solo admin) | `InsuranceResponse[]` |
| `POST /insurances` | admin | `{ name }` | `201 InsuranceResponse` |
| `PUT /insurances/{id}` | admin | `{ name, isActive, version }` | `200 InsuranceResponse` |
| `GET /people/me` | con sesión | — | `ProfileResponse` |
| `PUT /people/me` | con sesión | `{ firstName, lastName, phone, birthDate, insuranceId, insuranceNumber, bio, version }` | `ProfileResponse` |
| `PUT /people/me/images/{slot}` | con sesión | multipart `file`; `slot` = `avatar` o `second` | `ProfileResponse` |
| `PUT /people/me/specialties` | especialista | `{ items: [{ specialtyId, minutes }], version }` | `ProfileResponse` |
| `GET /specialists` | con sesión | `?specialtyId=` | `SpecialistCardResponse[]` (solo cuentas activas) |
| `GET /users` | admin | `?role=&status=&q=&cursor=&limit=&format=` | `Page<UserRowResponse>` o Excel |
| `GET /users/{id}` | admin | — | `UserDetailResponse` |
| `GET /reports/specialists-by-specialty` | admin | `?format=` | `ChartPoint[]` o Excel |

- `SpecialtyResponse`: `{ id, name, description, icon, defaultMinutes, isActive, specialistCount, version }`. `icon` es una clave del set de íconos del frontend (`heart`, `baby`, `eye`, `ear`, `bone`, `brain`, `tooth`, `skin`, `stethoscope`, `lungs`, `pill`, `activity`).
- `InsuranceResponse`: `{ id, name, isActive, version }`.
- `ProfileResponse`: `{ id, role, email, firstName, lastName, fullName, nationalId, birthDate, age, phone, avatarUrl, secondImageUrl, insurance: { id, name } | null, insuranceNumber, bio, specialties: [{ specialtyId, name, icon, minutes }], version }`.
- `SpecialistCardResponse`: `{ id, fullName, avatarUrl, bio, specialties: [{ specialtyId, name, icon, minutes }] }`.
- `UserRowResponse`: `{ id, role, status, fullName, email, nationalId, avatarUrl, createdAt, specialties: string[], insurance: string | null }`.
- `UserDetailResponse`: `ProfileResponse` más `{ status, createdAt, lastLoginAt }`.
- `ChartPoint`: `{ label, value }`.

## Clinic (`Features/Clinic`)

| Método y ruta | Quién | Cuerpo | Respuesta |
|---|---|---|---|
| `GET /clinic` | cualquiera | — | `ClinicResponse` |
| `PUT /clinic` | admin | `ClinicResponse` sin `logoUrl` ni `demoEnabled` | `200 ClinicResponse`; `400 Clinic.InvalidHours` |
| `PUT /clinic/logo` | admin | multipart `file` | `200 ClinicResponse` |
| `DELETE /clinic/logo` | admin | — | `200 ClinicResponse` |

`ClinicResponse`: `{ name, tagline, logoUrl, brandColor ("#0A6CF1"), address, phone, email, website, timeZone, defaultLanguage, openingHours: [{ day, isOpen, opens, closes }] (7 filas), minAppointmentMinutes, bookingWindowDays, cancellationNoticeHours, allowPatientRegistration, allowSpecialistRegistration, requireEmailVerification, requireSpecialistApproval, captchaEnabled, demoEnabled, version }`.

## Scheduling (`Features/Scheduling`)

| Método y ruta | Quién | Cuerpo | Respuesta |
|---|---|---|---|
| `GET /schedules/me` | especialista | — | `ScheduleResponse` |
| `PUT /schedules/me` | especialista | `{ windows: [{ day, starts, ends, specialtyId }], timeOff: [{ from, to, note }], version }` | `200 ScheduleResponse`; `400 Schedule.OutsideOpeningHours`, `Schedule.Overlap`, `Schedule.SpecialtyNotOffered` |
| `GET /specialists/{id}/slots` | con sesión | `?specialtyId=` | `SlotsResponse` |
| `POST /appointments` | paciente o admin | `{ specialistId, specialtyId, startsAt, patientId (solo admin), captcha }` | `201 AppointmentResponse`; `409 Appointment.SlotTaken`; `400 Appointment.SlotUnavailable` |
| `GET /appointments` | con sesión | `?view=upcoming\|past\|all&status=&specialtyId=&specialistId=&patientId=&q=&cursor=&limit=` | `Page<AppointmentResponse>` |
| `GET /appointments/summary` | con sesión | — | `AppointmentSummaryResponse` |
| `GET /appointments/{id}` | con sesión | — | `AppointmentResponse` |
| `POST /appointments/{id}/accept` | especialista | `{ version }` | `AppointmentResponse` |
| `POST /appointments/{id}/reject` | especialista | `{ reason, version }` | `AppointmentResponse` |
| `POST /appointments/{id}/cancel` | paciente, especialista o admin | `{ reason, version }` | `AppointmentResponse`; `400 Appointment.TooLateToCancel` |
| `POST /appointments/{id}/complete` | especialista | `{ review, record, version }` | `AppointmentResponse`; `400 Appointment.NotStartedYet` |
| `POST /appointments/{id}/rating` | paciente | `{ stars, comment, version }` | `AppointmentResponse` |
| `POST /appointments/{id}/survey` | paciente | `{ survey, version }` | `AppointmentResponse` |
| `GET /patients` | especialista | `?q=&cursor=&limit=` | `Page<PatientSummaryResponse>` |
| `GET /patients/me/history` | paciente | — | `ClinicalHistoryResponse` |
| `GET /patients/{id}/history` | admin, o especialista que lo atendió | — | `ClinicalHistoryResponse` |
| `GET /record-fields` | con sesión | `?includeInactive=true` (solo admin) | `RecordFieldResponse[]` |
| `POST /record-fields` | admin | `{ label, kind, min, max, unit }` | `201 RecordFieldResponse` |
| `PUT /record-fields/{id}` | admin | `{ label, kind, min, max, unit, isActive, order, version }` | `200 RecordFieldResponse` |
| `GET /reports/{kind}` | admin | `?from=&to=&format=` | ver abajo |

Reglas de transición (el servidor las aplica y las refleja en `allowedActions`):

| Acción | Quién | Desde |
|---|---|---|
| `accept` | el especialista del turno | `pending` |
| `reject` | el especialista del turno | `pending` |
| `cancel` | el paciente del turno | `pending` o `accepted`, con la anticipación de `cancellationNoticeHours` |
| `cancel` | el especialista del turno | `pending` |
| `cancel` | admin | `pending` o `accepted` |
| `complete` | el especialista del turno | `accepted`, desde la hora de inicio |
| `rate` | el paciente del turno | `completed`, sin calificación |
| `survey` | el paciente del turno | `completed` con reseña, sin encuesta |
| `viewReview` | quien ve el turno | cuando hay reseña, motivo de cancelación o de rechazo |

- `ScheduleResponse`: `{ windows: [{ id, day, starts, ends, specialtyId }], timeOff: [{ id, from, to, note }], version }`.
- `SlotsResponse`: `{ specialistId, specialtyId, minutes, days: [{ date, slots: [{ startsAt, available }] }] }`. Cubre desde hoy hasta `bookingWindowDays`; un día sin franjas no aparece.
- `AppointmentResponse`: `{ id, status, startsAt, endsAt, specialty: { id, name, icon }, specialist: { id, fullName, avatarUrl }, patient: { id, fullName, avatarUrl }, cancellation: { reason, by, at } | null, rejection: { reason, at } | null, review, record: ClinicalRecordResponse | null, rating: { stars, comment, at } | null, survey: SurveyResponse | null, createdAt, version, allowedActions: string[] }`.
- `ClinicalRecordResponse` (y el `record` del cuerpo de `complete`): `{ heightCm, weightKg, temperatureC, bloodPressure ("120/80"), extras: [{ key, value }] (máximo 3), fields: [{ fieldId, label, kind, unit, value }] }`. En el cuerpo, `fields` lleva solo `{ fieldId, value }`; `value` es texto, número o booleano según `kind`.
- `SurveyResponse` (y el `survey` del cuerpo): `{ overall (1 a 5), punctuality ("early" | "onTime" | "late"), highlights (subconjunto de "kindness", "clarity", "cleanliness", "facilities", "punctuality"), recommendScore (0 a 10), comment }`.
- `AppointmentSummaryResponse`: `{ counts: { pending, accepted, completed, cancelled, rejected }, next: AppointmentResponse | null, needsAttention: number }`. `needsAttention` es, para el paciente, turnos realizados sin calificar; para el especialista, turnos pendientes de aceptar; para el admin, turnos pendientes de toda la clínica.
- `PatientSummaryResponse`: `{ id, fullName, avatarUrl, visits, lastVisitAt, recent: [{ appointmentId, startsAt, specialtyName }] (hasta 3) }`.
- `ClinicalHistoryResponse`: `{ patient: { id, fullName, avatarUrl, nationalId, birthDate, insurance }, entries: [{ appointmentId, startsAt, specialty: { id, name, icon }, specialist: { id, fullName }, review, record }] }`.
- `RecordFieldResponse`: `{ id, label, kind ("text" | "number" | "range" | "boolean"), min, max, unit, isActive, order, version }`.

Informes (`kind`): `appointments-by-specialty`, `appointments-by-status`, `requested-by-specialist`, `completed-by-specialist`, `patients-by-specialty` responden `ChartPoint[]`; `appointments-by-day` y `visits` responden `[{ date, value }]`; `survey` responde `{ responses, averageOverall, averageRecommend, overall: ChartPoint[], punctuality: ChartPoint[], highlights: ChartPoint[], comments: [{ at, comment, specialistName }] }`. `from` y `to` son fechas locales; por defecto los últimos 30 días.

## Files (`Features/Files`)

| Método y ruta | Quién | Respuesta |
|---|---|---|
| `GET /files/{id}` | cualquiera con el id | la imagen, con `Cache-Control: public, max-age=31536000, immutable` |

## Health (`Features/Health`)

| Método y ruta | Respuesta |
|---|---|
| `GET /health/live` | `200 { status: "healthy" }` |
| `GET /health/ready` | `200` si la base responde y no hay migraciones pendientes; si no, `503` |
