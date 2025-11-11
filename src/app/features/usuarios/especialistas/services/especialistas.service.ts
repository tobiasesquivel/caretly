import { Injectable } from '@angular/core';
import { Especialista } from '../modelos/especialista';
import { SupabaseService } from '@core/services/supabase.service';
import { SupabaseClient } from '@supabase/supabase-js';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { EspecialistaDTO } from '../modelos/especialistaDTO';
import { EspecialidadesService } from '@features/usuarios/especialidades/services/especialidades.service';
import { EspecialidadDTO } from '@features/usuarios/especialidades/modelos/especialidadDTO';
import { EspecialistasEspecialidadesService } from './EspecialistasEspecialidades.service';
import { EspecialistaEspecialidad } from '../modelos/especialistaEspecialidad';
import { ETiposUsuariosDTO } from '@features/usuarios/usuarios/enums/EtiposUsuariosDTO';

@Injectable({
  providedIn: 'root',
})
export class EspecialistasService {
  private nombreTabla: string = 'especialistas';
  private pathBucket: string = 'especialistas';

  constructor(
    private supabaseService: SupabaseService,
    private usuarioService: UsuarioService,
    private especialidadesService: EspecialidadesService,
    private especialistasEspecialidadesService: EspecialistasEspecialidadesService
  ) { }

  public async registrar(
    especialista: Omit<Especialista, 'id' | 'imagen_url'>,
    imagen: File,
    especialidades: string[]
  ): Promise<EspecialistaDTO> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const usuarioDTO: UsuarioDTO = await this.usuarioService.registrarUsuario(
      especialista
    );

    const resultadoImagen = await this.supabaseService.subirImagen(
      imagen,
      `${this.pathBucket}/${especialista.nombre}${especialista.apellido}/`
    );

    // Remover el prefijo "imagenes/" del fullPath si existe
    const limpiarPath = (fullPath: string): string => {
      return fullPath.startsWith('imagenes/') 
        ? fullPath.replace('imagenes/', '') 
        : fullPath;
    };

    const especialistaDTO: Omit<EspecialistaDTO, 'id'> = {
      id_usuario: usuarioDTO.id,
      imagen_url: limpiarPath(resultadoImagen!.fullPath),
      habilitado: false,
    };

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .insert<Omit<EspecialistaDTO, 'id'>>(especialistaDTO)
      .select<'*', EspecialistaDTO>()
      .single();

    if (error) throw new Error(error.message);

    const especialidadesDTO: EspecialidadDTO[] =
      await this.especialidadesService.obtenerPorNombreArray(especialidades);
    especialidadesDTO.forEach(async (especialidadDTO: EspecialidadDTO) => {
      const especialistaEspecialidad: Omit<EspecialistaEspecialidad, 'id'> = {
        idEspecialista: data.id,
        idEspecialidad: especialidadDTO.id,
        duracionMinutos: 30,
      };
      await this.especialistasEspecialidadesService.registrar(
        especialistaEspecialidad
      );
    });

    return { id: data.id, ...especialistaDTO };
  }

  public async obtenerTodos(): Promise<EspecialistaDTO[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', EspecialistaDTO>();

    if (error) throw new Error(error.message);

    return data;
  }

  public async actualizarHabilitacion(
    id: number,
    habilitado: boolean
  ): Promise<boolean> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { error } = await cliente
      .from(this.nombreTabla)
      .update({ habilitado })
      .eq('id', id);

    if (error) {
      console.error('Error actualizando habilitado:', error.message);
      return false;
    }

    return true;
  }

  public async obtenerPorEmail(email: string): Promise<EspecialistaDTO | null> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data: { user }, error: userError } = await cliente.auth.getUser();

    if (userError || !user) {
      throw new Error('Usuario no encontrado');
    }

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', EspecialistaDTO>()
      .eq('id_usuario', user.id)
      .maybeSingle();

    if (error) throw new Error(error.message);

    return data;
  }

  public async obtenerEspecialistasSeleccionarEspecialista(): Promise<{
    id: number,
    dni: number,
    nombre: string,
    apellido: string,
    edad: number,
    imagen: File,
    id_usuario: string,
  }[]> {
    const usuarios: UsuarioDTO[] = await this.usuarioService.obtenerTodosSegunTipo(ETiposUsuariosDTO.ESPECIALISTA);
    const especialistas: EspecialistaDTO[] = await this.obtenerTodos();

    const resultadoPromises = usuarios
      .map(async usuario => {
        const especialista = especialistas.find(e => e.id_usuario === usuario.id);

        if (especialista) {
          let imagen: File | null = null;
          if (especialista.imagen_url) {
            try {
              imagen = await this.supabaseService.obtenerImagen(especialista.imagen_url);
            } catch (e) {
              console.error("Error obteniendo imagen de especialista:", e);
            }
          }
          return {
            id: especialista.id,
            id_usuario: especialista.id_usuario,
            dni: usuario.dni,
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            edad: usuario.edad,
            imagen: imagen as File
          };
        }
        return null;
      });

    const resultado = (await Promise.all(resultadoPromises)).filter(item => item !== null) as {
      id: number,
      dni: number,
      nombre: string,
      apellido: string,
      edad: number,
      imagen: File,
      id_usuario: string,
    }[];

    return resultado;
  }
  
  public async obtenerPorId(id: number): Promise<EspecialistaDTO> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', EspecialistaDTO>()
      .eq('id', id)
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  public async obtenerPorIdUsuario(idUsuario: string): Promise<EspecialistaDTO | null> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', EspecialistaDTO>()
      .eq('id_usuario', idUsuario)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  }


}
