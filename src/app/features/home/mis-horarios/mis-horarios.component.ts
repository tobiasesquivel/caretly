import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { DisponibilidadesEspecialistasService } from '@features/usuarios/especialistas/services/disponibilidadesEspecialistas.service';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { EspecialistaEspecialidadDTO } from '@features/usuarios/especialistas/modelos/especialistaEspecialidadDTO';
import { EspecialidadDTO } from '@features/usuarios/especialidades/modelos/especialidadDTO';
import { DisponibilidadEspecialistaDTO } from '@features/usuarios/especialistas/modelos/disponibilidadEspecialistaDTO';
import { ModalResultadoComponent } from '../modal-resultado/modal-resultado.component';
import { SpinnerCargaComponent } from '@shared/components/spinner-carga/spinner-carga.component';

interface DisponibilidadPorDia {
  diaSemana: string;
  horaInicio: string;
  horaFin: string;
  seleccionado: boolean;
}

interface EspecialidadConDisponibilidades {
  especialidadEspecialista: EspecialistaEspecialidadDTO;
  especialidad: EspecialidadDTO;
  disponibilidades: DisponibilidadPorDia[];
}

@Component({
  selector: 'app-mis-horarios',
  imports: [CommonModule, FormsModule, ModalResultadoComponent, SpinnerCargaComponent],
  templateUrl: './mis-horarios.component.html',
  styleUrl: './mis-horarios.component.css'
})
export class MisHorariosComponent implements OnInit {
  especialidadesConDisponibilidades: EspecialidadConDisponibilidades[] = [];
  esEspecialista: boolean = false;

  // Control del modal de resultado
  mostrarModalResultado: boolean = false;
  mensajeModalResultado: string = '¡Operación completada exitosamente!';
  
  // Control del spinner
  cargando: boolean = true;

  // Horarios permitidos según el día
  horariosLunesAViernes: string[] = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];
  horariosSabado: string[] = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00'];
  
  diasSemana: { valor: string, nombre: string, horarios: string[] }[] = [
    { valor: 'lunes', nombre: 'Lunes', horarios: this.horariosLunesAViernes },
    { valor: 'martes', nombre: 'Martes', horarios: this.horariosLunesAViernes },
    { valor: 'miercoles', nombre: 'Miércoles', horarios: this.horariosLunesAViernes },
    { valor: 'jueves', nombre: 'Jueves', horarios: this.horariosLunesAViernes },
    { valor: 'viernes', nombre: 'Viernes', horarios: this.horariosLunesAViernes },
    { valor: 'sabado', nombre: 'Sábado', horarios: this.horariosSabado }
  ];

  constructor(
    private usuarioActualService: UsuarioActualService,
    private especialistasEspecialidadesService: EspecialistasEspecialidadesService,
    private disponibilidadesService: DisponibilidadesEspecialistasService,
    private especialidadesService: EspecialidadesService
  ) {}

  async ngOnInit(): Promise<void> {
    this.cargando = true;
    try {
      // Verificar que el usuario sea especialista
      if (!this.usuarioActualService.esEspecialista()) {
        this.esEspecialista = false;
        return;
      }

      this.esEspecialista = true;
      await this.cargarEspecialidadesYDisponibilidades();
    } finally {
      this.cargando = false;
    }
  }

  async cargarEspecialidadesYDisponibilidades(): Promise<void> {
    const idEspecialista = this.usuarioActualService.getIdEspecialista();
    
    if (!idEspecialista) {
      return;
    }

    // Obtener especialidades del especialista
    const especialidadesEspecialista = await this.especialistasEspecialidadesService.obtenerEspecialidadesPorEspecialista(idEspecialista);
    
    this.especialidadesConDisponibilidades = [];

    for (const especialidadEspecialista of especialidadesEspecialista) {
      // Obtener información de la especialidad
      const especialidad = await this.especialidadesService.obtenerPorId(especialidadEspecialista.id_especialidad);
      
      // Obtener disponibilidades existentes
      const disponibilidadesExistentes = await this.disponibilidadesService.obtenerPorIdEspecialistaEspecialidad(especialidadEspecialista.id);
      
      // Crear disponibilidades por día
      const disponibilidades: DisponibilidadPorDia[] = this.diasSemana.map(dia => {
        const disponibilidadExistente = disponibilidadesExistentes.find(d => d.dia_semana === dia.valor);
        return {
          diaSemana: dia.valor,
          horaInicio: disponibilidadExistente?.hora_inicio || dia.horarios[0],
          horaFin: disponibilidadExistente?.hora_fin || dia.horarios[dia.horarios.length - 1],
          seleccionado: !!disponibilidadExistente
        };
      });

      this.especialidadesConDisponibilidades.push({
        especialidadEspecialista,
        especialidad,
        disponibilidades
      });
    }
  }

  async guardarDisponibilidades(especialidadConDisponibilidades: EspecialidadConDisponibilidades): Promise<void> {
    const idEspecialistaEspecialidad = especialidadConDisponibilidades.especialidadEspecialista.id;

    // Validar que todos los días seleccionados tengan horarios válidos
    const diasInvalidos = especialidadConDisponibilidades.disponibilidades.filter(
      d => d.seleccionado && !this.validarHorarios(d)
    );

    if (diasInvalidos.length > 0) {
      this.mensajeModalResultado = 'Por favor, corrija los horarios. La hora de fin debe ser posterior a la hora de inicio.';
      this.mostrarModalResultado = true;
      return;
    }

    try {
      // Eliminar disponibilidades existentes
      await this.disponibilidadesService.eliminarPorIdEspecialistaEspecialidad(idEspecialistaEspecialidad);

      // Registrar nuevas disponibilidades solo para los días seleccionados
      for (const disponibilidad of especialidadConDisponibilidades.disponibilidades) {
        if (disponibilidad.seleccionado && this.validarHorarios(disponibilidad)) {
          await this.disponibilidadesService.registrar({
            id_especialista_especialidad: idEspecialistaEspecialidad,
            hora_inicio: disponibilidad.horaInicio,
            hora_fin: disponibilidad.horaFin,
            dia_semana: disponibilidad.diaSemana
          });
        }
      }

      this.mensajeModalResultado = 'Disponibilidades guardadas correctamente';
      this.mostrarModalResultado = true;
    } catch (error) {
      console.error('Error al guardar disponibilidades:', error);
      this.mensajeModalResultado = 'Error al guardar las disponibilidades';
      this.mostrarModalResultado = true;
    }
  }

  obtenerHorariosPorDia(diaSemana: string): string[] {
    const dia = this.diasSemana.find(d => d.valor === diaSemana);
    return dia ? dia.horarios : [];
  }

  validarHorarios(disponibilidad: DisponibilidadPorDia): boolean {
    const horarios = this.obtenerHorariosPorDia(disponibilidad.diaSemana);
    const inicioIndex = horarios.indexOf(disponibilidad.horaInicio);
    const finIndex = horarios.indexOf(disponibilidad.horaFin);
    
    return inicioIndex >= 0 && finIndex >= 0 && inicioIndex < finIndex;
  }

  obtenerNombreDia(diaSemana: string): string {
    const dia = this.diasSemana.find(d => d.valor === diaSemana);
    return dia ? dia.nombre : diaSemana;
  }

  onDiaSeleccionado(disponibilidad: DisponibilidadPorDia): void {
    if (disponibilidad.seleccionado) {
      // Ajustar horarios según el día
      const horarios = this.obtenerHorariosPorDia(disponibilidad.diaSemana);
      disponibilidad.horaInicio = horarios[0];
      disponibilidad.horaFin = horarios[horarios.length - 1];
    }
  }

  onDiaCambiado(disponibilidad: DisponibilidadPorDia): void {
    // Ajustar horarios cuando se cambia el día
    const horarios = this.obtenerHorariosPorDia(disponibilidad.diaSemana);
    
    // Verificar que los horarios actuales sean válidos para el nuevo día
    if (!horarios.includes(disponibilidad.horaInicio)) {
      disponibilidad.horaInicio = horarios[0];
    }
    if (!horarios.includes(disponibilidad.horaFin)) {
      disponibilidad.horaFin = horarios[horarios.length - 1];
    }
    
    // Asegurar que hora de fin sea posterior a hora de inicio
    const inicioIndex = horarios.indexOf(disponibilidad.horaInicio);
    const finIndex = horarios.indexOf(disponibilidad.horaFin);
    
    if (finIndex <= inicioIndex) {
      disponibilidad.horaFin = horarios[inicioIndex + 1] || horarios[horarios.length - 1];
    }
  }

  cerrarModalResultado(): void {
    this.mostrarModalResultado = false;
  }
}
