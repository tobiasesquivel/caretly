import { Usuario } from "@features/usuarios/usuarios/modelos/usuario";

export interface Especialista extends Usuario {
  imagen_url: string,
}
