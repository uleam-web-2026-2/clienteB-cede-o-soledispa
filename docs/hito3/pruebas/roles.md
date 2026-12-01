# Validación de roles y políticas RLS

## Alcance y método

- **Fecha:** 2026-12-01.
- **Políticas:** 13 políticas instaladas en seis tablas; comprobadas en `pg_policies`. La definición está en [roles_rls.sql](../roles_rls.sql).
- **Interfaz:** las vistas se comprobaron con sesiones separadas de cliente y florista.
- **Autorización directa:** los intentos se ejecutaron en SQL Editor con el rol `authenticated` y la identidad de prueba correspondiente. Las escrituras se hicieron dentro de transacciones y se revirtieron.
- No se incluyen UUID, credenciales ni capturas. Se registra únicamente el resultado observado de cada comprobación.

## Resultados aprobados

| Caso | Resultado |
|---|---|
| Políticas instaladas en seis tablas | Validado correctamente: 13 políticas |
| Cliente ve solo sus pedidos | Validado correctamente |
| Florista ve pedidos de ambos clientes | Validado correctamente |
| Cliente A no lee directamente un pedido de Cliente B | Validado correctamente |
| Cliente no puede cambiar su pedido de `recibido` a `confirmado` | Validado correctamente |
| Cliente cancela su propio pedido en `recibido` | Validado correctamente |
| Cliente no puede cancelar un pedido `confirmado` | Validado correctamente |
| Cliente A no puede modificar el pedido de Cliente B | Validado correctamente |
| Florista avanza un pedido de `recibido` a `confirmado` | Validado correctamente |

## Casos pendientes

Por límite de tiempo, estos casos no se ejecutaron y no se consideran aprobados.

| Caso | Validación pendiente |
|---|---|
| Acceso sin sesión | Confirmar que no se lean `clientes` ni `pedidos` como usuario anónimo |
| Crear pedido para otra cuenta | Confirmar que Cliente A no pueda crear un pedido asociado a Cliente B |
| Crear pedido como florista | Confirmar que el `INSERT` sea rechazado |
| Datos relacionados | Verificar que `personalizaciones` y `detalles_pedido` solo permitan acceso a pedidos visibles |
| Transiciones de florista | Completar y verificar la secuencia `confirmado → en_preparacion → listo → pagado`, además de los cambios no permitidos |

Los casos pendientes deben registrarse con el método usado y el resultado observado. No requieren capturas salvo que sean necesarias para documentar un problema.

## Uso sin conexión

Supabase requiere conexión para cargar la sesión, el rol y los pedidos. En un inicio en frío sin Internet, la PWA muestra el shell, pero no permite usar esas funciones. La florista puede encolar el cambio de estado de pedidos que ya cargó; se sincroniza al reconectar. Las pruebas de autenticación y RLS se realizan con las cuentas de prueba y conexión. El módulo de pago está servido desde su URL independiente y requiere Internet.
