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