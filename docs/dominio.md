# Dominio de Roses Lolas

Roses Lolas gestiona pedidos de ramos personalizados y su preparación por parte de la florista.

## Entidades principales

| Entidad | Responsabilidad |
|---|---|
| Cliente | Datos de contacto y propietario de sus pedidos |
| Pedido | Estado, fecha de creación y relaciones con cliente y ramo |
| Ramo | Tamaño, flores, follaje y complementos |
| Personalización | Ocasión, colores, envoltura y dedicatoria |
| Detalle del pedido | Preferencias e instrucciones de armado |

## Estados y reglas

El pedido avanza de `recibido` a `confirmado`, `en_preparacion`, `listo` y `pagado`. El cliente puede cancelarlo mientras está `recibido`; la florista gestiona las transiciones de preparación. El cliente paga cuando el pedido está `listo`.

## Roles

- **Cliente:** crea pedidos y consulta o cancela únicamente los propios, según su estado.
- **Florista:** consulta los pedidos y actualiza sus estados dentro de las transiciones permitidas.

La aplicación registra estas reglas mediante políticas RLS de Supabase. El detalle de validación está en [roles.md](hito3/pruebas/roles.md).
