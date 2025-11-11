import { Injectable } from "@angular/core";
import { SupabaseService } from "@core/services/supabase.service";
import { DisponibilidadEspecialistaDTO } from "../modelos/disponibilidadEspecialistaDTO";

@Injectable({
  providedIn: 'root',
})
export class DisponibilidadesEspecialistasService {
  private nombreTabla: string = 'disponibilidades_especialistas';
  constructor(private supabaseService: SupabaseService) { }

  public async obtenerPorIdEspecialistaEspecialidad(idEspecialistaEspecialidad: number): Promise<DisponibilidadEspecialistaDTO[]> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .select<'*', DisponibilidadEspecialistaDTO>()
      .eq('id_especialista_especialidad', idEspecialistaEspecialidad);


    if (error) throw new Error(error.message);
    return data;
  }

  public async registrar(disponibilidad: Omit<DisponibilidadEspecialistaDTO, 'id'>): Promise<DisponibilidadEspecialistaDTO> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
      .from(this.nombreTabla)
      .insert<Omit<DisponibilidadEspecialistaDTO, 'id'>>(disponibilidad)
      .select<'*', DisponibilidadEspecialistaDTO>()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  public async eliminarPorIdEspecialistaEspecialidad(idEspecialistaEspecialidad: number): Promise<void> {
    const cliente = this.supabaseService.getClient();
    const { error } = await cliente
      .from(this.nombreTabla)
      .delete()
      .eq('id_especialista_especialidad', idEspecialistaEspecialidad);

    if (error) throw new Error(error.message);
  }

  public async eliminarPorId(id: number): Promise<void> {
    const cliente = this.supabaseService.getClient();
    const { error } = await cliente
      .from(this.nombreTabla)
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

}