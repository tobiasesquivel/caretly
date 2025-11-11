import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SupabaseService } from '@core/services/supabase.service';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { PacientesService } from '@features/usuarios/pacientes/services/pacientes.service';
import { EspecialistasService } from '@features/usuarios/especialistas/services/especialistas.service';
import { AdministradoresService } from '@features/usuarios/administradores/services/administradores.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  sesionCargada = false;

  constructor(
    private supabase: SupabaseService,
    private usuarioActualService: UsuarioActualService,
    private usuarioService: UsuarioService,
    private pacientesService: PacientesService,
    private especialistasService: EspecialistasService,
    private administradoresService: AdministradoresService
  ) {}

  async ngOnInit() {
    // Primero, verificar si hay una sesión existente al cargar
    const sesionInicial = this.supabase.session;
    if (sesionInicial && !this.usuarioActualService.getUsuarioActual()) {
      await this.inicializarUsuarioActual(sesionInicial.user.id);
    }

    // Luego, suscribirse a cambios de sesión
    this.supabase.sesion$.subscribe(async (sesion) => {
      this.sesionCargada = true;
      
      if (sesion) {
        // Si hay sesión y no hay usuario actual cargado, inicializarlo
        if (!this.usuarioActualService.getUsuarioActual()) {
          await this.inicializarUsuarioActual(sesion.user.id);
        }
      } else {
        // Si no hay sesión, limpiar usuario actual
        this.usuarioActualService.limpiarUsuarioActual();
      }
    });
  }

  private async inicializarUsuarioActual(userId: string): Promise<void> {
    try {
      const usuarioDTO = await this.usuarioService.getById(userId);
      const paciente = await this.pacientesService.obtenerPorIdusuario(userId);
      const especialista = await this.especialistasService.obtenerPorIdUsuario(userId);
      const administrador = await this.administradoresService.obtenerPorIdUsuario(userId);

      // Restaurar el rol
      await this.usuarioService.setRol(userId);

      this.usuarioActualService.setUsuarioActual({
        usuario: usuarioDTO,
        paciente: paciente || undefined,
        especialista: especialista || undefined,
        administrador: administrador || undefined,
      });
    } catch (error) {
      console.error('Error al inicializar usuario actual:', error);
    }
  }
}
