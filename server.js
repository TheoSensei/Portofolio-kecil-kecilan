const { createServer } = require('node:http');
const { realpath, readFile, stat } = require('node:fs/promises');
const path = require('node:path');
const { handleContact } = require('./contact-api');

const rootDirectory = __dirname;
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

const server = createServer(async (request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400);
    response.end('Bad request');
    return;
  }

  if (pathname === '/api/pesan') {
    await handleContact(request, response);
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method not allowed');
    return;
  }

  if (pathname === '/') {
    pathname = '/index.html';
  }

  if (path.extname(pathname).toLowerCase() === '.php') {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  const segments = pathname.split(/[\\/]+/).filter(Boolean);
  if (segments.some((segment) => segment.startsWith('.'))) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  const requestedPath = path.resolve(rootDirectory, ...segments);
  if (!requestedPath.startsWith(`${rootDirectory}${path.sep}`)) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  try {
    const filePath = await realpath(requestedPath);
    if (!filePath.startsWith(`${rootDirectory}${path.sep}`) || !(await stat(filePath)).isFile()) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }

    const content = request.method === 'HEAD' ? null : await readFile(filePath);
    response.writeHead(200, {
      'Cache-Control': 'no-cache',
      'Content-Length': (await stat(filePath)).size,
      'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream'
    });
    response.end(content);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      response.writeHead(404);
      response.end('Not found');
      return;
    }

    console.error('Failed to serve request:', error);
    response.writeHead(500);
    response.end('Internal server error');
  }
});

const requestedPort = Number(process.env.PORT) || 3000;
const canSelectFallbackPort = !process.env.PORT;

function listen(port) {
  const onListening = () => {
    server.removeListener('error', onError);
    console.log(`Portfolio ready at http://127.0.0.1:${port}`);
  };

  const onError = (error) => {
    server.removeListener('listening', onListening);
    server.removeListener('error', onError);

    if (error.code === 'EADDRINUSE' && canSelectFallbackPort && port < requestedPort + 20) {
      console.warn(`Port ${port} is already in use; trying ${port + 1}.`);
      listen(port + 1);
      return;
    }

    console.error(`Could not start portfolio server on port ${port}:`, error.message);
    process.exitCode = 1;
  };

  server.once('error', onError);
  server.once('listening', onListening);
  server.listen(port, '127.0.0.1');
}

listen(requestedPort);
