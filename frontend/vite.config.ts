import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/**
 * Escribe un identificador de versión en el service worker publicado (public/sw.js
 * trae el marcador __BUILD_ID__): cada build renueva su caché y limpia la anterior.
 */
function versionarServiceWorker(): Plugin {
  let destino = 'dist'
  return {
    name: 'versionar-service-worker',
    apply: 'build',
    configResolved(config) {
      destino = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const archivo = path.join(destino, 'sw.js')
      try {
        const texto = await readFile(archivo, 'utf8')
        await writeFile(archivo, texto.replaceAll('__BUILD_ID__', Date.now().toString(36)))
      } catch {
        // Sin sw.js en la salida no hay nada que versionar.
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), versionarServiceWorker()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
})
