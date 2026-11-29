# Validación local de la PWA

## Entorno

- Servidor de producción local: `npm run preview -- --host 127.0.0.1 --port 4173`
- URL: `http://127.0.0.1:4173/`
- Navegador de escritorio Chromium integrado.
- El origen `127.0.0.1` es un contexto seguro para desarrollo; no sustituye una publicación HTTPS pública.

## Resultados

| Prueba | Resultado | Evidencia |
|---|---|---|
| Primera visita | Aprobada | El shell carga y el service worker queda activo; se crea `roses-lolas-v2`. |
| Segunda visita | Aprobada | La página queda controlada por `/sw.js`; el caché contiene 10 recursos del shell. |
| Manifiesto | Aprobada | Respuesta 200; `start_url` `/`, `scope` `/`, `display` `standalone`; iconos 192 y 512 responden 200. |
| Criterios de instalación de Chromium | Aprobada localmente | `Page.getInstallabilityErrors` devolvió una lista vacía. La instalación física no se ejecutó. |
| Recarga sin red | Aprobada en la emulación de red | La página conserva el título, la vista principal y el logotipo. |
| Recursos estáticos sin red | Aprobada | El aviso de privacidad, el logotipo y el módulo de pago se recuperan con estado 200 desde la respuesta del service worker. |
| Aviso de conexión | Aprobada para eventos `offline`/`online` | El evento `offline` muestra el aviso y `online` lo quita. |
| Datos del servidor | No se guardan en la caché PWA | No se encontraron URLs de `supabase.co` en las entradas de caché. Los datos no están disponibles sin conexión. |

El navegador de pruebas conservó `navigator.onLine === true` durante la emulación de red desconectada, aunque las solicitudes de red fallaron. Por eso el aviso se validó además disparando los eventos estándar `offline` y `online`. Se requiere repetir esta comprobación en Chrome/Android en modo avión.

## Pruebas que faltan fuera del entorno local

- Publicar la aplicación en una URL HTTPS pública.
- Instalarla desde el menú de Chrome en Android y abrir la app instalada.
- Repetir primera/segunda visita, modo avión y reconexión en el dispositivo.
- Capturar pantallas del dispositivo para adjuntar como evidencia de entrega.
- Probar en la URL publicada que Supabase no presenta datos antiguos sin conexión.

## Repetición

1. Ejecuta `npm run build:hito3`.
2. Ejecuta `npm run preview -- --host 127.0.0.1 --port 4173`.
3. Abre DevTools → Application → Service Workers y Cache Storage.
4. Comprueba el manifiesto y limpia el almacenamiento para repetir la primera visita.
5. Recarga para comprobar la segunda visita y que `roses-lolas-v2` contiene el shell.
6. En DevTools → Network activa **Offline** y recarga.
7. Desactiva **Offline**, espera la reconexión y verifica que las solicitudes de datos se consultan nuevamente en Supabase.
