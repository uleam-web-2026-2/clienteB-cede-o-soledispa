# Validación de la PWA en Android

| Dato | Resultado |
|---|---|
| Aplicación | [Roses Lolas](https://clienteb-cede-o-soledispa.onrender.com) |
| Dispositivo | Android 16 |
| Fecha | 2026-12-01 |

| Comprobación | Resultado |
|---|---|
| Instalación y apertura | Correctas |
| Inicio en frío sin conexión | Carga el shell; sesión y pedidos requieren Internet |
| Cambio de estado de pedido cargado sin conexión | Queda pendiente y se sincroniza al reconectar |
| Conflicto con cambio remoto | Se conserva el estado de Supabase |
| Estado después de sincronizar | Pedido de prueba #10 en `pagado` |

**Alcance offline:** se limita al shell y a los cambios de estado de pedidos previamente cargados. No se ofrece acceso offline a sesión, rol ni datos dinámicos. La validación en escritorio está en [validacion_local.md](./validacion_local.md).
