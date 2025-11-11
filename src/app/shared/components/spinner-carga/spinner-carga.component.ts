import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-spinner-carga',
  imports: [],
  templateUrl: './spinner-carga.component.html',
  styleUrl: './spinner-carga.component.css'
})
export class SpinnerCargaComponent {
  @Input() mensaje: string = 'Cargando...';
  @Input() tamano: 'pequeno' | 'mediano' | 'grande' = 'mediano';

  obtenerClaseTamano(): string {
    switch (this.tamano) {
      case 'pequeno':
        return 'h-6 w-6';
      case 'mediano':
        return 'h-12 w-12';
      case 'grande':
        return 'h-16 w-16';
      default:
        return 'h-12 w-12';
    }
  }
}

