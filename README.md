# Proyecto Cliente Web — Mesa de Ayuda

Proyecto del Hilo Cliente (Aplicaciones para el Cliente Web), construido con Svelte + TypeScript + Vite, y conectado a Supabase como servicio de datos.

## Integrantes

- Derek Josue Cedeño Soledispa
- Henrry Josue Demera Pincay

## Requisitos previos

- Tener instalado [Node.js LTS](https://nodejs.org/).

## Cómo levantar el proyecto

1. Clonar este repositorio:

```powershell
git clone https://github.com/uleam-web-2026-2/clienteB-cede-o-soledispa.git
```

2. Entrar a la carpeta del proyecto:

```powershell
cd clienteB-cede-o-soledispa
```

3. Instalar las dependencias:

```powershell
npm install
npm --prefix modulo-pago ci
```

4. Configurar Supabase:

Copiar `.env.example` como `.env` y completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con la URL del proyecto y su clave pública `anon`. `.env.example` es la plantilla que se versiona; `.env` es la configuración local y está excluida por `.gitignore`. No usar la clave `service_role` en la app. Las variables locales no se transfieren a Render: se agregan por separado en **Environment** del servicio de la aplicación. En un proyecto nuevo, ejecutar en el SQL Editor de Supabase [docs/hito2_esquema.sql](docs/hito2_esquema.sql), [docs/hito3/esquema.sql](docs/hito3/esquema.sql) y [docs/hito3/roles_rls.sql](docs/hito3/roles_rls.sql), en ese orden. Si Hito 2 y Hito 3 ya están aplicados, volver a ejecutar el `roles_rls.sql` actualizado antes de desplegar la aplicación: incorpora el estado de pago y las reglas de preparación. Si falta el esquema de Hito 3, aplicarlo antes. Para crear las cuentas de prueba y asignar el rol de florista, seguir [docs/hito3/pruebas/roles.md](docs/hito3/pruebas/roles.md).

5. Para probar el pago localmente, copiar también la URL local del módulo desde
   `.env.example` al archivo `.env`. En una terminal:

```powershell
cd modulo-pago
npm run build
npm run preview
```

La variable `VITE_MODULO_PAGO_URL=http://127.0.0.1:4174/modulo-pago.js` apunta a este
preview local del módulo. Funciona solo en la computadora donde se ejecuta y mientras el
preview está activo; no se debe usar como URL de producción.

En otra terminal, desde la raíz:

```powershell
npm run dev
```

6. Abrir la URL de la aplicación que muestra la terminal (normalmente
   http://localhost:5173/). El preview del módulo estará en http://127.0.0.1:4174/.

Si el puerto 5173 está ocupado, Vite elige otro automáticamente y lo muestra en la terminal — no es un error.

## Uso sin conexión

Después de una primera visita con Internet, la PWA puede mostrar su shell sin conexión. Supabase no se almacena en la caché: en un inicio en frío sin Internet no se cargan la sesión, el rol ni los pedidos. La florista puede encolar cambios de estado únicamente para pedidos que ya había cargado; estos se sincronizan al recuperar la conexión. La IA y el módulo de pago, alojado en otra URL, requieren Internet.

## Publicar aplicación y módulo de pago

El módulo debe publicarse como un segundo sitio estático, con su propia URL HTTPS.
En Render, crear ambos sitios desde este repositorio:

| Sitio | Root Directory | Build Command | Publish Directory |
|---|---|---|---|
| Aplicación | (vacío, raíz del repositorio) | `npm ci && npm run build:hito3` | `dist` |
| Módulo de pago | `modulo-pago` | `npm ci && npm run build` | `dist` |

En ambos sitios, configurar `NODE_VERSION` como `22`. En el servicio de la aplicación,
agregar en **Environment**:

| Variable | Valor en el servicio de la aplicación |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clave pública `anon` de Supabase |
| `VITE_MODULO_PAGO_URL` | `https://roses-lolas-modulo-pago.onrender.com/modulo-pago.js` |
| `VITE_GA4_MEASUREMENT_ID` | `G-Z08S0RJXET` |

El servicio separado del módulo de pago no necesita estas cuatro variables. En particular,
Render no puede usar la dirección `127.0.0.1:4174`, porque apunta a la computadora local.
Después de cambiar variables `VITE_`, volver a desplegar la aplicación: Vite las incorpora
durante la compilación.

En **Settings → Headers** del sitio del módulo, agregar `Access-Control-Allow-Origin`
para `/*`, con el valor igual al origen HTTPS de la aplicación, sin una ruta ni `/` final.
El deployment del módulo abre además una página de demostración en su raíz.

## Referencia API Supabase

URL del proyecto: https://girjcgfpoomvhbujuprv.supabase.co/rest/v1/

## Notas técnicas del template (Vite + Svelte + TS)

Este proyecto fue generado con la plantilla oficial svelte-ts de Vite. Para más detalles sobre configuración avanzada (HMR, TypeScript, extensiones recomendadas de VS Code), consultar la [documentación oficial de Vite + Svelte](https://vitejs.dev/guide/).
