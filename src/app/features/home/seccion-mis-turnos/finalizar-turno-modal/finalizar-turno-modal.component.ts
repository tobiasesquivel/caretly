import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TurnosFinalizadosService } from '@core/services/turnosFinalizados.service';

@Component({
  selector: 'app-finalizar-turno-modal',
  imports: [FormsModule],
  templateUrl: './finalizar-turno-modal.component.html',
  styleUrl: './finalizar-turno-modal.component.css'
})
export class FinalizarTurnoModalComponent {
  @Input() idTurno!: number;
  @Input() viisible: boolean = false;
  @Output() cerrarModal = new EventEmitter<void>();
  @Output() turnoFinalizado = new EventEmitter<void>();
  @Output() abrirHistoriaClinica = new EventEmitter<void>();
  resenia: string = '';
  diagnostico: string = '';

  constructor(private turnosFinalizadosService: TurnosFinalizadosService) { }

  ngOnInit(): void {
    this.idTurno = this.idTurno;
  }

  async finalizarTurno(): Promise<void> {
    if ((!this.resenia || this.resenia.trim() === '') && (!this.diagnostico || this.diagnostico.trim() === '')) {
      return;
    }
    
    try {
      // Combinar reseña y diagnóstico en el formato requerido
      const reseniaCompleta = `reseña: (${this.resenia || ''});diagnostico:(${this.diagnostico || ''})`;
      await this.turnosFinalizadosService.registrarTurnoFinalizado(this.idTurno, reseniaCompleta);
      this.resenia = '';
      this.diagnostico = '';
      this.cerrarModal.emit();
      this.turnoFinalizado.emit();
      // Emitir evento para abrir el modal de historia clínica
      this.abrirHistoriaClinica.emit();
    } catch (error) {
      console.error('Error al finalizar turno:', error);
      // Aquí podrías mostrar un mensaje de error al usuario
    } 
  }

  onClose(): void {
    this.resenia = '';
    this.diagnostico = '';
    this.cerrarModal.emit();
  }

  puedeFinalizar(): boolean {
    return (this.resenia && this.resenia.trim() !== '') || (this.diagnostico && this.diagnostico.trim() !== '') ? true : false;
  }
}
