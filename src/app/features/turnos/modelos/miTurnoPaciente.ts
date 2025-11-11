import { HistoriaClinicaDTO } from './historiaClinicaDTO';
import { HistoriasClinicasDatosDinamicosDTO } from './historiasClinicasDatosDinamicosDTO';

export interface HistoriaClinicaCompleta {
    historiaClinica: HistoriaClinicaDTO | null;
    datosDinamicos: HistoriasClinicasDatosDinamicosDTO[];
}

export interface MiTurnoPaciente {
    idTurno: number,
    idPaciente: number,
    idEspecialista: number,
    idEspecialidad: number,
    nombreEspecialista: string,
    nombreEspecialidad: string,
    horaInicio: string,
    duracionMinutos: number,
    fecha: string,
    resenia: string | null,
    estado: string,
    historiaClinica?: HistoriaClinicaCompleta | null,
}

export interface MiTurnoEspecialista {
    idTurno: number,
    idPaciente: number,
    idEspecialistaEspecialidad: number,
    nombrePaciente: string,
    nombreEspecialidad: string,
    horaInicio: string,
    duracionMinutos: number,
    fecha: string,
    resenia: string | null,
    estado: string,
    historiaClinica?: HistoriaClinicaCompleta | null,
}