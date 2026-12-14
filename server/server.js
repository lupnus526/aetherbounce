const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(ROOT_DIR, 'index.html');
const DATABASE_URL = process.env.DATABASE_URL;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_troque_no_render';

const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    })
  : null;

async function initDatabase() {
  if (!pool) {
    console.warn('DATABASE_URL não configurada: rotas de conta/progresso desativadas.');
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS players (
      id SERIAL PRIMARY KEY,
      username VARCHAR(20) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      skin_id VARCHAR(40) NOT NULL DEFAULT 'cyan',
      match_wins INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
  console.log('Banco PostgreSQL conectado e tabela players pronta.');
}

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

function sendJsonHttp(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString('utf8');
      if (body.length > 1e6) {
        reject(new Error('Payload muito grande'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function verifyPlayerToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    return jwt.verify(token.trim(), JWT_SECRET);
  } catch {
    return null;
  }
}

function getAuthPlayer(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  return verifyPlayerToken(authHeader.slice(7));
}

function signPlayerToken(player) {
  return jwt.sign(
    { playerId: player.id, username: player.username },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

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

async function handleApiRequest(req, res, urlPath) {
  if (!pool) {
    return sendJsonHttp(res, 503, { error: 'Banco de dados não configurado no servidor.' });
  }

  try {
    if (req.method === 'POST' && urlPath === '/api/register') {
      const { username, password } = await readJsonBody(req);
      const cleanUser = String(username || '').trim();
      const rawPass = String(password || '');

      if (!/^[a-zA-Z0-9_]{3,20}$/.test(cleanUser)) {
        return sendJsonHttp(res, 400, {
          error: 'Usuário deve ter de 3 a 20 caracteres (letras, números ou _).'
        });
      }
      if (rawPass.length < 4 || rawPass.length > 64) {
        return sendJsonHttp(res, 400, {
          error: 'Senha deve ter entre 4 e 64 caracteres.'
        });
      }

      const existing = await pool.query(
        'SELECT id FROM players WHERE LOWER(username) = LOWER($1)',
        [cleanUser]
      );
      if (existing.rows.length > 0) {
        return sendJsonHttp(res, 409, { error: 'Esse nome de usuário já está em uso.' });
      }

      const passwordHash = await bcrypt.hash(rawPass, 10);
      const inserted = await pool.query(
        `INSERT INTO players (username, password_hash, skin_id, match_wins)
         VALUES ($1, $2, 'cyan', 0)
         RETURNING id, username, skin_id, match_wins`,
        [cleanUser, passwordHash]
      );

      const player = inserted.rows[0];
      const token = signPlayerToken(player);

      return sendJsonHttp(res, 201, {
        token,
        player: {
          id: player.id,
          username: player.username,
          skinId: player.skin_id,
          matchWins: player.match_wins
        }
      });
    }

    if (req.method === 'POST' && urlPath === '/api/login') {
      const { username, password } = await readJsonBody(req);
      const cleanUser = String(username || '').trim();
      const rawPass = String(password || '');

      if (!cleanUser || !rawPass) {
        return sendJsonHttp(res, 400, { error: 'Informe usuário e senha.' });
      }

      const result = await pool.query(
        'SELECT id, username, password_hash, skin_id, match_wins FROM players WHERE LOWER(username) = LOWER($1)',
        [cleanUser]
      );
      if (result.rows.length === 0) {
        return sendJsonHttp(res, 401, { error: 'Usuário ou senha inválidos.' });
      }

      const player = result.rows[0];
      const ok = await bcrypt.compare(rawPass, player.password_hash);
      if (!ok) {
        return sendJsonHttp(res, 401, { error: 'Usuário ou senha inválidos.' });
      }

      const token = signPlayerToken(player);
      return sendJsonHttp(res, 200, {
        token,
        player: {
          id: player.id,
          username: player.username,
          skinId: player.skin_id,
          matchWins: player.match_wins
        }
      });
    }

    if (req.method === 'GET' && urlPath === '/api/me') {
      const auth = getAuthPlayer(req);
      if (!auth) {
        return sendJsonHttp(res, 401, { error: 'Não autenticado.' });
      }

      const result = await pool.query(
        'SELECT id, username, skin_id, match_wins FROM players WHERE id = $1',
        [auth.playerId]
      );
      if (result.rows.length === 0) {
        return sendJsonHttp(res, 404, { error: 'Conta não encontrada.' });
      }

      const player = result.rows[0];
      return sendJsonHttp(res, 200, {
        player: {
          id: player.id,
          username: player.username,
          skinId: player.skin_id,
          matchWins: player.match_wins
        }
      });
    }

    if (req.method === 'POST' && urlPath === '/api/save-progress') {
      const auth = getAuthPlayer(req);
      if (!auth) {
        return sendJsonHttp(res, 401, { error: 'Faça login para salvar o progresso.' });
      }

      const { skinId, matchWins } = await readJsonBody(req);
      const cleanSkin = String(skinId || '').trim().slice(0, 40);
      const parsedWins = matchWins !== undefined ? Math.max(0, Math.floor(Number(matchWins) || 0)) : null;

      const updated = await pool.query(
        `UPDATE players
         SET skin_id = COALESCE(NULLIF($1, ''), skin_id),
             match_wins = GREATEST(match_wins, COALESCE($2, match_wins)),
             updated_at = NOW()
         WHERE id = $3
         RETURNING id, username, skin_id, match_wins`,
        [cleanSkin, parsedWins, auth.playerId]
      );

      if (updated.rows.length === 0) {
        return sendJsonHttp(res, 404, { error: 'Conta não encontrada.' });
      }

      const player = updated.rows[0];
      return sendJsonHttp(res, 200, {
        player: {
          id: player.id,
          username: player.username,
          skinId: player.skin_id,
          matchWins: player.match_wins
        }
      });
    }

    return sendJsonHttp(res, 404, { error: 'Rota da API não encontrada.' });
  } catch (err) {
    console.error('Erro na API:', err.message);
    return sendJsonHttp(res, 400, { error: err.message || 'Erro ao processar requisição.' });
  }
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath.startsWith('/api/')) {
    handleApiRequest(req, res, urlPath);
    return;
  }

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
const clients = new Map();        // ws -> estado do jogador
const activeSessions = new Map(); // sessionKey -> ws (garante apenas 1 sessão por conta)
const rooms = new Map();          // roomId -> { id, title, host, mapIdx, rounds, players: [] }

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

function getSessionKey(me, tokenPayload) {
  if (tokenPayload && tokenPayload.playerId !== undefined && tokenPayload.playerId !== null) {
    return `player:${tokenPayload.playerId}`;
  }
  const normalizedName = String(me.name || '').trim().toLowerCase();
  if (normalizedName && normalizedName !== 'jogador') {
    return `user:${normalizedName}`;
  }
  return null;
}

function bindAccountSession(ws, sessionKey) {
  const me = clients.get(ws);
  if (!me || !sessionKey) return;

  // Se este socket já estava vinculado a outra chave anterior, limpa
  if (me.sessionKey && me.sessionKey !== sessionKey && activeSessions.get(me.sessionKey) === ws) {
    activeSessions.delete(me.sessionKey);
  }

  const existingWs = activeSessions.get(sessionKey);
  if (existingWs && existingWs !== ws) {
    const oldState = clients.get(existingWs);
    const oldId = oldState ? oldState.id : null;

    if (oldId) {
      leaveCurrentRoom(existingWs, oldId);
    }

    if (existingWs.readyState === WebSocket.OPEN) {
      sendJson(existingWs, {
        type: 'force_logout',
        reason: 'Sua conta foi conectada em outro dispositivo.'
      });
      existingWs.close(4001, 'Logged in from another device');
    }

    if (oldState) {
      oldState.sessionKey = null;
    }
    clients.delete(existingWs);
  }

  me.sessionKey = sessionKey;
  activeSessions.set(sessionKey, ws);
}

wss.on('connection', (ws) => {
  const id = 'p_' + (nextId++);
  clients.set(ws, {
    id,
    name: 'Jogador',
    skinId: 'cyan',
    matchWins: 0,
    mode: 'lobby',
    roomId: null,
    sessionKey: null,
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
      const tokenPayload = verifyPlayerToken(data.token);
      const rawName = tokenPayload && tokenPayload.username
        ? String(tokenPayload.username)
        : String(data.name || 'Jogador');

      me.name = rawName.trim().slice(0, 16) || 'Jogador';
      me.skinId = String(data.skinId || 'cyan');
      me.matchWins = Math.max(0, Math.floor(Number(data.matchWins) || 0));

      const sessionKey = getSessionKey(me, tokenPayload);
      bindAccountSession(ws, sessionKey);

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
    const me = clients.get(ws);
    if (me && me.sessionKey && activeSessions.get(me.sessionKey) === ws) {
      activeSessions.delete(me.sessionKey);
    }
    leaveCurrentRoom(ws, id);
    clients.delete(ws);
  });
});

initDatabase()
  .catch(err => console.error('Falha inicial ao conectar no banco:', err.message))
  .finally(() => {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor rodando em http://0.0.0.0:${PORT}`);
    });
  });
