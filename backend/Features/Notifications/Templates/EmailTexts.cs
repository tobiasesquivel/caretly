using Clinica.Features.Notifications.Contracts;

namespace Clinica.Features.Notifications.Templates;

internal static class EmailTexts
{
    public static (string Subject, string Heading, string Body, string? Highlight) For(EmailTemplate template, string language) =>
        (template, language) switch
        {
            (EmailTemplate.VerificationCode, "en") => ("Your verification code", "Confirm your email", "Hi {name}, enter this code to finish creating your account. It expires in 15 minutes.", "{code}"),
            (EmailTemplate.VerificationCode, "pt") => ("Seu código de verificação", "Confirme seu email", "Olá {name}, digite este código para terminar de criar sua conta. Ele vence em 15 minutos.", "{code}"),
            (EmailTemplate.VerificationCode, _) => ("Tu código de verificación", "Confirmá tu email", "Hola {name}, ingresá este código para terminar de crear tu cuenta. Vence en 15 minutos.", "{code}"),

            (EmailTemplate.PasswordReset, "en") => ("Reset your password", "Reset your password", "Hi {name}, use this code to choose a new password. It expires in 15 minutes. If you did not ask for it, ignore this email.", "{code}"),
            (EmailTemplate.PasswordReset, "pt") => ("Redefina sua senha", "Redefina sua senha", "Olá {name}, use este código para escolher uma nova senha. Ele vence em 15 minutos. Se você não pediu, ignore este email.", "{code}"),
            (EmailTemplate.PasswordReset, _) => ("Cambiá tu contraseña", "Cambiá tu contraseña", "Hola {name}, usá este código para elegir una contraseña nueva. Vence en 15 minutos. Si no lo pediste, ignorá este email.", "{code}"),

            (EmailTemplate.AccountApproved, "en") => ("Your account is ready", "Welcome to {clinic}", "Hi {name}, an administrator enabled your account. You can sign in now.", null),
            (EmailTemplate.AccountApproved, "pt") => ("Sua conta está pronta", "Bem-vindo a {clinic}", "Olá {name}, um administrador habilitou sua conta. Você já pode entrar.", null),
            (EmailTemplate.AccountApproved, _) => ("Tu cuenta ya está habilitada", "Te damos la bienvenida a {clinic}", "Hola {name}, un administrador habilitó tu cuenta. Ya podés ingresar.", null),

            (EmailTemplate.SpecialistPendingApproval, "en") => ("A specialist is waiting for approval", "New specialist", "{name} signed up as a specialist ({specialties}) and is waiting for your approval in Users.", null),
            (EmailTemplate.SpecialistPendingApproval, "pt") => ("Um especialista aguarda aprovação", "Novo especialista", "{name} se cadastrou como especialista ({specialties}) e aguarda sua aprovação em Usuários.", null),
            (EmailTemplate.SpecialistPendingApproval, _) => ("Un especialista espera tu aprobación", "Nuevo especialista", "{name} se registró como especialista ({specialties}) y espera tu aprobación en Usuarios.", null),

            (EmailTemplate.AppointmentRequested, "en") => ("New appointment request", "New appointment request", "{patient} requested a {specialty} appointment.", "{when}"),
            (EmailTemplate.AppointmentRequested, "pt") => ("Nova solicitação de consulta", "Nova solicitação de consulta", "{patient} solicitou uma consulta de {specialty}.", "{when}"),
            (EmailTemplate.AppointmentRequested, _) => ("Nuevo turno para confirmar", "Nuevo turno para confirmar", "{patient} pidió un turno de {specialty}.", "{when}"),

            (EmailTemplate.AppointmentAccepted, "en") => ("Your appointment is confirmed", "Appointment confirmed", "{specialist} confirmed your {specialty} appointment.", "{when}"),
            (EmailTemplate.AppointmentAccepted, "pt") => ("Sua consulta foi confirmada", "Consulta confirmada", "{specialist} confirmou sua consulta de {specialty}.", "{when}"),
            (EmailTemplate.AppointmentAccepted, _) => ("Tu turno está confirmado", "Turno confirmado", "{specialist} confirmó tu turno de {specialty}.", "{when}"),

            (EmailTemplate.AppointmentRejected, "en") => ("Your appointment was declined", "Appointment declined", "{specialist} could not take your {specialty} appointment. Reason: {reason}", "{when}"),
            (EmailTemplate.AppointmentRejected, "pt") => ("Sua consulta foi recusada", "Consulta recusada", "{specialist} não pôde atender sua consulta de {specialty}. Motivo: {reason}", "{when}"),
            (EmailTemplate.AppointmentRejected, _) => ("Tu turno fue rechazado", "Turno rechazado", "{specialist} no puede atender tu turno de {specialty}. Motivo: {reason}", "{when}"),

            (EmailTemplate.AppointmentCancelled, "en") => ("Appointment cancelled", "Appointment cancelled", "The {specialty} appointment with {other} was cancelled. Reason: {reason}", "{when}"),
            (EmailTemplate.AppointmentCancelled, "pt") => ("Consulta cancelada", "Consulta cancelada", "A consulta de {specialty} com {other} foi cancelada. Motivo: {reason}", "{when}"),
            (EmailTemplate.AppointmentCancelled, _) => ("Turno cancelado", "Turno cancelado", "El turno de {specialty} con {other} fue cancelado. Motivo: {reason}", "{when}"),

            (EmailTemplate.AppointmentReminder, "en") => ("Reminder: your {specialty} appointment", "See you soon", "You have a {specialty} appointment with {specialist}. Confirm that you are coming, or cancel it if you cannot make it so another patient can use the time.", "{when}"),
            (EmailTemplate.AppointmentReminder, "pt") => ("Lembrete: sua consulta de {specialty}", "Até breve", "Você tem uma consulta de {specialty} com {specialist}. Confirme que vai comparecer, ou cancele se não puder, para que outro paciente use o horário.", "{when}"),
            (EmailTemplate.AppointmentReminder, _) => ("Recordatorio: tu turno de {specialty}", "Te esperamos", "Tenés turno de {specialty} con {specialist}. Confirmá que vas a venir, o cancelalo si no podés, así otro paciente usa ese horario.", "{when}"),

            _ => throw new ArgumentOutOfRangeException(nameof(template)),
        };

    public static string? ActionLabel(EmailTemplate template, string language) => (template, language) switch
    {
        (EmailTemplate.AppointmentReminder, "en") => "Confirm or cancel",
        (EmailTemplate.AppointmentReminder, "pt") => "Confirmar ou cancelar",
        (EmailTemplate.AppointmentReminder, _) => "Confirmar o cancelar",
        _ => null,
    };

    public static string Footer(string language) => language switch
    {
        "en" => "You receive this email because you have an account at {clinic}.",
        "pt" => "Você recebe este email porque tem uma conta em {clinic}.",
        _ => "Recibís este email porque tenés una cuenta en {clinic}.",
    };
}
