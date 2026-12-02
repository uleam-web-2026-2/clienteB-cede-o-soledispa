# Evidencias de peticiones del taller 10

Las comprobaciones se realizaron en Supabase con sesiones de prueba. No se incluyen tokens, credenciales ni claves privadas.

| Caso | Petición | Respuesta | Resultado |
|---|---|---|---|
| Usuario autorizado | `PATCH /rest/v1/pedidos` | `200`, una fila actualizada | El pedido 4 pasó a `confirmado` y conservó el estado al recargar. |
| Sin sesión | `PATCH /rest/v1/pedidos` | `200`, arreglo vacío | No hubo cambios; la aplicación actualizó el listado. |
| Sin permiso de actualización | `PATCH /rest/v1/pedidos` | `200`, arreglo vacío | No hubo cambios; la aplicación actualizó el listado. |
| Token inválido | `GET /rest/v1/pedidos` | `401 Unauthorized` | La sesión se cerró y la aplicación mostró el acceso. |
| Copia desactualizada | `PATCH /rest/v1/pedidos` | `200`, arreglo vacío | Se conservó el estado más reciente y se actualizó el listado. |
