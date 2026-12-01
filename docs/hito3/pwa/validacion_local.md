# Validación local de PWA y modo de prueba

## Entorno

- Aplicación compilada con `VITE_ENABLE_LOCAL_DEMO=true`.
- Aplicación servida con `npm run preview -- --host 127.0.0.1 --port 4173`.
- Módulo de pago servido por separado en `http://127.0.0.1:4174/modulo-pago.js`.
- Navegador Chromium integrado; service worker activo en el origen probado.

## Resultados

| Prueba | Resultado |
|---|---|
| Modo local y perfil cliente | Validado correctamente. |
| Recarga de la app y pedidos locales sin conexión | Validado correctamente. |
| Formulario manual sin IA | Validado correctamente. |
| Bloqueo del pago sin conexión | Validado correctamente. |
| Carga del módulo independiente y pago simulado online | Validado correctamente. |
| Endpoint HTTPS del módulo y CORS desde la app publicada | Validado correctamente. |
| `npm run check` | Validado correctamente. |
| `npm run build:hito3` | Validado correctamente. |
| `npm --prefix modulo-pago run build` | Validado correctamente. |

## Alcance y límites

El modo local usa perfiles y pedidos ficticios guardados en el dispositivo. No consulta ni sincroniza con Supabase, por lo que estas pruebas no validan autenticación ni RLS. El shell PWA puede cargar sin conexión después de la primera visita, pero el módulo de pago en otra URL y la IA requieren Internet. La prueba local del módulo usa el mismo componente y el mismo patrón de origen independiente, pero no sustituye una prueba de pago desde el sitio desplegado.

La prueba descrita se realizó en Chromium de escritorio. Las comprobaciones y limitaciones de Android están registradas por separado en [validacion_android.md](./validacion_android.md).

## Preparación para participantes

1. Habilita `VITE_ENABLE_LOCAL_DEMO=true` antes de compilar el sitio destinado a las pruebas.
2. Despliega y abre el sitio una vez con conexión para instalar el service worker y cachear el shell.
3. Antes de cada participante, activa el modo local y usa **Restablecer datos**.
4. Para tareas sin conexión, desconecta el dispositivo después de abrir la aplicación; IA y pago se prueban solo cuando se recupere Internet.
5. Desactiva `VITE_ENABLE_LOCAL_DEMO` y vuelve a compilar después de las pruebas con participantes.
