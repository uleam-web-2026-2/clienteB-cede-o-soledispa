# Validación local de la PWA

**Entorno:** preview de producción en Chromium de escritorio.

| Comprobación | Resultado |
|---|---|
| Instalación del service worker y carga del shell | Correcto |
| Recarga y aviso de conexión sin Internet | Correcto |
| Cambio de estado de pedidos previamente cargados | Se encola offline y sincroniza al reconectar |
| Conflicto con un cambio remoto | Se conserva el estado de Supabase |
| Cupón `BIENVENIDA10` | Descuento simulado de $45 a $40,50 |

**Alcance offline:** se conserva el shell y la cola de estados. La sesión, los pedidos no cargados, la IA y el módulo de pago requieren conexión. La validación en Android está en [validacion_android.md](./validacion_android.md).
