# ADR-0005: Una conexión y una transacción por request, compartidas por las features

Estado: Aceptado (2026-12-09)

## Contexto

Cada feature tiene su `DbContext` y su schema ([ADR-0002](0002-vertical-slices-y-modulos-profundos.md)). Un caso como "registrar un especialista" escribe en Identity, Directory, Files y Notifications. Sin bus ([ADR-0001](0001-monolito-modular-sin-bus.md)), necesitamos que eso sea todo o nada.

## Decisión

- `DbSession` (scoped) abre una `NpgsqlConnection` por request. Todos los `DbContext` se configuran con esa conexión.
- El filtro `.WithTransaction()` abre la transacción antes del handler y la confirma si el resultado es exitoso (status menor a 400); si no, la deshace.
- `ModuleDbContext` se suma a la transacción abierta antes de guardar.
- Las carreras las resuelve la base: índices únicos e índices parciales (un solo turno activo por especialista y hora), y concurrencia optimista con `Version`.

## Consecuencias

- Atomicidad entre features sin transacciones distribuidas ni sagas.
- Un handler no puede llamar a un servicio externo dentro de la transacción esperando que se deshaga: lo externo va por outbox.
- Las features siguen sin claves foráneas cruzadas, así que separarlas en bases distintas más adelante sigue siendo posible.
