import { Injectable } from '@angular/core';
import { SupabaseService } from '../../../../core/services/supabase.service';
import { Paciente } from '../modelos/paciente';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { SupabaseClient } from '@supabase/supabase-js';
import { ObraSocialService } from '../obrasSociales/obraSocial.service';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { PacienteDTO } from '../modelos/pacienteDTO';

@Injectable({
  providedIn: 'root',
})
export class PacientesService {
  private nombreTabla: string = 'pacientes';
  private pathBucket: string = 'pacientes';

  constructor(
    private usuarioService: UsuarioService,
    private supabaseService: SupabaseService,
    private obraSocialService: ObraSocialService
  ) {}

  public async registrar(
    paciente: Omit<Paciente, 'id' | 'imagenUnoUrl' | 'imagenDosUrl'>,
    imagenes: File[]
  ): Promise<PacienteDTO> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const id_obraSocial: number = (
      await this.obraSocialService.obtenerPorNombre(paciente.obraSocial)
    ).id;

    const usuarioDTO: UsuarioDTO = await this.usuarioService.registrarUsuario(
      paciente
    );

    const resultadosImagenes = await this.supabaseService.subirImagenes(
      imagenes,
      `${this.pathBucket}/${paciente.nombre}${paciente.apellido}/`
    );

    // Remover el prefijo "imagenes/" del fullPath si existe
    const limpiarPath = (fullPath: string): string => {
      return fullPath.startsWith('imagenes/') 
        ? fullPath.replace('imagenes/', '') 
        : fullPath;
    };

    const pacienteDTO: Omit<PacienteDTO, 'id'> = {
      id_usuario: usuarioDTO.id,
      id_obra_social: id_obraSocial,
      imagen_uno_url: limpiarPath(resultadosImagenes[0]!.fullPath),
      imagen_dos_url: limpiarPath(resultadosImagenes[1]!.fullPath),
    };

    const {data, error} = await cliente.from(this.nombreTabla).insert<Omit<PacienteDTO, 'id'>>(pacienteDTO).select<"*",PacienteDTO>().single();
    
    if(error) throw new Error(error.message);

    return {
      id: data.id,
      ...pacienteDTO,
    };
  }

  public async obtenerTodos(): Promise<PacienteDTO[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente.from(this.nombreTabla).select<"*", PacienteDTO>();
    if(error) throw new Error(error.message);
    return data;
  }

  public async obtenerPorIdusuario(idusuario: string): Promise<PacienteDTO | null> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente.from(this.nombreTabla).select<"*", PacienteDTO>().eq('id_usuario', idusuario).maybeSingle();
    if(error) throw new Error(error.message);
    return data;
  }

  public async obtenerPorId(id: number): Promise<PacienteDTO | null> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente.from(this.nombreTabla).select<"*", PacienteDTO>().eq('id', id).maybeSingle();
    if(error) throw new Error(error.message);
    return data;
  }
}
