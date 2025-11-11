import { Injectable } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import {
  AuthTokenResponsePassword,
  SupabaseClient,
  User,
  Session,
  WeakPassword,
  AuthResponse,
} from '@supabase/supabase-js';
import { TipoUsuarioService } from './tipo-usuario.service';
import { Usuario } from '../modelos/usuario';
import { UsuarioDTO } from '../modelos/usuarioDTO';
import { TipoUsuario } from '../modelos/tipoUsuarios';
import { distinct } from 'rxjs';
import { ETiposUsuarios } from '../enums/EtiposUsuarios';
import { ETiposUsuariosDTO } from '../enums/EtiposUsuariosDTO';

@Injectable({
  providedIn: 'root',
})
export class UsuarioService {
  private nombreTabla: string = 'usuarios';
  private rol: string = '';

  constructor(
    private supabaseService: SupabaseService,
    private tipoUsuarioService: TipoUsuarioService
  ) { }

  public async getById(id: string) {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente.from(this.nombreTabla).select('*').eq('id', id).single();
    if (error) throw error;
    return data;
  }

  async getByEmail(email: string) {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente.auth.admin.listUsers();

    console.log(data);


    if (error) throw error;

    const usuario = data.users?.find((user) => user.email === email);
    if (!usuario) throw new Error('Usuario no encontrado');

    return usuario;
  }

  public async registrarUsuario(
    usuario: Omit<Usuario, 'id'>
  ): Promise<UsuarioDTO> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const idTipoUsuario: number = await this.tipoUsuarioService.getIdByTipo(
      usuario.tipoUsuario
    );

    const authUsuario: User = await this.registrarUsuarioAuth(
      usuario.correo,
      usuario.clave
    );

    const usuarioDTO: UsuarioDTO = {
      id: authUsuario.id,
      dni: usuario.dni,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      edad: usuario.edad,
      id_tipo_usuario: idTipoUsuario,
    };

    const { error } = await cliente
      .from(this.nombreTabla)
      .insert<UsuarioDTO>(usuarioDTO);
    if (error) throw new Error(error.message);

    return usuarioDTO;
  }

  private async registrarUsuarioAuth(
    email: string,
    clave: string
  ): Promise<User> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data, error }: AuthResponse = await cliente.auth.signUp({
      email: email,
      password: clave,
    });

    if (error) throw new Error(error.message);

    return data.user!;
  }

  public async obtenerParaListaUsuarios(): Promise<{
    id: string,
    nombre: string;
    apellido: string;
    dni: number;
    edad: number;
    tipoUsuario: string;
  }[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', UsuarioDTO>('*');

    if (error) throw new Error(error.message);

    // Usar Promise.all con map en lugar de forEach para esperar todas las promesas
    const usuariosParaLista = await Promise.all(
      data.map(async (usuario) => {
        const tipoUsuario: TipoUsuario = await this.tipoUsuarioService.getbyId(
          usuario.id_tipo_usuario
        );
        return {
          id: usuario.id,
          nombre: usuario.nombre,
          apellido: usuario.apellido,
          dni: usuario.dni,
          edad: usuario.edad,
          tipoUsuario: tipoUsuario.nombre,
        };
      })
    );

    return usuariosParaLista;
  }

  public getRol(): string {
    return this.rol;
  }

  private async obtenerRol(id: string): Promise<ETiposUsuarios> {
    const usuario: UsuarioDTO = await this.getById(id);
    switch (usuario.id_tipo_usuario) {
      case ETiposUsuariosDTO.PACIENTE:
        return ETiposUsuarios.PACIENTE;
        break;
      case ETiposUsuariosDTO.ESPECIALISTA:
        return ETiposUsuarios.ESPECIALISTA;
        break;
      case ETiposUsuariosDTO.ADMINISTRADOR:
        return ETiposUsuarios.ADMINISTRADOR;
        break;
      default:
        throw new Error('Rol no encontrado');
    }
  }

  public async obtenerTodosSegunTipo(tipo: ETiposUsuariosDTO): Promise<UsuarioDTO[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente.from(this.nombreTabla).select<'*', UsuarioDTO>('*')
    .eq('id_tipo_usuario', tipo.toString());
    if (error) throw new Error(error.message);
    return data;
  }

  public async setRol(id: string) {
    this.rol = await this.obtenerRol(id);
  }
}
