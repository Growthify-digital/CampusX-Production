import { handler } from '../server/http.js';
import { openDatabase } from './local.mjs';
import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const db = await openDatabase();
const routes = new Map(
  ['campus', 'google', 'sms-status'].map((name) => ['/api/' + name + '/', handler(name, { db })]),
);

const root = fileURLToPath(new URL('../public/', import.meta.url));
const types = {
  svg: 'image/svg+xml',
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  txt: 'text/plain',
};
const files = new Map();
for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  const name = '/' + path.slice(root.length).split(sep).join('/');
  files.set(name, path);
}
const server = createServer(async (req, res) => {
  const page = req.url.split('?')[0];
  if (routes.has(page)) return routes.get(page)(req, res);
  if (files.has(page + '/index.html')) {
    res.writeHead(308, { Location: page + '/' }).end();
    return;
  }
  const path = files.get(page.endsWith('/') ? page + 'index.html' : page);
  if (!path) return res.writeHead(404).end('Page not found');
  try {
    const file = await readFile(path);
    const type = types[path.split('.').pop()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(file);
  } catch {
    res.writeHead(500).end('Unable to read the requested page.');
  }
});
server.listen(8789, 'localhost', () => console.log('CampusX is ready at http://localhost:8789/'));
