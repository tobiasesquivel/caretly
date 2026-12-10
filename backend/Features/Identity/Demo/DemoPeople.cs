namespace Clinica.Features.Identity.Demo;

internal static class DemoPeople
{
    public const string Password = "Demo1234";

    public static readonly DemoPerson[] All =
    [
        new("admin@demo.clinica", Role.Admin, "Laura", "Benítez", "20111222", new DateOnly(1985, 3, 14), true, []),
        new("lucia.fernandez@demo.clinica", Role.Specialist, "Lucía", "Fernández", "25333444", new DateOnly(1979, 6, 2), true, ["Cardiología", "Clínica médica"], "Cardióloga con 18 años de experiencia en prevención cardiovascular."),
        new("martin.gomez@demo.clinica", Role.Specialist, "Martín", "Gómez", "27444555", new DateOnly(1982, 11, 20), true, ["Pediatría"], "Pediatra. Acompaño a las familias desde el primer control."),
        new("valentina.ruiz@demo.clinica", Role.Specialist, "Valentina", "Ruiz", "30555666", new DateOnly(1988, 1, 9), false, ["Dermatología"], "Dermatología clínica y estética."),
        new("santiago.pereyra@demo.clinica", Role.Specialist, "Santiago", "Pereyra", "28666777", new DateOnly(1984, 8, 30), false, ["Traumatología"], "Traumatología deportiva y rehabilitación."),
        new("camila.sosa@demo.clinica", Role.Specialist, "Camila", "Sosa", "31777888", new DateOnly(1990, 4, 17), false, ["Oftalmología", "Otorrinolaringología"], "Salud visual y auditiva."),
        new("joaquin.alvarez@demo.clinica", Role.Specialist, "Joaquín", "Álvarez", "26888999", new DateOnly(1980, 12, 5), false, ["Neurología"], "Neurología de adultos, cefaleas y trastornos del sueño."),
        new("tomas.medina@demo.clinica", Role.Specialist, "Tomás", "Medina", "33999000", new DateOnly(1993, 2, 23), false, ["Odontología"], "Odontología general.", PendingApproval: true),
        new("sofia.martinez@demo.clinica", Role.Patient, "Sofía", "Martínez", "40111222", new DateOnly(1996, 5, 12), true, []),
        new("juan.lopez@demo.clinica", Role.Patient, "Juan", "López", "38222333", new DateOnly(1994, 9, 3), true, []),
        new("ana.garcia@demo.clinica", Role.Patient, "Ana", "García", "42333444", new DateOnly(2001, 7, 21), true, []),
        new("diego.romero@demo.clinica", Role.Patient, "Diego", "Romero", "35444555", new DateOnly(1990, 10, 11), false, []),
        new("micaela.torres@demo.clinica", Role.Patient, "Micaela", "Torres", "41555666", new DateOnly(1999, 1, 28), false, []),
        new("nicolas.diaz@demo.clinica", Role.Patient, "Nicolás", "Díaz", "36666777", new DateOnly(1991, 3, 6), false, []),
        new("carla.acosta@demo.clinica", Role.Patient, "Carla", "Acosta", "39777888", new DateOnly(1995, 12, 19), false, []),
        new("federico.molina@demo.clinica", Role.Patient, "Federico", "Molina", "33888999", new DateOnly(1987, 6, 25), false, []),
        new("julieta.castro@demo.clinica", Role.Patient, "Julieta", "Castro", "43999000", new DateOnly(2003, 4, 2), false, []),
        new("pablo.herrera@demo.clinica", Role.Patient, "Pablo", "Herrera", "30123456", new DateOnly(1983, 8, 14), false, []),
        new("rocio.medina@demo.clinica", Role.Patient, "Rocío", "Medina", "37234567", new DateOnly(1993, 11, 8), false, []),
        new("matias.silva@demo.clinica", Role.Patient, "Matías", "Silva", "44345678", new DateOnly(2004, 2, 16), false, []),
        new("agustina.rojas@demo.clinica", Role.Patient, "Agustina", "Rojas", "38456789", new DateOnly(1994, 7, 30), false, []),
        new("lucas.vega@demo.clinica", Role.Patient, "Lucas", "Vega", "12567890", new DateOnly(1958, 9, 22), false, []),
        new("martina.paz@demo.clinica", Role.Patient, "Martina", "Paz", "52678901", new DateOnly(2015, 5, 5), false, []),
        new("bruno.ortiz@demo.clinica", Role.Patient, "Bruno", "Ortiz", "50789012", new DateOnly(2012, 10, 1), false, []),
    ];
}
