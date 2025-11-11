import { Injectable } from '@angular/core';
import { SupabaseService } from '@core/services/supabase.service';
import { LogIngresoDTO } from '../modelos/logIngresoDTO';
import { SupabaseClient } from '@supabase/supabase-js';
import { UsuarioService } from '@features/usuarios/usuarios/services/usuario.service';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';

@Injectable({
  providedIn: 'root',
})
export class LogsIngresosService {
  constructor(
    private supabaseService: SupabaseService,
    private usuarioService: UsuarioService
  ) {}

  /**
   * Obtiene los logs de ingresos desde audit_log_entries
   * Usa RPC para acceder al schema auth
   * 
   * NOTA: Requiere crear una función RPC en Supabase con el siguiente SQL:
   * 
   * CREATE OR REPLACE FUNCTION obtener_logs_ingresos()
   * RETURNS TABLE (
   *   id uuid,
   *   actor_id text,
   *   created_at timestamptz,
   *   ip_address text
   * ) AS $$
   * BEGIN
   *   RETURN QUERY
   *   SELECT 
   *     ale.id,
   *     ale.payload->>'actor_id' as actor_id,
   *     ale.created_at,
   *     COALESCE(ale.ip_address::text, '') as ip_address
   *   FROM auth.audit_log_entries ale
   *   WHERE ale.payload->>'action' = 'login'
   *   ORDER BY ale.created_at DESC
   *   LIMIT 1000;
   * END;
   * $$ LANGUAGE plpgsql SECURITY DEFINER;
   */
  public async obtenerLogsIngresos(): Promise<LogIngresoDTO[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    try {
      // Intentar usar la función RPC
      const { data, error } = await cliente.rpc('obtener_logs_ingresos');

      if (error) {
        // Si no existe la función RPC, usar método alternativo
        return await this.obtenerLogsIngresosAlternativo();
      }

      // Procesar los datos obtenidos
      if (data && Array.isArray(data) && data.length > 0) {
        return await this.procesarLogsConUsuarios(data);
      }

      return [];
    } catch (err: any) {
      console.error('Error obteniendo logs:', err);
      // Intentar método alternativo
      try {
        return await this.obtenerLogsIngresosAlternativo();
      } catch (altErr: any) {
        console.error('Error en método alternativo:', altErr);
        throw new Error('No se pudieron obtener los logs de ingresos. Verifique que la función RPC esté configurada correctamente.');
      }
    }
  }

  /**
   * Método alternativo que intenta acceder directamente
   * Puede no funcionar si no hay permisos para acceder al schema auth
   */
  private async obtenerLogsIngresosAlternativo(): Promise<LogIngresoDTO[]> {
    const cliente: SupabaseClient = this.supabaseService.getClient();

    try {
      // Intentar acceder directamente (puede fallar si no hay permisos)
      const { data, error } = await cliente
        .from('audit_log_entries')
        .select('*')
        .eq('payload->>action', 'login')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) {
        throw new Error(`Error al obtener logs: ${error.message}`);
      }

      return await this.procesarLogsConUsuarios(data || []);
    } catch (err: any) {
      console.error('Error en método alternativo:', err);
      // Retornar array vacío si no se puede acceder
      // En producción, se debe crear la función RPC en Supabase
      return [];
    }
  }

  /**
   * Procesa los logs y los enriquece con información de usuarios
   */
  private async procesarLogsConUsuarios(
    logs: any[]
  ): Promise<LogIngresoDTO[]> {
    if (!logs || logs.length === 0) {
      return [];
    }

    const logsProcesados: LogIngresoDTO[] = [];
    
    // Extraer todos los actor_ids únicos
    const actorIds = new Set<string>();
    for (const log of logs) {
      const actorId = log.actor_id || log.payload?.actor_id || (typeof log.payload === 'string' ? JSON.parse(log.payload)?.actor_id : log.payload?.actor_id);
      if (actorId) {
        actorIds.add(actorId);
      }
    }

    // Obtener todos los usuarios de una vez (más eficiente)
    const usuariosMap = new Map<string, UsuarioDTO>();
    const promesasUsuarios = Array.from(actorIds).map(async (actorId) => {
      try {
        // Usar maybeSingle para evitar errores cuando el usuario no existe
        const cliente = this.supabaseService.getClient();
        const { data, error } = await cliente
          .from('usuarios')
          .select('*')
          .eq('id', actorId)
          .maybeSingle();
        
        if (error) {
          // Ignorar errores de usuario no encontrado
          return;
        }
        
        if (data) {
          usuariosMap.set(actorId, data as UsuarioDTO);
        }
      } catch (err: any) {
        // Usuario no encontrado (probablemente fue eliminado), es normal
        // Ignorar silenciosamente
      }
    });

    // Esperar a que se carguen todos los usuarios
    await Promise.allSettled(promesasUsuarios);

    // Procesar los logs con la información de usuarios ya cargada
    for (const log of logs) {
      try {
        // Extraer actor_id del log
        const actorId = log.actor_id || log.payload?.actor_id || (typeof log.payload === 'string' ? JSON.parse(log.payload)?.actor_id : log.payload?.actor_id);
        if (!actorId) continue;

        // Obtener información del usuario del mapa
        const usuario = usuariosMap.get(actorId);

        const logProcesado: LogIngresoDTO = {
          id: log.id,
          actor_id: actorId,
          created_at: log.created_at,
          nombre_usuario: usuario?.nombre || 'Usuario desconocido',
          apellido_usuario: usuario?.apellido || '',
          email_usuario: undefined,
          ip_address: log.ip_address || '',
        };

        logsProcesados.push(logProcesado);
      } catch (err) {
        console.error('Error procesando log:', err);
      }
    }

    return logsProcesados;
  }
}

