# Validación local de la PWA

**Entorno:** preview local del build de producción en Chromium de escritorio.

| Comprobación | Resultado |
|---|---|
| Instalación del service worker y carga del shell | Correcto |
| Recarga y aviso de conexión sin Internet | Correcto |
| Cupón `BIENVENIDA10` | Descuento simulado de $45 a $40,50 |

**Alcance offline:** se conserva el shell y la cola de estados. La sesión, los pedidos no cargados, la IA y el módulo de pago requieren conexión. La validación en Android está en [validacion_android.md](./validacion_android.md).

**Resultado reportado:** en producción se bloquea un segundo cambio del mismo pedido mientras el primero está pendiente, y se permite encolar cambios para pedidos distintos. El cambio de un pedido pagado se sincronizó al reconectar.

**Estado:** validación de la regla de conflicto completada en producción, sin capturas.
