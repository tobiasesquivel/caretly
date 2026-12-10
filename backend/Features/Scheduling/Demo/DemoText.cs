namespace Clinica.Features.Scheduling.Demo;

internal static class DemoText
{
    public static readonly string[] Reviews =
    [
        "Consulta de control. Paciente en buen estado general, sin signos de alarma. Se indican hábitos saludables y control anual.",
        "Refiere molestias leves desde hace una semana. Examen físico sin hallazgos relevantes. Se indica reposo relativo y analgésicos según necesidad.",
        "Se revisan estudios previos, todos dentro de valores normales. Se mantiene el tratamiento actual y se cita en tres meses.",
        "Paciente con evolución favorable respecto de la consulta anterior. Se ajusta la dosis y se solicitan análisis de laboratorio.",
        "Primera consulta. Se realiza anamnesis completa y examen físico. Se solicitan estudios complementarios para completar la evaluación.",
        "Control posterior al tratamiento. Buena respuesta clínica. Se da el alta de este episodio con pautas de alarma.",
        "Consulta por dolor localizado. Se indica fisioterapia, antiinflamatorios por cinco días y control en dos semanas.",
        "Chequeo preventivo. Presión arterial y peso adecuados. Se recomienda actividad física regular y control de laboratorio.",
    ];

    public static readonly string[] CancelReasons =
    [
        "Me surgió un imprevisto laboral.",
        "No voy a poder llegar a horario.",
        "El profesional tuvo una urgencia.",
        "Reprogramo para la semana próxima.",
        "Me siento mejor, ya no necesito la consulta.",
    ];

    public static readonly string[] RejectReasons =
    [
        "La consulta corresponde a otra especialidad.",
        "No hay disponibilidad para ese tipo de estudio en este turno.",
        "Por favor, pedí un turno de primera vez con la documentación completa.",
    ];

    public static readonly string[] RatingComments =
    [
        "Muy buena atención, explicó todo con claridad.",
        "Puntual y amable.",
        "Excelente profesional, lo recomiendo.",
        "Me sentí escuchado. Volvería sin dudas.",
        "Todo bien, aunque tuve que esperar un poco.",
        "Muy clara la explicación del tratamiento.",
    ];

    public static readonly (string Key, string Value)[] Extras =
    [
        ("Alergias", "Penicilina"),
        ("Glucemia", "96 mg/dl"),
        ("Saturación", "98 %"),
        ("Medicación", "Ibuprofeno 400 mg"),
        ("Antecedentes", "Hipertensión familiar"),
        ("Vacunas", "Calendario completo"),
    ];
}
