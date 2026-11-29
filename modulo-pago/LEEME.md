# Microfrontend de pago - Roses Lolas

## Dirección publicada
Pendiente de publicar en una dirección pública propia.

## Contrato

### Atributos
| Nombre | Tipo | Ejemplo |
|---|---|---|
| `monto` | número | `45` |
| `pedido` | texto | `1001` |
| `cupon` | texto | `BIENVENIDA10` |

### Eventos
| Nombre | Datos | Momento |
|---|---|---|
| `pago-completado` | `pedido`, `monto`, `cupon` | La tarjeta 4242 4242 4242 4242 es aprobada |
| `pago-rechazado` | `pedido`, `mensaje` | Una tarjeta rechazada devuelve el aviso |

El componente se registra como `<modulo-pago>`. Las tarjetas reales no deben ingresarse; este módulo es una simulación.
