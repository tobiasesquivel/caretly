import { Injectable } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import { TipoUsuario } from '../modelos/tipoUsuarios';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable({
  providedIn: 'root'
})
export class TipoUsuarioService {
  private nombreTabla: string = "tipos_usuarios";

  constructor(private supabaseSevice: SupabaseService) { }

  public async getIdByTipo(tipoUsuario: string): Promise<number> {
    const { data, error } = await this.supabaseSevice.getClient()
      .from(this.nombreTabla)
      .select()
      .eq("nombre", tipoUsuario)
      .single<TipoUsuario>();

    if (error) throw new Error(error.message);

    return data.id;
  }

  public async getbyId(id: number): Promise<TipoUsuario> {
    const cliente: SupabaseClient = this.supabaseSevice.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', TipoUsuario>('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }
}
