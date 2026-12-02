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

El pedido conserva su estado operativo (`recibido`, `confirmado`, `en_preparacion`, `listo` o `cancelado`) y un estado de pago independiente (`pendiente` o `pagado`). El cliente puede pagar o cancelar mientras el pedido está recibido y pendiente; una vez pagado, no se cancela ni se devuelve el importe. La florista solo puede iniciar o avanzar la preparación después del pago.

## Roles

- **Cliente:** crea pedidos, consulta los propios, los cancela antes del pago y registra el pago.
- **Florista:** consulta los pedidos y actualiza sus estados solo después del pago.

La aplicación registra estas reglas mediante políticas RLS de Supabase. El detalle de validación está en [roles.md](hito3/pruebas/roles.md).
