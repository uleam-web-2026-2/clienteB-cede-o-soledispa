# Validación local de la PWA

## Entorno

- Aplicación servida con `npm run preview -- --host 127.0.0.1 --port 4173`.
- Navegador Chromium integrado; service worker activo en el origen probado.

## Resultados

| Prueba | Resultado |
|---|---|
| Shell de la PWA después de instalar el service worker | Validado correctamente. |
| Recarga del shell sin conexión | Validado correctamente. |
| Aviso de conexión al desconectar y reconectar | Validado correctamente. |
| Supabase en un inicio en frío sin conexión | No carga sesión, rol ni pedidos; comportamiento esperado y limitación aceptada. |
| Cambios de estado sin conexión para pedidos previamente cargados | Validado correctamente; se sincronizan al reconectar. |
| Módulo de pago separado y sus requisitos de conexión | Validado correctamente. |
| Cupón `BIENVENIDA10` en el módulo de pago | Validado correctamente: 10% de descuento, de $45 a $40.50; aprobación simulada y evento con el importe descontado. |

## Alcance y límites

La PWA guarda el shell y los recursos estáticos, no datos de Supabase. Si se abre sin conexión antes de cargar una sesión, rol y pedidos, estos no estarán disponibles. El modo offline se limita a la cola de cambio de estado para pedidos que ya estaban cargados. El módulo de pago en otra URL y la IA requieren conexión. La limitación se conserva intencionalmente: no hay perfiles ni pedidos demo locales.

La prueba local se realizó en Chromium de escritorio. Las comprobaciones en el teléfono Android y la prueba con modo avión están resumidas en [validacion_android.md](./validacion_android.md). Las capturas de validación que no contienen datos sensibles se conservan en `docs/hito3/evidencias/`.

Para repetir: compila con `npm run build:hito3`, sirve el resultado con `npm run preview -- --host 127.0.0.1 --port 4173`, abre la app online una vez y luego comprueba el shell y el aviso offline. No se espera que Supabase entregue datos dinámicos en modo avión.
