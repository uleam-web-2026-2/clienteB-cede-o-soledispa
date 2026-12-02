# Hito 3 · Roses Lolas

## Resumen del producto

Aplicación web para gestionar pedidos de ramos personalizados, con acceso por roles, operación offline limitada, pago de prueba y asistencia de IA.

| Servicio | Dirección |
|---|---|
| Aplicación | [clienteb-cede-o-soledispa.onrender.com](https://clienteb-cede-o-soledispa.onrender.com) |
| Módulo de pago | [roses-lolas-modulo-pago.onrender.com](https://roses-lolas-modulo-pago.onrender.com) |
| Registro | `/#nuevo-pedido` |
| Privacidad | `/privacidad.html` |

## Funcionalidad y validación

| Área | Resultado |
|---|---|
| Roles y seguridad | 13 políticas RLS en seis tablas. Se validó el acceso de cliente, florista y usuario anónimo; el detalle está en [roles.md](hito3/pruebas/roles.md). |
| Pedidos | El cliente consulta y cancela sus pedidos en `recibido`; la florista gestiona pedidos y transiciones permitidas. |
| Operación offline | La PWA conserva el shell y encola cambios de estado de pedidos ya cargados. Sesión, pedidos, IA y pago requieren conexión. |
| Pago | Módulo independiente en HTTPS; aprobación y rechazo simulados. El cupón de prueba reduce $45 a $40,50. |
| Asistente de IA | Propone datos del ramo; no inventa nombre ni teléfono. La persona revisa y confirma la propuesta. |
| Dispositivos | Instalación y operación offline limitada comprobadas en Android y Chromium. |

## Accesibilidad

Lighthouse 13.6.0 obtuvo **100/100** en accesibilidad en producción y en el preview actualizado. También se comprobó navegación por teclado y lectura de controles con Narrador de Windows. Informes y alcance en [auditoria.md](auditoria.md).

## Campaña y embudo

| Fuente | Indicador observado |
|---|---|
| TikTok | 29 vistas, 3 me gusta, 1 comentario, 3 guardados; 11,7 s de visualización promedio y 55,6 % de finalización. |
| GA4 | 6 `page_view`, 1 `sign_up` y 1 `purchase`; también 4 `scroll`, 2 `form_start`, 2 `session_start` y 1 `first_visit`. Son conteos agregados. |
| Supabase | 2 llegadas, 0 registros y 0 pedidos pagados desde `tiktok`; las dos llegadas fueron pruebas propias. |

El enlace publicado usa `utm_source=tiktok&utm_medium=social&utm_campaign=hito3` y no activa el cupón. Las capturas de GA4 no muestran la fuente; por ello, sus eventos no se atribuyen a TikTok. El detalle y las fechas están en [registro.md](hito3/red_social/registro.md).

## Pruebas con participantes

Se realizaron cinco sesiones con personas ajenas al curso. La aclaración sobre la propuesta de IA quedó visible en la interfaz. En la sesión P3 no se completaron las tareas 3 y 4; el registro resumido está en [resultados.md](hito3/pruebas/resultados.md).

## Estado de cierre

- **Validado:** seguridad, pedidos, pago de prueba, asistente de IA, PWA y accesibilidad.
- **GA4:** recepción de `page_view`, `sign_up` y `purchase` confirmada. El evento `purchase` registra conteo, no valor ni ID de transacción.
- **Pendiente de datos externos:** confirmar en GA4 la atribución `tiktok / social` o `hito3` y registrar los clics del enlace si TikTok los muestra.

Evidencias detalladas: [pruebas RLS](hito3/pruebas/roles.md), [registro de campaña](hito3/red_social/registro.md), [validación local PWA](hito3/pwa/validacion_local.md) y [validación Android](hito3/pwa/validacion_android.md).
