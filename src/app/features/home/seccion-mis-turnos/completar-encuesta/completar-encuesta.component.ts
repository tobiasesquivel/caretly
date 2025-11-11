import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TurnosFinalizadosService } from '@core/services/turnosFinalizados.service';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';
import { DisableIfEmptyDirective } from '@shared/directives/disable-if-empty.directive';

@Component({
  selector: 'app-completar-encuesta',
  imports: [FormsModule, ClickOutsideDirective, DisableIfEmptyDirective],
  templateUrl: './completar-encuesta.component.html',
  styleUrl: './completar-encuesta.component.css'
})
export class CompletarEncuestaComponent {
  @Input() idTurno!: number;
  @Input() visible: boolean = false;
  @Output() cerrarModal = new EventEmitter<void>();
  @Output() encuestaCompletada = new EventEmitter<void>();
  encuesta: string = '';

  constructor(private turnosFinalizadosService: TurnosFinalizadosService) { }

  async completarEncuesta(): Promise<void> {
    if (!this.encuesta || this.encuesta.trim() === '') {
      return;
    }
    
    try {
      await this.turnosFinalizadosService.actualizarEncuesta(this.idTurno, this.encuesta);
      this.encuesta = '';
      this.cerrarModal.emit();
      this.encuestaCompletada.emit();
    } catch (error) {
      console.error('Error al completar encuesta:', error);
      // Aquí podrías mostrar un mensaje de error al usuario
    }
  }

  onClose(): void {
    this.encuesta = '';
    this.cerrarModal.emit();
  }
}
