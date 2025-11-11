import { Component, OnInit } from '@angular/core';
import { MiTurnoEspecialista } from '@features/turnos/modelos/miTurnoPaciente';
import { TurnoDTO } from '@features/turnos/modelos/turnoDTO';
import { TurnosService } from '@features/turnos/services/turnos.service';
import { EspecialistaDTO } from '@features/usuarios/especialistas/modelos/especialistaDTO';
import { EspecialistaEspecialidadDTO } from '@features/usuarios/especialistas/modelos/especialistaEspecialidadDTO';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { Observable, of } from 'rxjs';
import { MisTurnosEspecialistasService } from '@features/turnos/services/misTurnosEspecialistas.service';
import { SupabaseService } from '@core/services/supabase.service';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { FormsModule } from '@angular/forms';
import { AsyncPipe, TitleCasePipe } from '@angular/common';
import { CancelarTurnoModalComponent } from '../cancelar-turno-modal/cancelar-turno-modal.component';
import { CommonModule } from '@angular/common';
import { FinalizarTurnoModalComponent } from '../finalizar-turno-modal/finalizar-turno-modal.component';
import { RechazarTurnoComponent } from '../rechazar-turno/rechazar-turno.component';
import { FiltroTurnosEspecialistaPipe } from '@shared/pipes/filtro-turnos-especialista.pipe';
import { CargarHistoriaClinicaModalComponent } from '../cargar-historia-clinica-modal/cargar-historia-clinica-modal.component';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import { Router } from '@angular/router';
import { SpinnerCargaComponent } from '@shared/components/spinner-carga/spinner-carga.component';
import { FormatoFechaPipe } from '@shared/pipes/formato-fecha.pipe';
import { FormatoHoraPipe } from '@shared/pipes/formato-hora.pipe';
import { ColorEstadoPipe } from '@shared/pipes/color-estado.pipe';
@Component({
  selector: 'app-mis-turnos-especialista',
  imports: [FormsModule, AsyncPipe, TitleCasePipe, CancelarTurnoModalComponent, CommonModule, FinalizarTurnoModalComponent, RechazarTurnoComponent, FiltroTurnosEspecialistaPipe, CargarHistoriaClinicaModalComponent, SpinnerCargaComponent, FormatoFechaPipe, FormatoHoraPipe, ColorEstadoPipe],
  templateUrl: './mis-turnos-especialista.component.html',
  styleUrl: './mis-turnos-especialista.component.css'
})
export class MisTurnosEspecialistaComponent implements OnInit {

  especialista: { usuario: UsuarioDTO, especialista: EspecialistaDTO } | null = null;

  turnos$: Observable<MiTurnoEspecialista[]> = of([]);
  mostrarModalCancelarTurno: boolean = false;
  mostrarModalFinalizarTurno: boolean = false;
  mostrarModalRechazarTurno: boolean = false;
  mostrarModalHistoriaClinica: boolean = false;
  idTurno: number = 0;
  idPacienteActual: number = 0;

  terminoBusqueda: string = '';
  cargando: boolean = true;
  constructor(
    private misTurnosEspecialistasService: MisTurnosEspecialistasService, 
    private supabaseService: SupabaseService, 
    private usuarioService: UsuarioService, 
    private especialistaService: EspecialistasService, 
    private turnosService: TurnosService,
    private usuarioActualService: UsuarioActualService,
    private router: Router
  ) { }

  async ngOnInit(): Promise<void> {
    this.cargando = true;
    try {
      // Validación defensiva: verificar que el usuario actual es especialista
      const usuarioActual = this.usuarioActualService.getUsuarioActual();
      if (!usuarioActual || !usuarioActual.especialista) {
        // Si no es especialista, redirigir a home
        this.router.navigate(['/home']);
        return;
      }

      this.especialista = await this.obtenerEspecialista();

      // Validar que se obtuvo el especialista antes de continuar
      if (!this.especialista || !this.especialista.especialista) {
        this.router.navigate(['/home']);
        return;
      }

      const idEspecialista = this.getIdEspecialista();
      if (idEspecialista) {
        const turnos = await this.misTurnosEspecialistasService.obtenerMisTurnosEspecialista(idEspecialista);
        this.turnos$ = of(turnos);
      }
    } finally {
      this.cargando = false;
    }
  }

  private async obtenerEspecialista(): Promise<{ usuario: UsuarioDTO, especialista: EspecialistaDTO } | null> {
    // Usar el usuario actual del servicio en lugar de hacer consultas adicionales
    const usuarioActual = this.usuarioActualService.getUsuarioActual();
    
    if (!usuarioActual || !usuarioActual.especialista || !usuarioActual.usuario) {
      return null;
    }
    
    return { 
      usuario: usuarioActual.usuario, 
      especialista: usuarioActual.especialista 
    };
  }

  private getIdEspecialista(): number | null {
    if (!this.especialista || !this.especialista.especialista) {
      return null;
    }
    return this.especialista.especialista.id;
  }

  async obtenerTurnos(): Promise<MiTurnoEspecialista[]> {
    const idEspecialista = this.getIdEspecialista();
    if (!idEspecialista) {
      return [];
    }
    const turnos: MiTurnoEspecialista[] = await this.misTurnosEspecialistasService.obtenerMisTurnosEspecialista(idEspecialista);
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

  async finalizarTurno(idTurno: number): Promise<void> {
    // Obtener el turno para obtener el idPaciente
    const turnos = await this.turnos$.toPromise();
    const turno = turnos?.find(t => t.idTurno === idTurno);
    if (turno) {
      this.idPacienteActual = turno.idPaciente;
    }
    this.abrirModalFinalizarTurno();
    this.idTurno = idTurno;
  }

  abrirModalFinalizarTurno(): void {
    this.mostrarModalFinalizarTurno = true;
  }

  cerrarModalFinalizarTurno(): void {
    this.mostrarModalFinalizarTurno = false;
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

  async onTurnoCancelado(): Promise<void> {
    this.cargando = true;
    try {
      const idEspecialista = this.getIdEspecialista();
      if (idEspecialista) {
        const turnos = await this.misTurnosEspecialistasService.obtenerMisTurnosEspecialista(idEspecialista);
        this.turnos$ = of(turnos);
      }
    } finally {
      this.cargando = false;
    }
  }

  async onTurnoFinalizado(): Promise<void> {
    this.cargando = true;
    try {
      const idEspecialista = this.getIdEspecialista();
      if (idEspecialista) {
        const turnos = await this.misTurnosEspecialistasService.obtenerMisTurnosEspecialista(idEspecialista);
        this.turnos$ = of(turnos);
      }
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

  async aceptarTurno(idTurno: number): Promise<void> {
    this.cargando = true;
    try {
      await this.turnosService.aceptarTurno(idTurno);
      // Refrescar la lista de turnos
      const idEspecialista = this.getIdEspecialista();
      if (idEspecialista) {
        const turnos = await this.misTurnosEspecialistasService.obtenerMisTurnosEspecialista(idEspecialista);
        this.turnos$ = of(turnos);
      }
    } catch (error) {
      console.error('Error al aceptar el turno:', error);
    } finally {
      this.cargando = false;
    }
  }

  puedeAceptarTurno(estado: string): boolean {
    const estadoLower = estado.toLowerCase();
    return estadoLower !== 'realizado' && estadoLower !== 'cancelado' && estadoLower !== 'rechazado' && estadoLower !== 'aceptado' && estadoLower !== 'finalizado';
  }

  puedeRechazarTurno(estado: string): boolean {
    const estadoLower = estado.toLowerCase();
    return estadoLower === 'pendiente' || estadoLower === 'aceptado';
  }

  async rechazarTurno(idTurno: number): Promise<void> {
    this.abrirModalRechazarTurno();
    this.idTurno = idTurno;
  }

  abrirModalRechazarTurno(): void {
    this.mostrarModalRechazarTurno = true;
  }

  cerrarModalRechazarTurno(): void {
    this.mostrarModalRechazarTurno = false;
  }

  async onTurnoRechazado(): Promise<void> {
    this.cargando = true;
    try {
      const idEspecialista = this.getIdEspecialista();
      if (idEspecialista) {
        const turnos = await this.misTurnosEspecialistasService.obtenerMisTurnosEspecialista(idEspecialista);
        this.turnos$ = of(turnos);
      }
    } finally {
      this.cargando = false;
    }
  }

  abrirModalHistoriaClinica(): void {
    this.mostrarModalHistoriaClinica = true;
  }

  cerrarModalHistoriaClinica(): void {
    this.mostrarModalHistoriaClinica = false;
  }

  async onHistoriaClinicaCargada(): Promise<void> {
    this.cargando = true;
    try {
      // Refrescar la lista de turnos si es necesario
      const idEspecialista = this.getIdEspecialista();
      if (idEspecialista) {
        const turnos = await this.misTurnosEspecialistasService.obtenerMisTurnosEspecialista(idEspecialista);
        this.turnos$ = of(turnos);
      }
    } finally {
      this.cargando = false;
    }
  }
}
