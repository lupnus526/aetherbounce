const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(__dirname, '..');
const INDEX_PATH = path.join(ROOT_DIR, 'index.html');
const DATABASE_URL = process.env.DATABASE_URL;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_troque_no_render';
const HEARTBEAT_INTERVAL_MS = 30000;

const HEAD_ITEMS = new Set([
  'conical_hat',
  'wizard_hat',
  'panda_hat',
  'aquarium_hat'
]);

const HAND_ITEMS = new Set([
  'bamboo',
  'sword',
  'katana',
  'bow',
  'angel_wings'
]);

const ALL_COSMETIC_ITEMS = new Set([...HEAD_ITEMS, ...HAND_ITEMS]);

if (!process.env.JWT_SECRET) {
  console.warn('Aviso: JWT_SECRET não definido no ambiente; usando fallback de desenvolvimento.');
}

function shouldUseSsl(connectionString) {
  if (!connectionString) return false;
  if (/sslmode=disable/i.test(connectionString)) return false;
  if (/localhost|127\.0\.0\.1/i.test(connectionString) && !/sslmode=require/i.test(connectionString)) {
    return false;
  }
  return true;
}

const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      ssl: shouldUseSsl(DATABASE_URL) ? { rejectUnauthorized: false } : false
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
      skin_id VARCHAR(40) NOT NULL DEFAULT 'cyan_rat',
      has_conical_hat BOOLEAN NOT NULL DEFAULT TRUE,
      equipped_items JSONB NOT NULL DEFAULT '{"head":"conical_hat","hand":null}'::jsonb,
      match_wins INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE players
    ADD COLUMN IF NOT EXISTS has_conical_hat BOOLEAN NOT NULL DEFAULT TRUE;
  `);

  await pool.query(`
    ALTER TABLE players
    ADD COLUMN IF NOT EXISTS equipped_items JSONB NOT NULL DEFAULT '{"head":"conical_hat","hand":null}'::jsonb;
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

function parseOptionalBoolean(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
    return null;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 't' || normalized === 'yes') {
      return true;
    }
    if (normalized === 'false' || normalized === '0' || normalized === 'f' || normalized === 'no') {
      return false;
    }
  }
  return null;
}

function sanitizeSkinId(skinId) {
  if (typeof skinId !== 'string') return null;
  const clean = skinId.trim().slice(0, 40);
  if (!clean || !/^[a-zA-Z0-9_-]{1,40}$/.test(clean)) return null;
  return clean;
}

function sanitizeEquipped(input, fallbackHatBool = null, currentEquipped = null) {
  const base = {
    head: currentEquipped && HEAD_ITEMS.has(currentEquipped.head) ? currentEquipped.head : null,
    hand: currentEquipped && HAND_ITEMS.has(currentEquipped.hand) ? currentEquipped.hand : null
  };

  if (input && typeof input === 'object') {
    if ('head' in input) {
      const h = typeof input.head === 'string' ? input.head.trim() : null;
      base.head = h && HEAD_ITEMS.has(h) ? h : null;
    }
    if ('hand' in input) {
      const w = typeof input.hand === 'string' ? input.hand.trim() : null;
      base.hand = w && HAND_ITEMS.has(w) ? w : null;
    }
  }

  if (fallbackHatBool === true && base.head !== 'conical_hat') {
    base.head = 'conical_hat';
  } else if (fallbackHatBool === false && base.head === 'conical_hat') {
    base.head = null;
  }

  return base;
}

function resolveEquippedFromRow(row) {
  const raw = row.equipped_items;
  let parsed = null;
  if (raw && typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  } else if (raw && typeof raw === 'object') {
    parsed = raw;
  }

  const hatBool = Boolean(row.has_conical_hat);
  if (!parsed && hatBool) {
    return { head: 'conical_hat', hand: null };
  }

  return sanitizeEquipped(parsed, null, { head: null, hand: null });
}

function formatPlayerPayload(row) {
  const equipped = resolveEquippedFromRow(row);
  return {
    id: row.id,
    username: row.username,
    displayName: row.username,
    skinId: row.skin_id,
    hasConicalHat: equipped.head === 'conical_hat' || Boolean(row.has_conical_hat),
    equipped,
    matchWins: Number(row.match_wins) || 0
  };
}

function sendJsonHttp(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  });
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
        res.writeHead(404, {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Content-Type-Options': 'nosniff'
        });
        res.end('Não encontrado');
      } else {
        res.writeHead(500, {
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Content-Type-Options': 'nosniff'
        });
        res.end('Erro interno ao carregar arquivo');
      }
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(content);
  });
}

async function persistPlayerProgress(playerId, { skinId, hasConicalHat, equipped, equippedItems, matchWins } = {}) {
  if (!pool || !playerId) return null;

  const currentRes = await pool.query(
    'SELECT has_conical_hat, equipped_items FROM players WHERE id = $1',
    [playerId]
  );
  if (currentRes.rows.length === 0) return null;

  const currentEquipped = resolveEquippedFromRow(currentRes.rows[0]);
  const cleanSkin = sanitizeSkinId(skinId);
  const parsedHat = parseOptionalBoolean(hasConicalHat);
  const rawEquipInput = equipped !== undefined ? equipped : equippedItems;

  const hasExplicitEquip = rawEquipInput !== undefined && rawEquipInput !== null;
  const nextEquipped = hasExplicitEquip || parsedHat !== null
    ? sanitizeEquipped(rawEquipInput, parsedHat, currentEquipped)
    : currentEquipped;

  const finalHasConicalHat = nextEquipped.head === 'conical_hat';

  const parsedWins =
    matchWins !== undefined && matchWins !== null && Number.isFinite(Number(matchWins))
      ? Math.max(0, Math.floor(Number(matchWins)))
      : null;

  const updated = await pool.query(
    `UPDATE players
     SET skin_id = COALESCE($1, skin_id),
         has_conical_hat = $2,
         equipped_items = $3::jsonb,
         match_wins = GREATEST(match_wins, COALESCE($4, match_wins)),
         updated_at = NOW()
     WHERE id = $5
     RETURNING id, username, skin_id, has_conical_hat, equipped_items, match_wins`,
    [cleanSkin, finalHasConicalHat, JSON.stringify(nextEquipped), parsedWins, playerId]
  );

  return updated.rows[0] || null;
}

async function handleApiRequest(req, res, urlPath) {
  if (!pool) {
    return sendJsonHttp(res, 503, { error: 'Banco de dados não configurado no servidor.' });
  }

  try {
    if (req.method === 'GET' && urlPath === '/api/shop-items') {
      const items = [
        { id: 'conical_hat', name: 'Conical Hat', slot: 'head', free: true, price: null },
        { id: 'wizard_hat', name: 'Chapéu de Mago', slot: 'head', free: true, price: null },
        { id: 'panda_hat', name: 'Chapéu de Panda', slot: 'head', free: true, price: null },
        { id: 'aquarium_hat', name: 'Chapéu de Aquário', slot: 'head', free: true, price: null },
        { id: 'bamboo', name: 'Bambu', slot: 'hand', free: true, price: null },
        { id: 'sword', name: 'Espada', slot: 'hand', free: true, price: null },
        { id: 'katana', name: 'Katana', slot: 'hand', free: true, price: null },
        { id: 'bow', name: 'Arco e Flecha', slot: 'hand', free: true, price: null },
        { id: 'angel_wings', name: 'Asa de Anjo', slot: 'hand', free: true, price: null }
      ];
      return sendJsonHttp(res, 200, { items });
    }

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
        `INSERT INTO players (username, password_hash, skin_id, has_conical_hat, equipped_items, match_wins)
         VALUES ($1, $2, 'cyan_rat', TRUE, '{"head":"conical_hat","hand":null}'::jsonb, 0)
         RETURNING id, username, skin_id, has_conical_hat, equipped_items, match_wins`,
        [cleanUser, passwordHash]
      );

      const playerRow = inserted.rows[0];
      const token = signPlayerToken(playerRow);

      return sendJsonHttp(res, 201, {
        token,
        player: formatPlayerPayload(playerRow)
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
        'SELECT id, username, password_hash, skin_id, has_conical_hat, equipped_items, match_wins FROM players WHERE LOWER(username) = LOWER($1)',
        [cleanUser]
      );
      if (result.rows.length === 0) {
        return sendJsonHttp(res, 401, { error: 'Usuário ou senha inválidos.' });
      }

      const playerRow = result.rows[0];
      const ok = await bcrypt.compare(rawPass, playerRow.password_hash);
      if (!ok) {
        return sendJsonHttp(res, 401, { error: 'Usuário ou senha inválidos.' });
      }

      const token = signPlayerToken(playerRow);
      return sendJsonHttp(res, 200, {
        token,
        player: formatPlayerPayload(playerRow)
      });
    }

    if (req.method === 'GET' && urlPath === '/api/me') {
      const auth = getAuthPlayer(req);
      if (!auth) {
        return sendJsonHttp(res, 401, { error: 'Não autenticado.' });
      }

      const result = await pool.query(
        'SELECT id, username, skin_id, has_conical_hat, equipped_items, match_wins FROM players WHERE id = $1',
        [auth.playerId]
      );
      if (result.rows.length === 0) {
        return sendJsonHttp(res, 404, { error: 'Conta não encontrada.' });
      }

      return sendJsonHttp(res, 200, {
        player: formatPlayerPayload(result.rows[0])
      });
    }

    const isProgressRoute =
      urlPath === '/api/progress' || urlPath === '/api/save-progress';
    const isProgressMethod =
      req.method === 'POST' || (req.method === 'PUT' && urlPath === '/api/progress');

    if (isProgressMethod && isProgressRoute) {
      const auth = getAuthPlayer(req);
      if (!auth) {
        return sendJsonHttp(res, 401, { error: 'Faça login para salvar o progresso.' });
      }

      const body = await readJsonBody(req);
      const updatedRow = await persistPlayerProgress(auth.playerId, body);
      if (!updatedRow) {
        return sendJsonHttp(res, 404, { error: 'Conta não encontrada.' });
      }

      return sendJsonHttp(res, 200, {
        player: formatPlayerPayload(updatedRow)
      });
    }

    return sendJsonHttp(res, 404, { error: 'Rota da API não encontrada.' });
  } catch (err) {
    console.error('Erro na API:', err.message);
    return sendJsonHttp(res, 400, { error: err.message || 'Erro ao processar requisição.' });
  }
}

function safeDecodePath(rawUrl) {
  try {
    return decodeURIComponent((rawUrl || '/').split('?')[0]);
  } catch {
    return null;
  }
}

const server = http.createServer((req, res) => {
  const urlPath = safeDecodePath(req.url);
  if (!urlPath) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('URL inválida');
    return;
  }

  if (urlPath.startsWith('/api/')) {
    handleApiRequest(req, res, urlPath);
    return;
  }

  if (urlPath === '/' || urlPath === '/index.html') {
    sendFile(res, INDEX_PATH);
    return;
  }

  const relativePath = urlPath.replace(/^\/+/, '');
  const segments = relativePath.split('/').filter(Boolean);
  if (
    segments.length === 0 ||
    segments[0] === 'server' ||
    segments.some(seg => seg.startsWith('.'))
  ) {
    res.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end('Não encontrado');
    return;
  }

  const resolvedPath = path.resolve(ROOT_DIR, ...segments);
  if (!resolvedPath.startsWith(ROOT_DIR + path.sep)) {
    res.writeHead(403, {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end('Acesso negado');
    return;
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff'
      });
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
const rooms = new Map();          // roomId -> { id, title, hostId, host, mapIdx, rounds, status, players: [] }

function sendJson(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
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

function findSocketByPlayerId(socketPlayerId) {
  for (const [sock, p] of clients.entries()) {
    if (p.id === socketPlayerId && sock.readyState === WebSocket.OPEN) {
      return sock;
    }
  }
  return null;
}

function serializePlayerState(p) {
  const equipped = sanitizeEquipped(p.equipped, null, { head: null, hand: null });
  return {
    id: p.id,
    name: p.name,
    skinId: p.skinId,
    hasConicalHat: equipped.head === 'conical_hat' || Boolean(p.hasConicalHat),
    equipped,
    matchWins: Number(p.matchWins) || 0
  };
}

function serializeRoom(room) {
  const members = room.players
    .map(pid => {
      for (const p of clients.values()) {
        if (p.id === pid) {
          return serializePlayerState(p);
        }
      }
      return null;
    })
    .filter(Boolean);

  return {
    id: room.id,
    title: room.title,
    hostId: room.hostId,
    host: room.host,
    mapIdx: room.mapIdx,
    rounds: room.rounds,
    status: room.status || 'staging',
    playersCount: room.players.length,
    players: `${room.players.length}/2`,
    members
  };
}

function getRoomList() {
  return Array.from(rooms.values()).map(serializeRoom);
}

function getOnlinePlayersList() {
  const list = [];
  for (const [sock, p] of clients.entries()) {
    if (sock.readyState !== WebSocket.OPEN) continue;
    let status = 'online_lobby';
    if (p.mode === 'match') status = 'em_partida';
    else if (p.roomId) status = 'na_sala';

    const base = serializePlayerState(p);
    list.push({
      ...base,
      roomId: p.roomId || null,
      status
    });
  }
  return list;
}

function broadcastPresence() {
  broadcast({
    type: 'presence',
    rooms: getRoomList(),
    onlinePlayers: getOnlinePlayersList()
  });
}

function notifyRoomMembers(room, payload) {
  const serialized = serializeRoom(room);
  for (const pid of room.players) {
    const sock = findSocketByPlayerId(pid);
    if (sock) {
      sendJson(sock, { ...payload, room: serialized });
    }
  }
}

function leaveCurrentRoom(ws, id) {
  const me = clients.get(ws);
  if (!me || !me.roomId) return;

  const currentRoomId = me.roomId;
  const room = rooms.get(currentRoomId);
  me.roomId = null;
  me.mode = 'lobby';

  if (room) {
    const wasHost = room.hostId === id;
    room.players = room.players.filter(pid => pid !== id);

    if (room.players.length === 0 || (wasHost && room.status === 'staging')) {
      for (const remainingPid of room.players) {
        const remSock = findSocketByPlayerId(remainingPid);
        const remState = remSock ? clients.get(remSock) : null;
        if (remState) {
          remState.roomId = null;
          remState.mode = 'lobby';
        }
        if (remSock) {
          sendJson(remSock, {
            type: 'kickedFromRoom',
            reason: 'O anfitrião encerrou a sala.'
          });
        }
      }
      rooms.delete(currentRoomId);
    } else {
      if (wasHost) {
        const nextHostId = room.players[0];
        room.hostId = nextHostId;
        const nextHostSock = findSocketByPlayerId(nextHostId);
        const nextHostState = nextHostSock ? clients.get(nextHostSock) : null;
        room.host = nextHostState ? nextHostState.name : 'Anfitrião';
      }
      notifyRoomMembers(room, { type: 'roomUpdated' });
    }
  }

  broadcastPresence();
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

const heartbeatTimer = setInterval(() => {
  for (const [ws, me] of clients.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    if (me.isAlive === false) {
      ws.terminate();
      continue;
    }
    me.isAlive = false;
    try {
      ws.ping();
    } catch {
      ws.terminate();
    }
  }
}, HEARTBEAT_INTERVAL_MS);

wss.on('close', () => {
  clearInterval(heartbeatTimer);
});

wss.on('connection', (ws) => {
  const id = 'p_' + (nextId++);
  clients.set(ws, {
    id,
    playerId: null,
    name: 'Jogador',
    skinId: 'cyan_rat',
    hasConicalHat: true,
    equipped: { head: 'conical_hat', hand: null },
    matchWins: 0,
    mode: 'lobby',
    roomId: null,
    sessionKey: null,
    isAlive: true,
    x: 520,
    y: 470,
    vx: 0,
    vy: 0,
    facing: 1
  });

  ws.on('pong', () => {
    const me = clients.get(ws);
    if (me) me.isAlive = true;
  });

  sendJson(ws, {
    type: 'welcome',
    id,
    rooms: getRoomList(),
    onlinePlayers: getOnlinePlayersList()
  });
  broadcastPresence();

  ws.on('message', (raw) => {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return;
    }

    if (!data || typeof data !== 'object') return;

    const me = clients.get(ws);
    if (!me) return;

    if (data.type === 'hello') {
      const tokenPayload = verifyPlayerToken(data.token);
      if (tokenPayload && tokenPayload.playerId) {
        me.playerId = tokenPayload.playerId;
      }

      const rawName = tokenPayload && tokenPayload.username
        ? String(tokenPayload.username)
        : String(data.name || 'Jogador');

      me.name = rawName.trim().slice(0, 16) || 'Jogador';
      const cleanSkin = sanitizeSkinId(data.skinId);
      if (cleanSkin) me.skinId = cleanSkin;

      const parsedHat = parseOptionalBoolean(data.hasConicalHat);
      const rawEquip = data.equipped !== undefined ? data.equipped : data.equippedItems;
      if (rawEquip || parsedHat !== null) {
        me.equipped = sanitizeEquipped(rawEquip, parsedHat, me.equipped);
      }
      me.hasConicalHat = me.equipped.head === 'conical_hat';

      if (data.matchWins !== undefined) {
        me.matchWins = Math.max(0, Math.floor(Number(data.matchWins) || 0));
      }

      const sessionKey = getSessionKey(me, tokenPayload);
      bindAccountSession(ws, sessionKey);

      if (me.roomId) {
        const currentRoom = rooms.get(me.roomId);
        if (currentRoom && currentRoom.status === 'staging') {
          notifyRoomMembers(currentRoom, { type: 'roomUpdated' });
        }
      }

      broadcastPresence();
    }

    if (data.type === 'saveProgress') {
      const tokenPayload = verifyPlayerToken(data.token) || (me.playerId ? { playerId: me.playerId } : null);
      if (tokenPayload && tokenPayload.playerId) {
        const cleanSkin = sanitizeSkinId(data.skinId);
        if (cleanSkin) me.skinId = cleanSkin;

        const parsedHat = parseOptionalBoolean(data.hasConicalHat);
        const rawEquip = data.equipped !== undefined ? data.equipped : data.equippedItems;
        if (rawEquip || parsedHat !== null) {
          me.equipped = sanitizeEquipped(rawEquip, parsedHat, me.equipped);
        }
        me.hasConicalHat = me.equipped.head === 'conical_hat';

        if (data.matchWins !== undefined) {
          me.matchWins = Math.max(0, Math.floor(Number(data.matchWins) || 0));
        }

        persistPlayerProgress(tokenPayload.playerId, data)
          .then((updatedRow) => {
            if (updatedRow) {
              const formatted = formatPlayerPayload(updatedRow);
              me.skinId = formatted.skinId;
              me.equipped = formatted.equipped;
              me.hasConicalHat = formatted.hasConicalHat;
              me.matchWins = formatted.matchWins;
            }
            if (me.roomId) {
              const currentRoom = rooms.get(me.roomId);
              if (currentRoom && currentRoom.status === 'staging') {
                notifyRoomMembers(currentRoom, { type: 'roomUpdated' });
              }
            }
            broadcastPresence();
          })
          .catch(err => {
            console.error('Erro ao salvar progresso via socket:', err.message);
          });
      }
    }

    if (data.type === 'state') {
      me.x = Number.isFinite(Number(data.x)) ? Number(data.x) : 0;
      me.y = Number.isFinite(Number(data.y)) ? Number(data.y) : 0;
      me.vx = Number.isFinite(Number(data.vx)) ? Number(data.vx) : 0;
      me.vy = Number.isFinite(Number(data.vy)) ? Number(data.vy) : 0;
      me.facing = data.facing === -1 ? -1 : 1;
      me.mode = data.mode === 'match' ? 'match' : 'lobby';

      const parsedHat = parseOptionalBoolean(data.hasConicalHat);
      const rawEquip = data.equipped !== undefined ? data.equipped : data.equippedItems;
      if (rawEquip || parsedHat !== null) {
        me.equipped = sanitizeEquipped(rawEquip, parsedHat, me.equipped);
      }
      me.hasConicalHat = me.equipped.head === 'conical_hat';

      const peers = [];
      for (const [sock, p] of clients.entries()) {
        if (sock !== ws && sock.readyState === WebSocket.OPEN) {
          const isPeerVisible =
            (me.mode === 'match' && me.roomId && p.roomId === me.roomId && p.mode === 'match') ||
            (me.mode !== 'match' && p.mode === 'lobby');

          if (isPeerVisible) {
            peers.push({
              id: p.id,
              name: p.name,
              skinId: p.skinId,
              hasConicalHat: p.hasConicalHat,
              equipped: p.equipped,
              matchWins: p.matchWins,
              mode: p.mode,
              roomId: p.roomId,
              x: p.x,
              y: p.y,
              vx: p.vx,
              vy: p.vy,
              facing: p.facing
            });
          }
        }
      }
      sendJson(ws, { type: 'peers', peers });
    }

    if (data.type === 'dashHit' || data.type === 'doubleJumpHit') {
      if (!me.roomId) return;
      for (const [sock, p] of clients.entries()) {
        if (sock !== ws && sock.readyState === WebSocket.OPEN && p.roomId === me.roomId) {
          if (!data.targetId || p.id === data.targetId) {
            sendJson(sock, {
              type: data.type,
              targetId: p.id,
              kbX: Number.isFinite(Number(data.kbX)) ? Number(data.kbX) : 0,
              kbY: Number.isFinite(Number(data.kbY)) ? Number(data.kbY) : -280,
              isDouble: Boolean(data.isDouble || data.type === 'doubleJumpHit')
            });
          }
        }
      }
    }

    if (data.type === 'createRoom') {
      leaveCurrentRoom(ws, id);

      const roomId = 'room_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      const room = {
        id: roomId,
        title: String(data.title || `Sala de ${me.name}`).trim().slice(0, 28) || `Sala de ${me.name}`,
        hostId: id,
        host: me.name,
        mapIdx: Math.max(0, Math.min(6, Number(data.mapIdx) || 0)),
        rounds: Math.max(1, Math.min(8, Number(data.rounds) || 4)),
        status: 'staging',
        players: [id]
      };

      rooms.set(roomId, room);
      me.roomId = roomId;
      me.mode = 'lobby';

      sendJson(ws, { type: 'roomUpdated', room: serializeRoom(room) });
      broadcastPresence();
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
      if (!target.players.includes(id)) {
        target.players.push(id);
      }
      me.roomId = target.id;
      me.mode = target.status === 'playing' ? 'match' : 'lobby';

      if (target.status === 'playing') {
        notifyRoomMembers(target, { type: 'matchStart' });
      } else {
        notifyRoomMembers(target, { type: 'roomUpdated' });
      }
      broadcastPresence();
    }

    if (data.type === 'invitePlayer') {
      if (!me.roomId) return;
      const room = rooms.get(me.roomId);
      if (!room || room.players.length >= 2) return;

      const targetSock = findSocketByPlayerId(data.targetId);
      const targetState = targetSock ? clients.get(targetSock) : null;
      if (!targetSock || !targetState) return;

      sendJson(targetSock, {
        type: 'roomInvite',
        roomId: room.id,
        roomTitle: room.title,
        mapIdx: room.mapIdx,
        rounds: room.rounds,
        fromId: me.id,
        fromName: me.name,
        fromSkinId: me.skinId,
        fromHasConicalHat: Boolean(me.hasConicalHat),
        fromEquipped: me.equipped
      });
    }

    if (data.type === 'kickPlayer') {
      if (!me.roomId) return;
      const room = rooms.get(me.roomId);
      if (!room || room.hostId !== id) return;

      const targetId = data.targetId;
      if (!targetId || targetId === id || !room.players.includes(targetId)) return;

      room.players = room.players.filter(pid => pid !== targetId);
      const targetSock = findSocketByPlayerId(targetId);
      const targetState = targetSock ? clients.get(targetSock) : null;
      if (targetState) {
        targetState.roomId = null;
        targetState.mode = 'lobby';
      }
      if (targetSock) {
        sendJson(targetSock, {
          type: 'kickedFromRoom',
          reason: 'Você foi removido da sala pelo anfitrião.'
        });
      }

      notifyRoomMembers(room, { type: 'roomUpdated' });
      broadcastPresence();
    }

    if (data.type === 'startRoomMatch') {
      if (!me.roomId) return;
      const room = rooms.get(me.roomId);
      if (!room || room.hostId !== id) return;

      room.status = 'playing';
      for (const pid of room.players) {
        const sock = findSocketByPlayerId(pid);
        const st = sock ? clients.get(sock) : null;
        if (st) st.mode = 'match';
      }

      notifyRoomMembers(room, { type: 'matchStart' });
      broadcastPresence();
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
    broadcastPresence();
  });
});

initDatabase()
  .catch(err => console.error('Falha inicial ao conectar no banco:', err.message))
  .finally(() => {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor rodando em http://0.0.0.0:${PORT}`);
    });
  });
