# Validación de la PWA en Android

| Dato | Resultado |
|---|---|
| Aplicación | [Roses Lolas](https://clienteb-cede-o-soledispa.onrender.com) |
| Dispositivo | Android 16 |
| Fecha | 2026-12-01 |

| Comprobación | Resultado |
|---|---|
| Instalación y apertura | Correctas |
| Inicio en frío sin conexión | Carga el shell; sesión y pedidos requieren Internet |
| Modo avión, Supabase y URL pública | Comprobados por el usuario |

**Alcance offline:** se limita al shell y a los cambios de estado de pedidos previamente cargados. No se ofrece acceso offline a sesión, rol ni datos dinámicos. La validación en escritorio está en [validacion_local.md](./validacion_local.md).

**Estado:** validaciones Android reportadas completas por el usuario.
