# Validación de roles y seguridad

La migración de RLS y la revocación del privilegio anónimo en `eventos_embudo` se aplicaron en Supabase. El 2026-12-01 se ejecutaron y comprobaron en SQL las pruebas descritas abajo; todos los resultados reportados fueron PASS.

La migración [roles_rls.sql](../roles_rls.sql) define 14 políticas RLS en seis tablas. El 2026-12-01 se reportó una validación de flujo en producción con cuentas de prueba:

| Comprobación | Resultado |
|---|---|
| Cliente cancela un pedido recibido y pendiente de pago | Correcto |
| Un pedido pendiente de pago no ofrece iniciar preparación | Correcto |
| Pago de prueba aprobado registra el pago y deja el estado operativo en `recibido` | Correcto |
| Pago rechazado deja el pedido pendiente de pago | Correcto |
| Después del pago, cliente no cancela y florista puede avanzar el pedido | Correcto |
| Una segunda cuenta de cliente no ve el pedido de la primera en la interfaz | Correcto |

### Pruebas SQL de acceso y aislamiento

| Comprobación directa | Resultado |
|---|---|
| `anon` no tiene privilegio de lectura en perfiles, clientes, ramos, pedidos, personalizaciones y detalles | PASS |
| `anon` no tiene privilegio de lectura en `eventos_embudo` | PASS, verificado después de la revocación |
| Cliente A tiene rol `cliente` y puede leer su perfil, ficha, ramo, pedido, personalización y detalle | PASS |
| Cliente B tiene rol `cliente` y no puede leer los datos de Cliente A ni sus datos relacionados | PASS |
| La cuenta de florista tiene rol `florista` y puede leer la ficha, ramo, pedido, personalización y detalle de Cliente A | PASS |
| Políticas RLS de inserción | PASS, completadas según reporte del usuario |
| El cliente no puede revertir un pago de `pagado` a `pendiente` | PASS |
| La florista no puede avanzar un pedido pendiente de pago | PASS |

Las pruebas SQL se ejecutaron dentro de una transacción que terminó con `ROLLBACK`. El permiso de `anon` fue revocado y el usuario confirmó que la verificación posterior dio PASS. No se conservaron los scripts temporales de comprobación, según lo solicitado. Se mantiene [esquema.sql](../esquema.sql) y [roles_rls.sql](../roles_rls.sql) como migraciones de la aplicación.

El usuario también confirmó que completó las pruebas SQL de las políticas de inserción. No se conserva el script temporal, según lo solicitado. Las pruebas manuales de la interfaz y del flujo de pago están registradas arriba.
