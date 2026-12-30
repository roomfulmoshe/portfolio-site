// Intentionally no SPA fallback. Requests must resolve to a real build artifact.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
const root = resolve('dist')
const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
}
createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  const name = resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''))
  if (!name.startsWith(root + sep)) {
    res.writeHead(404).end()
    return
  }
  try {
    const content = await readFile(name)
    res.writeHead(200, { 'Content-Type': mime[extname(name)] ?? 'text/plain' }).end(content)
  } catch {
    res
      .writeHead(404, { 'Content-Type': 'text/html' })
      .end(await readFile(resolve(root, '404.html')).catch(() => null))
  }
}).listen(4491, '127.0.0.1')
