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

Asistencia: GitHub Copilot para adaptar la pantalla semántica, los estilos responsivos y la documentación del taller a Roses Lolas.

## Decisiones del taller de la semana 10

- **Sesión:** se conserva con la persistencia incorporada en `@supabase/supabase-js`. La ventaja es que el cliente renueva el token y mantiene la sesión al recargar; si Supabase responde 401, la aplicación borra la sesión local, avisa y carga el listado sin credenciales.
- **Filtro:** se guarda en `localStorage` porque es una preferencia de la persona y debe sobrevivir al cierre y a la recarga. El valor se valida contra los estados permitidos; cualquier valor alterado vuelve a «Todos».
- **Borrador:** se guarda en `sessionStorage` porque pertenece a esta pestaña y no es un dato de negocio. Se elimina después de crear correctamente el pedido.
- **Copia vieja:** el cambio de estado actualiza `pedidos` condicionando el `PATCH` al estado que la pantalla tenía cargado. Si no vuelve ninguna fila, otra pantalla ganó la carrera; se recarga el listado y se informa a la persona, evitando sobrescribir el estado real.

## Hito 3

### 1. Operación sin señal

**Qué elegimos:** cambiar el estado de un pedido de recibido a confirmado, confirmado a preparación, preparación a listo y listo a pagado.

**Qué descartamos:** crear pedidos reales de Supabase completos sin conexión, porque necesitaría varias entidades relacionadas y varias escrituras que podrían quedar inconsistentes.

**Por qué:** esta acción representa trabajo real de la florista en puntos de baja cobertura y se guarda en IndexedDB. La aplicación recupera los cambios pendientes al abrirse y los sincroniza al recuperar conexión o iniciar sesión como florista. Si otra persona cambió el mismo pedido desde otro rol, la aplicación conserva el estado que encontró en Supabase y descarta la actualización local vieja. No permite encolar otro cambio para un pedido mientras el anterior siga pendiente.

Para las pruebas de usabilidad se añadió un modo demo local separado, activado por `VITE_ENABLE_LOCAL_DEMO`. Permite crear y gestionar pedidos ficticios en IndexedDB sin Supabase; esos pedidos no se sincronizan ni validan RLS.

### 2. Pago sin conexión

**Por qué:** el módulo de pago se carga desde una dirección propia y su pasarela simulada debe confirmar con una interfaz disponible por red. La operación sin conexión sí puede registrarse localmente porque es una transición de estado simple; el cobro necesita llegar al módulo antes de confirmar `pagado`.

### 3. Framework del microfrontend

**Qué elegimos:** Lit, porque permite definir un componente web estándar, compilar una entrega independiente y mantener pocos recursos.

**Qué descartamos:** Preact y Vue, que eran opciones válidas, y Svelte, que no está permitido por el enunciado.

**Por qué:** Lit conserva el contrato en `customElement('modulo-pago')`, usa atributos y eventos nativos y puede probarse en su propia dirección.

### 4. Varias escrituras juntas

**Qué elegimos:** continuar con la creación cliente + ramo + pedido + personalización + detalle como varias operaciones desde el cliente.

**Qué descartamos:** una función `/rpc/` por ahora.

**Por qué:** al crear un pedido, la operación es una cadena de inserts relacionada y todavía no se implementó una transacción RPC compartida. Para Hito 3 no se necesita una función RPC, pero sí se documenta que debe crear una transacción si el producto crece.

### 5. Cambio por pruebas con usuarios

**Qué cambiamos:** pendiente de completar las cinco pruebas reales y documentar cambios verificables.

**Por qué:** los problemas, commits y capturas deben salir de personas P1 a P5 que no sean del curso; no se pueden inventar ni reemplazar por datos simulados.

### 6. Inteligencia artificial

**Qué elegimos:** una función de Supabase llamada `asistente-pedido` que recibe texto o una imagen y usa Gemini para llenar flores, colores, ocasión y preferencias.

**Qué descartamos:** llamar a Gemini desde el navegador y guardar la respuesta automáticamente.

**Por qué:** la clave se conserva como secreto del proyecto, la persona revisa la propuesta y solo pulsa confirmar para aplicar campos al formulario. Si falla el proveedor o se bloquea la función, el formulario continúa disponible para llenarlo manualmente.