import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ListaUsuariosComponent } from './components/lista-usuarios/lista-usuarios.component';
import { CrearUsuariosComponent } from './components/crear-usuarios/crear-usuarios.component';

@Component({
  selector: 'app-seccion-usuarios',
  standalone: true,
  imports: [FormsModule, CommonModule, ListaUsuariosComponent, CrearUsuariosComponent],
  templateUrl: './seccion-usuarios.component.html',
})
export class SeccionUsuariosComponent {
  public opcionSeleccionada: 'lista' | 'nuevo' | null = 'lista';
}