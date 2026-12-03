const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.apk': 'application/vnd.android.package-archive',
  '.zip': 'application/zip',
  '.pdf': 'application/pdf'
};

const server = http.createServer((req, res) => {
  let reqUrl = req.url.split('?')[0];
  // Default root to mobile-first view
  // Root serves the full app (same as the live site and the phone app); old 6-tab shell kept at /mobile
  if (reqUrl === '/') reqUrl = '/index.html';
  if (reqUrl === '/mobile') reqUrl = '/mobile.html';
  if (reqUrl === '/desktop') reqUrl = '/desktop.html';

  let filePath = path.join(PUBLIC_DIR, reqUrl);

  // Security check to avoid directory traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      filePath = path.join(PUBLIC_DIR, 'mobile.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
});

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

server.listen(PORT, '0.0.0.0', () => {
  const localIp = getLocalIP();
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🚢 TUGWATCH MOBILE LIVE PREVIEW SERVER IS RUNNING');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`📱 Phone Link (Same Wi-Fi):  http://${localIp}:${PORT}`);
  console.log(`💻 Mobile View (Mac Safari): http://localhost:${PORT}/mobile.html`);
  console.log(`🖥️  Full Desktop Portal:     http://localhost:${PORT}/desktop.html`);
  console.log('═══════════════════════════════════════════════════════════');
});
