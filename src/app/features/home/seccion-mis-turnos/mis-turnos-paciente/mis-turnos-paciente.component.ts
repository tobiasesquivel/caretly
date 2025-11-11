import { Component, OnInit } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { PacientesService } from '@features/usuarios/pacientes/services/pacientes.service';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { PacienteDTO } from '@features/usuarios/pacientes/modelos/pacienteDTO';
import { TurnosService } from '@features/turnos/services/turnos.service';
import { from, Observable, of } from 'rxjs';
import { MisTurnosPacientesService } from '@features/turnos/services/misTurnosPacientes.service';
import { MiTurnoPaciente } from '@features/turnos/modelos/miTurnoPaciente';
import { FormsModule } from '@angular/forms';
import { AsyncPipe, TitleCasePipe } from '@angular/common';
import { CancelarTurnoModalComponent } from '../cancelar-turno-modal/cancelar-turno-modal.component';
import { VerReseniaModalComponent } from '../ver-resenia-modal/ver-resenia-modal.component';
import { CompletarEncuestaComponent } from '../completar-encuesta/completar-encuesta.component';
import { CalificarAtencionComponent } from '../calificar-atencion/calificar-atencion.component';
import { TurnosFinalizadosService } from '@core/services/turnosFinalizados.service';
import { TurnoFinalizadoDTO } from '@features/turnos/modelos/turnoFinalizadoDTO';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import { FiltroTurnosPacientePipe } from '@shared/pipes/filtro-turnos-paciente.pipe';
import { SpinnerCargaComponent } from '@shared/components/spinner-carga/spinner-carga.component';
import { FormatoFechaPipe } from '@shared/pipes/formato-fecha.pipe';
import { FormatoHoraPipe } from '@shared/pipes/formato-hora.pipe';
import { ColorEstadoPipe } from '@shared/pipes/color-estado.pipe';
@Component({
  selector: 'app-mis-turnos-paciente',
  imports: [FormsModule, AsyncPipe, TitleCasePipe, CancelarTurnoModalComponent, VerReseniaModalComponent, CompletarEncuestaComponent, CalificarAtencionComponent, FiltroTurnosPacientePipe, SpinnerCargaComponent, FormatoFechaPipe, FormatoHoraPipe, ColorEstadoPipe],
  templateUrl: './mis-turnos-paciente.component.html',
  styleUrl: './mis-turnos-paciente.component.css'
})
export class MisTurnosPacienteComponent implements OnInit {

  paciente: { usuario: UsuarioDTO, paciente: PacienteDTO } | null = null;
  turnos$: Observable<MiTurnoPaciente[]> = of([]);
  mostrarModalCancelarTurno: boolean = false;
  idTurno: number = 0;
  mostrarModalVerResenia: boolean = false;
  reseniaActual: string | null = null;
  mostrarModalCompletarEncuesta: boolean = false;
  idTurnoEncuesta: number = 0;
  mostrarModalCalificarAtencion: boolean = false;
  idTurnoCalificacion: number = 0;
  turnosFinalizados: Map<number, TurnoFinalizadoDTO | null> = new Map();

  terminoBusqueda: string = '';
  cargando: boolean = true;
  constructor(
    private misTurnosPacientesService: MisTurnosPacientesService, 
    private supabaseService: SupabaseService, 
    private usuarioService: UsuarioService, 
    private pacienteService: PacientesService, 
    private turnosService: TurnosService,
    private turnosFinalizadosService: TurnosFinalizadosService,
    private usuarioActualService: UsuarioActualService
  ) { }


  async ngOnInit(): Promise<void> {
    this.cargando = true;
    try {
      // Obtener información del usuario actual desde el servicio
      const usuarioActual = this.usuarioActualService.getUsuarioActual();
      
      if (usuarioActual && usuarioActual.paciente) {
        this.paciente = {
          usuario: usuarioActual.usuario,
          paciente: usuarioActual.paciente
        };
        
        await this.cargarTurnosYFinalizados();
      } else {
        // Si no está disponible, obtenerlo de la forma tradicional (fallback)
        this.paciente = await this.obtenerPaciente();
        if (this.paciente) {
          await this.cargarTurnosYFinalizados();
        }
      }
    } finally {
      this.cargando = false;
    }
  }

  private async cargarTurnosYFinalizados(): Promise<void> {
    if (!this.paciente) return;

    // Cargar turnos
    const turnos = await this.misTurnosPacientesService.obtenerMisTurnosPaciente(this.paciente.paciente.id);
    
    // Filtrar IDs de turnos finalizados/realizados y cargarlos en paralelo
    const idsTurnosFinalizados = turnos
      .filter(t => t.estado.toLowerCase() === 'realizado' || t.estado.toLowerCase() === 'finalizado')
      .map(t => t.idTurno);
    
    // Cargar turnos finalizados en una sola consulta
    if (idsTurnosFinalizados.length > 0) {
      this.turnosFinalizados = await this.turnosFinalizadosService.obtenerTurnosFinalizadosPorIdsTurnos(idsTurnosFinalizados);
    } else {
      this.turnosFinalizados.clear();
    }
    
    // Actualizar el observable
    this.turnos$ = of(turnos);
  }

  async cargarTurnosFinalizados(): Promise<void> {
    if (!this.paciente) return;
    
    const turnos = await this.obtenerTurnos();
    const idsTurnosFinalizados = turnos
      .filter(t => t.estado.toLowerCase() === 'realizado' || t.estado.toLowerCase() === 'finalizado')
      .map(t => t.idTurno);
    
    if (idsTurnosFinalizados.length > 0) {
      this.turnosFinalizados = await this.turnosFinalizadosService.obtenerTurnosFinalizadosPorIdsTurnos(idsTurnosFinalizados);
    } else {
      this.turnosFinalizados.clear();
    }
  }

  async onTurnoCancelado(): Promise<void> {
    this.cargando = true;
    try {
      await this.cargarTurnosYFinalizados();
    } finally {
      this.cargando = false;
    }
  }

  abrirModalCancelarTurno(): void {
    this.mostrarModalCancelarTurno = true;
  }

  cerrarModalCancelarTurno(): void {
    this.mostrarModalCancelarTurno = false;
  }

  async obtenerPaciente(): Promise<{ usuario: UsuarioDTO, paciente: PacienteDTO } | null> {
    const userId: string = this.supabaseService.session!.user.id;
    const usuario: UsuarioDTO = await this.usuarioService.getById(userId);
    const paciente: PacienteDTO | null = await this.pacienteService.obtenerPorIdusuario(usuario.id);

    if (!paciente) {
      return null;
    }

    return { usuario, paciente };
  }

  async obtenerTurnos(): Promise<MiTurnoPaciente[]> {
    const turnos: MiTurnoPaciente[] = await this.misTurnosPacientesService.obtenerMisTurnosPaciente(this.paciente!.paciente.id);
    return turnos;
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

  async cancelarTurno(idTurno: number): Promise<void> {
    this.abrirModalCancelarTurno();
    this.idTurno = idTurno;
  }

  formatearHora(hora: string): string {
    // Si la hora viene en formato HH:MM, agregar "hs"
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
      default:
        return 'bg-gray-500';
    }
  }

  verResenia(resenia: string | null): void {
    if (resenia) {
      this.reseniaActual = resenia;
      this.mostrarModalVerResenia = true;
    }
  }

  cerrarModalVerResenia(): void {
    this.mostrarModalVerResenia = false;
    this.reseniaActual = null;
  }

  puedeCompletarEncuesta(turno: MiTurnoPaciente): boolean {
    const esRealizado = turno.estado.toLowerCase() === 'realizado' || turno.estado.toLowerCase() === 'finalizado';
    const tieneResenia = turno.resenia !== null && turno.resenia.trim() !== '';
    const turnoFinalizado = this.turnosFinalizados.get(turno.idTurno);
    const noTieneEncuesta = !turnoFinalizado || turnoFinalizado.encuesta === null;
    
    return esRealizado && tieneResenia && noTieneEncuesta;
  }

  abrirModalCompletarEncuesta(idTurno: number): void {
    this.idTurnoEncuesta = idTurno;
    this.mostrarModalCompletarEncuesta = true;
  }

  cerrarModalCompletarEncuesta(): void {
    this.mostrarModalCompletarEncuesta = false;
    this.idTurnoEncuesta = 0;
  }

  async onEncuestaCompletada(): Promise<void> {
    this.cargando = true;
    try {
      await this.cargarTurnosYFinalizados();
    } finally {
      this.cargando = false;
    }
  }

  puedeCalificarAtencion(turno: MiTurnoPaciente): boolean {
    const esRealizado = turno.estado.toLowerCase() === 'realizado' || turno.estado.toLowerCase() === 'finalizado';
    const turnoFinalizado = this.turnosFinalizados.get(turno.idTurno);
    const noTieneCalificacion = !turnoFinalizado || turnoFinalizado.calificacion === null;
    
    return esRealizado && noTieneCalificacion;
  }

  abrirModalCalificarAtencion(idTurno: number): void {
    this.idTurnoCalificacion = idTurno;
    this.mostrarModalCalificarAtencion = true;
  }

  cerrarModalCalificarAtencion(): void {
    this.mostrarModalCalificarAtencion = false;
    this.idTurnoCalificacion = 0;
  }

  async onCalificacionCompletada(): Promise<void> {
    this.cargando = true;
    try {
      await this.cargarTurnosYFinalizados();
    } finally {
      this.cargando = false;
    }
  }

}
