---
name: verificar-clinica
description: Prueba la plataforma en un navegador real como la usa un paciente, un especialista o un admin, y deja evidencia (capturas, errores de consola, medición de frames). Usar después de cambiar UI o un flujo, antes de reportar un cambio de UI como terminado, o al investigar un bug visual o una animación trabada.
---

# Verificar la clínica en el navegador

Un build verde no prueba que una pantalla funcione. Esta skill prueba el **flujo**: lo que hace una persona real, en el rol que corresponde, con el resultado que ve en pantalla. La evidencia queda en `artifacts/` (git la ignora) y se cita en el reporte.

## 1. Levantar la app con la demo

```bash
docker compose up -d db mailpit
dotnet run --project backend/Hosts/Monolith        # en segundo plano; puerto 8080
cd frontend && npm start                           # en segundo plano; puerto 4300
```

`dotnet run` usa el entorno `Development`, que prende la demo. Listo cuando `GET http://localhost:8080/api/v1/health/ready` responde `200` y <http://localhost:4300> carga la bienvenida.

Cuentas (clave `Demo1234`): admin `admin@demo.clinica`, especialista `lucia.fernandez@demo.clinica`, paciente `sofia.martinez@demo.clinica`. Más en [docs/development.md](../../../docs/development.md#cuentas-de-la-demo). Los códigos de verificación llegan a Mailpit, <http://localhost:8025>.

## 2. Elegir el navegador

Usá el que tenga tu entorno, en este orden:

1. Las herramientas de navegador del host (por ejemplo, el preview de T3 o Chrome DevTools por MCP).
2. `playwright-cli`, si está instalado.
3. Un script de Playwright con el paquete del frontend (`frontend/node_modules/@playwright/test`). `frontend/scripts/login.mjs` ya sabe entrar con una cuenta de la demo.

## 3. Recorrer el flujo

Para cada rol que toca el cambio:

1. Entrá por `/ingresar` con la cuenta de ese rol.
2. Hacé el flujo completo como lo haría la persona: clics y teclado, sin navegar por URL a pantallas intermedias.
3. Confirmá el resultado en la pantalla y, si aplica, desde el otro lado (el turno que pidió el paciente aparece pendiente para el especialista).
4. Repetí lo que cambió en tema claro y oscuro (`localStorage['clinica.theme']` = `light` o `dark`) y a 390 × 844 (móvil).
5. Probá los bordes que toca el cambio: lista vacía, error del servidor (un `409` por doble clic o versión vieja), carga lenta (red "Slow 4G").

Mirá en cada paso:

- **Consola**: cero errores.
- **Carga**: skeleton con el tamaño final y nada que salte cuando llegan los datos (sin layout shift).
- **Acción**: la pantalla responde al instante (UI optimista) y vuelve atrás con un aviso si el servidor falla.

Listo cuando: cada rol tocado terminó su flujo y cada punto de "Mirá" se cumplió o quedó anotado como falla.

## 4. Capturas

Guardá en `artifacts/<tarea>/` una captura por pantalla cambiada, con nombre `<pantalla>-<light|dark>[-mobile].png`. Para muchas rutas de una vez:

```bash
cd frontend
OUT=../artifacts/<tarea> node scripts/shots.mjs --as=sofia.martinez@demo.clinica --theme=dark /app /app/turnos
```

Para el README, las capturas van a `docs/screenshots/` con los nombres que ya usa el README.

## 5. Medir una animación

Hacelo cuando el cambio agrega o toca movimiento. Las reglas de movimiento están en [DESIGN.md](../../../DESIGN.md), "Movimiento".

1. Abrí la pantalla y pegá en la consola (o en `page.evaluate`) este contador de frames:

   ```js
   window.__frames = [];
   (function tick(last) {
     requestAnimationFrame((now) => {
       window.__frames.push(now - last);
       if (window.__frames.length < 600) tick(now);
     });
   })(performance.now());
   ```

2. Dispará la interacción (abrir la hoja, cambiar de ruta, reservar el turno).
3. Leé `window.__frames`: cuántos frames pasaron de 20 ms (a 60 Hz un frame dura 16,7 ms) y el peor.
4. Si podés, grabá un trace del panel Performance de Chrome DevTools (o `page.tracing` de Playwright) y buscá tareas largas y "Layout" durante la animación.
5. Repetí con `prefers-reduced-motion: reduce` (emulación de DevTools o `reducedMotion: 'reduce'` en Playwright): tiene que quedar un fundido corto, sin desplazamientos.

Listo cuando: reportás frames medidos, frames de más de 20 ms y el peor frame, por animación.

## 6. Reporte

Por cada etapa: `PASS`, `FAIL` o `NOT_RUN`, con la evidencia al lado.

```text
flujo paciente reserva turno   PASS  artifacts/reserva/booking-light.png, consola sin errores
flujo especialista acepta      PASS  artifacts/reserva/appointments-dark.png
móvil 390x844                  PASS  artifacts/reserva/booking-light-mobile.png
animación hoja de turno        PASS  212 frames, 1 > 20 ms, peor 23 ms
movimiento reducido            NOT_RUN  (motivo)
```
