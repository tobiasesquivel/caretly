import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { EspecialistaEspecialidadDTO } from '@features/usuarios/especialistas/modelos/especialistaEspecialidadDTO';
import { EspecialistasEspecialidadesService } from '@features/usuarios/especialistas/services/EspecialistasEspecialidades.service';
import { DisponibilidadEspecialistaDTO } from '@features/usuarios/especialistas/modelos/disponibilidadEspecialistaDTO';
import { DisponibilidadesEspecialistasService } from '@features/usuarios/especialistas/services/disponibilidadesEspecialistas.service';
import { TurnoDTO } from '@features/turnos/modelos/turnoDTO';
import { PacienteDTO } from '@features/usuarios/pacientes/modelos/pacienteDTO';
import { TurnosService } from '@features/turnos/services/turnos.service';

@Component({
  selector: 'app-seleccionar-fecha',
  imports: [TitleCasePipe],
  templateUrl: './seleccionar-fecha.component.html',
  styleUrl: './seleccionar-fecha.component.css'
})
export class SeleccionarFechaComponent implements OnInit {

  @Input() especialista!: {
    id: number;
    dni: number;
    nombre: string;
    apellido: string;
    edad: number;
    imagen: File;
    id_usuario: string;
  };
  @Input() especialidad!: {
    id: number;
    nombre: string;
  };
  @Input() paciente!: {
    usuario: any;
    paciente: PacienteDTO;
  };

  @Output() turnoPreparado = new EventEmitter<Omit<TurnoDTO, 'id' | 'fecha_solicitado'>>();
  @Output() fechaCambiada = new EventEmitter<void>();

  especialistaEspecialidad: EspecialistaEspecialidadDTO | null = null; 
  disponibilidadesEspecialista: DisponibilidadEspecialistaDTO[] = [];
  turnosExistentes: TurnoDTO[] = [];
  
  fechasConTurnos: {
    fecha: Date;
    diaSemana: string;
    turnos: { horaInicio: string; horaFin: string }[];
  }[] = [];

  fechaSeleccionada: Date | null = null;
  horaSeleccionada: string | null = null;

  constructor(
    private especialistaEspecialidadesService: EspecialistasEspecialidadesService, 
    private disponibilidadesEspecialistasService: DisponibilidadesEspecialistasService,
    private turnosService: TurnosService
  ) {}
  
  async ngOnInit(): Promise<void> {
    this.especialistaEspecialidad = await this.especialistaEspecialidadesService.obtenerRegistrosPorEspecialistaEspecialidad(
      this.especialista.id, 
      this.especialidad.id
    );

    this.disponibilidadesEspecialista = await this.disponibilidadesEspecialistasService.obtenerPorIdEspecialistaEspecialidad(
      this.especialistaEspecialidad.id
    );

    // Obtener todos los turnos del especialista para validar conflictos
    await this.obtenerTurnosExistentes();

    this.generarFechasConTurnos();
  }

  private async obtenerTurnosExistentes(): Promise<void> {
    // Obtener todas las especialidades del especialista
    const especialidadesEspecialista = await this.especialistaEspecialidadesService.obtenerEspecialidadesPorEspecialista(
      this.especialista.id
    );

    // Obtener los IDs de todas las especialidades del especialista
    const idsEspecialistaEspecialidad = especialidadesEspecialista.map(ee => ee.id);

    // Calcular rango de fechas (próximos 15 días)
    const hoy = new Date();
    const fechaInicio = hoy.toISOString().split('T')[0];
    const fechaFin = new Date(hoy);
    fechaFin.setDate(hoy.getDate() + 15);
    const fechaFinStr = fechaFin.toISOString().split('T')[0];

    // Obtener todos los turnos del especialista en ese rango de fechas
    this.turnosExistentes = await this.turnosService.obtenerTurnosPorIdsEspecialistaEspecialidad(
      idsEspecialistaEspecialidad,
      fechaInicio,
      fechaFinStr
    );
  }



  /* 
  Las fechas que se pueden mostrar solo estaran dentro de los proximos 15 dias.
  1. Averiguar primero la especialistaEspecialidad.
  Esta contiene quien es el especialista, la especialidad y la duracion de los turnos en minutos.
  2. En la tabla disponibilidadesEspecialistas, estaran los dias de la semana y en que horario
  esta disponible el especialista para atender.

  Para mostrar las fechas, debemos de consultar a la tabla disponibilidadesEspecialistas,
  agarrando TODOS los registros que tengan como id_especialista_especialidad 
  al id_especislistaEspecialidad, que este conformado por el id del especialista y el id de la especialidad.

  Con esa informacion ya sabemos: 
  - El especialista y la especialidad que debe de cumplir
  - Que dias esta disponible este especialista para esa especialidad
  - A que hora comienza y a que hora termina
  
  Con esta informacion, hay que hacer lo siguiente:

  1. Obtener las fechas de los proximos 15 dias.
  2. Para cada fecha, determinas que dia de la semana cae.

  

  3. Buscamos en mi campo disponibilidadesEspecialista
  como dia de la semana, el dia de la semana que obtuvimos en el paso 2.
  y en base a esos registros, creamos opciones de turnos para esa fecha.
  3.1 Ordenar los turnos por hora de inicio.
  4. Cada uno de esos turnos estara dentro de la hora de inicio y la hora de fin.
  5. Para conocer la duracion del turno, obtendremos ese dato de la tabla
  especialistas_especialidades.
  */


  private generarFechasConTurnos(): void {
    const hoy = new Date();
    this.fechasConTurnos = [];

    for (let i = 0; i < 15; i++) {
      const nuevaFecha = new Date(hoy);
      nuevaFecha.setDate(hoy.getDate() + i);
      
      const diaSemana = nuevaFecha.toLocaleDateString('es-ES', { weekday: 'long' });
      
      // Buscar disponibilidades para este día de la semana
      const disponibilidadesDelDia = this.disponibilidadesEspecialista.filter(
        disp => disp.dia_semana.toLowerCase() === diaSemana.toLowerCase()
      );

      if (disponibilidadesDelDia.length > 0 && this.especialistaEspecialidad) {
        const turnos: { horaInicio: string; horaFin: string }[] = [];
        
        disponibilidadesDelDia.forEach(disponibilidad => {
          const turnosDelDia = this.generarTurnosParaDisponibilidad(
            disponibilidad.hora_inicio,
            disponibilidad.hora_fin,
            this.especialistaEspecialidad!.duracion_minutos
          );
          turnos.push(...turnosDelDia);
        });

        // Filtrar turnos que no tienen conflictos con turnos existentes
        const turnosDisponibles = turnos.filter(turno => 
          !this.tieneConflictoConTurnoExistente(nuevaFecha, turno.horaInicio, turno.horaFin)
        );

        // Ordenar turnos por hora de inicio
        turnosDisponibles.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

        if (turnosDisponibles.length > 0) {
          this.fechasConTurnos.push({
            fecha: nuevaFecha,
            diaSemana,
            turnos: turnosDisponibles
          });
        }
      }
    }
  }

  private generarTurnosParaDisponibilidad(
    horaInicio: string,
    horaFin: string,
    duracionMinutos: number
  ): { horaInicio: string; horaFin: string }[] {
    const turnos: { horaInicio: string; horaFin: string }[] = [];
    
    const [horaInicioH, minutoInicioM] = horaInicio.split(':').map(Number);
    const [horaFinH, minutoFinM] = horaFin.split(':').map(Number);
    
    const inicioTotalMinutos = horaInicioH * 60 + minutoInicioM;
    const finTotalMinutos = horaFinH * 60 + minutoFinM;
    
    let horaActualMinutos = inicioTotalMinutos;
    
    while (horaActualMinutos + duracionMinutos <= finTotalMinutos) {
      const horaInicioTurno = this.minutosAHora(horaActualMinutos);
      const horaFinTurno = this.minutosAHora(horaActualMinutos + duracionMinutos);
      
      turnos.push({
        horaInicio: horaInicioTurno,
        horaFin: horaFinTurno
      });
      
      horaActualMinutos += duracionMinutos;
    }
    
    return turnos;
  }

  private minutosAHora(minutos: number): string {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  private tieneConflictoConTurnoExistente(fecha: Date, horaInicio: string, horaFin: string): boolean {
    const fechaStr = fecha.toISOString().split('T')[0];
    
    // Convertir horas a minutos para comparar
    const [horaInicioH, minutoInicioM] = horaInicio.split(':').map(Number);
    const [horaFinH, minutoFinM] = horaFin.split(':').map(Number);
    const inicioMinutos = horaInicioH * 60 + minutoInicioM;
    const finMinutos = horaFinH * 60 + minutoFinM;

    // Verificar si hay algún turno existente que se solape
    return this.turnosExistentes.some(turno => {
      // Verificar que sea la misma fecha
      if (turno.fecha !== fechaStr) {
        return false;
      }

      // Convertir el turno existente a minutos
      const [turnoHoraInicioH, turnoMinutoInicioM] = turno.hora_inicio.split(':').map(Number);
      const turnoInicioMinutos = turnoHoraInicioH * 60 + turnoMinutoInicioM;
      const turnoFinMinutos = turnoInicioMinutos + turno.duracion_minutos;

      // Verificar solapamiento: dos rangos se solapan si:
      // inicio1 < fin2 Y inicio2 < fin1
      return inicioMinutos < turnoFinMinutos && turnoInicioMinutos < finMinutos;
    });
  }

  formatearFecha(fecha: Date): string {
    const año = fecha.getFullYear();
    const mes = (fecha.getMonth() + 1).toString().padStart(2, '0');
    const dia = fecha.getDate().toString().padStart(2, '0');
    return `(${año}-${mes}-${dia})`;
  }

  obtenerTurnosDeFechaSeleccionada(): { horaInicio: string; horaFin: string }[] {
    if (!this.fechaSeleccionada) {
      return [];
    }
    const fechaSeleccionadaStr = this.fechaSeleccionada.toISOString().split('T')[0];
    const fechaConTurnos = this.fechasConTurnos.find(
      f => f.fecha.toISOString().split('T')[0] === fechaSeleccionadaStr
    );
    return fechaConTurnos ? fechaConTurnos.turnos : [];
  }

  onFechaSeleccionada(fecha: Date): void {
    const fechaAnterior = this.fechaSeleccionada;
    this.fechaSeleccionada = fecha;
    this.horaSeleccionada = null; // Resetear hora al cambiar fecha
    
    // Si había una fecha seleccionada anteriormente, emitir evento para resetear el turno
    if (fechaAnterior) {
      this.fechaCambiada.emit();
    }
  }

  onHoraSeleccionada(horaInicio: string): void {
    this.horaSeleccionada = horaInicio;
    this.prepararTurno();
  }

  private prepararTurno(): void {
    if (!this.fechaSeleccionada || !this.horaSeleccionada || !this.especialistaEspecialidad || !this.paciente) {
      return;
    }

    // Formatear fecha como string (YYYY-MM-DD)
    const fechaFormateada = this.fechaSeleccionada.toISOString().split('T')[0];

    const turno: Omit<TurnoDTO, 'id' | 'fecha_solicitado'> = {
      fecha: fechaFormateada,
      hora_inicio: this.horaSeleccionada,
      id_especialista_especialidad: this.especialistaEspecialidad.id,
      id_paciente: this.paciente.paciente.id,
      duracion_minutos: this.especialistaEspecialidad.duracion_minutos,
      resenia: null,
      estado: 'pendiente'
    };

    this.turnoPreparado.emit(turno);
  }

}
