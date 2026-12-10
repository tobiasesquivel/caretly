# Vocabulario del dominio

Cada término de la clínica, su nombre en código y lo que significa. El código va en inglés; la interfaz habla español (con traducción a inglés y portugués). Usá siempre el mismo nombre para la misma cosa.

## Personas y acceso

| Término | En código | Qué es |
|---|---|---|
| Cuenta | `Account` | Quién entra y quién es: email, contraseña, rol, estado, idioma y los datos de la persona. La guarda Identity. |
| Rol | `Role` | `Patient`, `Specialist` o `Admin`. Una cuenta tiene un solo rol. |
| Estado de cuenta | `AccountStatus` | `PendingVerification` (falta confirmar el email), `PendingApproval` (especialista esperando que un admin lo habilite), `Active` o `Disabled`. |
| Sesión | `Session` | Una entrada abierta. Vive en el servidor; el navegador solo tiene la cookie. Se abre (`open`), se restaura (`restore`) y se cierra (`close`). |
| Código de verificación | `VerificationCode` | Seis dígitos que llegan por email para confirmar la cuenta o cambiar la contraseña. Vence a los 15 minutos. |
| Captcha | `Captcha` | Desafío propio (una cuenta simple firmada por el servidor) que piden el registro y la reserva de turnos si la clínica lo tiene activo. |
| Ingreso | `LoginEvent` | Registro de cada intento de entrar: quién, cuándo, desde dónde y si salió bien. Alimenta el informe "log de ingresos". |
| Persona | `PersonSummary` | Los datos de quien usa el sistema: nombre, apellido, DNI, fecha de nacimiento, teléfono, imágenes, obra social y bio. Viven en la misma fila que la cuenta (Identity); otras features los leen en lote como `PersonSummary`. |
| Paciente | `Patient` | Persona con rol `Patient`. Tiene obra social y dos imágenes de perfil. |
| Especialista | `Specialist` | Profesional de la salud. Ofrece una o más especialidades y tiene agenda. |
| Administrador | `Admin` | Gestiona usuarios, turnos, informes y la configuración de la clínica. |

## Catálogos

| Término | En código | Qué es |
|---|---|---|
| Especialidad | `Specialty` | Rama médica (Cardiología, Pediatría). Tiene duración de turno por defecto e ícono. |
| Prestación | `SpecialistOffering` | Que un especialista atiende una especialidad, con su duración de turno propia (mínimo la de la clínica, máximo 240 minutos). En los contratos viaja como `OfferingInfo`. La guarda Catalog, junto con especialidades y obras sociales. |
| Obra social | `Insurance` | Cobertura de salud del paciente. "Particular" es la que significa sin cobertura. |

## Agenda y turnos

| Término | En código | Qué es |
|---|---|---|
| Agenda | `Schedule` | La disponibilidad semanal de un especialista más sus ausencias. Una por especialista. |
| Franja | `AvailabilityWindow` | Un tramo de la agenda: día de la semana, hora de inicio y de fin, y especialidad que atiende en ese tramo. |
| Ausencia | `TimeOff` | Días en que el especialista no atiende (vacaciones, congreso). |
| Horario libre | `Slot` | Un inicio posible de turno, calculado de la agenda menos los turnos tomados. No se guarda. |
| Turno | `Appointment` | Una cita entre paciente y especialista para una especialidad, a una hora. |
| Estado del turno | `AppointmentStatus` | `Pending` (pedido), `Accepted` (aceptado por el especialista), `Completed` (realizado), `Cancelled` (cancelado, con motivo), `Rejected` (rechazado por el especialista, con motivo) o `NoShow` (ausente: el paciente no vino). |
| Confirmación de asistencia | `ConfirmedAt` | El paciente avisa que va a venir. No cambia el estado del turno; el especialista y la recepción la ven. |
| Recordatorio | `AppointmentReminders` | Email que recibe el paciente `ReminderHours` horas antes del turno para confirmar o cancelar. Uno por turno. |
| Llegada | `ArrivedAt` (acción `CheckIn`) | La recepción (admin) o el especialista registra que el paciente llegó a la clínica. Un turno con llegada ya no se puede marcar ausente. |
| Ausente | `NoShow` | El paciente no vino. Lo marca el especialista o el admin desde la hora de inicio. |
| Reseña | `Review` | Lo que escribe el especialista al finalizar: resumen de la consulta y diagnóstico. |
| Registro clínico | `ClinicalRecord` | Los datos que carga el especialista al finalizar: altura, peso, temperatura, presión, hasta tres datos libres (clave y valor) y los campos que configuró la clínica. |
| Campo clínico | `RecordField` | Un campo extra del registro clínico que define el admin: texto, número, rango 0 a 100 o sí/no. |
| Historia clínica | `ClinicalHistory` | Todos los registros clínicos de un paciente, en orden. No es una tabla: es la lectura de sus turnos realizados. |
| Calificación | `Rating` | Estrellas (1 a 5) y comentario del paciente sobre la atención. Una por turno realizado. |
| Encuesta | `SurveyAnswers` | Encuesta de satisfacción del paciente: estrellas, una opción, varias opciones, un rango y un texto. Una por turno realizado con reseña. |

## Clínica

| Término | En código | Qué es |
|---|---|---|
| Configuración de la clínica | `ClinicSettings` | Nombre, logo, color de marca, contacto, horario de atención, zona horaria, idioma por defecto y reglas (duración mínima de turno, días para reservar, anticipación para cancelar, horas antes del recordatorio, qué registros se permiten, captcha). Una sola fila. |
| Horario de atención | `OpeningDay` (lista de 7) | Para cada día de la semana: cerrado, o hora de apertura y de cierre. Ninguna franja de agenda puede salir de él. |
| Ventana de reserva | `BookingWindowDays` | Cuántos días hacia adelante se puede pedir un turno. Por defecto 15. |

## Otros

| Término | En código | Qué es |
|---|---|---|
| Archivo | `StoredFile` | Una imagen subida (avatar, imagen de paciente, logo). Vive en la base. |
| Correo | `EmailMessage` | Un email pendiente o enviado. Se escribe en la misma transacción que el hecho que lo dispara y lo manda un proceso en segundo plano. |
| Informe | `Report` | Una lectura agregada para el admin (turnos por especialidad, por día, por médico, encuestas, ingresos). Se ve como gráfico y se descarga en Excel, PDF o imagen. |
