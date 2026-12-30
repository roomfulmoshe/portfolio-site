import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { createReadStream } from 'node:fs'
import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { profile } from './src/content/portfolio.ts'

// Stockfish's classic worker resolves the adjacent WASM file by its own basename.
// Keep the original pair intact and out of the application's JS bundle.
function stockfish(): Plugin {
  const root = 'node_modules/stockfish/bin'
  const files = ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']
  return {
    name: 'stockfish-workers',
    configureServer(server) {
      server.middlewares.use('/engines', (req, res, next) => {
        const file = req.url?.split('?')[0].slice(1)
        if (!file || !files.includes(file)) return next()
        res.setHeader(
          'Content-Type',
          file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript',
        )
        res.setHeader('Cache-Control', 'private, max-age=3600')
        createReadStream(join(root, file)).on('error', next).pipe(res)
      })
    },
    async writeBundle({ dir }) {
      const folder = join(dir ?? 'dist', 'engines')
      await mkdir(folder, { recursive: true })
      await Promise.all(files.map((file) => copyFile(join(root, file), join(folder, file))))
    },
  }
}
export default defineConfig({
  plugins: [react(), stockfish()],
  define: { 'import.meta.env.VITE_PROFILE_LOCATION': JSON.stringify(profile.location) },
  optimizeDeps: { include: ['pdfjs-dist'] },
  base: '/',
  test: { include: ['src/**/*.test.ts'] },
})
