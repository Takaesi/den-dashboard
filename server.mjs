import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { news } from './feeds.mjs'

const dev = process.argv.includes('--dev')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/api/news') {
      const data = await news(url.searchParams.has('refresh'))
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      return res.end(JSON.stringify(data))
    }
    if (vite) return vite.middlewares(req, res)
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    if (!/^\/(?:assets\/)?[\w.-]+$/.test(path) || !types[extname(path)]) throw Error()
    const file = await readFile(new URL('./dist' + path, import.meta.url))
    res.writeHead(200, { 'Content-Type': types[extname(path)], 'X-Content-Type-Options': 'nosniff' })
    res.end(file)
  } catch {
    res.writeHead(404).end('Not found')
  }
})
const vite =
  dev &&
  (await (await import('vite')).createServer({ server: { middlewareMode: true, hmr: { server } } }))
const port = Number(process.env.PORT || 4173)
const host = process.env.HOST || '127.0.0.1'
server.listen(port, host, () => console.log('Мой день • http://' + host + ':' + port))
