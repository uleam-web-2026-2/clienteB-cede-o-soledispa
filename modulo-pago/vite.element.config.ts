import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: 'src/modulo-pago.ts',
      name: 'ModuloPago',
      formats: ['es'],
      fileName: () => 'modulo-pago.js',
    },
  },
})
