import { Injectable } from "@angular/core";
import { SupabaseService } from "./supabase.service";
import { TurnoFinalizadoDTO } from "@features/turnos/modelos/turnoFinalizadoDTO";
import { TurnosService } from "@features/turnos/services/turnos.service";

@Injectable({
    providedIn: 'root',
})
export class TurnosFinalizadosService {
    private nombreTabla: string = 'turnos_finalizados';
    constructor(private supabaseService: SupabaseService, private turnosService: TurnosService) { }

    public async registrarTurnoFinalizado(idTurno: number, resenia: string): Promise<Omit<TurnoFinalizadoDTO, 'id'>> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .insert({ id_turno: idTurno})
            .select<'*', Omit<TurnoFinalizadoDTO, 'id'>>()
            .single();
        if (error) throw new Error(error.message);
        await this.turnosService.finalizarTurno(idTurno, resenia);
        return data;
    }

    public async obtenerTurnoFinalizadoPorIdTurno(idTurno: number): Promise<TurnoFinalizadoDTO | null> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select('*')
            .eq('id_turno', idTurno)
            .single();
        
        if (error) {
            if (error.code === 'PGRST116') {
                // No se encontró el registro
                return null;
            }
            throw new Error(error.message);
        }
        
        if (!data) return null;
        
        // Mapear los datos de Supabase (snake_case) al DTO (camelCase)
        return {
            id: data.id,
            idTurno: data.id_turno,
            calificacion: data.calificacion,
            encuesta: data.encuesta,
            fecha_finalizado: data.fecha_finalizado
        };
    }

    public async actualizarEncuesta(idTurno: number, encuesta: string): Promise<void> {
        const cliente = this.supabaseService.getClient();
        const { error } = await cliente
            .from(this.nombreTabla)
            .update({ encuesta: encuesta })
            .eq('id_turno', idTurno);
        
        if (error) throw new Error(error.message);
    }

    public async actualizarCalificacion(idTurno: number, calificacion: string): Promise<void> {
        const cliente = this.supabaseService.getClient();
        const { error } = await cliente
            .from(this.nombreTabla)
            .update({ calificacion: calificacion })
            .eq('id_turno', idTurno);
        
        if (error) throw new Error(error.message);
    }

    public async obtenerTodosLosTurnosFinalizados(): Promise<TurnoFinalizadoDTO[]> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select('*')
            .order('fecha_finalizado', { ascending: false });
        
        if (error) throw new Error(error.message);
        
        // Mapear los datos de Supabase (snake_case) al DTO (camelCase)
        return (data || []).map((item: any) => ({
            id: item.id,
            idTurno: item.id_turno,
            calificacion: item.calificacion,
            encuesta: item.encuesta,
            fecha_finalizado: item.fecha_finalizado
        }));
    }

    public async obtenerTurnosFinalizadosPorIdsTurnos(idsTurnos: number[]): Promise<Map<number, TurnoFinalizadoDTO | null>> {
        if (idsTurnos.length === 0) {
            return new Map();
        }

        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select('*')
            .in('id_turno', idsTurnos);
        
        if (error) throw new Error(error.message);
        
        // Crear un Map con todos los IDs de turnos (inicialmente null)
        const resultado = new Map<number, TurnoFinalizadoDTO | null>();
        idsTurnos.forEach(id => resultado.set(id, null));
        
        // Mapear los datos encontrados
        (data || []).forEach((item: any) => {
            resultado.set(item.id_turno, {
                id: item.id,
                idTurno: item.id_turno,
                calificacion: item.calificacion,
                encuesta: item.encuesta,
                fecha_finalizado: item.fecha_finalizado
            });
        });
        
        return resultado;
    }
}