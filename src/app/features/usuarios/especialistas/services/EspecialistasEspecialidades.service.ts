import { Injectable } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import { EspecialistaEspecialidad } from '../modelos/especialistaEspecialidad';
import { EspecialistaEspecialidadDTO } from '../modelos/especialistaEspecialidadDTO';

@Injectable({
  providedIn: 'root',
})
export class EspecialistasEspecialidadesService {
  private nombreTabla: string = 'especialistas_especialidades';
  constructor(private supabaseService: SupabaseService) {}

  public async registrar(
    especialistaEspecialidad: Omit<EspecialistaEspecialidad, 'id'>
  ): Promise<EspecialistaEspecialidadDTO> {
    const cliente = this.supabaseService.getClient();
        
    const dto: Omit<EspecialistaEspecialidadDTO, 'id'> = {
      id_especialista: especialistaEspecialidad.idEspecialista,
      id_especialidad: especialistaEspecialidad.idEspecialidad,
      duracion_minutos: especialistaEspecialidad.duracionMinutos,
    };

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .insert<Omit<EspecialistaEspecialidadDTO, 'id'>>(dto)
      .select<'*', EspecialistaEspecialidadDTO>()
      .single();

    if (error) throw new Error(error.message);

    return { id: data.id, ...dto };
  }

  public async obtenerEspecialidadesPorEspecialista(idEspecialista: number): Promise<EspecialistaEspecialidadDTO[]> {
    const cliente = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select('*')
      .eq('id_especialista', idEspecialista);

    if (error) throw new Error(error.message);

    return data;
  }

  public async obtenerRegistrosPorEspecialistaEspecialidad(idEspecialista: number, idEspecialidad: number): Promise<EspecialistaEspecialidadDTO> {
    const cliente = this.supabaseService.getClient();

    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select('*')
      .eq('id_especialista', idEspecialista)
      .eq('id_especialidad', idEspecialidad)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  public async obtenerPorId(id: number): Promise<EspecialistaEspecialidadDTO> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  public async obtenerPorIdEspecialista(idEspecialista: number): Promise<EspecialistaEspecialidadDTO[]> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select('*')
      .eq('id_especialista', idEspecialista);
    if (error) throw new Error(error.message);
    return data;
  }

  
}
