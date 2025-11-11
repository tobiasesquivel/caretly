import { Injectable } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import {
  REALTIME_LISTEN_TYPES,
  RealtimeChannel,
  RealtimePostgresChangesPayload,
  SupabaseClient,
} from '@supabase/supabase-js';
import { ObraSocial } from './obraSocial';

@Injectable({
  providedIn: 'root',
})
export class ObraSocialService {
  private nombreTabla: string = 'obras_sociales';

  constructor(private supabaseService: SupabaseService) {}

  public async obtenerTodos(): Promise<ObraSocial[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', ObraSocial>('*');

    if (error) throw new Error(error.message);

    return data;
  }

  public async obtenerPorNombre(obraSocial: string): Promise<ObraSocial> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', ObraSocial>()
      .eq('nombre', obraSocial)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  public async agregarObraSocial(obraSocial: string): Promise<boolean> {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .insert<Omit<ObraSocial, 'id'>>({
        nombre: obraSocial,
      });

    if (error) throw new Error(error.message);
    return true;
  }

  public realTime(
    callback: (
      payload: RealtimePostgresChangesPayload<{
        [key: string]: any;
      }>
    ) => void
  ): RealtimeChannel {
    const cliente: SupabaseClient = this.supabaseService.getClient();
    const canalTiempoReal: RealtimeChannel = cliente.channel(`cambios:${this.nombreTabla}`).on(
      REALTIME_LISTEN_TYPES.POSTGRES_CHANGES,
      {
        event: '*',
        schema: 'public',
        table: this.nombreTabla,
      },
      (payload) => callback(payload)
    );

    return canalTiempoReal;
  }
}
