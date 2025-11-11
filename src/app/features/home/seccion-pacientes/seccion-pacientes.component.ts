import { Component, OnInit } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '@core/services/supabase.service';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { PacientesService } from '@features/usuarios/pacientes/services/pacientes.service';
import { HistoriasClinicasService } from '@core/services/historiasClinicas.service';
import { HistoriasClinicasDatosDinamicosService } from '@core/services/historiasClinicasDatosDinamicos.service';
import { TurnosService } from '@features/turnos/services/turnos.service';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { EspecialistaDTO } from '@features/usuarios/especialistas/modelos/especialistaDTO';
import { PacienteDTO } from '@features/usuarios/pacientes/modelos/pacienteDTO';
import { HistoriaClinicaDTO } from '@features/turnos/modelos/historiaClinicaDTO';
import { HistoriasClinicasDatosDinamicosDTO } from '@features/turnos/modelos/historiasClinicasDatosDinamicosDTO';
import { TurnoDTO } from '@features/turnos/modelos/turnoDTO';
import { SpinnerCargaComponent } from '@shared/components/spinner-carga/spinner-carga.component';

interface TurnoConEspecialidad {
  turno: TurnoDTO;
  especialidad: string;
}

interface PacienteConHistoria {
  paciente: PacienteDTO;
  usuario: UsuarioDTO;
  historiasClinicas: HistoriaClinicaCompleta[];
  ultimosTurnos: TurnoConEspecialidad[];
}

interface HistoriaClinicaCompleta extends HistoriaClinicaDTO {
  datosDinamicos: HistoriasClinicasDatosDinamicosDTO[];
}

@Component({
  selector: 'app-seccion-pacientes',
  imports: [CommonModule, FormsModule, TitleCasePipe, SpinnerCargaComponent],
  templateUrl: './seccion-pacientes.component.html',
  styleUrl: './seccion-pacientes.component.css'
})
export class SeccionPacientesComponent implements OnInit {
  especialista: { usuario: UsuarioDTO, especialista: EspecialistaDTO } | null = null;
  pacientesConHistoria: PacienteConHistoria[] = [];
  pacienteSeleccionado: PacienteConHistoria | null = null;
  terminoBusqueda: string = '';
  cargando: boolean = true;

  constructor(
    private supabaseService: SupabaseService,
    private usuarioService: UsuarioService,
    private especialistasService: EspecialistasService,
    private pacientesService: PacientesService,
    private historiasClinicasService: HistoriasClinicasService,
    private historiasClinicasDatosDinamicosService: HistoriasClinicasDatosDinamicosService,
    private turnosService: TurnosService,
    private especialistaEspecialidadService: EspecialistasEspecialidadesService,
    private especialidadesService: EspecialidadesService
  ) {}

  async ngOnInit(): Promise<void> {
    this.cargando = true;
    try {
      this.especialista = await this.obtenerEspecialista();
      if (this.especialista) {
        await this.cargarPacientesConHistorias();
      }
    } finally {
      this.cargando = false;
    }
  }

  private async obtenerEspecialista(): Promise<{ usuario: UsuarioDTO, especialista: EspecialistaDTO } | null> {
    const userId: string = this.supabaseService.session!.user.id;
    const usuario: UsuarioDTO = await this.usuarioService.getById(userId);
    const especialista: EspecialistaDTO | null = await this.especialistasService.obtenerPorIdUsuario(usuario.id);

    if (!especialista) {
      return null;
    }
    return { usuario, especialista };
  }

  private async cargarPacientesConHistorias(): Promise<void> {
    if (!this.especialista) return;

    // Obtener todas las historias clínicas del especialista
    const historiasClinicas = await this.historiasClinicasService.obtenerSegunIdEspecialista(
      this.especialista.especialista.id
    );

    // Obtener IDs únicos de pacientes
    const idsPacientesUnicos = [...new Set(historiasClinicas.map(h => h.id_paciente))];

    // Cargar información de cada paciente y sus historias clínicas
    this.pacientesConHistoria = [];
    
    for (const idPaciente of idsPacientesUnicos) {
      const paciente = await this.pacientesService.obtenerPorId(idPaciente);
      if (!paciente) continue;

      const usuario = await this.usuarioService.getById(paciente.id_usuario);
      
      // Obtener historias clínicas de este paciente
      const historiasDelPaciente = historiasClinicas.filter(h => h.id_paciente === idPaciente);
      
      // Cargar datos dinámicos para cada historia clínica
      const historiasCompletas: HistoriaClinicaCompleta[] = await Promise.all(
        historiasDelPaciente.map(async (historia) => {
          const datosDinamicos = await this.historiasClinicasDatosDinamicosService.obtenerSegunIdHistoriaClinica(
            historia.id
          );
          return {
            ...historia,
            datosDinamicos
          };
        })
      );

      // Obtener los últimos 3 turnos del paciente
      const todosLosTurnos = await this.turnosService.obtenerTurnosPorIdPaciente(idPaciente);
      
      // Ordenar turnos por fecha descendente (más recientes primero)
      const turnosOrdenados = todosLosTurnos.sort((a, b) => {
        const fechaA = new Date(a.fecha + 'T' + a.hora_inicio);
        const fechaB = new Date(b.fecha + 'T' + b.hora_inicio);
        return fechaB.getTime() - fechaA.getTime();
      });

      // Tomar los últimos 3 turnos
      const ultimos3Turnos = turnosOrdenados.slice(0, 3);

      // Cargar información de especialidad para cada turno
      const ultimosTurnosConEspecialidad: TurnoConEspecialidad[] = await Promise.all(
        ultimos3Turnos.map(async (turno) => {
          try {
            const especialistaEspecialidad = await this.especialistaEspecialidadService.obtenerPorId(
              turno.id_especialista_especialidad
            );
            const especialidad = await this.especialidadesService.obtenerPorId(
              especialistaEspecialidad.id_especialidad
            );
            return {
              turno,
              especialidad: especialidad.nombre
            };
          } catch (error) {
            console.error('Error al obtener especialidad para turno:', turno.id, error);
            return {
              turno,
              especialidad: 'Especialidad no disponible'
            };
          }
        })
      );

      this.pacientesConHistoria.push({
        paciente,
        usuario,
        historiasClinicas: historiasCompletas,
        ultimosTurnos: ultimosTurnosConEspecialidad
      });
    }

    // Ordenar por nombre del paciente
    this.pacientesConHistoria.sort((a, b) => {
      const nombreA = `${a.usuario.nombre} ${a.usuario.apellido}`;
      const nombreB = `${b.usuario.nombre} ${b.usuario.apellido}`;
      return nombreA.localeCompare(nombreB);
    });
  }

  seleccionarPaciente(paciente: PacienteConHistoria): void {
    this.pacienteSeleccionado = paciente;
  }

  volverALista(): void {
    this.pacienteSeleccionado = null;
  }

  formatearFecha(fecha: string): string {
    const fechaObj = new Date(fecha);
    const opciones: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    return fechaObj.toLocaleDateString('es-ES', opciones);
  }

  formatearFechaHora(fecha: string, hora: string): string {
    const fechaObj = new Date(fecha + 'T' + hora);
    const opciones: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return fechaObj.toLocaleString('es-ES', opciones);
  }

  getPacientesFiltrados(): PacienteConHistoria[] {
    if (!this.terminoBusqueda.trim()) {
      return this.pacientesConHistoria;
    }

    const termino = this.terminoBusqueda.toLowerCase().trim();
    return this.pacientesConHistoria.filter(paciente => {
      const nombreCompleto = `${paciente.usuario.nombre} ${paciente.usuario.apellido}`.toLowerCase();
      const dni = paciente.usuario.dni.toString();
      return nombreCompleto.includes(termino) || dni.includes(termino);
    });
  }

  getEstadoClass(estado: string): string {
    const estados: { [key: string]: string } = {
      'aceptado': 'text-green-600 font-semibold',
      'finalizado': 'text-blue-600 font-semibold',
      'cancelado': 'text-red-600 font-semibold',
      'rechazado': 'text-orange-600 font-semibold',
      'pendiente': 'text-yellow-600 font-semibold'
    };
    return estados[estado.toLowerCase()] || 'text-gray-600';
  }
}
