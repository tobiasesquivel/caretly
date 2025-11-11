import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AuthTokenResponsePassword, AuthWeakPasswordError } from '@supabase/supabase-js';
import { ETiposUsuarios } from '@features/usuarios/usuarios/enums/EtiposUsuarios';
import { ETiposUsuariosDTO } from '@features/usuarios/usuarios/enums/EtiposUsuariosDTO';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  constructor() {

  }




}
