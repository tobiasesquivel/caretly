# Decisiones de arquitectura (ADR)

Un ADR por decisión que cambia la forma del sistema. Formato: contexto, decisión, consecuencias. Un ADR no se edita para cambiar de idea: se escribe otro que lo reemplaza y se marca el viejo como "Reemplazado por".

| ADR | Decisión | Estado |
|---|---|---|
| [0001](0001-monolito-modular-sin-bus.md) | Monolito modular en un proceso, sin broker ni gateway | Aceptado |
| [0002](0002-vertical-slices-y-modulos-profundos.md) | Vertical slices dentro de features que son módulos profundos | Aceptado |
| [0003](0003-sesion-por-cookie-en-servidor.md) | Sesión por cookie con ticket en el servidor | Aceptado |
| [0004](0004-frontend-angular-signals-tailwind.md) | Frontend Angular zoneless con signals y Tailwind v4 | Aceptado |
| [0005](0005-una-conexion-una-transaccion-por-request.md) | Una conexión y una transacción por request, compartidas por las features | Aceptado |
| [0006](0006-producto-configurable-por-clinica.md) | Producto configurable por clínica, sin código por cliente | Aceptado |
