# Registro del embudo

## Estado

Publicación declarada en TikTok para el 2026-12-01. El enlace corto abre una página de publicación de TikTok; desde la respuesta pública no se pudieron confirmar el contenido ni sus estadísticas.

Enlace: https://vt.tiktok.com/ZSs9H7SHw/
Interacciones: 0 al 2026-12-01, según quien publicó el video. Vistas/reproducciones y alcance: no informados.
La URL adicional proporcionada (`https://www.tiktok.com/@cuenta.imformatic/photo/7714423054125813012?is_from_webapp=1&sender_device=pc`) también apunta al post de TikTok, no al destino de la app. Se indica que la publicación incluye un enlace, pero su URL sigue pendiente de confirmar.

Analítica externa: Google Analytics 4 (GA4). Propiedad creada; ID de medición `G-Z08S0RJXET` configurado en Render. La app implementa aceptación/rechazo antes de cargar la etiqueta. Falta desplegar la corrección de inicialización y verificar que los eventos lleguen a GA4 tras aceptar.

Eventos esperados en GA4: `page_view` al aceptar la analítica y al cargar la app con aceptación guardada; `sign_up` tras un registro exitoso; `purchase` cuando el pedido queda pagado. Ver `page_view` no requiere crear un pedido ni llegar al pago.

La tabla `eventos_embudo` registra llegadas de usuarios autenticados, altas con sesión y pedidos pagados. No mide visitas anónimas ni alcance de una publicación; esas métricas requieren una herramienta de analítica externa. El inicio de sesión se registra como llegada, no como alta. El parámetro `?ref=prueba` es únicamente para pruebas y no se debe atribuir a una campaña.

## Datos por completar después de la campaña

- Plataforma: TikTok
- Fecha de publicación: 2026-12-01 (indicada por quien realizó la publicación)
- Enlace de publicación: https://vt.tiktok.com/ZSs9H7SHw/
- Enlace de la app con parámetro de origen de campaña: incluido según quien publicó, URL pendiente de confirmar; la URL adicional recibida corresponde al post
- Enlace recomendado para una futura publicación o actualización (no confirmado como el enlace actual): `https://clienteb-cede-o-soledispa.onrender.com/?ref=tiktok&utm_source=tiktok&utm_medium=social&utm_campaign=hito3`
- Interacciones reportadas: 0 al 2026-12-01; vistas/reproducciones y alcance: pendientes de consultar
- Visitas, registros y conversiones de analítica externa: pendientes de configurar el ID en Render, desplegar y verificar eventos
- Resultados de `eventos_embudo` (sin incluir `?ref=prueba`):

## Evidencias

- Estadísticas de la red social.
- Analítica de terceros.
- Resultado de consulta de `eventos_embudo`.
