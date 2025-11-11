import { Injectable } from "@angular/core";
import { SupabaseService } from "@core/services/supabase.service";
import { TurnoRechazadoDTO } from "../modelos/turnoRechazado";
import { TurnosService } from "./turnos.service";

@Injectable({
    providedIn: 'root',
})
export class TurnosRechazadosService {
    private nombreTabla: string = 'turnos_rechazados';
    constructor(private supabaseService: SupabaseService, private turnosService: TurnosService) { }

    public async registrarTurnoRechazado(idTurno: number, motivo: string): Promise<Omit<TurnoRechazadoDTO, 'id'>> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .insert({ id_turno: idTurno, motivo: motivo })
            .select<'*', Omit<TurnoRechazadoDTO, 'id'>>()
            .single();
        if (error) throw new Error(error.message);
        await this.turnosService.rechazarTurno(idTurno);
        return data;
    }
}