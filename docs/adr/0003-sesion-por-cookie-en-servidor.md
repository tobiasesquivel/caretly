# ADR-0003: Sesión por cookie con ticket en el servidor

Estado: Aceptado (2026-12-09)

## Contexto

Una app clínica maneja datos de salud. Un JWT en `localStorage` queda expuesto a cualquier script inyectado y no se puede revocar antes de vencer: si un admin deshabilita a alguien, ese token sigue sirviendo.

## Decisión

- Cookie `clinica.session`: `HttpOnly`, `Secure`, `SameSite=Lax`, con un token aleatorio de 256 bits.
- El servidor guarda solo el hash SHA-256 del token en `identity.sessions`, con vencimiento deslizante de 14 días.
- Cerrar sesión, deshabilitar una cuenta o cambiar la contraseña borra las sesiones en el servidor: el efecto es inmediato.
- Antiforgery con doble cookie: `XSRF-TOKEN` legible por Angular y header `X-XSRF-TOKEN` en cada escritura.
- Contraseñas con `PasswordHasher` de ASP.NET Core (PBKDF2), bloqueo de 5 minutos después de 5 intentos fallidos y rate limiting por IP.

## Consecuencias

- Una consulta por request para validar la sesión (por clave primaria, con el rol y el estado en la misma fila).
- El frontend no toca tokens: la cookie viaja sola y `BroadcastChannel('session')` sincroniza pestañas.
- La API y la web tienen que servirse desde el mismo sitio (nginx hace de proxy de `/api` en producción y `ng serve` en desarrollo).
