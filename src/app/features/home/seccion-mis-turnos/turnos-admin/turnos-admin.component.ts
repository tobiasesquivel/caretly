import { Component, OnInit } from '@angular/core';
import { Observable, of } from 'rxjs';
import { TurnosService } from '@features/turnos/services/turnos.service';
import { TurnoDTO } from '@features/turnos/modelos/turnoDTO';
import { MiTurnoAdmin } from '@features/turnos/modelos/miTurnoAdmin';
import { FormsModule } from '@angular/forms';
import { AsyncPipe, TitleCasePipe } from '@angular/common';
import { CancelarTurnoModalComponent } from '../cancelar-turno-modal/cancelar-turno-modal.component';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { PacientesService } from '@features/usuarios/pacientes/services/pacientes.service';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { EspecialidadDTO } from '@features/usuarios/especialidades/modelos/especialidadDTO';
import { EspecialistaDTO } from '@features/usuarios/especialistas/modelos/especialistaDTO';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { PacienteDTO } from '@features/usuarios/pacientes/modelos/pacienteDTO';
import { EspecialistaEspecialidadDTO } from '@features/usuarios/especialistas/modelos/especialistaEspecialidadDTO';
import { SpinnerCargaComponent } from '@shared/components/spinner-carga/spinner-carga.component';
import { FormatoFechaPipe } from '@shared/pipes/formato-fecha.pipe';
import { FormatoHoraPipe } from '@shared/pipes/formato-hora.pipe';
import { ColorEstadoPipe } from '@shared/pipes/color-estado.pipe';

@Component({
  selector: 'app-turnos-admin',
  imports: [FormsModule, AsyncPipe, TitleCasePipe, CancelarTurnoModalComponent, SpinnerCargaComponent, FormatoFechaPipe, FormatoHoraPipe, ColorEstadoPipe],
  templateUrl: './turnos-admin.component.html',
  styleUrl: './turnos-admin.component.css'
})
export class TurnosAdminComponent implements OnInit {
  turnos$: Observable<MiTurnoAdmin[]> = of([]);
  turnosCompletos: MiTurnoAdmin[] = [];
  terminoBusqueda: string = '';
  mostrarModalCancelarTurno: boolean = false;
  idTurno: number = 0;
  cargando: boolean = true;

  constructor(
    private turnosService: TurnosService,
    private especialistaEspecialidadService: EspecialistasEspecialidadesService,
    private especialistasService: EspecialistasService,
    private usuarioService: UsuarioService,
    private pacientesService: PacientesService,
    private especialidadesService: EspecialidadesService
  ) { }

  async ngOnInit(): Promise<void> {
    this.cargando = true;
    try {
      await this.cargarTurnos();
    } finally {
      this.cargando = false;
    }
  }

  async cargarTurnos(): Promise<void> {
    const turnosDTO: TurnoDTO[] = await this.turnosService.obtenerTodosLosTurnos();
    
    // Extraer IDs únicos para evitar consultas duplicadas
    const idsEspecialistaEspecialidad = [...new Set(turnosDTO.map(t => t.id_especialista_especialidad))];
    const idsPacientes = [...new Set(turnosDTO.map(t => t.id_paciente))];

    // Cargar todos los datos en paralelo usando Maps para cache
    const [
      especialistaEspecialidadesArray,
      pacientesArray
    ] = await Promise.all([
      Promise.all(idsEspecialistaEspecialidad.map(id => 
        this.especialistaEspecialidadService.obtenerPorId(id).catch(() => null)
      )),
      Promise.all(idsPacientes.map(id => 
        this.pacientesService.obtenerPorId(id).catch(() => null)
      ))
    ]);

    // Crear Maps para acceso rápido
    const especialistaEspecialidadMap = new Map<number, EspecialistaEspecialidadDTO>();
    especialistaEspecialidadesArray.forEach(ee => {
      if (ee) especialistaEspecialidadMap.set(ee.id, ee);
    });

    const pacientesMap = new Map<number, PacienteDTO>();
    pacientesArray.forEach(p => {
      if (p) pacientesMap.set(p.id, p);
    });

    // Extraer IDs únicos de especialistas y especialidades
    const idsEspecialistas = [...new Set(Array.from(especialistaEspecialidadMap.values()).map(ee => ee.id_especialista))];
    const idsEspecialidades = [...new Set(Array.from(especialistaEspecialidadMap.values()).map(ee => ee.id_especialidad))];
    const idsUsuariosPacientes = [...new Set(Array.from(pacientesMap.values()).map(p => p.id_usuario))];

    // Cargar especialistas y especialidades en paralelo
    const [
      especialistasArray,
      especialidadesArray
    ] = await Promise.all([
      Promise.all(idsEspecialistas.map(id => 
        this.especialistasService.obtenerPorId(id).catch(() => null)
      )),
      Promise.all(idsEspecialidades.map(id => 
        this.especialidadesService.obtenerPorId(id).catch(() => null)
      ))
    ]);

    // Crear Maps para acceso rápido
    const especialistasMap = new Map<number, EspecialistaDTO>();
    especialistasArray.forEach(esp => {
      if (esp) especialistasMap.set(esp.id, esp);
    });

    const especialidadesMap = new Map<number, EspecialidadDTO>();
    especialidadesArray.forEach(esp => {
      if (esp) especialidadesMap.set(esp.id, esp);
    });

    // Extraer IDs únicos de usuarios de especialistas
    const idsUsuariosEspecialistas = [...new Set(Array.from(especialistasMap.values()).map(esp => esp.id_usuario))];

    // Cargar usuarios en paralelo
    const [
      usuariosEspecialistasArray,
      usuariosPacientesArray
    ] = await Promise.all([
      Promise.all(idsUsuariosEspecialistas.map(id => 
        this.usuarioService.getById(id).catch(() => null)
      )),
      Promise.all(idsUsuariosPacientes.map(id => 
        this.usuarioService.getById(id).catch(() => null)
      ))
    ]);

    // Crear Maps para acceso rápido de usuarios
    const usuariosEspecialistasMap = new Map<string, UsuarioDTO>();
    usuariosEspecialistasArray.forEach(usuario => {
      if (usuario) usuariosEspecialistasMap.set(usuario.id, usuario);
    });

    const usuariosPacientesMap = new Map<string, UsuarioDTO>();
    usuariosPacientesArray.forEach(usuario => {
      if (usuario) usuariosPacientesMap.set(usuario.id, usuario);
    });

    // Construir turnos usando los Maps
    const turnosAdmin: MiTurnoAdmin[] = [];
    
    for (const turno of turnosDTO) {
      try {
        const especialistaEspecialidad = especialistaEspecialidadMap.get(turno.id_especialista_especialidad);
        if (!especialistaEspecialidad) continue;

        const especialista = especialistasMap.get(especialistaEspecialidad.id_especialista);
        if (!especialista) continue;

        const usuarioEspecialista = usuariosEspecialistasMap.get(especialista.id_usuario);
        if (!usuarioEspecialista) continue;

        const especialidad = especialidadesMap.get(especialistaEspecialidad.id_especialidad);
        if (!especialidad) continue;

        const paciente = pacientesMap.get(turno.id_paciente);
        if (!paciente) continue;

        const usuarioPaciente = usuariosPacientesMap.get(paciente.id_usuario);
        if (!usuarioPaciente) continue;

        const turnoAdmin: MiTurnoAdmin = {
          idTurno: turno.id,
          idPaciente: paciente.id,
          idEspecialista: especialista.id,
          idEspecialidad: especialidad.id,
          nombrePaciente: usuarioPaciente.nombre + ' ' + usuarioPaciente.apellido,
          nombreEspecialista: usuarioEspecialista.nombre + ' ' + usuarioEspecialista.apellido,
          nombreEspecialidad: especialidad.nombre,
          horaInicio: turno.hora_inicio,
          duracionMinutos: turno.duracion_minutos,
          fecha: turno.fecha,
          resenia: turno.resenia,
          estado: turno.estado,
        };

        turnosAdmin.push(turnoAdmin);
      } catch (error) {
        console.error('Error al cargar turno:', error);
      }
    }

    this.turnosCompletos = turnosAdmin;
    this.turnos$ = of(turnosAdmin);
    this.aplicarFiltro();
  }

  aplicarFiltro(): void {
    if (!this.terminoBusqueda || this.terminoBusqueda.trim() === '') {
      this.turnos$ = of(this.turnosCompletos);
      return;
    }

    const termino = this.terminoBusqueda.toLowerCase().trim();
    const turnosFiltrados = this.turnosCompletos.filter(turno => {
      const nombreEspecialidad = turno.nombreEspecialidad.toLowerCase();
      const nombreEspecialista = turno.nombreEspecialista.toLowerCase();
      const nombrePaciente = turno.nombrePaciente.toLowerCase();
      return nombreEspecialidad.includes(termino) || 
             nombreEspecialista.includes(termino) || 
             nombrePaciente.includes(termino);
    });

    this.turnos$ = of(turnosFiltrados);
  }

  formatearFecha(fecha: string): string {
    const fechaObj = new Date(fecha);
    const opciones: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    return fechaObj.toLocaleDateString('es-ES', opciones);
  }

  formatearHora(hora: string): string {
    return `${hora} hs`;
  }

  obtenerColorEstado(estado: string): string {
    switch (estado.toLowerCase()) {
      case 'pendiente':
        return 'bg-purple-500';
      case 'cancelado':
        return 'bg-red-500';
      case 'realizado':
        return 'bg-green-500';
      case 'aceptado':
        return 'bg-blue-500';
      case 'rechazado':
        return 'bg-orange-500';
      case 'finalizado':
        return 'bg-teal-500';
      default:
        return 'bg-gray-500';
    }
  }

  puedeCancelarTurno(estado: string): boolean {
    const estadoLower = estado.toLowerCase();
    return estadoLower !== 'aceptado' && estadoLower !== 'realizado' && estadoLower !== 'rechazado' && estadoLower !== 'finalizado' && estadoLower !== 'cancelado';
  }

  async cancelarTurno(idTurno: number): Promise<void> {
    this.abrirModalCancelarTurno();
    this.idTurno = idTurno;
  }

  abrirModalCancelarTurno(): void {
    this.mostrarModalCancelarTurno = true;
  }

  cerrarModalCancelarTurno(): void {
    this.mostrarModalCancelarTurno = false;
  }

  async onTurnoCancelado(): Promise<void> {
    this.cargando = true;
    try {
      await this.cargarTurnos();
    } finally {
      this.cargando = false;
    }
  }
}
