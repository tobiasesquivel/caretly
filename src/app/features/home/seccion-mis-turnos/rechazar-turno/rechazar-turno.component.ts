import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TurnosRechazadosService } from '@features/turnos/services/turnosRechazados.service';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';
import { DisableIfEmptyDirective } from '@shared/directives/disable-if-empty.directive';

@Component({
  selector: 'app-rechazar-turno',
  imports: [FormsModule, ClickOutsideDirective, DisableIfEmptyDirective],
  templateUrl: './rechazar-turno.component.html',
  styleUrl: './rechazar-turno.component.css'
})
export class RechazarTurnoComponent implements OnInit {

  @Input() idTurno!: number;
  @Input() viisible: boolean = false;
  @Output() cerrarModal = new EventEmitter<void>();
  @Output() turnoRechazado = new EventEmitter<void>();
  motivo: string = '';

  constructor(private turnosRechazadosService: TurnosRechazadosService) { }

  ngOnInit(): void {
    this.idTurno = this.idTurno;
  }

  async rechazarTurno(): Promise<void> {
    if (!this.motivo || this.motivo.trim() === '') {
      return;
    }
    
    try {
      await this.turnosRechazadosService.registrarTurnoRechazado(this.idTurno, this.motivo);
      this.motivo = '';
      this.cerrarModal.emit();
      this.turnoRechazado.emit();
    } catch (error) {
      console.error('Error al rechazar turno:', error);
      // Aquí podrías mostrar un mensaje de error al usuario
    }
  }

  onClose(): void {
    this.motivo = '';
    this.cerrarModal.emit();
  }
}
