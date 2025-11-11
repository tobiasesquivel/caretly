export interface LogIngresoDTO {
  id: string;
  actor_id: string;
  created_at: string;
  nombre_usuario: string;
  apellido_usuario: string;
  email_usuario?: string;
  ip_address?: string;
}

