# Decisiones del taller S3 · Día B

## Decisión 1 — la tabla en pantalla estrecha

Elegimos la mecánica 1: la tabla se desplaza dentro de su propio espacio porque la florista necesita conservar las cinco columnas, especialmente la hora de entrega y el estado, cuando trabaja desde el celular.
Para el rol florista, la consecuencia es que puede consultar el pedido completo sin que la página entera se desplace de lado.
Lo que se pierde es la lectura simultánea de toda la fila en el ancho del celular: debe desplazar horizontalmente el recuadro para revisar las columnas que no están visibles.

## Decisión 2 — columnas del listado

Elegimos número de pedido, entrega, ramo, entrega a / zona y estado porque son los datos que la florista necesita para priorizar, preparar y entregar cada ramo.
La consecuencia es que puede ordenar mentalmente el trabajo por hora y saber qué acción sigue sin abrir cada pedido.
Lo que se pierde es mostrar en esta vista el precio, la forma de pago y el detalle completo de componentes; esos datos quedan para la ficha del pedido.

## Declaración de IA

Asistencia de desarrollo: GitHub Copilot para adaptar la pantalla semántica, los estilos responsivos y la documentación del taller a Roses Lolas.

Asistencia en el producto: Google Gemini Flash, mediante la Edge Function `asistente-pedido`, propone flores, colores, ocasión y preferencias a partir del texto o la imagen enviados por la persona. La propuesta se revisa y solo se aplica al formulario cuando la persona confirma; la IA no inventa datos personales ni guarda el pedido automáticamente.

## Decisiones del taller de la semana 10

- **Sesión:** se conserva con la persistencia incorporada en `@supabase/supabase-js`. La ventaja es que el cliente renueva el token y mantiene la sesión al recargar; si Supabase responde 401, la aplicación borra la sesión local, avisa y carga el listado sin credenciales.
- **Filtro:** se guarda en `localStorage` porque es una preferencia de la persona y debe sobrevivir al cierre y a la recarga. El valor se valida contra los estados permitidos; cualquier valor alterado vuelve a «Todos».
- **Borrador:** se guarda en `sessionStorage` porque pertenece a esta pestaña y no es un dato de negocio. Se elimina después de crear correctamente el pedido.
- **Copia vieja:** el cambio de estado actualiza `pedidos` condicionando el `PATCH` al estado que la pantalla tenía cargado. Si no vuelve ninguna fila, otra pantalla ganó la carrera; se recarga el listado y se informa a la persona, evitando sobrescribir el estado real.

## Hito 3

### 1. Operación sin señal

**Qué elegimos:** encolar transiciones de preparación solo para pedidos pagados: recibido a confirmado, confirmado a preparación y preparación a listo. El pago se registra aparte del estado operativo y requiere conexión.

**Qué descartamos:** crear pedidos y consultar los datos de Supabase sin conexión. La app necesita el servicio para autenticar, cargar el rol y consultar pedidos; crear pedidos offline además requiere varias entidades relacionadas y escrituras que podrían quedar inconsistentes.

**Por qué:** una vez que la florista cargó pedidos pagados con conexión, puede encolar cambios de preparación en IndexedDB si pierde cobertura. La aplicación los sincroniza al recuperar conexión. Si otra persona cambió el mismo pedido desde otro rol, conserva el estado que encontró en Supabase y descarta la actualización local vieja. No permite encolar otro cambio para un pedido mientras el anterior siga pendiente. En un inicio en frío sin Internet, el shell PWA puede abrirse, pero no se cargan la cuenta, el rol ni los pedidos.

### 2. Pago sin conexión

**Por qué:** el módulo de pago se carga desde una dirección propia y su pasarela simulada debe confirmar con una interfaz disponible por red. Sin conexión no se puede cargar el módulo ni confirmar el pago.

### 3. Framework del microfrontend

**Qué elegimos:** Lit, porque permite definir un componente web estándar, compilar una entrega independiente y mantener pocos recursos.

**Qué descartamos:** Preact y Vue, que eran opciones válidas, y Svelte, que no está permitido por el enunciado.

**Por qué:** Lit conserva el contrato en `customElement('modulo-pago')`, usa atributos y eventos nativos y puede probarse en su propia dirección.

### 4. Varias escrituras juntas

**Qué elegimos:** continuar con la creación cliente + ramo + pedido + personalización + detalle como varias operaciones desde el cliente.

**Qué descartamos:** una función `/rpc/` por ahora.

**Por qué:** al crear un pedido, la operación es una cadena de inserts relacionada y todavía no se implementó una transacción RPC compartida. Para Hito 3 no se necesita una función RPC, pero sí se documenta que debe crear una transacción si el producto crece.

### 5. Ajustes de usabilidad

Se aclaró en el formulario que la IA propone datos del ramo y no inventa información personal. El cambio está visible en la interfaz y se validó en las cinco sesiones de [resultados.md](hito3/pruebas/resultados.md).

### 6. Inteligencia artificial

**Qué elegimos:** una función de Supabase llamada `asistente-pedido` que recibe texto o una imagen y usa Gemini para llenar flores, colores, ocasión y preferencias.

**Qué descartamos:** llamar a Gemini desde el navegador y guardar la respuesta automáticamente.

**Por qué:** la clave se conserva como secreto del proyecto, la persona revisa la propuesta y solo pulsa confirmar para aplicar campos al formulario. Si falla el proveedor o se bloquea la función, el formulario continúa disponible para llenarlo manualmente.