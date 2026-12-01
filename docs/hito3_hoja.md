# Hito 3 · Roses Lolas

## 1. Direcciones y acceso

| Dato | Valor |
|---|---|
| Dirección del producto | `https://clienteb-cede-o-soledispa.onrender.com` |
| Dirección del módulo de pago | `https://roses-lolas-modulo-pago.onrender.com` |
| Script del módulo | `https://roses-lolas-modulo-pago.onrender.com/modulo-pago.js` |
| Ruta del registro | `/#nuevo-pedido` |
| Ruta del aviso de privacidad | `/privacidad.html` |
| Usuario cliente de ejemplo | Crear en Supabase Auth; el trigger le asigna el rol `cliente` |
| Usuario florista de ejemplo | Crear en Supabase Auth y promover su perfil a `florista` con SQL administrativo |
| Estado remoto de prueba | Pedido #10 confirmado como `pagado` después de sincronizar; validado correctamente |
| Reglas acordadas | Cliente ve sus pedidos, cancela solo en `recibido` y paga cuando está `listo`; florista ve todos y avanza estados |
| Aplicación de las políticas | Aplicadas; 13 políticas visibles en seis tablas. Completar los casos funcionales de [roles](hito3/pruebas/roles.md) |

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

Las políticas están aplicadas y se observaron 13 políticas en seis tablas en Supabase. Las comprobaciones funcionales realizadas para cliente y florista se validaron correctamente. Los casos RLS pendientes siguen identificados en [roles.md](hito3/pruebas/roles.md).

| Tabla / operación | Sin sesión | Cliente | Florista | ¿Política escrita? |
|---|---:|---:|---:|---|
| `perfiles` leer rol | No | Propio | Propio | Sí |
| `clientes` leer | No | Propios | Todos | Sí |
| `ramos` leer | No | Propios y de sus pedidos | Todos | Sí |
| `pedidos` leer | No | Propios | Todos | Sí |
| `pedidos` crear | No | Sí, propios | No | Sí |
| `pedidos` cancelar | No | Solo propios en `recibido` | No | Sí |
| `pedidos` marcar pagado | No | Solo propios en `listo` | Sí, al sincronizar | Sí |
| `pedidos` avanzar preparación | No | No | Sí, por transición | Sí |
| `personalizaciones` y `detalles_pedido` leer | No | De sus pedidos | Todos | Sí |
| `eventos_embudo` leer/escribir | No | Propios | Propios | Sí |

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

El script se solicita desde `https://roses-lolas-modulo-pago.onrender.com/modulo-pago.js`. La respuesta `200 OK`, CORS y los flujos simulados de rechazo y aprobación se validaron correctamente.

La app aplica `BIENVENIDA10` cuando se abre con un parámetro de referencia (`?ref=...`); el módulo muestra el cupón y el total con 10% de descuento. Validado correctamente: $45 pasa a $40.50. No hay un campo de ingreso manual del cupón.

## 6. Asistente con IA

| Dato | Valor |
|---|---|
| Qué hace | Propone tamaño, flores, follaje, colores, ocasión, envoltura, extras, dedicatoria y detalles |
| Proveedor | Google Gemini 3.5 Flash-Lite |
| Función | `asistente-pedido` |
| Datos personales | No inventa nombre ni teléfono; completa el correo con la sesión cuando está disponible |
| Confirmación | La propuesta se aplica al pulsar «Confirmar propuesta»; el cliente revisa y envía el pedido |

La propuesta de IA se generó y se aplicó al formulario; al completar los datos obligatorios, el pedido se guardó y apareció en la lista. La prueba funcional se validó correctamente.

## 7. Embudo

| Fuente | Llegaron | Se registraron | Completaron con cupón |
|---|---:|---:|---:|
| Tabla Supabase | Pendiente | Pendiente | Pendiente |
| Analítica web | Pendiente | Pendiente | Pendiente |
| Red social | Pendiente | Pendiente | Pendiente |

Las cinco sesiones de usabilidad están registradas por separado en [resultados.md](hito3/pruebas/resultados.md); no se cuentan como métricas de una campaña pública. La publicación de TikTok del 2026-12-01 reporta 0 interacciones; las vistas no se informaron y falta confirmar el destino enlazado a la app. Supabase registra llegadas de cuentas autenticadas, altas con sesión y pedidos pagados; no cuenta las visitas anónimas ni el alcance de una publicación. Se corrigió el seguimiento para que iniciar sesión no cuente como un nuevo registro y crear un pedido no cuente como conversión pagada. La propiedad GA4 está creada, se recibió el ID `G-Z08S0RJXET` y el control opcional de consentimiento está implementado. Falta configurar `VITE_GA4_MEASUREMENT_ID` en Render, desplegar y verificar los eventos. El parámetro `?ref=prueba` identifica tráfico de prueba y no debe contarse como red social.

## 8. Recuadro de cumplimiento

- [x] Publicado con HTTPS
- [x] Todas las vistas comprobadas y las políticas RLS configuradas
- [x] Cinco sesiones registradas y cambios derivados documentados; P3 tuvo T3 y T4 `NR`, y la aclaración de IA requiere una repetición para comprobar su efecto
- ☐ Embudo medido con analítica de un tercero
- [x] Operación sin señal con su conflicto; Supabase no carga sesión, rol ni pedidos en un inicio en frío
- [x] Módulo de pago cargado desde su dirección y respuesta 200 verificada en Network
- [x] Manifiesto, iconos e instalación comprobados localmente en Chromium
- [x] Instalada físicamente desde Chrome en Android
- [x] Primera/segunda visita y shell sin conexión comprobados en preview local
- [x] Modo avión y Supabase comprobados en el dispositivo con la URL pública; sin datos dinámicos offline
- [x] Asistente con IA, sin claves en el navegador
- ☐ Teclado y lector de pantalla
- ☐ Auditoría antes y después

## 9. Plan de continuación

Las casillas pendientes solo se marcarán después de completar y registrar cada validación:

1. **Completar RLS.** Validar acceso sin sesión, creación con otro propietario, datos relacionados y secuencia completa de la florista según [roles.md](hito3/pruebas/roles.md).
2. **Accesibilidad y auditoría.** Probar teclado y lector de pantalla, y registrar la auditoría antes/después.
3. **Red social y embudo.** Confirmar la URL de destino de la app incluida en TikTok; configurar el ID GA4 en Render y completar [el registro](hito3/red_social/registro.md) con las métricas observadas.
4. **Desplegar todos los cambios finales**, incluida la configuración GA4.
5. **Al final, repetir la tarea 2** después del despliegue para comprobar si la aclaración de IA evita la confusión reportada por P2.

No se requiere una captura por cada tarea; basta con completar el registro. Las casillas se marcarán cuando haya resultados observados.
