# Hito 3 · Roses Lolas

## 1. Direcciones y acceso

| Dato | Valor |
|---|---|
| Dirección del producto | Pendiente de despliegue público |
| Dirección del módulo de pago | Pendiente de despliegue público |
| Ruta del registro | `/#nuevo-pedido` |
| Ruta del aviso de privacidad | `/privacidad.html` |
| Usuario cliente de ejemplo | Crear un usuario inventado en Supabase Auth |
| Usuario florista de ejemplo | Crear un usuario inventado en Supabase Auth |
| Registro de prueba | Completar con un pedido real antes de demostrar |
| Rol que no puede cambiar estado | Pendiente de definir con política |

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

Completar con las políticas reales exportadas.

| Tabla / operación | Sin sesión | Cliente | Florista | ¿Política escrita? |
|---|---:|---:|---:|---|
| `clientes` leer | Sí | Sí | Sí | Sí |
| `ramos` leer | Sí | Sí | Sí | Sí |
| `pedidos` leer | Sí | Sí | Sí | Sí |
| `pedidos` crear | No | Sí | Sí | Sí |
| `pedidos` cambiar estado | No | Pendiente | Pendiente | Pendiente |
| `eventos_embudo` leer/escribir | No | Sí propio | Sí propio | Sí |

## 4. Operación sin señal

| Dato | Valor |
|---|---|
| Operación | Cambio de estado de pedidos |
| Por qué | Es una operación frecuente y simple donde la florista puede perder cobertura |
| Registro pendiente | IndexedDB, almacén `pending-status` |
| Regla de conflicto | El estado actual de Supabase debe coincidir con el estado esperado; si cambió, se descarta el cambio local y se conserva el estado remoto |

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

## 6. Asistente con IA

| Dato | Valor |
|---|---|
| Qué hace | Propone flores, colores, ocasión y preferencias |
| Proveedor | Google Gemini Flash |
| Función | `asistente-pedido` |
| Confirmación | La propuesta solo se aplica al pulsar «Confirmar propuesta» |

## 7. Embudo

| Fuente | Llegaron | Se registraron | Completaron con cupón |
|---|---:|---:|---:|
| Tabla Supabase | Pendiente | Pendiente | Pendiente |
| Analítica web | Pendiente | Pendiente | Pendiente |
| Red social | Pendiente | Pendiente | Pendiente |

Fecha de publicación: Pendiente.
Analítica: Pendiente de elegir y configurar entre las opciones aprobadas.

## 8. Recuadro de cumplimiento

- ☐ Publicado con HTTPS
- ☐ Todas las vistas y todas las políticas
- ☐ Cinco pruebas con sus cambios
- ☐ Embudo medido con analítica de un tercero
- ☐ Operación sin señal con su conflicto
- ☐ Módulo de pago cargado desde su dirección
- [x] Manifiesto, iconos e instalación comprobados localmente en Chromium
- ☐ Instalada físicamente desde Chrome en Android
- [x] Primera/segunda visita y shell sin conexión comprobados en preview local
- ☐ Modo avión y Supabase comprobados en el dispositivo con la URL pública
- ☐ Asistente con IA, sin claves en el navegador
- ☐ Teclado y lector de pantalla
- ☐ Auditoría antes y después
