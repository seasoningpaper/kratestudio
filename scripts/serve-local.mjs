import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import router from '../api/router.js';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.json': 'application/json', '.txt': 'text/plain',
  '.md': 'text/markdown', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.mp4': 'video/mp4', '.wasm': 'application/wasm', '.webm': 'video/webm',
};

export async function createRequestHandler({ directory = 'dist', configuration = 'vercel.json' } = {}) {
  const root = resolve(directory);
  const config = JSON.parse(await readFile(configuration, 'utf8'));
  const rules = config.routes.map(rule => ({ ...rule, pattern: rule.src && new RegExp(rule.src) }));
  const apply = (template, match) => template.replace(/\$(\d+)/g, (_, index) => match[Number(index)]);
  async function asset(path, request, headers = {}, status = 200) {
    const file = resolve(root, '.' + decodeURIComponent(path));
    if (!file.startsWith(root + sep)) return null;
    try {
      const body = await readFile(file);
      return new Response(request.method === 'HEAD' ? null : body, {
        status, headers: { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', ...headers },
      });
    } catch (error) {
      if (!['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) throw error;
      return null;
    }
  }
  async function dispatch(request) {
    const url = new URL(request.url);
    for (const rule of rules) {
      if (rule.handle === 'filesystem') {
        const response = await asset(url.pathname, request);
        if (response) return response;
        continue;
      }
      const match = rule.pattern.exec(url.pathname);
      if (!match || (rule.methods && !rule.methods.includes(request.method))) continue;
      const headers = Object.fromEntries(Object.entries(rule.headers ?? {}).map(([key, value]) => [key, apply(value, match)]));
      if (headers.Location && !url.pathname.startsWith('/maker/04012r4')) headers.Location += url.search;
      if (!rule.dest) return new Response(null, { status: rule.status, headers });
      if (rule.dest === '/api/router') return router.fetch(request);
      return await asset(apply(rule.dest, match), request, headers, rule.status) ?? new Response(null, { status: 404 });
    }
    return new Response(null, { status: 404 });
  }
  return dispatch;
}

export async function createLocalServer(options) {
  const dispatch = await createRequestHandler(options);
  return createServer(async (req, res) => {
    try {
      const request = new Request(new URL(req.url, 'http://' + req.headers.host), {
        method: req.method, headers: req.headers,
        ...(['GET', 'HEAD'].includes(req.method) ? {} : { body: Readable.toWeb(req), duplex: 'half' }),
      });
      const response = await dispatch(request);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error(error);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT ?? '4173');
  const server = await createLocalServer();
  server.listen(port, '127.0.0.1', () => console.log('Krate Studio：http://127.0.0.1:' + port));
}
