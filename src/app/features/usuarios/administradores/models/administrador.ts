import { Usuario } from "@features/usuarios/usuarios/modelos/usuario";

export interface Administrador extends Usuario {
    imagenUrl: string
}