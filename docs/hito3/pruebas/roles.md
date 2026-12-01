# Preparar y probar roles en Supabase

## Aplicar el esquema

En un proyecto nuevo, ejecuta en SQL Editor, en este orden:

1. `docs/hito2_esquema.sql`
2. `docs/hito3/esquema.sql`
3. `docs/hito3/roles_rls.sql`

Si el proyecto ya tiene las tablas de Hito 2 y `eventos_embudo`, ejecuta únicamente `docs/hito3/roles_rls.sql`. Si las tablas de Hito 2 existen pero todavía falta `eventos_embudo`, ejecuta primero `docs/hito3/esquema.sql` y luego `roles_rls.sql`. Las políticas permisivas anteriores se eliminan; las tablas dejan de ser legibles sin sesión.

La migración crea perfiles de rol cliente por defecto. Los registros históricos de `clientes` permanecen sin propietario porque no es seguro asociarlos automáticamente por correo. La florista los puede consultar; para que un cliente vea un pedido antiguo, se debe asociar el `usuario_id` correcto manualmente.

## Crear y asignar cuentas de prueba

1. Registra dos cuentas desde la aplicación. Cada nueva cuenta se crea como `cliente`.
2. Confirma los correos si Supabase Auth lo requiere.
3. Promueve solo la cuenta de florista desde SQL Editor, reemplazando el correo de ejemplo:

```sql
update public.perfiles p
set rol = 'florista'
from auth.users u
where p.usuario_id = u.id
  and lower(u.email) = lower('correo-florista@ejemplo.com')
returning u.email, p.rol;
```

El resultado debe mostrar una fila con rol `florista`. Una cuenta cliente no puede cambiar su propio rol desde la aplicación.

## Pruebas funcionales

Usa sesiones distintas (ventana privada o perfiles de navegador diferentes) para cada cuenta.

| Prueba | Resultado esperado |
|---|---|
| Sin iniciar sesión, consultar `clientes` o `pedidos` | No devuelve registros ni permite leer datos |
| Cliente A crea un pedido | Se guarda con su `usuario_id` y estado `recibido` |
| Cliente A consulta el listado | Solo ve sus propios pedidos |
| Cliente A intenta avanzar su pedido a `confirmado` | La aplicación no muestra esa acción; Supabase rechaza una actualización directa |
| Cliente A cancela su pedido `recibido` | Se permite y queda `cancelado` |
| Cliente A intenta cancelar un pedido confirmado | Se rechaza |
| Florista consulta pedidos | Ve pedidos de A y B |
| Florista avanza un pedido | Solo permite `recibido → confirmado → en_preparacion → listo → pagado` |
| Cliente paga un pedido propio `listo` con la tarjeta de prueba | Queda `pagado` |
| Florista crea un pedido | No se ofrece el formulario y Supabase rechaza el `INSERT` |
| Cliente A intenta consultar o editar el pedido de B | No ve el pedido; Supabase rechaza cambios |

Verifica las políticas instaladas en Supabase:

```sql
select tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'perfiles', 'clientes', 'ramos', 'pedidos',
    'personalizaciones', 'detalles_pedido'
  )
order by tablename, policyname;
```

## Notas para la prueba

- Los cambios de estado en la base de datos se protegen con RLS y un trigger; ocultar botones en la interfaz no es la barrera de seguridad.
- La cancelación requiere conexión. Solo la florista sincroniza transiciones de estado guardadas offline.
- Las escrituras del formulario siguen siendo secuenciales, según la decisión del proyecto; si un insert falla, informa el error y no marques el pedido como creado.
