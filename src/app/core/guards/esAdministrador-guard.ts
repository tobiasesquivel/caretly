import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { UsuarioActualService } from '@core/services/usuario-actual.service';

export const esAdministradorGuard: CanActivateChildFn = async (childRoute, state) => {
  const usuarioActualService: UsuarioActualService = inject(UsuarioActualService);
  const router: Router = inject(Router);
  
  // Esperar a que el usuario actual se cargue (si no está cargado)
  if (!usuarioActualService.getUsuarioActual()) {
    let intentos = 0;
    const maxIntentos = 30; // 30 intentos de 100ms = 3 segundos
    
    while (!usuarioActualService.getUsuarioActual() && intentos < maxIntentos) {
      await new Promise(resolve => setTimeout(resolve, 100));
      intentos++;
    }
  }
  
  if (!usuarioActualService.esAdministrador()) {
    return router.createUrlTree(['/home']);
  }
  
  return true;
};

