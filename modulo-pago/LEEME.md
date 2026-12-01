# Microfrontend de pago - Roses Lolas

## Publicación en Render

Este microfrontend se publica como un sitio estático independiente de la aplicación:

| Campo | Valor |
|---|---|
| Root Directory | `modulo-pago` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist` |
| Variable `NODE_VERSION` | `22` |

Al terminar el despliegue, la página de demostración debe abrir en la raíz del sitio y el componente en:

`https://<URL-DEL-MODULO>/modulo-pago.js`

En **Settings → Headers** del sitio del módulo, agregar:

| Campo | Valor |
|---|---|
| Path | `/*` |
| Name | `Access-Control-Allow-Origin` |
| Value | `https://<URL-DE-LA-APLICACION>` |

La URL permitida debe ser el origen exacto de la aplicación, sin una ruta ni `/` final.
En el sitio de la aplicación, configurar `VITE_MODULO_PAGO_URL` con la URL completa del
archivo `modulo-pago.js`. Después, volver a desplegar la aplicación porque Vite incorpora
las variables `VITE_` durante la compilación.

Para probar la integración local, ejecutar `npm run build` y después `npm run preview`
dentro de `modulo-pago/`; el componente queda en
`http://127.0.0.1:4174/modulo-pago.js`. En el `.env` de la aplicación, usar ese valor
para `VITE_MODULO_PAGO_URL`. Esta dirección solo funciona en la computadora local mientras
el preview siga ejecutándose; no se debe configurar así en Render. En Render, el servicio
de la aplicación debe usar la dirección HTTPS del módulo publicado:
`https://roses-lolas-modulo-pago.onrender.com/modulo-pago.js`.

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
