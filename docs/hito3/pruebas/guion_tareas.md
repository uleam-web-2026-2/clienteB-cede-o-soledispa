# Guion de tareas

Usa cuentas y pedidos de prueba. Prepara el perfil florista para las tareas 1 y 3, y el cliente para las tareas 2 y 4. Lee cada tarea sin indicar botones, rutas o pasos ni guiar la navegación.

## Preparación del modo offline

Para observar las tareas sin conexión, compila/despliega con `VITE_ENABLE_LOCAL_DEMO=true` y abre la aplicación una vez online para que el navegador instale el service worker. Activa el modo local, elige el perfil correspondiente y restablece los datos antes de cada participante. El cliente ficticio puede ver los pedidos locales; la florista ficticia ve todos. El pedido `9001` inicia en `recibido`, el `9002` en `listo`, y un pedido nuevo empieza en `recibido`.

Los pedidos locales se guardan únicamente en el dispositivo y no llegan a Supabase; estas tareas no validan autenticación ni políticas RLS. El asistente de IA y el módulo de pago de la URL independiente requieren Internet. Realiza la tarea 4 con conexión; si no está disponible, registra `NR` y el motivo, sin simular que se completó.

1. Sin nombrar botones ni rutas técnicas, encuentra el pedido que debes preparar y revisa su detalle.
2. Crea un pedido usando los datos de prueba proporcionados, no información personal de un cliente real.
3. Cambia el estado del pedido como corresponde y verifica que se refleje en el listado.
4. Paga el pedido con el módulo de prueba y confirma el estado final. Si solicita una tarjeta, usa solo la tarjeta simulada `4242 4242 4242 4242`; nunca una tarjeta real.
