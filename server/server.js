const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(ROOT_DIR, 'index.html');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg'
};

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Não encontrado');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Erro interno ao carregar arquivo');
      }
      return;
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath === '/' || urlPath === '/index.html') {
    sendFile(res, INDEX_PATH);
    return;
  }

  // Bloqueia acesso a pastas sensíveis como /server ou fora da raiz
  const relativePath = urlPath.replace(/^\/+/, '');
  if (relativePath === 'server' || relativePath.startsWith('server/')) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Não encontrado');
    return;
  }

  const resolvedPath = path.resolve(ROOT_DIR, relativePath);
  if (!resolvedPath.startsWith(ROOT_DIR + path.sep) && resolvedPath !== ROOT_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acesso negado');
    return;
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Não encontrado');
      return;
    }

    sendFile(res, resolvedPath);
  });
});

const wss = new WebSocket.Server({ server });

let nextId = 1;
const clients = new Map(); // ws -> estado do jogador
const rooms = new Map();   // roomId -> { id, title, host, mapIdx, rounds, players: [] }

function sendJson(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(payload) {
  const msg = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

function getRoomList() {
  return Array.from(rooms.values()).map(r => ({
    id: r.id,
    title: r.title,
    host: r.host,
    mapIdx: r.mapIdx,
    rounds: r.rounds,
    players: `${r.players.length}/2`
  }));
}

function leaveCurrentRoom(ws, id) {
  const me = clients.get(ws);
  if (!me || !me.roomId) return;

  const room = rooms.get(me.roomId);
  if (room) {
    room.players = room.players.filter(pid => pid !== id);
    if (room.players.length === 0) {
      rooms.delete(me.roomId);
    }
  }
  me.roomId = null;
  me.mode = 'lobby';
  broadcast({ type: 'rooms', rooms: getRoomList() });
}

wss.on('connection', (ws) => {
  const id = 'p_' + (nextId++);
  clients.set(ws, {
    id,
    name: 'Jogador',
    skinId: 'cyan',
    mode: 'lobby',
    roomId: null,
    x: 520,
    y: 470,
    vx: 0,
    vy: 0,
    facing: 1
  });

  sendJson(ws, {
    type: 'welcome',
    id,
    rooms: getRoomList()
  });

  ws.on('message', (raw) => {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return;
    }

    const me = clients.get(ws);
    if (!me) return;

    if (data.type === 'hello') {
      me.name = String(data.name || 'Jogador').trim().slice(0, 16) || 'Jogador';
      me.skinId = String(data.skinId || 'cyan');
      sendJson(ws, { type: 'rooms', rooms: getRoomList() });
    }

    if (data.type === 'state') {
      me.x = Number(data.x) || 0;
      me.y = Number(data.y) || 0;
      me.vx = Number(data.vx) || 0;
      me.vy = Number(data.vy) || 0;
      me.facing = data.facing === -1 ? -1 : 1;
      me.mode = data.mode === 'match' ? 'match' : 'lobby';

      const peers = [];
      for (const [sock, p] of clients.entries()) {
        if (sock !== ws && sock.readyState === WebSocket.OPEN) {
          if (me.mode === 'match' && me.roomId) {
            if (p.roomId === me.roomId) peers.push(p);
          } else if (p.mode === 'lobby') {
            peers.push(p);
          }
        }
      }
      sendJson(ws, { type: 'peers', peers });
    }

    if (data.type === 'createRoom') {
      leaveCurrentRoom(ws, id);

      const roomId = 'room_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      const room = {
        id: roomId,
        title: String(data.title || `Sala de ${me.name}`).trim().slice(0, 24) || `Sala de ${me.name}`,
        host: me.name,
        mapIdx: Math.max(0, Math.min(5, Number(data.mapIdx) || 0)),
        rounds: Math.max(1, Math.min(8, Number(data.rounds) || 4)),
        players: [id]
      };

      rooms.set(roomId, room);
      me.roomId = roomId;
      me.mode = 'match';

      broadcast({ type: 'rooms', rooms: getRoomList() });
      sendJson(ws, { type: 'matchStart', room });
    }

    if (data.type === 'joinRoom') {
      const target = rooms.get(data.roomId);
      if (!target) {
        sendJson(ws, { type: 'rooms', rooms: getRoomList() });
        return;
      }
      if (target.players.length >= 2 && !target.players.includes(id)) {
        return;
      }

      leaveCurrentRoom(ws, id);
      target.players.push(id);
      me.roomId = target.id;
      me.mode = 'match';

      broadcast({ type: 'rooms', rooms: getRoomList() });

      for (const [sock, p] of clients.entries()) {
        if (p.roomId === target.id) {
          sendJson(sock, { type: 'matchStart', room: target });
        }
      }
    }

    if (data.type === 'leaveRoom') {
      leaveCurrentRoom(ws, id);
    }

    if (data.type === 'chat') {
      const text = String(data.text || '').trim().slice(0, 140);
      if (!text) return;
      broadcast({ type: 'chat', sender: me.name, text });
    }
  });

  ws.on('close', () => {
    leaveCurrentRoom(ws, id);
    clients.delete(ws);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor rodando em http://0.0.0.0:${PORT}`);
});
