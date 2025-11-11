import { Injectable } from "@angular/core";
import { SupabaseService } from "./supabase.service";
import { HistoriasClinicasDatosDinamicosDTO } from "@features/turnos/modelos/historiasClinicasDatosDinamicosDTO";

@Injectable({
    providedIn: 'root', 
})
export class HistoriasClinicasDatosDinamicosService {
    private nombreTabla: string = 'historias_clinicas_datos_dinamicos';
    constructor(private supabaseService: SupabaseService) { }

    public async obtenerHistoriasClinicasDatosDinamicos(): Promise<HistoriasClinicasDatosDinamicosDTO[]> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select<'*', HistoriasClinicasDatosDinamicosDTO>();

        if (error) throw new Error(error.message);
        return data;
    }

    public async obtenerSegunIdHistoriaClinica(idHistoriaClinica: number): Promise<HistoriasClinicasDatosDinamicosDTO[]> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .select<'*', HistoriasClinicasDatosDinamicosDTO>()
            .eq('id_historia_clinica', idHistoriaClinica);

        if (error) throw new Error(error.message);
        return data;
    }

    public async crearDatoDinamico(datoDinamico: Omit<HistoriasClinicasDatosDinamicosDTO, 'id'>): Promise<HistoriasClinicasDatosDinamicosDTO> {
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
            .from(this.nombreTabla)
            .insert(datoDinamico)
            .select<'*', HistoriasClinicasDatosDinamicosDTO>()
            .single();

        if (error) throw new Error(error.message);
        return data;
    }
}