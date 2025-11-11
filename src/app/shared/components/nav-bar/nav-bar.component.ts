import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { SupabaseService } from '@core/services/supabase.service';
import { ETiposUsuarios } from '@features/usuarios/usuarios/enums/EtiposUsuarios';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { UsuarioActualService } from '@core/services/usuario-actual.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-nav-bar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './nav-bar.component.html',
  styleUrl: './nav-bar.component.css'
})
export class NavBarComponent implements OnInit, OnDestroy {
  public rol: string = '';
  private usuarioActualSubscription?: Subscription;

  constructor(
    private supabaseService: SupabaseService, 
    private usuarioService: UsuarioService,
    private usuarioActualService: UsuarioActualService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Obtener rol inicial
    this.rol = this.usuarioService.getRol();
    
    // Si no hay rol pero hay usuario actual, determinar el rol desde el usuario actual
    if (!this.rol) {
      const usuarioActual = this.usuarioActualService.getUsuarioActual();
      if (usuarioActual) {
        this.determinarRol(usuarioActual);
      }
    }

    // Suscribirse a cambios en el usuario actual
    this.usuarioActualSubscription = this.usuarioActualService.usuarioActual$.subscribe(usuarioActual => {
      if (usuarioActual) {
        this.determinarRol(usuarioActual);
      } else {
        this.rol = '';
      }
    });
  }

  ngOnDestroy(): void {
    this.usuarioActualSubscription?.unsubscribe();
  }

  private determinarRol(usuarioActual: any): void {
    if (usuarioActual.administrador) {
      this.rol = ETiposUsuarios.ADMINISTRADOR; // "administrador"
    } else if (usuarioActual.especialista) {
      this.rol = ETiposUsuarios.ESPECIALISTA; // "especialista"
    } else if (usuarioActual.paciente) {
      this.rol = ETiposUsuarios.PACIENTE; // "paciente"
    }
  }

  public async logOut() {
    await this.supabaseService.logOut();
    this.usuarioActualService.limpiarUsuarioActual();
    this.rol = '';
    this.router.navigate(['/auth']);
  }
}
