export interface TurnoDTO {
    id: number;
    fecha: string;
    hora_inicio: string,
    id_especialista_especialidad: number,
    id_paciente: number,
    duracion_minutos: number,
    resenia: string | null,
    estado: string,
    fecha_solicitado: string | null,
}