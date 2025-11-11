import { Usuario } from "@features/usuarios/usuarios/modelos/usuario";

export interface Paciente extends Usuario {
  obraSocial: string,
  imagenUnoUrl: string,
  imagenDosUrl: string,
}
