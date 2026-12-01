# Proyecto Cliente Web — Mesa de Ayuda

Proyecto del Hilo Cliente (Aplicaciones para el Cliente Web), construido con Svelte + TypeScript + Vite, y conectado a Supabase como servicio de datos.

## Integrantes

- Derek Josue Cedeño Soledispa
- Henrry Josue Demera Pincay

## Requisitos previos

- Tener instalado [Node.js LTS](https://nodejs.org/).

## Cómo levantar el proyecto

1. Clonar este repositorio:

git clone https://github.com/uleam-web-2026-2/clienteB-cede-o-soledispa.git

2. Entrar a la carpeta del proyecto:

cd clienteB-cede-o-soledispa

3. Instalar las dependencias:

npm install
npm --prefix modulo-pago ci

4. Configurar Supabase:

Copiar `.env.example` como `.env` y completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con la URL del proyecto y su clave pública `anon`. En un proyecto nuevo, ejecutar en el SQL Editor de Supabase [docs/hito2_esquema.sql](docs/hito2_esquema.sql), [docs/hito3/esquema.sql](docs/hito3/esquema.sql) y [docs/hito3/roles_rls.sql](docs/hito3/roles_rls.sql), en ese orden. Si Hito 2 y Hito 3 ya están aplicados, ejecutar solo `roles_rls.sql`; si falta el esquema de Hito 3, aplicarlo antes. Para crear las cuentas de prueba y asignar el rol de florista, seguir [docs/hito3/pruebas/roles.md](docs/hito3/pruebas/roles.md).

5. Para probar el pago localmente, copiar también la URL local del módulo desde
   `.env.example` al archivo `.env`. En una terminal:

cd modulo-pago
npm run build
npm run preview

En otra terminal, desde la raíz:

npm run dev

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

En ambos sitios, configurar `NODE_VERSION` como `22`. En el sitio de la aplicación,
configurar `VITE_MODULO_PAGO_URL` con la URL completa del archivo del módulo, por
ejemplo `https://<URL-DEL-MODULO>/modulo-pago.js`, y volver a desplegar la aplicación.
En **Settings → Headers** del sitio del módulo, agregar `Access-Control-Allow-Origin`
para `/*`, con el valor igual al origen HTTPS de la aplicación, sin una ruta ni `/` final.
El deployment del módulo abre además una página de demostración en su raíz.

## Referencia API Supabase

URL del proyecto: https://girjcgfpoomvhbujuprv.supabase.co/rest/v1/

## Notas técnicas del template (Vite + Svelte + TS)

Este proyecto fue generado con la plantilla oficial svelte-ts de Vite. Para más detalles sobre configuración avanzada (HMR, TypeScript, extensiones recomendadas de VS Code), consultar la [documentación oficial de Vite + Svelte](https://vitejs.dev/guide/).
