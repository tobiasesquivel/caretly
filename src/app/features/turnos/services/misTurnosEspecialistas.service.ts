import { Injectable } from "@angular/core";
import { SupabaseService } from "@core/services/supabase.service";
import { TurnoDTO } from "../modelos/turnoDTO";
import { TurnosService } from "./turnos.service";
import { EspecialistasEspecialidadesService } from "@features/usuarios/especialistas/services/EspecialistasEspecialidades.service";
import { PacientesService } from "@features/usuarios/pacientes/services/pacientes.service";
import { UsuarioDTO } from "@features/usuarios/usuarios/modelos/usuarioDTO";
import { UsuarioService } from "@features/usuarios/usuarios/services/usuario.service";
import { HistoriaClinicaCompleta, MiTurnoEspecialista } from "../modelos/miTurnoPaciente";
import { PacienteDTO } from "@features/usuarios/pacientes/modelos/pacienteDTO";
import { EspecialidadesService } from "@features/usuarios/especialidades/services/especialidades.service";
import { EspecialidadDTO } from "@features/usuarios/especialidades/modelos/especialidadDTO";
import { HistoriasClinicasService } from "@core/services/historiasClinicas.service";
import { HistoriasClinicasDatosDinamicosService } from "@core/services/historiasClinicasDatosDinamicos.service";

@Injectable({
    providedIn: 'root', 
})  
export class MisTurnosEspecialistasService {
    constructor(
        private supabaseService: SupabaseService, 
        private turnosService: TurnosService, 
        private especialistaEspecialidadService: EspecialistasEspecialidadesService, 
        private pacienteService: PacientesService, 
        private usuarioService: UsuarioService, 
        private especialidadesService: EspecialidadesService,
        private historiasClinicasService: HistoriasClinicasService,
        private historiasClinicasDatosDinamicosService: HistoriasClinicasDatosDinamicosService
    ) { }

    public async obtenerMisTurnosEspecialista(idEspecialista: number): Promise<MiTurnoEspecialista[]> {
        const turnos: TurnoDTO[] = await this.turnosService.obtenerPorIdEspecialista(idEspecialista);

        if (turnos.length === 0) {
            return [];
        }

        // Obtener IDs únicos de pacientes
        const idsPacientesUnicos = [...new Set(turnos.map(t => t.id_paciente))];
        
        // Cargar todos los pacientes en paralelo
        const pacientes = await Promise.all(
            idsPacientesUnicos.map(id => this.pacienteService.obtenerPorId(id))
        );
        const pacientesMap = new Map<number, PacienteDTO>();
        pacientes.forEach(paciente => {
            if (paciente) {
                pacientesMap.set(paciente.id, paciente);
            }
        });

        // Obtener IDs únicos de usuarios de pacientes
        const idsUsuariosUnicos = [...new Set(
            Array.from(pacientesMap.values()).map(p => p.id_usuario)
        )];

        // Cargar todos los usuarios en paralelo
        const usuarios = await Promise.all(
            idsUsuariosUnicos.map(id => this.usuarioService.getById(id))
        );
        const usuariosMap = new Map<string, UsuarioDTO>();
        usuarios.forEach(usuario => {
            usuariosMap.set(usuario.id, usuario);
        });

        // Obtener IDs únicos de especialista_especialidad
        const idsEspecialistaEspecialidadUnicos = [...new Set(turnos.map(t => t.id_especialista_especialidad))];
        
        // Cargar todas las especialista_especialidad en paralelo
        const especialistaEspecialidades = await Promise.all(
            idsEspecialistaEspecialidadUnicos.map(id => this.especialistaEspecialidadService.obtenerPorId(id))
        );
        const especialistaEspecialidadMap = new Map<number, any>();
        especialistaEspecialidades.forEach(ee => {
            especialistaEspecialidadMap.set(ee.id, ee);
        });

        // Obtener IDs únicos de especialidades
        const idsEspecialidadesUnicos = [...new Set(especialistaEspecialidades.map(ee => ee.id_especialidad))];

        // Cargar todas las especialidades en paralelo
        const especialidades = await Promise.all(
            idsEspecialidadesUnicos.map(id => this.especialidadesService.obtenerPorId(id))
        );
        const especialidadesMap = new Map<number, EspecialidadDTO>();
        especialidades.forEach(esp => {
            especialidadesMap.set(esp.id, esp);
        });

        // Cargar todas las historias clínicas de todos los pacientes en paralelo
        const historiasClinicasPromises = idsPacientesUnicos.map(idPaciente =>
            this.historiasClinicasService.obtenerSegunIdPaciente(idPaciente).catch(() => [])
        );
        const historiasClinicasArrays = await Promise.all(historiasClinicasPromises);
        
        // Crear un Map de historias clínicas por id_turno
        const historiasPorTurno = new Map<number, any>();
        historiasClinicasArrays.forEach(historias => {
            historias.forEach((hc: any) => {
                historiasPorTurno.set(hc.id_turno, hc);
            });
        });

        // Cargar todos los datos dinámicos de historias clínicas en paralelo
        const historiasClinicasIds = Array.from(historiasPorTurno.values()).map(hc => hc.id);
        const datosDinamicosPromises = historiasClinicasIds.map(async (historiaId) => {
            try {
                const datosDinamicos = await this.historiasClinicasDatosDinamicosService.obtenerSegunIdHistoriaClinica(historiaId);
                return { historiaId, datosDinamicos };
            } catch (error) {
                return { historiaId, datosDinamicos: null };
            }
        });
        const datosDinamicosResultados = await Promise.all(datosDinamicosPromises);
        const datosDinamicosPorHistoria = new Map<number, any>();
        datosDinamicosResultados.forEach(result => {
            datosDinamicosPorHistoria.set(result.historiaId, result.datosDinamicos);
        });

        // Construir los turnos con los datos ya cargados
        const miTurnos: MiTurnoEspecialista[] = [];
        
        for (const turno of turnos) {
            const paciente = pacientesMap.get(turno.id_paciente);
            if (!paciente) continue;

            const usuarioPaciente = usuariosMap.get(paciente.id_usuario);
            if (!usuarioPaciente) continue;

            const especialistaEspecialidad = especialistaEspecialidadMap.get(turno.id_especialista_especialidad);
            if (!especialistaEspecialidad) continue;

            const especialidad = especialidadesMap.get(especialistaEspecialidad.id_especialidad);
            if (!especialidad) continue;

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

            miTurnos.push({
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
            });
        }

        return miTurnos;
    }
}