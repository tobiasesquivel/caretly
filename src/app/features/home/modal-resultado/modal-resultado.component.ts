import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ClickOutsideDirective } from '@shared/directives/click-outside.directive';

@Component({
  selector: 'app-modal-resultado',
  imports: [ClickOutsideDirective],
  templateUrl: './modal-resultado.component.html',
  styleUrl: './modal-resultado.component.css'
})
export class ModalResultadoComponent {
  @Input() visible: boolean = false;
  @Input() mensaje: string = '¡Operación completada exitosamente!';
  @Output() cerrarModal = new EventEmitter<void>();

  onClose(): void {
    this.cerrarModal.emit();
  }
}
