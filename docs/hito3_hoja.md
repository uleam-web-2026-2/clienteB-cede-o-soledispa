# Hito 3 · Roses Lolas

## 1. Direcciones y acceso

| Dato | Valor |
|---|---|
| Dirección del producto | https://clienteb-cede-o-soledispa.onrender.com |
| Dirección del módulo de pago | https://roses-lolas-modulo-pago.onrender.com |
| Ruta del registro | `/#nuevo-pedido` |
| Ruta del aviso de privacidad | `/privacidad.html` |
| Usuario cliente de ejemplo | Cuentas de prueba Cliente A y Cliente B en Supabase Auth; no publicar credenciales |
| Usuario florista de ejemplo | Cuenta de prueba florista en Supabase Auth; no publicar credenciales |
| Registro de prueba | Pedido de prueba utilizado para validar pago, cancelación y preparación |
| Rol que no puede cambiar estado | El cliente no cambia el estado operativo; solo cancela si el pedido sigue recibido y sin pagar |

Palabras legítimas de «Datos creíbles»: ninguna declarada.

## 2. Vista × consulta

| Vista | Ruta | ¿Funciona? | Carga | Sin datos | Error |
|---|---|---|---|---|---|
| Listado de pedidos | `/#pedidos` | Sí | `Cargando datos desde Supabase...` | `No hay pedidos registrados todavía.` | `No se pudieron cargar los pedidos: ...` |
| Detalle | `/#pedidos` | Sí | `Cargando datos desde Supabase...` | `No hay datos disponibles para este pedido.` | `No se pudo cargar el detalle del pedido.` |
| Nuevo pedido | `/#nuevo-pedido` | Sí | `Guardando el pedido...` | No aplica | Texto del error bajo el formulario |
| Sesión | `/#sesion` | Sí | `Ingresando...` | No aplica | `No se pudo iniciar sesión: ...` |
| Pago | `/#pagos` | Sí | `Procesando el pago...` | Abre el detalle de un pedido | `El pago no está disponible ahora` |
| Privacidad | `/privacidad.html` | Sí | No aplica | No aplica | No aplica |

## 3. Matriz rol × tabla × operación

| Tabla / operación | Sin sesión | Cliente | Florista | ¿Política escrita? |
|---|---:|---:|---:|---|
| `perfiles` leer | No | Sí, propio | Sí, propio | Sí |
| `clientes` leer | No | Sí, propios | Sí | Sí |
| `clientes` crear | No | Sí, propio | No | Sí |
| `ramos` leer | No | Sí, propios o vinculados a sus pedidos | Sí | Sí |
| `ramos` crear | No | Sí, propio | No | Sí |
| `pedidos` leer | No | Sí, propios | Sí | Sí |
| `pedidos` crear | No | Sí, propio | No | Sí |
| `pedidos` pagar | No | Sí, propio y pendiente | No | Sí |
| `pedidos` cambiar estado | No | Solo cancelar propio recibido y pendiente de pago | Sí, con pago y transiciones autorizadas | Sí |
| `personalizaciones` leer | No | Sí, del pedido propio | Sí | Sí |
| `personalizaciones` crear | No | Sí, en pedido propio | No | Sí |
| `detalles_pedido` leer | No | Sí, del pedido propio | Sí | Sí |
| `detalles_pedido` crear | No | Sí, en pedido propio | No | Sí |
| `eventos_embudo` leer/escribir | No | Sí, propios | Sí, propios | Sí |

Las pruebas SQL de lectura, aislamiento, roles, restricciones de pago y políticas de inserción reportaron PASS. También se revocó el permiso `SELECT` de `anon` en `eventos_embudo` y el usuario confirmó que la verificación posterior dio PASS. Ver [validación de roles y seguridad](hito3/pruebas/roles.md).

## 4. Operación sin señal

| Dato | Valor |
|---|---|
| Operación | Cambio de estado de pedidos |
| Por qué | Es una operación frecuente y simple donde la florista puede perder cobertura |
| Registro pendiente | IndexedDB, almacén `pending-status` |
| Regla de conflicto | El estado actual de Supabase debe coincidir con el estado esperado; si cambió, se descarta el cambio local y se conserva el estado remoto |

En producción se validó que un segundo cambio del mismo pedido se bloquea mientras el primero está pendiente y que se pueden cambiar pedidos distintos. Un cambio de un pedido pagado se sincronizó al reconectar. Estado en [validación local de la PWA](hito3/pwa/validacion_local.md).

## 5. Contrato del módulo de pago

### Atributos

| Nombre | Tipo | Ejemplo |
|---|---|---|
| `monto` | número | `45` |
| `pedido` | texto | `1001` |
| `cupon` | texto | `BIENVENIDA10` |

### Eventos

| Nombre | Datos | Cuando sale |
|---|---|---|
| `pago-completado` | `pedido`, `monto`, `cupon` | Al aprobar la tarjeta 4242 4242 4242 4242 |
| `pago-rechazado` | `pedido`, `mensaje` | Al rechazar el pago |

Módulo de pago de prueba en una dirección HTTPS independiente; no procesa dinero real. En producción se validaron aprobación, rechazo, cancelación antes del pago y preparación posterior al pago.

## 6. Asistente con IA

| Dato | Valor |
|---|---|
| Qué hace | Propone flores, colores, ocasión y preferencias |
| Proveedor | Google Gemini Flash |
| Función | `asistente-pedido` |
| Confirmación | La propuesta solo se aplica al pulsar «Confirmar propuesta» |
| Clave en el navegador | No; se consulta la Edge Function y la clave se lee en el servidor |

## 7. Embudo

| Fuente | Llegaron | Se registraron | Completaron con cupón |
|---|---:|---:|---:|
| Tabla Supabase (`origen=tiktok`) | 2, pruebas propias | 0 | 0 |
| Analítica web (GA4) | 6 `page_view` | 1 `sign_up` | 1 `purchase`; no se confirmó atribución de campaña ni uso de cupón |
| Red social (TikTok) | 29 vistas | No disponible | No disponible |

Fecha de publicación: URL pública; la fecha exacta no está documentada.
Analítica: GA4 recibe `page_view`, `sign_up` y `purchase`; falta confirmar atribución a `tiktok / social` o `hito3`.

La comprobación en Android con modo avión y Supabase usando la URL pública fue reportada como completada.

## 8. Recuadro de cumplimiento

- [x] Publicado con HTTPS
- [x] Todas las vistas y todas las políticas
- [x] Cinco pruebas con sus cambios
- [x] Embudo medido con analítica de un tercero
- [x] Operación sin señal con su conflicto
- [x] Módulo de pago cargado desde su dirección
- [x] Manifiesto, iconos e instalación comprobados localmente en Chromium
- [x] Instalada físicamente desde Chrome en Android
- [x] Primera/segunda visita y shell sin conexión comprobados en preview local
- [x] Modo avión y Supabase comprobados en el dispositivo con la URL pública
- [x] Asistente con IA, sin claves en el navegador
- [x] Teclado y lector de pantalla
- [x] Auditoría antes y después

Resultados de las cinco sesiones: [pruebas con participantes](hito3/pruebas/resultados.md).
