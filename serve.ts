// VOID HARVEST — serve: a tiny static server for local play-testing.
// Serves game/ at http://localhost:8080. No build step, no dependencies.
//   node serve.ts
// (Node 22 runs this TypeScript directly.)

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, 'game');

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let path = url.pathname === '/' ? '/index.html' : url.pathname;
  if (path.includes('..')) {
    res.writeHead(400);
    res.end('bad path');
    return;
  }
  try {
    const data = await readFile(join(root, path));
    res.writeHead(200, { 'Content-Type': MIME[extname(path)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

server.listen(8080, () => {
  console.log('VOID HARVEST at http://localhost:8080');
  console.log('Shots: ?shot=title | ?shot=play | ?shot=chaos | ?shot=over');
});
