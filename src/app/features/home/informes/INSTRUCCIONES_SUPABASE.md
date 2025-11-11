# Instrucciones para Configurar la Función RPC en Supabase

Para que el sistema de logs de ingresos funcione correctamente, es necesario crear una función RPC en Supabase que permita acceder a la tabla `auth.audit_log_entries`.

## Pasos para Crear la Función RPC

1. Accede al panel de Supabase y ve a **SQL Editor**.

2. Ejecuta el siguiente SQL para crear la función:

```sql
CREATE OR REPLACE FUNCTION obtener_logs_ingresos()
RETURNS TABLE (
  id uuid,
  actor_id text,
  created_at timestamptz,
  ip_address text
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ale.id,
    ale.payload->>'actor_id' as actor_id,
    ale.created_at,
    COALESCE(ale.ip_address::text, '') as ip_address
  FROM auth.audit_log_entries ale
  WHERE ale.payload->>'action' = 'login'
  ORDER BY ale.created_at DESC
  LIMIT 1000;
END;
$$;
```

3. Asegúrate de que la función tenga los permisos correctos. Puedes otorgar permisos de ejecución a los usuarios autenticados:

```sql
GRANT EXECUTE ON FUNCTION obtener_logs_ingresos() TO authenticated;
```

## Notas Importantes

- La función usa `SECURITY DEFINER` para ejecutarse con los privilegios del propietario de la función, permitiendo acceder al schema `auth`.
- El `SET search_path = public` asegura que la función use el schema correcto.
- La función filtra solo los logs donde `action = 'login'`.
- Se limita a 1000 registros para evitar sobrecarga.

## Alternativa: Usar Edge Functions

Si no puedes crear la función RPC, puedes crear una Edge Function en Supabase que acceda a los logs y exponerla como un endpoint HTTP.

