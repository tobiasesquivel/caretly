# ADR-0001: Monolito modular en un proceso, sin broker ni gateway

Estado: Aceptado (2026-12-09)

## Contexto

El template de origen ([full-stack-template](https://github.com/tobiasesquivel/full-stack-template)) separa features con Wolverine y RabbitMQ y pone un gateway delante. Una clínica mediana tiene decenas de usuarios a la vez, un solo servidor y nadie que opere un broker. Cada pieza de infraestructura extra es algo que la clínica tiene que instalar, vigilar y respaldar.

## Decisión

- Un solo proceso ASP.NET Core (`backend/Hosts/Monolith`) con todas las features.
- Sin broker, sin gateway, sin mediator. El endpoint llama al handler directamente.
- Las features se hablan por interfaces de `Contracts/` en el mismo proceso, dentro de la misma transacción ([ADR-0005](0005-una-conexion-una-transaccion-por-request.md)).
- Los hechos que otra feature necesita conocer viajan como eventos en proceso (`IEventPublisher` / `IEventHandler<T>`), entregados en el momento.
- Lo que tiene que pasar afuera (emails) usa outbox en la base y un `BackgroundService`.

## Consecuencias

- Se instala con `docker compose up`: base, API y web. Nada más.
- Las fronteras entre features siguen siendo reales (schemas propios, sin claves foráneas cruzadas, solo `Contracts/`), así que extraer una feature a otro proceso más adelante es cambiar la implementación de su puerta, no reescribirla.
- Perdemos escalado independiente por feature. Para el tamaño de una clínica no hace falta: se escala la instancia entera.
