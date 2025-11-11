import { Injectable } from "@angular/core";
import { PacientesService } from "../pacientes/services/pacientes.service";
import { EspecialistasService } from "../especialistas/services/especialistas.service";
import { Paciente } from "../pacientes/modelos/paciente";
import { Especialista } from "../especialistas/modelos/especialista";
import { PacienteDTO } from "../pacientes/modelos/pacienteDTO";
import { EspecialistaDTO } from "../especialistas/modelos/especialistaDTO";
import { AdministradorDTO } from "../administradores/models/administradorDTO";
import { AdministradoresService } from "../administradores/services/administradores.service";
import { Administrador } from "../administradores/models/administrador";

@Injectable({ providedIn: "root" })
export class RegistroUsuariosService {

  constructor(
    private pacientesService: PacientesService,
    private especialistaService: EspecialistasService,
    private administradorService: AdministradoresService
  ) {
  }

  public async registrarPaciente(paciente: Omit<Paciente, "id" | "imagenUnoUrl" | "imagenDosUrl">, imagenes: File[]): Promise<PacienteDTO> {
    return await this.pacientesService.registrar(paciente, imagenes);
  }
  
  public async registrarEspecialista(especialista: Omit<Especialista, "id" | "imagen_url">, imagen: File, especialidades: string[]): Promise<EspecialistaDTO> {
    return await this.especialistaService.registrar(especialista, imagen, especialidades);
  }
  
  public async registrarAdministrador(administrador: Omit<Administrador, "id" | "imagenUrl">, imagen: File): Promise<AdministradorDTO> {
    return await this.administradorService.registrar(administrador, imagen);
  }

}
