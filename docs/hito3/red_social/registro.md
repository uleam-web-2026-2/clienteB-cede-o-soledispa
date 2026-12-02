# TikTok y medición del embudo

## Publicación actual

| Indicador | Resultado |
|---|---|
| Publicación | [TikTok](https://vt.tiktok.com/ZSs9wrCRm/) |
| Fecha del registro | 2026-12-01 |
| Vistas | 29 |
| Me gusta / comentarios / compartidos / guardados | 3 / 1 / 0 / 3 |
| Visualización promedio / finalización | 11,7 s / 55,6 % |
| Tiempo total / nuevos seguidores | 1 min 45 s / 0 |
| Clics al enlace | No disponibles en las estadísticas consultadas |
| Destino | `https://clienteb-cede-o-soledispa.onrender.com/?utm_source=tiktok&utm_medium=social&utm_campaign=hito3` |

El enlace usa UTM y no incluye `ref`; por lo tanto, atribuye la fuente sin activar el cupón `BIENVENIDA10`. Las métricas del video anterior, que fue eliminado, no se incluyen.

## GA4

| Evento o indicador | Resultado observado |
|---|---|
| Propiedad | `G-Z08S0RJXET` |
| `page_view` | 6 eventos; solicitud `collect` con respuesta `204` |
| `sign_up` | 1 evento |
| `purchase` | 1 evento |
| Otros eventos | `scroll`: 4; `form_start`: 2; `session_start`: 2; `first_visit`: 1 |
| Fuente de campaña | No visible en las capturas; no se confirma atribución a `tiktok / social` o `hito3` |

Los conteos corresponden a eventos agregados. Las capturas no muestran el periodo ni el filtro de fuente. `purchase` confirma el evento, pero no ingresos: la implementación actual envía la moneda, no el importe ni el identificador de transacción.

## Supabase

| Métrica con `origen=tiktok` | Resultado |
|---|---:|
| Llegadas autenticadas | 2, ambas de prueba |
| Registros | 0 |
| Pedidos pagados | 0 |
| Pedidos pagados con cupón | 0 |

Los dos accesos propios se excluyen de los resultados de campaña. Supabase registra acciones de cuentas autenticadas; no mide visitas anónimas. La consulta se realizó el 2026-12-01.

## Estado

La instrumentación de GA4 recibió `page_view`, `sign_up` y `purchase`. La atribución de estos eventos a la publicación de TikTok aún no está confirmada; se actualizará cuando GA4 muestre la fuente de campaña. No se registran datos personales en este informe.
