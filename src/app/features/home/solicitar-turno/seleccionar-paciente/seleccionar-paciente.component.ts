import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { PacientesService } from '@features/usuarios/pacientes/services/pacientes.service';
import { PacienteDTO } from '@features/usuarios/pacientes/modelos/pacienteDTO';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { ETiposUsuariosDTO } from '@features/usuarios/usuarios/enums/EtiposUsuariosDTO';
import { from, Observable, of } from 'rxjs';
import { FiltroPipe } from '@shared/pipes/filtro.pipe';
import { FiltroSeleccionarPacientePipe } from './filtro-seleccionar-paciente/filtro-seleccionar-paciente.pipe';

interface Paciente {
  id: string;
  nombre: string;
  apellido: string;
  dni: number;
  edad: number;
  tipoUsuario: string;
}

@Component({
  selector: 'app-seleccionar-paciente',
  imports: [FormsModule, CommonModule, FiltroSeleccionarPacientePipe],
  templateUrl: './seleccionar-paciente.component.html',
  styleUrl: './seleccionar-paciente.component.css'
})
export class SeleccionarPacienteComponent implements OnInit {
  pacientes$: Observable<{usuario: UsuarioDTO, paciente: PacienteDTO}[]> = of([]);
  terminoBusqueda: string = '';
  
  @Output() pacienteSeleccionado = new EventEmitter<{usuario: UsuarioDTO, paciente: PacienteDTO}>();

  constructor(private usuarioService: UsuarioService, private pacienteService: PacientesService) {}

  public async ngOnInit(): Promise<void> {
    this.pacientes$ = from(this.obtenerPacientes());
  }

  public async obtenerPacientes(): Promise<{
    usuario: UsuarioDTO, paciente: PacienteDTO
  }[]> {
    const usuariodto: UsuarioDTO[] = await this.usuarioService.obtenerTodosSegunTipo(ETiposUsuariosDTO.PACIENTE);

    const pacientes: {usuario: UsuarioDTO, paciente: PacienteDTO}[] = [];

    // Usar for...of en lugar de forEach para esperar correctamente las promesas
    for (const usuario of usuariodto) {
      const paciente = await this.pacienteService.obtenerPorIdusuario(usuario.id);
      // Solo agregar si el paciente existe
      if (paciente) {
        pacientes.push({usuario, paciente});
      }
    }
    
    return pacientes;

  }

  public seleccionarPaciente(paciente: {usuario: UsuarioDTO, paciente: PacienteDTO}): void {
    this.pacienteSeleccionado.emit(paciente);
  }

}
