import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-ver-resenia-modal',
  imports: [],
  templateUrl: './ver-resenia-modal.component.html',
  styleUrl: './ver-resenia-modal.component.css'
})
export class VerReseniaModalComponent {
  @Input() resenia: string | null = null;
  @Input() visible: boolean = false;
  @Output() cerrarModal = new EventEmitter<void>();

  onClose(): void {
    this.cerrarModal.emit();
  }

  get reseniaSeparada(): { resenia: string, diagnostico: string } {
    if (!this.resenia) {
      return { resenia: '', diagnostico: '' };
    }
    
    const partes = this.resenia.split(';');
    return {
      resenia: partes[0]?.trim() || '',
      diagnostico: partes[1]?.trim() || ''
    };
  }
}
