import { Injectable } from "@angular/core";
import { TurnoDTO } from "../modelos/turnoDTO";
import { SupabaseService } from "@core/services/supabase.service";
import { MiTurnoPaciente } from "../modelos/miTurnoPaciente";
import { EspecialistaEspecialidadDTO } from "@features/usuarios/especialistas/modelos/especialistaEspecialidadDTO";
import { EspecialistasEspecialidadesService } from "@features/usuarios/especialistas/services/EspecialistasEspecialidades.service";

@Injectable({
    providedIn: 'root',
})
export class TurnosService {
    private nombreTabla: string = 'turnos';
    constructor(private supabaseService: SupabaseService, private especialistaEspecialidadService: EspecialistasEspecialidadesService) { }

    public async registrar(turno: Omit<TurnoDTO, 'id' | 'fecha_solicitado'>): Promise<TurnoDTO> {
        const cliente = this.supabaseService.getClient();

        const { data, error } = await cliente
            .from(this.nombreTabla)
            .insert<Omit<TurnoDTO, 'id' | 'fecha_solicitado'>>(turno)
            .select<'*', TurnoDTO>()
            .single();

        if (error) throw new Error(error.message);

        return data;
    }

    public async obtenerTurnosPorIdsEspecialistaEspecialidad(idsEspecialistaEspecialidad: number[], fechaInicio: string, fechaFin: string): Promise<TurnoDTO[]> {
        const cliente = this.supabaseService.getClient();

        if (idsEspecialistaEspecialidad.length === 0) {
            return [];
        }

        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select('*')
            .in('id_especialista_especialidad', idsEspecialistaEspecialidad)
            .gte('fecha', fechaInicio)
            .lte('fecha', fechaFin)
            .neq('estado', 'cancelado');

        if (error) throw new Error(error.message);

        return data;
    }

    public async obtenerTurnosPorIdPaciente(idPaciente: number): Promise<TurnoDTO[]> {
        const cliente = this.supabaseService.getClient();

        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select('*')
            .eq('id_paciente', idPaciente);

        if (error) throw new Error(error.message);

        return data;
    }

    public async cancelarTurno(idTurno: number): Promise<void> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .update({ estado: 'cancelado' })
            .eq('id', idTurno);
        if (error) throw new Error(error.message);
    }

    public async aceptarTurno(idTurno: number): Promise<void> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .update({ estado: 'aceptado' })
            .eq('id', idTurno);
        if (error) throw new Error(error.message);
    }

   public async obtenerPorIdEspecialista(idEspecialista: number): Promise<TurnoDTO[]> {
    const especialistaEspecialidades: EspecialistaEspecialidadDTO[] = await this.especialistaEspecialidadService.obtenerPorIdEspecialista(idEspecialista);

    const turnos: TurnoDTO[] = [];
    for (const especialistaEspecialidad of especialistaEspecialidades) {
        const turnosEspecialistaEspecialidad: TurnoDTO[] = await this.obtenerTurnosPorIdEspecialistaEspecialidad(especialistaEspecialidad.id);
        turnos.push(...turnosEspecialistaEspecialidad);
    }
    return turnos;  
   }


public async obtenerTurnosPorIdEspecialistaEspecialidad(idEspecialistaEspecialidad: number): Promise<TurnoDTO[]> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
        .from(this.nombreTabla)
        .select('*')
        .eq('id_especialista_especialidad', idEspecialistaEspecialidad);
    if (error) throw new Error(error.message);
    return data;
}

public async finalizarTurno(idTurno: number, resenia: string): Promise<void> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
        .from(this.nombreTabla)
        .update({ estado: 'finalizado', resenia: resenia })
        .eq('id', idTurno);
    if (error) throw new Error(error.message);
}

public async rechazarTurno(idTurno: number): Promise<void> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
        .from(this.nombreTabla)
        .update({ estado: 'rechazado'})
        .eq('id', idTurno);
    if (error) throw new Error(error.message);
}

public async obtenerTodosLosTurnos(): Promise<TurnoDTO[]> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
        .from(this.nombreTabla)
        .select('*')
        .order('fecha', { ascending: true })
        .order('hora_inicio', { ascending: true });
    
    if (error) throw new Error(error.message);
    return data;
}

public async obtenerPorId(idTurno: number): Promise<TurnoDTO | null> {
    const cliente = this.supabaseService.getClient();
    const { data, error } = await cliente
        .from(this.nombreTabla)
        .select('*')
        .eq('id', idTurno)
        .single();
    
    if (error) {
        if (error.code === 'PGRST116') {
            return null;
        }
        throw new Error(error.message);
    }
    return data;
}

}