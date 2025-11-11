import { Injectable } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import {
  REALTIME_LISTEN_TYPES,
  REALTIME_SUBSCRIBE_STATES,
  RealtimeChannel,
  RealtimePostgresChangesPayload,
  SupabaseClient,
} from '@supabase/supabase-js';
import { Especialidad } from '../modelos/especialidad';
import { of } from 'rxjs';
import { EspecialidadDTO } from '../modelos/especialidadDTO';

@Injectable({
  providedIn: 'root',
})
export class EspecialidadesService {
  private nombreTabla: string = 'especialidades';

  constructor(private supabaseService: SupabaseService) {}

  public realTime(callback: (payload: RealtimePostgresChangesPayload<{
    [key:string]:any
  }>)=> void): RealtimeChannel{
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

  public async obtenerTodas(): Promise<Especialidad[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', Especialidad>();

    if (error) throw new Error(error.message);

    return data;
  }

  public async agregarEspecialidad(nombre: string): Promise<void> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { error } = await cliente
      .from(this.nombreTabla)
      .insert<Omit<Especialidad, 'id'>>({ nombre });

    if (error) throw new Error(error.message);
  }

  public async obtenerPorNombreArray(nombres: string[]): Promise<EspecialidadDTO[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', Especialidad>()
      .in('nombre', nombres);

    if (error) throw new Error(error.message);

    return data;
  }
  
  public async obtenerPorNombre(nombre: string): Promise<EspecialidadDTO> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', Especialidad>()
      .eq('nombre', nombre)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  public async obtenerPorId(id: number): Promise<EspecialidadDTO> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', EspecialidadDTO>()
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  

}
