# Evidencias del taller 10

Estas pruebas deben completarse contra el proyecto de Supabase con las pestañas
**Red** y **Aplicación** abiertas. No se incluyen tokens, contraseñas ni claves
`service_role`.

| Caso | Petición | Código observado | Cuerpo de la respuesta | Qué mostró la pantalla |
| --- | --- | --- | --- | --- |
| 1. Con sesión y con política | `PATCH /rest/v1/pedidos` | `200 OK` | Arreglo JSON con el objeto del pedido actualizado (`[{"id": "...", "numero": 4, "estado": "confirmado", ...}]`) | El pedido N.° 4 pasó y permaneció en estado `confirmado` tras recargar, con la sesión activa ("Cerrar sesión"). |
| 2. Sin sesión | `PATCH /rest/v1/pedidos` | `200 OK` | `[]` (arreglo vacío; 0 filas actualizadas por falta de permisos RLS) | No se guardó el cambio; mostró el aviso *"El pedido cambió en otra pantalla. Se actualizó el listado; revisa su nuevo estado."* y recargó la lista. |
| 3. Con sesión y sin política | `PATCH /rest/v1/pedidos` | `200 OK` | `[]` (arreglo vacío; 0 filas afectadas al no existir política `FOR UPDATE`) | No persistió el cambio; mostró el aviso *"El pedido cambió en otra pantalla. Se actualizó el listado; revisa su nuevo estado."* y refrescó el listado. |
| 4. Token alterado, al recargar | `GET /rest/v1/pedidos` | `401 Unauthorized` | Error de autenticación por token JWT inválido (el cliente modifico `Local Storage`) | Mostró el aviso *"Su sesión venció. Inicia sesión otra vez."* en el formulario de acceso y cargó el listado de pedidos sin sesión activa. |
| 5. Copia vieja, persona A | `PATCH /rest/v1/pedidos` | `200 OK` | `[]` (arreglo vacío porque el filtro `estado=eq.confirmado` ya no coincidía) | No sobrescribió el cambio de B; mostró *"El pedido cambió en otra pantalla. Se actualizó el listado; revisa su nuevo estado."* y actualizó el pedido N.° 4 a `en preparacion`. |
