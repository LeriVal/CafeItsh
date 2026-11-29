import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 15000,
    // `npm run build` compila también tests/ a dist/tests; sin esto Vitest los
    // corre por duplicado (24 archivos en lugar de 12).
    exclude: ['**/node_modules/**', 'dist/**'],
    // Los tests de integración comparten un solo MySQL: archivos en serie para
    // que las mutaciones globales (admins, disponibilidad) de uno no
    // interfieran con otro. Cada archivo limpia lo suyo en afterAll.
    fileParallelism: false,
  },
})
