import { Component, Input, OnInit } from '@angular/core';
import { SeleccionarPacienteComponent } from './seleccionar-paciente/seleccionar-paciente.component';
import { SeleccionarEspecialidadComponent } from './seleccionar-especialidad/seleccionar-especialidad.component';
import { SeleccionarFechaComponent } from './seleccionar-fecha/seleccionar-fecha.component';
import { SeleccionarEspecialistaComponent } from './seleccionar-especialista/seleccionar-especialista.component';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { PacienteDTO } from '@features/usuarios/pacientes/modelos/pacienteDTO';
import { TurnoDTO } from '@features/turnos/modelos/turnoDTO';
import { TurnosService } from '@features/turnos/services/turnos.service';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { PacientesService } from '@features/usuarios/pacientes/services/pacientes.service';
import { SupabaseService } from '@core/services/supabase.service';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import { ModalResultadoComponent } from '../modal-resultado/modal-resultado.component';
import { SpinnerCargaComponent } from '@shared/components/spinner-carga/spinner-carga.component';


@Component({
  selector: 'app-solicitar-turno',
  imports: [SeleccionarPacienteComponent, SeleccionarEspecialistaComponent, SeleccionarFechaComponent, SeleccionarEspecialidadComponent, SeleccionarFechaComponent, ModalResultadoComponent, SpinnerCargaComponent],
  templateUrl: './solicitar-turno.component.html',
  styleUrls: ['./solicitar-turno.component.css']
})
export class SolicitarTurnoComponent implements OnInit {

  constructor(
    private turnosService: TurnosService,
    private supabaseService: SupabaseService, 
    private usuarioService: UsuarioService, 
    private pacienteService: PacientesService,
    private usuarioActualService: UsuarioActualService
  ) {
    // Inicializar paciente de forma síncrona usando UsuarioActualService
    this.inicializarPaciente();
  }

  private inicializarPaciente(): void {
    const usuarioActual = this.usuarioActualService.getUsuarioActual();
    
    if (usuarioActual && usuarioActual.paciente && usuarioActual.usuario) {
      this.paciente = {
        usuario: usuarioActual.usuario,
        paciente: usuarioActual.paciente
      };
    }
    
    // Determinar si es administrador para mostrar el selector de paciente
    this.esAdministrador = this.usuarioActualService.esAdministrador();
  }

  async ngOnInit(): Promise<void> {
    this.cargando = true;
    try {
      // Si no se pudo inicializar de forma síncrona, intentar de forma asíncrona como fallback
      if (!this.paciente) {
        const userId: string = this.supabaseService.session!.user.id;
        const usuario: UsuarioDTO = await this.usuarioService.getById(userId);
        const paciente: PacienteDTO | null = await this.pacienteService.obtenerPorIdusuario(usuario.id);

        if (paciente) {
          this.paciente = {usuario, paciente};
        }
      }
    } finally {
      this.cargando = false;
    }
  }

  paciente: {usuario: UsuarioDTO, paciente: PacienteDTO} | null = null;
  esAdministrador: boolean = false;
  profesional!: {
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    imagen: File;
    id_usuario: string;
  };

  especialidad: {
    id: number;
    nombre: string;
  } | null = null;

  turnoPreparado: Omit<TurnoDTO, 'id' | 'fecha_solicitado'> | null = null;
  
  pacienteSeleccionado: boolean = false;
  profesionalSeleccionado: boolean = false;
  especialidadSeleccionada: boolean = false;
  fechaSeleccionada: boolean = false;
  horaSeleccionada: boolean = false;

  // Contador para forzar recreación del componente seleccionar-fecha
  fechaComponentKey: number = 0;

  // Control del modal de resultado
  mostrarModalResultado: boolean = false;
  mensajeModalResultado: string = '¡Turno solicitado exitosamente!';
  
  // Control del spinner
  cargando: boolean = true;
 

  public OnPacienteSeleccionado(paciente: {usuario: UsuarioDTO, paciente: PacienteDTO}): void {
    this.paciente = paciente;
    this.pacienteSeleccionado = true;
  }

  public OnProfesionalSeleccionado(profesional: {
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    imagen: File;
    id_usuario: string;
  }): void {
    // Si cambia el profesional, resetear especialidad y estados relacionados
    const profesionalCambio = this.profesionalSeleccionado && this.profesional?.id !== profesional.id;
    
    if (profesionalCambio) {
      this.especialidad = null;
      this.especialidadSeleccionada = false;
      this.fechaSeleccionada = false;
      this.horaSeleccionada = false;
      this.turnoPreparado = null;
      this.fechaComponentKey++; // Forzar recreación del componente
    }
    
    this.profesionalSeleccionado = true;
    this.profesional = profesional;
  }

  public OnEspecialidadSeleccionada(especialidad: {
    id: number;
    nombre: string;
  }): void {
    // Si cambia la especialidad, resetear estados relacionados y forzar recreación
    const especialidadCambio = this.especialidadSeleccionada && this.especialidad?.id !== especialidad.id;
    
    if (especialidadCambio) {
      this.fechaSeleccionada = false;
      this.horaSeleccionada = false;
      this.turnoPreparado = null;
      // Ocultar temporalmente el componente para forzar recreación
      this.especialidadSeleccionada = false;
      // Incrementar contador para forzar recreación
      this.fechaComponentKey++;
      // Usar setTimeout para volver a mostrar el componente en el siguiente ciclo
      setTimeout(() => {
        this.especialidadSeleccionada = true;
        this.especialidad = especialidad;
      }, 0);
    } else {
      // Primera selección de especialidad
      this.especialidadSeleccionada = true;
      this.especialidad = especialidad;
      this.fechaComponentKey++;
    }
  }

  public async registrarTurno(): Promise<void> {
    if (!this.turnoPreparado) {
      return;
    }

    try {
      await this.turnosService.registrar(this.turnoPreparado);
      // Mostrar modal de éxito
      this.mensajeModalResultado = '¡Turno solicitado exitosamente!';
      this.mostrarModalResultado = true;
    } catch (error) {
      console.error('Error al registrar turno:', error);
      // Aquí podrías mostrar un mensaje de error si lo deseas
    }
  }

  public cerrarModalResultado(): void {
    this.mostrarModalResultado = false;
  }

  public OnTurnoPreparado(turno: Omit<TurnoDTO, 'id' | 'fecha_solicitado'>): void {
    this.turnoPreparado = turno;
    this.fechaSeleccionada = true;
  }

  public OnFechaCambiada(): void {
    // Cuando se cambia la fecha, resetear el turno preparado
    this.turnoPreparado = null;
  }

}
