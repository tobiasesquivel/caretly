import { Injectable } from "@angular/core";
import { TurnoCanceladoDTO } from "@features/turnos/modelos/turnoCanceladoDTO";
import { SupabaseService } from "./supabase.service";
import { TurnosService } from "@features/turnos/services/turnos.service";

@Injectable({
    providedIn: 'root',
})
export class TurnosCanceladosService {
    private nombreTabla: string = 'turnos_cancelados';
    constructor(
        private supabaseService: SupabaseService,
        private turnosService: TurnosService
    ) { }

    public async registrarTurnoCancelado(idTurno: number, motivo: string): Promise<Omit<TurnoCanceladoDTO, 'id'>> {
        const cliente = this.supabaseService.getClient();
        
        // Registrar el turno cancelado en la tabla turnos_cancelados
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .insert({ id_turno: idTurno, motivo: motivo })
            .select<'*', Omit<TurnoCanceladoDTO, 'id'>>()
            .single();
        
        if (error) throw new Error(error.message);
        
        // Actualizar el estado del turno a "cancelado" en la tabla turnos
        await this.turnosService.cancelarTurno(idTurno);
        
        return data;
    }
}