import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TurnosFinalizadosService } from '@core/services/turnosFinalizados.service';

@Component({
  selector: 'app-calificar-atencion',
  imports: [FormsModule],
  templateUrl: './calificar-atencion.component.html',
  styleUrl: './calificar-atencion.component.css'
})
export class CalificarAtencionComponent {
  @Input() idTurno!: number;
  @Input() visible: boolean = false;
  @Output() cerrarModal = new EventEmitter<void>();
  @Output() calificacionCompletada = new EventEmitter<void>();
  
  estrellas: number = 0;
  comentario: string = '';

  constructor(private turnosFinalizadosService: TurnosFinalizadosService) { }

  seleccionarEstrellas(cantidad: number): void {
    this.estrellas = cantidad;
  }

  async calificarAtencion(): Promise<void> {
    if (this.estrellas === 0) {
      return;
    }
    
    try {
      // Guardar en formato: "estrellas;comentario"
      const calificacion = `${this.estrellas};${this.comentario || ''}`;
      await this.turnosFinalizadosService.actualizarCalificacion(this.idTurno, calificacion);
      this.estrellas = 0;
      this.comentario = '';
      this.cerrarModal.emit();
      this.calificacionCompletada.emit();
    } catch (error) {
      console.error('Error al calificar atención:', error);
      // Aquí podrías mostrar un mensaje de error al usuario
    }
  }

  onClose(): void {
    this.estrellas = 0;
    this.comentario = '';
    this.cerrarModal.emit();
  }
}
