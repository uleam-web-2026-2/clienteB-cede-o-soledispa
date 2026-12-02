# Validación de roles y seguridad

**Fecha:** 2026-12-01
**Políticas:** 13 en seis tablas, definidas en [roles_rls.sql](../roles_rls.sql).

## Resultados

| Comprobación | Resultado |
|---|---|
| Lectura anónima de `clientes` y `pedidos` | Denegada |
| Cliente consulta sus pedidos y datos relacionados | Permitido |
| Cliente consulta o modifica pedidos de otra cuenta | Denegado |
| Cliente crea pedidos para su propia cuenta | Permitido |
| Cliente intenta crear pedidos para otra cuenta o cambiar estados no autorizados | Denegado |
| Florista consulta los pedidos de sus clientes | Permitido |
| Florista avanza pedidos por las transiciones autorizadas | Permitido |
| Transiciones de estado no permitidas | Denegadas |
| Lectura de `personalizaciones` y `detalles_pedido` | Restringida a propietario y florista |

Las escrituras de comprobación se realizaron con datos de prueba y se revirtieron. No se incluyen UUID ni credenciales.
