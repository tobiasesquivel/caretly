import { Injectable } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { AdministradorDTO } from '../models/administradorDTO';
import { Administrador } from '../models/administrador';
import { SupabaseClient } from '@supabase/supabase-js';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';

@Injectable({
  providedIn: 'root',
})
export class AdministradoresService {
  private nombreTabla: string = 'administradores';
  private pathBucket: string = 'administradores';
  constructor(
    private supabaseService: SupabaseService,
    private usuarioService: UsuarioService
  ) {}

  public async registrar(
    administrador: Omit<Administrador, 'id' | 'imagenUrl'>,
    imagen: File
  ): Promise<AdministradorDTO> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const usuarioDTO: UsuarioDTO = await this.usuarioService.registrarUsuario(
      administrador
    );

    const resultadoImagen = await this.supabaseService.subirImagen(
      imagen,
      `${this.pathBucket}/${administrador.nombre}${administrador.apellido}/`
    );

    // Remover el prefijo "imagenes/" del fullPath si existe
    const limpiarPath = (fullPath: string): string => {
      return fullPath.startsWith('imagenes/') 
        ? fullPath.replace('imagenes/', '') 
        : fullPath;
    };

    const administradorDTO: Omit<AdministradorDTO, 'id'> = {
      id_usuario: usuarioDTO.id,
      imagen_url: limpiarPath(resultadoImagen!.fullPath),
    };

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .insert<Omit<AdministradorDTO, 'id'>>(administradorDTO)
      .select<'*', AdministradorDTO>()
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  public async obtenerPorIdUsuario(idUsuario: string): Promise<AdministradorDTO | null> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', AdministradorDTO>()
      .eq('id_usuario', idUsuario)
      .maybeSingle();
    
    if (error) throw new Error(error.message);
    return data;
  }
}
