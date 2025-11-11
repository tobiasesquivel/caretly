import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { SupabaseService } from '@core/services/supabase.service';
import { UsuarioActualService } from '@core/services/usuario-actual.service';

export const estaLoggeadoGuard: CanActivateChildFn = async (childRoute, state) => {
  const supabaseService: SupabaseService = inject(SupabaseService);
  const usuarioActualService: UsuarioActualService = inject(UsuarioActualService);
  const router: Router = inject(Router);
  
  // Verificar sesión
  const sesion = supabaseService.getSesion();
  if (!sesion) {
    return router.createUrlTree(['/auth/login']);
  }

  // Esperar un momento para que el usuario actual se cargue (si no está cargado)
  // Esto es necesario cuando se recarga la página
  if (!usuarioActualService.getUsuarioActual()) {
    // Esperar hasta 3 segundos para que el usuario se cargue
    let intentos = 0;
    const maxIntentos = 30; // 30 intentos de 100ms = 3 segundos
    
    while (!usuarioActualService.getUsuarioActual() && intentos < maxIntentos) {
      await new Promise(resolve => setTimeout(resolve, 100));
      intentos++;
    }
    
    // Si después de esperar aún no hay usuario, verificar sesión nuevamente
    if (!usuarioActualService.getUsuarioActual()) {
      const sesionNueva = supabaseService.getSesion();
      if (!sesionNueva) {
        return router.createUrlTree(['/auth/login']);
      }
    }
  }
  
  return true;
};
