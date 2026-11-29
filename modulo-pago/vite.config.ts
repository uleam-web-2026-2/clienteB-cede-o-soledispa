import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    outDir: '../public/modulo-pago',
    emptyOutDir: true,
    lib: {
      entry: 'src/modulo-pago.ts',
      name: 'ModuloPago',
      formats: ['es'],
      fileName: () => 'modulo-pago.js',
    },
  },
})
