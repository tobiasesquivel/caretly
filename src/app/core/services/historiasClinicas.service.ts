import { Injectable } from "@angular/core";
import { SupabaseService } from "./supabase.service";
import { HistoriaClinicaDTO } from "@features/turnos/modelos/historiaClinicaDTO";

@Injectable({
    providedIn: 'root',
})
export class HistoriasClinicasService {
    private nombreTabla: string = 'historias_clinicas';
    constructor(private supabaseService: SupabaseService) { }

    public async obtenerHistoriasClinicas(): Promise<HistoriaClinicaDTO[]> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select<'*', HistoriaClinicaDTO>();

        if (error) throw new Error(error.message);
        return data;
    }

    public async obtenerSegunIdPaciente(idPaciente: number): Promise<HistoriaClinicaDTO[]> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select<'*', HistoriaClinicaDTO>()
            .eq('id_paciente', idPaciente);

        if (error) throw new Error(error.message);
        return data;
    }

    public async obtenerSegunIdPacienteUsuario(idUsuario: string): Promise<HistoriaClinicaDTO[]> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select<'*', HistoriaClinicaDTO>()
            .eq('id_usuario', idUsuario);

        if (error) throw new Error(error.message);
        return data;
    }

    public async crearHistoriaClinica(historiaClinica: Omit<HistoriaClinicaDTO, 'id'>): Promise<HistoriaClinicaDTO> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .insert(historiaClinica)
            .select<'*', HistoriaClinicaDTO>()
            .single();

        if (error) throw new Error(error.message);
        return data;
    }

    public async obtenerSegunIdEspecialista(idEspecialista: number): Promise<HistoriaClinicaDTO[]> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select<'*', HistoriaClinicaDTO>()
            .eq('id_especialista', idEspecialista)
            .order('fecha', { ascending: false });

        if (error) throw new Error(error.message);
        return data;
    }
}