const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 3080;
const DATA_FILE = path.join(__dirname, 'nearu_data.json');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json' };

function getIP() {
  const ifaces = os.networkInterfaces();
  for (let k in ifaces)
    for (let a of ifaces[k])
      if (a.family === 'IPv4' && !a.internal) return a.address;
  return '127.0.0.1';
}

let data, writeLock;
loadData();

function loadData() {
  try { data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch (e) { data = { users: [], needs: [], offers: [], cases: [], caseVolunteers: [], notifications: [], logs: [], rankings: [], configs: [], volunteers: [], staff: [], auditLogs: [] }; }
  writeLock = false;
}

function saveData() {
  if (writeLock) { setTimeout(saveData, 20); return; }
  writeLock = true;
  fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8', (err) => {
    writeLock = false;
    if (err) console.error('Write error:', err.message);
  });
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { resolve(null); } });
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  // Static files
  if (req.method === 'GET' && !p.startsWith('/api/')) {
    let fp = p === '/' ? './frontend.html' : '.' + p;
    try {
      const cnt = fs.readFileSync(fp);
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/html' });
      res.end(cnt);
    } catch (e) { res.writeHead(404); res.end('404 Not Found'); }
    return;
  }

  // API: GET /api/full — return all data at once (must come before /api/:collection)
  if (req.method === 'GET' && p === '/api/full') {
    return json(res, data);
  }

  // API: GET /api/:collection
  if (req.method === 'GET' && p.startsWith('/api/')) {
    let coll = p.replace('/api/', '');
    // For 'users' filter queries like /api/users?role=V
    if (coll === 'users' && url.searchParams.get('role')) {
      const role = url.searchParams.get('role');
      const status = url.searchParams.get('status');
      let arr = (data.users || []).filter(u => u.role === role);
      if (status) arr = arr.filter(u => u.status === status);
      return json(res, arr);
    }
    if (data[coll] !== undefined) return json(res, data[coll] || []);
    return json(res, { error: 'unknown collection' }, 404);
  }

  // API: POST/PUT /api/:collection (full replace)
  if ((req.method === 'POST' || req.method === 'PUT') && p.startsWith('/api/')) {
    let coll = p.replace('/api/', '');
    if (data[coll] === undefined) return json(res, { error: 'unknown collection' }, 404);
    const body = await parseBody(req);
    if (!body || !Array.isArray(body)) return json(res, { error: 'invalid body' }, 400);
    data[coll] = body;
    saveData();
    broadcast(coll);
    return json(res, { ok: true });
  }

  res.writeHead(404); res.end('404 Not Found');
});

// SSE for real-time sync
let sseClients = [];
function broadcast(coll) {
  const msg = `data: ${JSON.stringify({ collection: coll })}\n\n`;
  sseClients = sseClients.filter(c => {
    try { c.write(msg); return true; } catch (e) { return false; }
  });
}

server.on('request', (req, res) => {
  if (req.url === '/api/sse') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' });
    res.write('data: connected\n\n');
    sseClients.push(res);
    req.on('close', () => { sseClients = sseClients.filter(c => c !== res); });
  }
});

function json(res, obj, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

server.listen(PORT, '0.0.0.0', () => {
  const ip = getIP();
  console.log('');
  console.log('  ========================================');
  console.log('     NearU 友邻 - 共享数据服务器');
  console.log('  ========================================');
  console.log(`  本机: http://localhost:${PORT}/frontend.html`);
  console.log(`  本机: http://localhost:${PORT}/backend.html`);
  console.log(`  分享: http://${ip}:${PORT}/frontend.html`);
  console.log(`  分享: http://${ip}:${PORT}/backend.html`);
  console.log('  ----------------------------------------');
  console.log('  数据文件: nearu_data.json');
  console.log('  多人打开同一地址，数据实时共享');
  console.log('  按 Ctrl+C 停止');
  console.log('');
});
