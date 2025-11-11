import { Inject, inject, Injectable } from "@angular/core";
import { HistoriaClinicaCompleta, MiTurnoEspecialista, MiTurnoPaciente } from "../modelos/miTurnoPaciente";
import { SupabaseService } from "@core/services/supabase.service";
import { TurnosService } from "./turnos.service";
import { TurnoDTO } from "../modelos/turnoDTO";
import { EspecialistasEspecialidadesService } from "@features/usuarios/especialistas/services/EspecialistasEspecialidades.service";
import { EspecialistaEspecialidadDTO } from "@features/usuarios/especialistas/modelos/especialistaEspecialidadDTO";
import { EspecialistasService } from "@features/usuarios/especialistas/services/especialistas.service";
import { UsuarioService } from "@features/usuarios/usuarios/services/usuario.service";
import { UsuarioDTO } from "@features/usuarios/usuarios/modelos/usuarioDTO";
import { EspecialistaDTO } from "@features/usuarios/especialistas/modelos/especialistaDTO";
import { EspecialidadDTO } from "@features/usuarios/especialidades/modelos/especialidadDTO";
import { EspecialidadesService } from "@features/usuarios/especialidades/services/especialidades.service";
import { PacienteDTO } from "@features/usuarios/pacientes/modelos/pacienteDTO";
import { PacientesService } from "@features/usuarios/pacientes/services/pacientes.service";
import { HistoriasClinicasService } from "@core/services/historiasClinicas.service";
import { HistoriasClinicasDatosDinamicosService } from "@core/services/historiasClinicasDatosDinamicos.service";

@Injectable({
    providedIn: 'root',
})
export class MisTurnosPacientesService {
    constructor(
        private supabaseService: SupabaseService, 
        private turnosService: TurnosService, 
        private especialistaEspecialidadService: EspecialistasEspecialidadesService,
        private especialistasService: EspecialistasService, 
        private usuarioService: UsuarioService, 
        private especialidadesService: EspecialidadesService, 
        private pacienteService: PacientesService,
        private historiasClinicasService: HistoriasClinicasService,
        private historiasClinicasDatosDinamicosService: HistoriasClinicasDatosDinamicosService
    ) { }

    public async obtenerMisTurnosPaciente(idPaciente: number): Promise<MiTurnoPaciente[]> {
        // Cargar turnos y historias clínicas en paralelo
        const [turnos, historiasClinicas] = await Promise.all([
            this.turnosService.obtenerTurnosPorIdPaciente(idPaciente),
            this.historiasClinicasService.obtenerSegunIdPaciente(idPaciente).catch(() => [])
        ]);

        // Crear un Map para acceso rápido a historias clínicas por id_turno
        const historiasPorTurno = new Map<number, typeof historiasClinicas[0]>();
        historiasClinicas.forEach(hc => {
            historiasPorTurno.set(hc.id_turno, hc);
        });

        // Cargar todos los datos dinámicos de historias clínicas en paralelo
        const datosDinamicosPromises = historiasClinicas.map(async (hc) => {
            try {
                const datosDinamicos = await this.historiasClinicasDatosDinamicosService.obtenerSegunIdHistoriaClinica(hc.id);
                return { historiaId: hc.id, datosDinamicos };
            } catch (error) {
                return { historiaId: hc.id, datosDinamicos: null };
            }
        });
        const datosDinamicosResultados = await Promise.all(datosDinamicosPromises);
        const datosDinamicosPorHistoria = new Map<number, any>();
        datosDinamicosResultados.forEach(result => {
            datosDinamicosPorHistoria.set(result.historiaId, result.datosDinamicos);
        });

        // Obtener IDs únicos de especialista_especialidad para evitar consultas duplicadas
        const idsEspecialistaEspecialidadUnicos = [...new Set(turnos.map(t => t.id_especialista_especialidad))];
        
        // Cargar todas las especialista_especialidad en paralelo
        const especialistaEspecialidadPromises = idsEspecialistaEspecialidadUnicos.map(id =>
            this.especialistaEspecialidadService.obtenerPorId(id)
        );
        const especialistaEspecialidades = await Promise.all(especialistaEspecialidadPromises);
        const especialistaEspecialidadMap = new Map<number, EspecialistaEspecialidadDTO>();
        especialistaEspecialidades.forEach(ee => {
            especialistaEspecialidadMap.set(ee.id, ee);
        });

        // Obtener IDs únicos de especialistas y especialidades
        const idsEspecialistasUnicos = [...new Set(especialistaEspecialidades.map(ee => ee.id_especialista))];
        const idsEspecialidadesUnicos = [...new Set(especialistaEspecialidades.map(ee => ee.id_especialidad))];

        // Cargar especialistas y especialidades en paralelo
        const [especialistas, especialidades] = await Promise.all([
            Promise.all(idsEspecialistasUnicos.map(id => this.especialistasService.obtenerPorId(id))),
            Promise.all(idsEspecialidadesUnicos.map(id => this.especialidadesService.obtenerPorId(id)))
        ]);

        const especialistasMap = new Map<number, EspecialistaDTO>();
        especialistas.forEach(esp => {
            especialistasMap.set(esp.id, esp);
        });

        const especialidadesMap = new Map<number, EspecialidadDTO>();
        especialidades.forEach(esp => {
            especialidadesMap.set(esp.id, esp);
        });

        // Obtener IDs únicos de usuarios de especialistas
        const idsUsuariosUnicos = [...new Set(especialistas.map(esp => esp.id_usuario))];

        // Cargar usuarios en paralelo
        const usuarios = await Promise.all(idsUsuariosUnicos.map(id => this.usuarioService.getById(id)));
        const usuariosMap = new Map<string, UsuarioDTO>();
        usuarios.forEach(usuario => {
            usuariosMap.set(usuario.id, usuario);
        });

        // Construir los turnos con los datos ya cargados
        const miTurnos: MiTurnoPaciente[] = turnos.map(turno => {
            const especialistaEspecialidad = especialistaEspecialidadMap.get(turno.id_especialista_especialidad);
            if (!especialistaEspecialidad) {
                throw new Error(`No se encontró especialista_especialidad con id ${turno.id_especialista_especialidad}`);
            }

            const especialista = especialistasMap.get(especialistaEspecialidad.id_especialista);
            if (!especialista) {
                throw new Error(`No se encontró especialista con id ${especialistaEspecialidad.id_especialista}`);
            }

            const usuarioEspecialista = usuariosMap.get(especialista.id_usuario);
            if (!usuarioEspecialista) {
                throw new Error(`No se encontró usuario con id ${especialista.id_usuario}`);
            }

            const especialidad = especialidadesMap.get(especialistaEspecialidad.id_especialidad);
            if (!especialidad) {
                throw new Error(`No se encontró especialidad con id ${especialistaEspecialidad.id_especialidad}`);
            }

            // Obtener historia clínica del Map
            const historiaClinica = historiasPorTurno.get(turno.id);
            let historiaClinicaCompleta: HistoriaClinicaCompleta | null = null;
            
            if (historiaClinica) {
                const datosDinamicos = datosDinamicosPorHistoria.get(historiaClinica.id);
                historiaClinicaCompleta = {
                    historiaClinica,
                    datosDinamicos
                };
            }

            return {
                idTurno: turno.id,
                idPaciente: idPaciente,
                idEspecialista: especialistaEspecialidad.id_especialista,
                idEspecialidad: especialistaEspecialidad.id_especialidad,
                nombreEspecialista: usuarioEspecialista.nombre + ' ' + usuarioEspecialista.apellido,
                nombreEspecialidad: especialidad.nombre,
                horaInicio: turno.hora_inicio,
                duracionMinutos: especialistaEspecialidad.duracion_minutos,
                fecha: turno.fecha,
                resenia: turno.resenia,
                estado: turno.estado,
                historiaClinica: historiaClinicaCompleta,
            };
        });

        return miTurnos;
    }

    public async obtenerMisTurnosEspecialista(idEspecialista: number): Promise<MiTurnoEspecialista[]> {
        const turnos: TurnoDTO[] = await this.turnosService.obtenerPorIdEspecialista(idEspecialista);

        const miTurnos: MiTurnoEspecialista[] = [];

        for (const turno of turnos) {
            const paciente: PacienteDTO | null = await this.pacienteService.obtenerPorId(turno.id_paciente);
            if (!paciente) continue;
            const usuarioPaciente: UsuarioDTO = await this.usuarioService.getById(paciente.id_usuario);
            const idEspecialidad: number = (await this.especialistaEspecialidadService.obtenerPorId(turno.id_especialista_especialidad)).id_especialidad;
            const especialidad: EspecialidadDTO = await this.especialidadesService.obtenerPorId(idEspecialidad);

            // Cargar historia clínica si existe
            let historiaClinicaCompleta: HistoriaClinicaCompleta | null = null;
            try {
                const historiasClinicas = await this.historiasClinicasService.obtenerSegunIdPaciente(paciente.id);
                const historiaClinica = historiasClinicas.find(hc => hc.id_turno === turno.id);
                
                if (historiaClinica) {
                    const datosDinamicos = await this.historiasClinicasDatosDinamicosService.obtenerSegunIdHistoriaClinica(historiaClinica.id);
                    historiaClinicaCompleta = {
                        historiaClinica,
                        datosDinamicos
                    };
                }
            } catch (error) {
                // Si no hay historia clínica, continuar sin ella
                console.log('No se encontró historia clínica para el turno:', turno.id);
            }

            const miTurnoEspecialista: MiTurnoEspecialista = {
                idTurno: turno.id,
                idPaciente: paciente.id,
                idEspecialistaEspecialidad: turno.id_especialista_especialidad,
                nombrePaciente: usuarioPaciente.nombre + ' ' + usuarioPaciente.apellido,
                nombreEspecialidad: especialidad.nombre,
                horaInicio: turno.hora_inicio,
                duracionMinutos: turno.duracion_minutos,
                fecha: turno.fecha,
                resenia: turno.resenia,
                estado: turno.estado,
                historiaClinica: historiaClinicaCompleta,
            }

            miTurnos.push(miTurnoEspecialista);
        }
        return miTurnos;
    }
}