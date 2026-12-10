# ADR-0002: Vertical slices dentro de features que son módulos profundos

Estado: Aceptado (2026-12-09)

## Contexto

Las capas horizontales (controllers, services, repositories) reparten un caso de uso en cinco archivos de cinco carpetas y hacen que dos agentes que trabajan en casos distintos toquen los mismos archivos. El template de origen resuelve esto con slices dentro de features (su ADR-0004).

## Decisión

- **Feature** = módulo profundo con una puerta chica: `Contracts/` (público) y sus rutas HTTP. Adentro, todo `internal`.
- **Slice** = un caso de uso en su carpeta: request, validator, handler y endpoint. El handler hace el caso completo, sin servicios ni repositorios intermedios.
- Cada feature tiene su `DbContext`, su schema y sus migraciones. Entre features no hay claves foráneas ni navegaciones.
- El host descubre las features por reflexión (`IFeature`), así que sumar una feature no toca archivos compartidos.

## Consecuencias

- Un caso de uso se lee en una carpeta.
- Varios agentes trabajan en paralelo en features distintas sin conflictos.
- Hay duplicación chica entre slices (dos handlers que leen la misma entidad). Se acepta: se extrae solo cuando tres slices repiten la misma regla, y se extrae al dominio, no a un servicio.
