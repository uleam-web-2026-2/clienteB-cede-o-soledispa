# Validación de la PWA en Android

## Entorno

| Dato | Valor |
|---|---|
| Aplicación | `https://clienteb-cede-o-soledispa.onrender.com` |
| Dispositivo | Android 16      |
| Fecha de prueba | 2026-12-01 |

Esta validación se mantiene separada de [la prueba local en Chromium de escritorio](./validacion_local.md). La prueba local usó `vite preview` y emulación de red; esta se realizó en el teléfono con la aplicación instalada y cambios reales de conectividad.

## Cierre

**Estado:** pruebas Android completadas con una limitación offline aceptada. Se comprobó la instalación, el shell sin conexión, la cola de cambio de estado, la reconexión, el manejo de conflictos y el estado remoto en Supabase. Esto no significa que la aplicación completa funcione sin Internet.

## Resultados observables

| Prueba | Resultado |
|---|---|
| Aplicación instalada y abierta en Android | Validado correctamente. |
| Apertura sin conexión | Validado: carga el shell y el aviso offline; rol y pedidos requieren conexión en un inicio en frío. |
| Cambio de estado después de cargar pedidos y desconectarse | Validado correctamente; el cambio queda pendiente. |
| Reconexión | Validado correctamente; los datos se vuelven a consultar. |
| Vista abierta mientras no hay conexión | Validado con el límite de que los pedidos en pantalla pueden estar en memoria. |
| Conflicto con cambio remoto | Validado correctamente; se conserva el estado remoto. |
| Estado remoto después de sincronizar | Validado correctamente; el pedido #10 quedó `pagado`. |

## Limitación aceptada

Al abrir la aplicación en frío sin Internet, carga el shell pero no el rol ni los pedidos de Supabase. Se acepta que los datos dinámicos requieren conexión. La operación offline se limita a encolar cambios de estado de pedidos que ya estaban cargados y sincronizarlos al reconectar; no se afirma que toda la aplicación funcione sin conexión.

## Continuación

La validación de Android queda cerrada con el alcance anterior. Las pruebas restantes del Hito 3 —incluidos los casos RLS pendientes, las sesiones con cinco participantes, accesibilidad y embudo— se controlan en la [hoja general del Hito 3](../../hito3_hoja.md).
