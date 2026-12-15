const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "players.json");

function loadAccounts() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    }
  } catch (err) {
    console.error("Erro ao carregar players.json:", err);
  }
  return {};
}

function saveAccounts() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(accounts, null, 2), "utf8");
  } catch (err) {
    console.error("Erro ao salvar players.json:", err);
  }
}

// Estrutura: { [username]: { username, wins, matches, skin, avatarUrl, updatedAt } }
const accounts = loadAccounts();

// Salas de convite: { [roomId]: { id, host, players: Set<string>, createdAt } }
const inviteRooms = new Map();

// Conexões ativas: ws -> { id, username, roomId, x, y, hp }
const clients = new Map();

function ensureAccount(username, skin = "ronin-cyan", avatarUrl = "") {
  const cleanName = String(username || "").trim().slice(0, 20);
  if (!cleanName) return null;

  if (!accounts[cleanName]) {
    accounts[cleanName] = {
      username: cleanName,
      wins: 0,
      matches: 0,
      skin,
      avatarUrl,
      updatedAt: Date.now()
    };
    saveAccounts();
  } else {
    if (skin) accounts[cleanName].skin = skin;
    if (avatarUrl) accounts[cleanName].avatarUrl = avatarUrl;
    accounts[cleanName].updatedAt = Date.now();
    saveAccounts();
  }

  return accounts[cleanName];
}

function getRankingList() {
  return Object.values(accounts)
    .map((acc) => ({
      username: acc.username,
      wins: Number(acc.wins || 0),
      matches: Number(acc.matches || 0),
      skin: acc.skin || "ronin-cyan",
      avatarUrl: acc.avatarUrl || ""
    }))
    .sort((a, b) => b.wins - a.wins || b.matches - a.matches || a.username.localeCompare(b.username));
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastJson(payload, filterFn = null) {
  for (const [clientWs, info] of clients.entries()) {
    if (clientWs.readyState === clientWs.OPEN) {
      if (!filterFn || filterFn(info)) {
        clientWs.send(JSON.stringify(payload));
      }
    }
  }
}

function findClientByUsername(username) {
  for (const [ws, info] of clients.entries()) {
    if (info.username === username) return { ws, info };
  }
  return null;
}

function getOnlinePlayersList() {
  const list = [];
  for (const [, info] of clients.entries()) {
    if (info.username) {
      const acc = accounts[info.username];
      list.push({
        username: info.username,
        roomId: info.roomId || null,
        wins: acc ? acc.wins : 0,
        skin: acc ? acc.skin : "ronin-cyan",
        avatarUrl: acc ? acc.avatarUrl : ""
      });
    }
  }
  return list;
}

function broadcastLobbyState() {
  broadcastJson({
    type: "lobby_update",
    onlinePlayers: getOnlinePlayersList(),
    ranking: getRankingList()
  });
}

function removePlayerFromRoom(username, roomId) {
  if (!roomId || !inviteRooms.has(roomId)) return;
  const room = inviteRooms.get(roomId);
  room.players.delete(username);

  if (room.players.size === 0) {
    inviteRooms.delete(roomId);
  } else {
    if (room.host === username) {
      room.host = Array.from(room.players)[0];
    }
    broadcastJson(
      {
        type: "room_update",
        room: {
          id: room.id,
          host: room.host,
          players: Array.from(room.players)
        }
      },
      (info) => info.roomId === roomId
    );
  }
}

function awardPvpWin(winnerUsername, loserUsername = null) {
  const cleanWinner = String(winnerUsername || "").trim();
  const cleanLoser = String(loserUsername || "").trim();

  if (!cleanWinner || !accounts[cleanWinner]) {
    return { ok: false, error: "Vencedor inválido ou conta não encontrada." };
  }

  accounts[cleanWinner].wins = Number(accounts[cleanWinner].wins || 0) + 1;
  accounts[cleanWinner].matches = Number(accounts[cleanWinner].matches || 0) + 1;
  accounts[cleanWinner].updatedAt = Date.now();

  if (cleanLoser && cleanLoser !== cleanWinner && accounts[cleanLoser]) {
    accounts[cleanLoser].matches = Number(accounts[cleanLoser].matches || 0) + 1;
    accounts[cleanLoser].updatedAt = Date.now();
  }

  saveAccounts();

  const ranking = getRankingList();
  const winnerTarget = findClientByUsername(cleanWinner);
  if (winnerTarget) {
    sendJson(winnerTarget.ws, {
      type: "account_updated",
      account: accounts[cleanWinner]
    });
  }

  if (cleanLoser && accounts[cleanLoser]) {
    const loserTarget = findClientByUsername(cleanLoser);
    if (loserTarget) {
      sendJson(loserTarget.ws, {
        type: "account_updated",
        account: accounts[cleanLoser]
      });
    }
  }

  broadcastJson({
    type: "ranking_update",
    ranking,
    lastWinner: cleanWinner
  });

  return {
    ok: true,
    winnerAccount: accounts[cleanWinner],
    ranking
  };
}

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, online: clients.size }));
    return;
  }

  if (req.url === "/ranking") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ranking: getRankingList() }));
    return;
  }

  const indexPath = path.join(__dirname, "index.html");
  if (fs.existsSync(indexPath)) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    fs.createReadStream(indexPath).pipe(res);
    return;
  }

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Servidor PvP e Ranking online.");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  const connId = crypto.randomUUID();
  clients.set(ws, {
    id: connId,
    username: null,
    roomId: null,
    x: 120,
    y: 120,
    hp: 100
  });

  sendJson(ws, {
    type: "ranking_update",
    ranking: getRankingList()
  });

  ws.on("message", (rawData) => {
    let msg;
    try {
      msg = JSON.parse(rawData.toString());
    } catch {
      return;
    }

    const session = clients.get(ws);
    if (!session) return;

    switch (msg.type) {
      case "login": {
        const acc = ensureAccount(msg.username, msg.skin, msg.avatarUrl);
        if (!acc) {
          sendJson(ws, { type: "error", message: "Digite um nome de personagem válido." });
          return;
        }
        session.username = acc.username;
        sendJson(ws, {
          type: "login_ok",
          account: acc,
          ranking: getRankingList(),
          onlinePlayers: getOnlinePlayersList()
        });
        broadcastLobbyState();
        break;
      }

      case "select_skin": {
        if (!session.username) return;
        const acc = ensureAccount(session.username, msg.skin, msg.avatarUrl);
        if (acc) {
          sendJson(ws, { type: "account_updated", account: acc });
          broadcastLobbyState();
        }
        break;
      }

      case "create_invite_room": {
        if (!session.username) return;
        if (session.roomId) {
          removePlayerFromRoom(session.username, session.roomId);
        }
        const roomId = "sala-" + Math.random().toString(36).slice(2, 7);
        const room = {
          id: roomId,
          host: session.username,
          players: new Set([session.username]),
          createdAt: Date.now()
        };
        inviteRooms.set(roomId, room);
        session.roomId = roomId;

        sendJson(ws, {
          type: "room_joined",
          room: { id: room.id, host: room.host, players: Array.from(room.players) }
        });
        broadcastLobbyState();
        break;
      }

      case "send_invite": {
        if (!session.username || !msg.targetUsername) return;
        const target = findClientByUsername(msg.targetUsername);
        if (!target || !target.info.username) return;

        let roomId = session.roomId;
        if (!roomId || !inviteRooms.has(roomId)) {
          roomId = "sala-" + Math.random().toString(36).slice(2, 7);
          inviteRooms.set(roomId, {
            id: roomId,
            host: session.username,
            players: new Set([session.username]),
            createdAt: Date.now()
          });
          session.roomId = roomId;
          const room = inviteRooms.get(roomId);
          sendJson(ws, {
            type: "room_joined",
            room: { id: room.id, host: room.host, players: Array.from(room.players) }
          });
        }

        sendJson(target.ws, {
          type: "invite_received",
          from: session.username,
          roomId
        });
        break;
      }

      case "accept_invite": {
        if (!session.username || !msg.roomId) return;
        const room = inviteRooms.get(msg.roomId);
        if (!room) {
          sendJson(ws, { type: "error", message: "Essa sala de convite não existe mais." });
          return;
        }
        if (session.roomId && session.roomId !== msg.roomId) {
          removePlayerFromRoom(session.username, session.roomId);
        }
        room.players.add(session.username);
        session.roomId = room.id;

        const roomPayload = {
          id: room.id,
          host: room.host,
          players: Array.from(room.players)
        };

        broadcastJson(
          { type: "room_update", room: roomPayload },
          (info) => info.roomId === room.id
        );
        sendJson(ws, { type: "room_joined", room: roomPayload });
        broadcastLobbyState();
        break;
      }

      case "leave_room": {
        if (!session.username || !session.roomId) return;
        const oldRoom = session.roomId;
        session.roomId = null;
        removePlayerFromRoom(session.username, oldRoom);
        sendJson(ws, { type: "room_left" });
        broadcastLobbyState();
        break;
      }

      case "pvp_win": {
        // Quando o PvP termina, registra +1 vitória na conta do vencedor
        const winner = msg.winnerUsername || session.username;
        const loser = msg.loserUsername || null;
        const result = awardPvpWin(winner, loser);

        if (!result.ok) {
          sendJson(ws, { type: "error", message: result.error });
          return;
        }

        broadcastJson({
          type: "pvp_match_finished",
          winner: winner,
          loser: loser,
          wins: result.winnerAccount.wins,
          ranking: result.ranking
        });
        break;
      }

      case "get_ranking": {
        sendJson(ws, {
          type: "ranking_update",
          ranking: getRankingList()
        });
        break;
      }
    }
  });

  ws.on("close", () => {
    const session = clients.get(ws);
    if (session && session.username) {
      if (session.roomId) {
        removePlayerFromRoom(session.username, session.roomId);
      }
    }
    clients.delete(ws);
    broadcastLobbyState();
  });
});

server.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
