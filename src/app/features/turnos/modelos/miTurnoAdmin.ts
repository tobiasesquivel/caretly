export interface MiTurnoAdmin {
    idTurno: number,
    idPaciente: number,
    idEspecialista: number,
    idEspecialidad: number,
    nombrePaciente: string,
    nombreEspecialista: string,
    nombreEspecialidad: string,
    horaInicio: string,
    duracionMinutos: number,
    fecha: string,
    resenia: string | null,
    estado: string,
}

