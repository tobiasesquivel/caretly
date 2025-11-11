import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TurnosCanceladosService } from '@core/services/turnosCancelados.service';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';
import { DisableIfEmptyDirective } from '@shared/directives/disable-if-empty.directive';

@Component({
  selector: 'app-cancelar-turno-modal',
  imports: [FormsModule, ClickOutsideDirective, DisableIfEmptyDirective],
  templateUrl: './cancelar-turno-modal.component.html',
  styleUrl: './cancelar-turno-modal.component.css'
})
export class CancelarTurnoModalComponent implements OnInit {

  @Input() idTurno!: number;
  @Input() viisible: boolean = false;
  @Output() cerrarModal = new EventEmitter<void>();
  @Output() turnoCancelado = new EventEmitter<void>();
  motivo: string = '';

  constructor(private turnosCanceladosService: TurnosCanceladosService) { }

  ngOnInit(): void {
    this.idTurno = this.idTurno;
  }

  async cancelarTurno(): Promise<void> {
    if (!this.motivo || this.motivo.trim() === '') {
      return;
    }
    
    try {
      await this.turnosCanceladosService.registrarTurnoCancelado(this.idTurno, this.motivo);
      this.motivo = '';
      this.cerrarModal.emit();
      this.turnoCancelado.emit();
    } catch (error) {
      console.error('Error al cancelar turno:', error);
      // Aquí podrías mostrar un mensaje de error al usuario
    }
  }

  onClose(): void {
    this.motivo = '';
    this.cerrarModal.emit();
  }
}
