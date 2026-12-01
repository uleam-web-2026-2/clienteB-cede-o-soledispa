# Guion de tareas

Usa cuentas y pedidos de prueba. Prepara el perfil florista para las tareas 1 y 3, y el cliente para las tareas 2 y 4. Lee cada tarea sin indicar botones, rutas o pasos ni guiar la navegación.

## Preparación

Usa cuentas de prueba de Supabase y pedidos con datos ficticios. La aplicación requiere Internet para iniciar sesión y cargar el rol y los pedidos. Abre la app online antes de las pruebas para que el navegador instale el service worker y descarga los datos necesarios para las tareas.

La prueba sin conexión tiene un alcance limitado: si la florista pierde señal después de cargar los pedidos, puede dejar un cambio de estado pendiente para sincronizarlo al reconectar. No se cargan cuentas, roles ni pedidos de Supabase en un inicio en frío sin Internet. La IA y el módulo de pago independiente también requieren Internet.

Para probar el descuento en la tarea 4, el facilitador debe abrir la aplicación con `?ref=prueba` antes de iniciar sesión. Esto activa automáticamente el cupón `BIENVENIDA10`; no hay un campo para ingresarlo manualmente. El descuento es del 10%: un pedido de $45 muestra un total de $40.50.

1. Sin nombrar botones ni rutas técnicas, encuentra el pedido que debes preparar y revisa su detalle.
2. Crea un pedido con los datos ficticios proporcionados; no ingreses información de clientes reales.
3. Cambia el estado del pedido como corresponde y verifica que se refleje en el listado.
4. Paga el pedido con el módulo de prueba usando el descuento de bienvenida y confirma el total y el estado final. Si solicita una tarjeta, usa solo la tarjeta simulada `4242 4242 4242 4242`; nunca una tarjeta real. Realiza esta tarea con conexión.
