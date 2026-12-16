const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const rotateOverlayEl = document.getElementById("rotate-overlay");
const btnForceLandscapeEl = document.getElementById("btn-force-landscape");
if (btnForceLandscapeEl) {
  btnForceLandscapeEl.addEventListener("click", () => {
    document.body.classList.add("ignore-rotate");
    if (rotateOverlayEl) rotateOverlayEl.style.display = "none";
  });
}

// ================= ÁUDIO (WEB AUDIO API) =================
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let soundEnabled = true;

function ensureAudio() {
  if (!soundEnabled) return null;
  if (!audioCtx && AudioCtx) {
    try { audioCtx = new AudioCtx(); } catch (e) {}
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, endFreq, duration, type = "sine", vol = 0.08) {
  const c = ensureAudio();
  if (!c) return;
  try {
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch (e) {}
}

function sfxJump(isDouble) {
  if (isDouble) playTone(380, 760, 0.16, "triangle", 0.11);
  else playTone(260, 480, 0.11, "sine", 0.08);
}
function sfxDash() { playTone(520, 170, 0.14, "sawtooth", 0.07); }
function sfxBounce() { playTone(310, 620, 0.08, "sine", 0.06); }
function sfxHit(heavy = false) {
  playTone(heavy ? 170 : 220, 65, heavy ? 0.24 : 0.16, "sawtooth", heavy ? 0.12 : 0.09);
}
function sfxWin() {
  playTone(440, 587, 0.14, "triangle", 0.1);
  setTimeout(() => playTone(587, 880, 0.24, "triangle", 0.11), 110);
}
function sfxLose() {
  playTone(320, 140, 0.28, "sawtooth", 0.09);
}

// ================= CONFIGURAÇÃO DO SERVIDOR & CONTA =================
const DEFAULT_WS_URL = "wss://eldash-server.onrender.com";
const urlParams = new URLSearchParams(window.location.search);
const customWs = urlParams.get("ws");
const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const isFileProtocol = window.location.protocol === "file:";
const wsUrl = customWs || (isLocalHost ? "ws://localhost:8080" : (isFileProtocol ? DEFAULT_WS_URL : DEFAULT_WS_URL));

const AUTH_SESSION_KEY = "eldash_auth_session_v1";

function loadSavedSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.username && parsed.token) return parsed;
  } catch (e) {}
  return null;
}

function saveAuthSession(session) {
  try {
    if (!session) localStorage.removeItem(AUTH_SESSION_KEY);
    else localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  } catch (e) {}
}

function getPlayerKey(name) {
  const clean = (name || "Jogador").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_");
  return "eldash_player_v1_" + (clean || "jogador");
}

function loadLocalPlayerData(name) {
  try {
    const raw = localStorage.getItem(getPlayerKey(name));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        matchWins: Math.max(0, Number(parsed.matchWins) || 0),
        skinId: parsed.skinId || "cyan_rat",
        hasConicalHat: parsed.hasConicalHat !== undefined ? Boolean(parsed.hasConicalHat) : true
      };
    }
  } catch (e) {}
  return { matchWins: 0, skinId: "cyan_rat", hasConicalHat: true };
}

function saveLocalPlayerData(name, data) {
  try {
    localStorage.setItem(getPlayerKey(name), JSON.stringify({
      matchWins: Math.max(0, Number(data.matchWins) || 0),
      skinId: data.skinId || "cyan_rat",
      hasConicalHat: data.hasConicalHat !== undefined ? Boolean(data.hasConicalHat) : true
    }));
  } catch (e) {}
}

let authSession = loadSavedSession();
let authMode = "login";
let isAuthenticated = false;
let matchWins = 0;

let playerDisplayName = authSession?.username || "Jogador";
let myClientId = null;
let myRoomCode = null;
let myRoomOwnerId = null;
let myRoomMapId = "forest";
let myRoomRounds = 4;
let myRoomMembers = [];
let publicRoomsList = [];
let onlinePlayersList = [];
let pendingInvite = null;
let inviteToastTimer = null;

// ================= SKINS & CHAPÉU CÔNICO =================
const SKINS = [
  { id: "cyan_rat", name: "Aether Ciano", body: "#38bdf8", ear: "#bae6fd", hat: "#f59e0b", hatShade: "#d97706" },
  { id: "sakura_rat", name: "Sakura Ronin", body: "#f472b6", ear: "#fbcfe8", hat: "#fbbf24", hatShade: "#d97706" },
  { id: "amber_rat", name: "Ouro Solar", body: "#fbbf24", ear: "#fef08a", hat: "#0284c7", hatShade: "#0369a1" },
  { id: "mint_rat", name: "Jade da Floresta", body: "#34d399", ear: "#a7f3d0", hat: "#f59e0b", hatShade: "#b45309" },
  { id: "violet_rat", name: "Sombra Violeta", body: "#c084fc", ear: "#e9d5ff", hat: "#facc15", hatShade: "#ca8a04" },
  { id: "crimson_rat", name: "Chama Escarlate", body: "#f87171", ear: "#fecaca", hat: "#fbbf24", hatShade: "#d97706" }
];

let currentSkin = SKINS[0];
let previewSkin = SKINS[0];
let hasConicalHat = true;

function getSkinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

function getHatLabelText(equipped = hasConicalHat) {
  return equipped ? "Conical Hat Equipado" : "Sem Conical Hat";
}

function getHeroCaptionText(skin = currentSkin, equipped = hasConicalHat) {
  return `${skin.name} • ${getHatLabelText(equipped)}`;
}

// ================= MAPAS DA ARENA (10 MAPAS) =================
const MAPS = [
  {
    id: "forest",
    name: "Fenda da Floresta",
    shortName: "Floresta",
    hardcore: false,
    bgTop: "#071326",
    bgBottom: "#0f2942",
    platformFill: "#13294b",
    platformStroke: "#38bdf8",
    accent: "#38bdf8",
    spawnA: { x: 180, y: 260 },
    spawnB: { x: 780, y: 260 },
    platforms: [
      { x: 90, y: 390, w: 780, h: 24, oneWay: false },
      { x: 150, y: 295, w: 190, h: 14, oneWay: true },
      { x: 620, y: 295, w: 190, h: 14, oneWay: true },
      { x: 380, y: 215, w: 200, h: 14, oneWay: true },
      { x: 250, y: 135, w: 130, h: 12, oneWay: true },
      { x: 580, y: 135, w: 130, h: 12, oneWay: true }
    ]
  },
  {
    id: "sky_ruins",
    name: "Ruínas Celestes",
    shortName: "Ruínas",
    hardcore: false,
    bgTop: "#091128",
    bgBottom: "#1e1b4b",
    platformFill: "#252154",
    platformStroke: "#a78bfa",
    accent: "#c4b5fd",
    spawnA: { x: 170, y: 240 },
    spawnB: { x: 790, y: 240 },
    platforms: [
      { x: 110, y: 400, w: 280, h: 20, oneWay: false },
      { x: 570, y: 400, w: 280, h: 20, oneWay: false },
      { x: 350, y: 315, w: 260, h: 16, oneWay: true },
      { x: 130, y: 225, w: 170, h: 14, oneWay: true },
      { x: 660, y: 225, w: 170, h: 14, oneWay: true },
      { x: 400, y: 140, w: 160, h: 14, oneWay: true }
    ]
  },
  {
    id: "neon_grid",
    name: "Grade Neon",
    shortName: "Neon",
    hardcore: false,
    bgTop: "#050b18",
    bgBottom: "#082f49",
    platformFill: "#0c233b",
    platformStroke: "#22d3ee",
    accent: "#67e8f9",
    spawnA: { x: 160, y: 270 },
    spawnB: { x: 800, y: 270 },
    platforms: [
      { x: 70, y: 395, w: 820, h: 20, oneWay: false },
      { x: 120, y: 310, w: 160, h: 12, oneWay: true },
      { x: 400, y: 310, w: 160, h: 12, oneWay: true },
      { x: 680, y: 310, w: 160, h: 12, oneWay: true },
      { x: 250, y: 215, w: 180, h: 12, oneWay: true },
      { x: 530, y: 215, w: 180, h: 12, oneWay: true },
      { x: 410, y: 125, w: 140, h: 12, oneWay: true }
    ]
  },
  {
    id: "void_spire",
    name: "Pináculo do Vazio",
    shortName: "Pináculo",
    hardcore: false,
    bgTop: "#090714",
    bgBottom: "#27103b",
    platformFill: "#2d1445",
    platformStroke: "#f472b6",
    accent: "#f9a8d4",
    spawnA: { x: 200, y: 250 },
    spawnB: { x: 760, y: 250 },
    platforms: [
      { x: 230, y: 405, w: 500, h: 22, oneWay: false },
      { x: 110, y: 315, w: 170, h: 14, oneWay: true },
      { x: 680, y: 315, w: 170, h: 14, oneWay: true },
      { x: 330, y: 245, w: 300, h: 14, oneWay: true },
      { x: 170, y: 155, w: 160, h: 14, oneWay: true },
      { x: 630, y: 155, w: 160, h: 14, oneWay: true }
    ]
  },
  {
    id: "abyss_core",
    name: "Núcleo Abissal [HARDCORE]",
    shortName: "Núcleo HC",
    hardcore: true,
    bgTop: "#140509",
    bgBottom: "#3b0a18",
    platformFill: "#3f101d",
    platformStroke: "#fb7185",
    accent: "#fda4af",
    spawnA: { x: 165, y: 250 },
    spawnB: { x: 795, y: 250 },
    platforms: [
      { x: 140, y: 400, w: 220, h: 18, oneWay: false },
      { x: 600, y: 400, w: 220, h: 18, oneWay: false },
      { x: 395, y: 330, w: 170, h: 14, oneWay: true },
      { x: 150, y: 235, w: 150, h: 12, oneWay: true },
      { x: 660, y: 235, w: 150, h: 12, oneWay: true },
      { x: 380, y: 150, w: 200, h: 12, oneWay: true }
    ]
  },
  {
    id: "bamboo_sanctuary",
    name: "Santuário do Bambu",
    shortName: "Bambu",
    hardcore: false,
    bgTop: "#051914",
    bgBottom: "#0d3b2e",
    platformFill: "#114637",
    platformStroke: "#34d399",
    accent: "#6ee7b7",
    spawnA: { x: 165, y: 265 },
    spawnB: { x: 795, y: 265 },
    platforms: [
      { x: 80, y: 395, w: 800, h: 20, oneWay: false },
      { x: 140, y: 305, w: 180, h: 13, oneWay: true },
      { x: 640, y: 305, w: 180, h: 13, oneWay: true },
      { x: 365, y: 230, w: 230, h: 13, oneWay: true },
      { x: 210, y: 145, w: 150, h: 12, oneWay: true },
      { x: 600, y: 145, w: 150, h: 12, oneWay: true }
    ]
  },
  {
    id: "solar_forge",
    name: "Forja Solar [HARDCORE]",
    shortName: "Forja HC",
    hardcore: true,
    bgTop: "#1c0b04",
    bgBottom: "#451a03",
    platformFill: "#4c1d07",
    platformStroke: "#fbbf24",
    accent: "#fde047",
    spawnA: { x: 160, y: 255 },
    spawnB: { x: 800, y: 255 },
    platforms: [
      { x: 95, y: 400, w: 230, h: 18, oneWay: false },
      { x: 635, y: 400, w: 230, h: 18, oneWay: false },
      { x: 375, y: 320, w: 210, h: 14, oneWay: true },
      { x: 125, y: 225, w: 160, h: 12, oneWay: true },
      { x: 675, y: 225, w: 160, h: 12, oneWay: true },
      { x: 390, y: 135, w: 180, h: 12, oneWay: true }
    ]
  },
  {
    id: "glacier_peak",
    name: "Pico Glacial",
    shortName: "Glacial",
    hardcore: false,
    bgTop: "#061426",
    bgBottom: "#163a5f",
    platformFill: "#1b4975",
    platformStroke: "#7dd3fc",
    accent: "#bae6fd",
    spawnA: { x: 175, y: 260 },
    spawnB: { x: 785, y: 260 },
    platforms: [
      { x: 100, y: 395, w: 760, h: 20, oneWay: false },
      { x: 160, y: 300, w: 175, h: 13, oneWay: true },
      { x: 625, y: 300, w: 175, h: 13, oneWay: true },
      { x: 370, y: 215, w: 220, h: 13, oneWay: true },
      { x: 245, y: 130, w: 135, h: 12, oneWay: true },
      { x: 580, y: 130, w: 135, h: 12, oneWay: true }
    ]
  },
  {
    id: "crimson_citadel",
    name: "Cidadela Carmesim [HARDCORE]",
    shortName: "Cidadela HC",
    hardcore: true,
    bgTop: "#18040c",
    bgBottom: "#4c0519",
    platformFill: "#56071e",
    platformStroke: "#f43f5e",
    accent: "#fda4af",
    spawnA: { x: 170, y: 245 },
    spawnB: { x: 790, y: 245 },
    platforms: [
      { x: 120, y: 402, w: 240, h: 18, oneWay: false },
      { x: 600, y: 402, w: 240, h: 18, oneWay: false },
      { x: 380, y: 325, w: 200, h: 14, oneWay: true },
      { x: 140, y: 230, w: 155, h: 12, oneWay: true },
      { x: 665, y: 230, w: 155, h: 12, oneWay: true },
      { x: 405, y: 140, w: 150, h: 12, oneWay: true }
    ]
  },
  {
    id: "starlight_bridge",
    name: "Ponte Estelar",
    shortName: "Estelar",
    hardcore: false,
    bgTop: "#070b1e",
    bgBottom: "#172554",
    platformFill: "#1e3a8a",
    platformStroke: "#93c5fd",
    accent: "#fde047",
    spawnA: { x: 165, y: 260 },
    spawnB: { x: 795, y: 260 },
    platforms: [
      { x: 85, y: 395, w: 790, h: 20, oneWay: false },
      { x: 135, y: 305, w: 170, h: 13, oneWay: true },
      { x: 655, y: 305, w: 170, h: 13, oneWay: true },
      { x: 355, y: 225, w: 250, h: 13, oneWay: true },
      { x: 205, y: 140, w: 145, h: 12, oneWay: true },
      { x: 610, y: 140, w: 145, h: 12, oneWay: true }
    ]
  }
];

function getMapById(id) {
  return MAPS.find((m) => m.id === id) || MAPS[0];
}

let currentMap = MAPS[0];
let totalRounds = 4;
let currentRound = 1;
let myScore = 0;
let rivalScore = 0;
let matchOver = false;
let roundResetTimer = null;

// ================= ESTADO DE TELA & LOBBY =================
let gameStarted = false;
let lobbyReady = false;
let inMatch = false;

const startScreenEl = document.getElementById("start-screen");
const startFormEl = document.getElementById("start-form");
const tabAuthLoginEl = document.getElementById("tab-auth-login");
const tabAuthRegisterEl = document.getElementById("tab-auth-register");
const startNameInputEl = document.getElementById("start-name-input");
const startPassInputEl = document.getElementById("start-pass-input");
const authFeedbackEl = document.getElementById("auth-feedback");
const btnPlayStartEl = document.getElementById("btn-play-start");

const lobbyShowcaseEl = document.getElementById("lobby-showcase-ui");
const lobbyTopAvatarEl = document.getElementById("lobby-top-avatar");
const lobbyNameInputEl = document.getElementById("lobby-name-input");
const lobbyRoomSummaryEl = document.getElementById("lobby-room-summary");
const lobbyWinsChipEl = document.getElementById("lobby-wins-chip");
const lobbyToggleSoundEl = document.getElementById("lobby-toggle-sound");
const btnLogoutEl = document.getElementById("btn-logout");
const btnOpenRankingLobbyEl = document.getElementById("btn-open-ranking-lobby");
const lobbySkinGridEl = document.getElementById("lobby-skin-grid");
const lobbySkinCountEl = document.getElementById("lobby-skin-count");
const btnOpenSkinShopEl = document.getElementById("btn-open-skin-shop");
const heroTitleNameEl = document.getElementById("hero-title-name");
const heroSkinLabelEl = document.getElementById("hero-skin-label");
const heroPreviewCanvasEl = document.getElementById("hero-preview-canvas");
const lobbySelectedInfoEl = document.getElementById("lobby-selected-info");
const btnOpenRoomsModalEl = document.getElementById("btn-open-rooms-modal");

const rankingModalBackdropEl = document.getElementById("ranking-modal-backdrop");
const rankingListContainerEl = document.getElementById("ranking-list-container");
const btnRefreshRankingEl = document.getElementById("btn-refresh-ranking");
const btnCloseRankingEl = document.getElementById("btn-close-ranking");

const roomsModalBackdropEl = document.getElementById("rooms-modal-backdrop");
const tabCreateRoomEl = document.getElementById("tab-create-room");
const tabFindRoomEl = document.getElementById("tab-find-room");
const btnCloseRoomsModalEl = document.getElementById("btn-close-rooms-modal");
const panelCreateRoomEl = document.getElementById("panel-create-room");
const panelFindRoomEl = document.getElementById("panel-find-room");
const panelStagingRoomEl = document.getElementById("panel-staging-room");
const stagingRoomTitleEl = document.getElementById("staging-room-title");
const stagingRoomMetaEl = document.getElementById("staging-room-meta");
const stagingMembersGridEl = document.getElementById("staging-members-grid");
const stagingInviteListEl = document.getElementById("staging-invite-list");
const btnLeaveStagingRoomEl = document.getElementById("btn-leave-staging-room");
const btnStartStagingMatchEl = document.getElementById("btn-start-staging-match");
const findOnlinePlayersListEl = document.getElementById("find-online-players-list");

const roomMapListEl = document.getElementById("room-map-list");
const roomRoundsListEl = document.getElementById("room-rounds-list");
const btnStartRoomFightEl = document.getElementById("btn-start-room-fight");
const roomSearchInputEl = document.getElementById("room-search-input");
const btnRefreshRoomsEl = document.getElementById("btn-refresh-rooms");
const publicRoomsListEl = document.getElementById("public-rooms-list");

const inviteToastEl = document.getElementById("invite-toast");
const inviteToastTitleEl = document.getElementById("invite-toast-title");
const inviteToastSubEl = document.getElementById("invite-toast-sub");
const btnAcceptInviteEl = document.getElementById("btn-accept-invite");
const btnDeclineInviteEl = document.getElementById("btn-decline-invite");

// Referências da loja de skins (reutilizadas caso já tenham sido declaradas noutro script)
const skinShopModalBackdropEl = window.skinShopModalBackdropEl || document.getElementById("skin-shop-modal-backdrop");
const btnCloseSkinShopEl = window.btnCloseSkinShopEl || document.getElementById("btn-close-skin-shop");
const shopPreviewAvatarEl = window.shopPreviewAvatarEl || document.getElementById("shop-preview-avatar");
const shopActiveSkinTitleEl = window.shopActiveSkinTitleEl || document.getElementById("shop-active-skin-title");
const shopHatStatusCaptionEl = window.shopHatStatusCaptionEl || document.getElementById("shop-hat-status-caption");
const shopHatBadgeEl = window.shopHatBadgeEl || document.getElementById("shop-hat-badge");
const btnToggleConicalHatEl = window.btnToggleConicalHatEl || document.getElementById("btn-toggle-conical-hat");
const shopSkinsGridEl = window.shopSkinsGridEl || document.getElementById("shop-skins-grid");
const shopMySkinsCountEl = window.shopMySkinsCountEl || document.getElementById("shop-my-skins-count");

const playerAvatarEl = document.getElementById("ui-player-avatar");
const rivalAvatarEl = document.getElementById("ui-rival-avatar");
const uiPlayerNameEl = document.getElementById("ui-player-name");
const uiRivalNameEl = document.getElementById("ui-rival-name");
const uiModeBadgeEl = document.getElementById("ui-mode-badge");
const uiRoomCfgEl = document.getElementById("ui-room-cfg");
const uiScoreEl = document.getElementById("ui-score");
const uiMatchWinsEl = document.getElementById("ui-match-wins");
const hudButtonsEl = document.getElementById("hud-buttons");

const chatDockEl = document.getElementById("chat-dock");
const btnToggleChatEl = document.getElementById("btn-toggle-chat");
const chatMessagesEl = document.getElementById("chat-messages");
const chatFormEl = document.getElementById("chat-form");
const chatInputEl = document.getElementById("chat-input");
const uiChatStatusEl = document.getElementById("ui-chat-status");

function setAuthFeedback(msg, isOk = false) {
  if (!authFeedbackEl) return;
  authFeedbackEl.textContent = msg || "";
  authFeedbackEl.classList.toggle("ok", Boolean(isOk));
}

function setAuthMode(mode) {
  authMode = mode === "register" ? "register" : "login";
  if (tabAuthLoginEl) tabAuthLoginEl.classList.toggle("active", authMode === "login");
  if (tabAuthRegisterEl) tabAuthRegisterEl.classList.toggle("active", authMode === "register");
  if (btnPlayStartEl) {
    btnPlayStartEl.textContent = authMode === "login" ? "Entrar no Jogo" : "Cadastrar e Entrar";
  }
  setAuthFeedback("");
}

if (tabAuthLoginEl) tabAuthLoginEl.addEventListener("click", () => setAuthMode("login"));
if (tabAuthRegisterEl) tabAuthRegisterEl.addEventListener("click", () => setAuthMode("register"));

function syncBodyPhaseClasses() {
  document.body.classList.toggle("in-match", inMatch);
  document.body.classList.toggle("ready-in-lobby", lobbyReady && !inMatch);
  if (lobbyShowcaseEl) {
    lobbyShowcaseEl.classList.toggle("active", lobbyReady && !inMatch);
  }
}

function showStartScreen() {
  gameStarted = false;
  lobbyReady = false;
  inMatch = false;
  isAuthenticated = false;
  syncBodyPhaseClasses();
  if (startScreenEl) startScreenEl.classList.remove("hidden");
  if (roomsModalBackdropEl) roomsModalBackdropEl.classList.remove("open");
  if (skinShopModalBackdropEl) skinShopModalBackdropEl.classList.remove("open");
  if (rankingModalBackdropEl) rankingModalBackdropEl.classList.remove("open");
}

function enterAuthenticatedLobby(username, serverStats = null) {
  playerDisplayName = (username || "Jogador").trim().slice(0, 16) || "Jogador";
  const localData = loadLocalPlayerData(playerDisplayName);

  const serverWins = serverStats && typeof serverStats.matchWins === "number" ? serverStats.matchWins : null;
  matchWins = serverWins !== null ? Math.max(localData.matchWins, serverWins) : localData.matchWins;

  const skinIdToUse = (serverStats && serverStats.skinId) ? serverStats.skinId : localData.skinId;
  const hatToUse = (serverStats && typeof serverStats.hasConicalHat === "boolean")
    ? serverStats.hasConicalHat
    : localData.hasConicalHat;

  currentSkin = getSkinById(skinIdToUse);
  previewSkin = currentSkin;
  hasConicalHat = hatToUse;

  saveLocalPlayerData(playerDisplayName, {
    matchWins,
    skinId: currentSkin.id,
    hasConicalHat
  });

  isAuthenticated = true;
  gameStarted = true;
  lobbyReady = true;
  inMatch = false;

  if (startScreenEl) startScreenEl.classList.add("hidden");
  if (lobbyNameInputEl) lobbyNameInputEl.value = playerDisplayName;
  if (heroTitleNameEl) heroTitleNameEl.textContent = playerDisplayName;

  syncBodyPhaseClasses();
  syncHatVisuals();
  renderLobbySkins();
  updateLobbyConfigSummary();
  updateHudIdentity();
  resetPositions();

  if (socket && socket.readyState === WebSocket.OPEN) {
    sendWs({
      type: "profile_update",
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasConicalHat
    });
    sendWs({ type: "request_rooms" });
    sendWs({ type: "request_ranking" });
  }
}

function savePlayerProgress(syncServer = true) {
  if (!isAuthenticated) return;
  saveLocalPlayerData(playerDisplayName, {
    matchWins,
    skinId: currentSkin.id,
    hasConicalHat
  });
  updateHudIdentity();
  updateLobbyConfigSummary();
  if (syncServer && socket && socket.readyState === WebSocket.OPEN) {
    sendWs({
      type: "profile_update",
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasConicalHat,
      matchWins
    });
  }
}

function sendAuthRequest(mode, username, password) {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    setAuthFeedback("Sem conexão com o servidor. Tentando reconectar...");
    connectChatWs();
    return;
  }
  if (btnPlayStartEl) btnPlayStartEl.disabled = true;
  setAuthFeedback(mode === "register" ? "Criando conta..." : "Autenticando...", true);
  sendWs({
    type: mode === "register" ? "auth_register" : "auth_login",
    username,
    password
  });
}

if (startFormEl) {
  startFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const rawUser = (startNameInputEl ? startNameInputEl.value : "").trim();
    const rawPass = startPassInputEl ? startPassInputEl.value : "";

    if (rawUser.length < 2) {
      setAuthFeedback("Digite um usuário com pelo menos 2 caracteres.");
      if (startNameInputEl) startNameInputEl.focus();
      return;
    }
    if (rawPass.length < 4) {
      setAuthFeedback("Digite uma senha com pelo menos 4 caracteres.");
      if (startPassInputEl) startPassInputEl.focus();
      return;
    }

    ensureAudio();
    sendAuthRequest(authMode, rawUser, rawPass);
  });
}

if (btnLogoutEl) {
  btnLogoutEl.addEventListener("click", () => {
    saveAuthSession(null);
    authSession = null;
    if (startPassInputEl) startPassInputEl.value = "";
    setAuthFeedback("Você saiu da conta.", true);
    showStartScreen();
  });
}

function returnToLobbyShowcase() {
  inMatch = false;
  lobbyReady = isAuthenticated;
  matchOver = false;
  if (roundResetTimer) {
    clearTimeout(roundResetTimer);
    roundResetTimer = null;
  }
  syncBodyPhaseClasses();
  updateLobbyConfigSummary();
  updateHudIdentity();
  resetPositions();
  if (socket && socket.readyState === WebSocket.OPEN) {
    sendWs({ type: "leave_active_match" });
    sendWs({ type: "request_rooms" });
  }
}

function enterMatchArena(mapId, roundsCount, roomCode = null) {
  if (!isAuthenticated) return;
  if (mapId) currentMap = getMapById(mapId);
  if (roundsCount) totalRounds = Math.max(1, Math.min(8, Number(roundsCount) || 4));
  if (roomCode) myRoomCode = roomCode;

  currentRound = 1;
  myScore = 0;
  rivalScore = 0;
  matchOver = false;
  inMatch = true;
  lobbyReady = false;

  if (roomsModalBackdropEl) roomsModalBackdropEl.classList.remove("open");
  if (skinShopModalBackdropEl) skinShopModalBackdropEl.classList.remove("open");
  if (rankingModalBackdropEl) rankingModalBackdropEl.classList.remove("open");

  syncBodyPhaseClasses();
  updateHudIdentity();
  resetPositions();
  showBanner(`${currentMap.name.toUpperCase()}!`, `Round 1 de ${totalRounds} • Boa luta!`, 1600);
}

// ================= RANKING GLOBAL =================
let globalRankingData = [];

function getDemoRanking() {
  const base = [
    { name: "KuroDash", wins: 14, skinId: "violet_rat", hasConicalHat: true },
    { name: "AkiraSakura", wins: 11, skinId: "sakura_rat", hasConicalHat: true },
    { name: "SolAmber", wins: 8, skinId: "amber_rat", hasConicalHat: false },
    { name: "JadeRonin", wins: 5, skinId: "mint_rat", hasConicalHat: true },
    { name: "CrimsonFang", wins: 3, skinId: "crimson_rat", hasConicalHat: true }
  ];
  const mapByName = new Map();
  base.forEach((item) => mapByName.set(item.name.toLowerCase(), { ...item }));
  if (isAuthenticated) {
    const me = {
      name: playerDisplayName,
      wins: matchWins,
      skinId: currentSkin.id,
      hasConicalHat
    };
    mapByName.set(me.name.toLowerCase(), me);
  }
  return Array.from(mapByName.values()).sort((a, b) => b.wins - a.wins);
}

function renderRankingModal(list = null) {
  if (!rankingListContainerEl) return;
  const rows = Array.isArray(list) && list.length > 0
    ? [...list].sort((a, b) => (b.wins || 0) - (a.wins || 0))
    : (globalRankingData.length > 0 ? globalRankingData : getDemoRanking());

  rankingListContainerEl.innerHTML = "";
  rows.slice(0, 20).forEach((entry, idx) => {
    const pos = idx + 1;
    const skin = getSkinById(entry.skinId);
    const hatOn = entry.hasConicalHat !== undefined ? Boolean(entry.hasConicalHat) : true;
    const winsVal = Math.max(0, Number(entry.wins) || 0);

    const card = document.createElement("div");
    card.className = `ranking-row-card ${pos === 1 ? "rank-1" : pos === 2 ? "rank-2" : pos === 3 ? "rank-3" : ""}`;

    const left = document.createElement("div");
    left.className = "ranking-left-group";

    const posBadge = document.createElement("div");
    posBadge.className = "ranking-pos-badge";
    posBadge.textContent = pos === 1 ? "🥇" : pos === 2 ? "🥈" : pos === 3 ? "🥉" : `#${pos}`;

    const photoCanvas = document.createElement("canvas");
    photoCanvas.className = "ranking-char-photo";
    photoCanvas.width = 88;
    photoCanvas.height = 88;
    drawAvatarPortrait(photoCanvas, skin, hatOn);

    const infoWrap = document.createElement("div");
    infoWrap.style.minWidth = "0";

    const nameDiv = document.createElement("div");
    nameDiv.className = "ranking-player-name";
    nameDiv.textContent = entry.name || "Jogador";

    const subDiv = document.createElement("div");
    subDiv.className = "ranking-player-sub";
    subDiv.textContent = `${skin.name} • ${hatOn ? "Conical Hat" : "Sem Chapéu"}`;

    infoWrap.appendChild(nameDiv);
    infoWrap.appendChild(subDiv);

    left.appendChild(posBadge);
    left.appendChild(photoCanvas);
    left.appendChild(infoWrap);

    const winsBadge = document.createElement("div");
    winsBadge.className = "ranking-wins-badge";
    winsBadge.textContent = `${winsVal} ${winsVal === 1 ? "Vitória" : "Vitórias"}`;

    card.appendChild(left);
    card.appendChild(winsBadge);
    rankingListContainerEl.appendChild(card);
  });
}

function openRankingModal() {
  if (!isAuthenticated || !rankingModalBackdropEl) return;
  renderRankingModal();
  rankingModalBackdropEl.classList.add("open");
  if (socket && socket.readyState === WebSocket.OPEN) {
    sendWs({ type: "request_ranking" });
  }
}

function closeRankingModal() {
  if (rankingModalBackdropEl) rankingModalBackdropEl.classList.remove("open");
}

if (btnOpenRankingLobbyEl) btnOpenRankingLobbyEl.addEventListener("click", openRankingModal);
if (btnCloseRankingEl) btnCloseRankingEl.addEventListener("click", closeRankingModal);
if (btnRefreshRankingEl) {
  btnRefreshRankingEl.addEventListener("click", () => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      sendWs({ type: "request_ranking" });
    }
    renderRankingModal();
  });
}
if (rankingModalBackdropEl) {
  rankingModalBackdropEl.addEventListener("click", (e) => {
    if (e.target === rankingModalBackdropEl) closeRankingModal();
  });
}

// ================= CONTROLES DE SOM & NOME NO LOBBY =================
function updateSoundButtonLabel() {
  if (lobbyToggleSoundEl) {
    lobbyToggleSoundEl.textContent = soundEnabled ? "Som: On" : "Som: Off";
  }
}

if (lobbyToggleSoundEl) {
  lobbyToggleSoundEl.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) ensureAudio();
    updateSoundButtonLabel();
  });
}

if (lobbyNameInputEl) {
  const commitLobbyName = () => {
    if (!isAuthenticated) return;
    const clean = (lobbyNameInputEl.value || "").trim().slice(0, 16);
    playerDisplayName = clean || "Jogador";
    lobbyNameInputEl.value = playerDisplayName;
    if (heroTitleNameEl) heroTitleNameEl.textContent = playerDisplayName;
    savePlayerProgress(true);
  };
  lobbyNameInputEl.addEventListener("change", commitLobbyName);
  lobbyNameInputEl.addEventListener("blur", commitLobbyName);
  lobbyNameInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitLobbyName();
      lobbyNameInputEl.blur();
    }
  });
}

// ================= DESENHO DO PERSONAGEM & CHAPÉU CÔNICO =================
function drawRoundedRect(c, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + radius, y);
  c.arcTo(x + w, y, x + w, y + h, radius);
  c.arcTo(x + w, y + h, x, y + h, radius);
  c.arcTo(x, y + h, x, y, radius);
  c.arcTo(x, y, x + w, y, radius);
  c.closePath();
}

function drawCharacterSprite(c, skin, opts = {}) {
  const {
    earLift = 0,
    bambooSway = 0,
    facing = 1,
    strokeColor = "#ffffff",
    lineWidth = 2,
    showTail = false,
    tailWave = 0,
    conicalHat = true
  } = opts;

  c.save();
  c.scale(facing, 1);

  if (showTail) {
    c.strokeStyle = skin.ear;
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-10, 5);
    c.quadraticCurveTo(-20, 2 + tailWave, -24, -5 - tailWave * 0.6);
    c.stroke();
  }

  c.fillStyle = skin.body;
  c.strokeStyle = strokeColor;
  c.lineWidth = lineWidth;
  drawRoundedRect(c, -11, -9, 22, 20, 9);
  c.fill();
  c.stroke();

  c.fillStyle = skin.ear;
  c.beginPath();
  c.ellipse(-7, -11 - earLift * 0.45, 4.5, 6.2, -0.25, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.beginPath();
  c.ellipse(7, -11 - earLift * 0.45, 4.5, 6.2, 0.25, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = "#090d16";
  c.beginPath();
  c.arc(4.2, -1.5, 2.2, 0, Math.PI * 2);
  c.arc(-2.5, -1.5, 2.0, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = "#ffffff";
  c.beginPath();
  c.arc(4.9, -2.2, 0.85, 0, Math.PI * 2);
  c.arc(-1.8, -2.2, 0.75, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = "#fda4af";
  c.beginPath();
  c.arc(1.2, 1.5, 1.5, 0, Math.PI * 2);
  c.fill();

  if (conicalHat) {
    c.save();
    c.translate(0, -10.5);
    c.rotate(bambooSway * 0.04);

    c.fillStyle = skin.hatShade;
    c.strokeStyle = "#fef08a";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-21, 2);
    c.quadraticCurveTo(0, -15 + bambooSway * 0.5, 21, 2);
    c.quadraticCurveTo(0, 6.5, -21, 2);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = skin.hat;
    c.beginPath();
    c.moveTo(-18.5, 1.5);
    c.quadraticCurveTo(0, -13 + bambooSway * 0.5, 18.5, 1.5);
    c.quadraticCurveTo(0, 4.5, -18.5, 1.5);
    c.closePath();
    c.fill();

    c.strokeStyle = "rgba(255,255,255,0.45)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, -12 + bambooSway * 0.5);
    c.lineTo(-10, 1.5);
    c.moveTo(0, -12 + bambooSway * 0.5);
    c.lineTo(10, 1.5);
    c.stroke();

    c.restore();
  }

  c.restore();
}

function drawAvatarPortrait(targetCanvas, skin, equippedHat = hasConicalHat) {
  if (!targetCanvas) return;
  const ac = targetCanvas.getContext("2d");
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  ac.clearRect(0, 0, w, h);

  const bg = ac.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#10203d");
  bg.addColorStop(1, "#070d1a");
  ac.fillStyle = bg;
  ac.fillRect(0, 0, w, h);

  ac.save();
  ac.translate(w * 0.5, h * 0.58);
  const scale = Math.min(w, h) / 46;
  ac.scale(scale, scale);
  drawCharacterSprite(ac, skin, {
    earLift: 0.6,
    bambooSway: 0.4,
    facing: 1,
    strokeColor: "#ffffff",
    lineWidth: 1.8,
    showTail: false,
    conicalHat: equippedHat
  });
  ac.restore();
}

function drawHeroShowcaseCanvas(nowSec) {
  if (!heroPreviewCanvasEl) return;
  const hc = heroPreviewCanvasEl.getContext("2d");
  const w = heroPreviewCanvasEl.width;
  const h = heroPreviewCanvasEl.height;
  hc.clearRect(0, 0, w, h);

  const floatY = Math.sin(nowSec * 3.1) * 6;
  const earLift = Math.sin(nowSec * 4.4) * 2.2;
  const bambooSway = Math.sin(nowSec * 3.6) * 2.4;
  const tailWave = Math.sin(nowSec * 5.2) * 3.5;

  const glow = hc.createRadialGradient(w * 0.5, h * 0.56 + floatY, 8, w * 0.5, h * 0.56 + floatY, 68);
  glow.addColorStop(0, `${currentSkin.body}55`);
  glow.addColorStop(1, "rgba(56,189,248,0)");
  hc.fillStyle = glow;
  hc.beginPath();
  hc.arc(w * 0.5, h * 0.56 + floatY, 68, 0, Math.PI * 2);
  hc.fill();

  hc.save();
  hc.translate(w * 0.5, h * 0.56 + floatY);
  hc.scale(3.15, 3.15);
  drawCharacterSprite(hc, currentSkin, {
    earLift,
    bambooSway,
    facing: 1,
    strokeColor: "#ffffff",
    lineWidth: 1.7,
    showTail: true,
    tailWave,
    conicalHat: hasConicalHat
  });
  hc.restore();
}

function syncHatVisuals() {
  if (heroSkinLabelEl) {
    heroSkinLabelEl.textContent = getHeroCaptionText(currentSkin, hasConicalHat);
  }
  if (shopHatStatusCaptionEl) {
    shopHatStatusCaptionEl.textContent = `Status atual: ${getHatLabelText(hasConicalHat)}`;
  }
  if (shopHatBadgeEl) {
    shopHatBadgeEl.textContent = hasConicalHat ? "Equipado" : "Desequipado";
  }
  if (btnToggleConicalHatEl) {
    btnToggleConicalHatEl.textContent = hasConicalHat ? "Desequipar Chapéu" : "Equipar Chapéu";
    btnToggleConicalHatEl.classList.toggle("equipped", hasConicalHat);
    btnToggleConicalHatEl.classList.toggle("unequipped", !hasConicalHat);
  }
  drawAvatarPortrait(lobbyTopAvatarEl, currentSkin, hasConicalHat);
  drawAvatarPortrait(playerAvatarEl, currentSkin, hasConicalHat);
  drawAvatarPortrait(shopPreviewAvatarEl, previewSkin, hasConicalHat);
}

function renderLobbySkins() {
  if (!lobbySkinGridEl) return;
  lobbySkinGridEl.innerHTML = "";
  if (lobbySkinCountEl) lobbySkinCountEl.textContent = String(SKINS.length);

  SKINS.forEach((skin) => {
    const swatch = document.createElement("div");
    swatch.className = "lobby-skin-swatch" + (skin.id === currentSkin.id ? " equipped" : "");
    swatch.title = skin.name;

    const dot = document.createElement("span");
    dot.className = "color-dot";
    dot.style.background = skin.body;
    dot.style.boxShadow = `0 0 8px ${skin.body}`;
    swatch.appendChild(dot);

    lobbySkinGridEl.appendChild(swatch);
  });

  syncHatVisuals();
}

function updateHudIdentity() {
  if (uiPlayerNameEl) uiPlayerNameEl.textContent = playerDisplayName;
  if (heroTitleNameEl) heroTitleNameEl.textContent = playerDisplayName;
  if (lobbyNameInputEl && document.activeElement !== lobbyNameInputEl) {
    lobbyNameInputEl.value = playerDisplayName;
  }
  if (lobbyWinsChipEl) lobbyWinsChipEl.textContent = `Vitórias: ${matchWins}`;
  if (uiMatchWinsEl) uiMatchWinsEl.textContent = String(matchWins);
  if (uiModeBadgeEl) uiModeBadgeEl.textContent = `Round ${currentRound} / ${totalRounds}`;
  if (uiRoomCfgEl) uiRoomCfgEl.textContent = `${currentMap.shortName} • ${totalRounds}R`;
  if (uiScoreEl) uiScoreEl.textContent = `${myScore} - ${rivalScore}`;
  drawAvatarPortrait(playerAvatarEl, currentSkin, hasConicalHat);
  drawAvatarPortrait(lobbyTopAvatarEl, currentSkin, hasConicalHat);
}

// ================= MENU DE SALAS, ESPERA (STAGING) & CONVITES =================
let selectedMapId = "forest";
let selectedRounds = 4;
let roomHubTab = "create";

function updateLobbyConfigSummary() {
  const mapObj = getMapById(selectedMapId);
  if (lobbySelectedInfoEl) {
    lobbySelectedInfoEl.textContent = `${mapObj.name} • ${selectedRounds}R`;
  }
  if (lobbyRoomSummaryEl) {
    lobbyRoomSummaryEl.textContent = myRoomCode
      ? `Sala ${myRoomCode} • ${mapObj.shortName} (${selectedRounds}R)`
      : `Quarto • ${mapObj.name} (${selectedRounds}R)`;
  }
  if (heroSkinLabelEl) {
    heroSkinLabelEl.textContent = getHeroCaptionText(currentSkin, hasConicalHat);
  }
}

function renderRoomMapSelector() {
  if (!roomMapListEl) return;
  roomMapListEl.innerHTML = "";
  MAPS.forEach((m) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "map-option" +
      (m.hardcore ? " hardcore" : "") +
      (m.id === selectedMapId ? " selected" : "");
    btn.textContent = m.hardcore ? `🔥 ${m.name}` : m.name;
    btn.addEventListener("click", () => {
      selectedMapId = m.id;
      renderRoomMapSelector();
      updateLobbyConfigSummary();
    });
    roomMapListEl.appendChild(btn);
  });
}

function renderRoomRoundsSelector() {
  if (!roomRoundsListEl) return;
  roomRoundsListEl.innerHTML = "";
  for (let r = 1; r <= 8; r++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "round-chip" + (r === selectedRounds ? " selected" : "");
    btn.textContent = `${r}R`;
    btn.addEventListener("click", () => {
      selectedRounds = r;
      renderRoomRoundsSelector();
      updateLobbyConfigSummary();
    });
    roomRoundsListEl.appendChild(btn);
  }
}

function renderStagingRoomUI() {
  const hasRoom = Boolean(myRoomCode);
  if (panelStagingRoomEl) panelStagingRoomEl.style.display = hasRoom ? "block" : "none";
  if (!hasRoom) return;

  const mapObj = getMapById(myRoomMapId || selectedMapId);
  if (stagingRoomTitleEl) stagingRoomTitleEl.textContent = `Sala de Espera • ${myRoomCode}`;
  if (stagingRoomMetaEl) stagingRoomMetaEl.textContent = `${mapObj.name} • ${myRoomRounds || selectedRounds} Rounds`;

  if (stagingMembersGridEl) {
    stagingMembersGridEl.innerHTML = "";
    const members = Array.isArray(myRoomMembers) && myRoomMembers.length > 0
      ? myRoomMembers
      : [{ id: myClientId || "me", name: playerDisplayName, isHost: true }];

    for (let slot = 0; slot < 2; slot++) {
      const m = members[slot];
      const div = document.createElement("div");
      if (m) {
        div.className = "staging-slot";
        const isMe = (myClientId && m.id === myClientId) || (!myClientId && m.name === playerDisplayName);
        div.innerHTML = `
          <div>
            <div class="staging-member-name">${m.name}${isMe ? " (Você)" : ""}</div>
            <div class="staging-member-role">${m.isHost ? "Líder da Sala" : "Desafiante"}</div>
          </div>
          <span style="font-size:10px;color:#6ee7b7;font-weight:800;">PRONTO</span>
        `;
      } else {
        div.className = "staging-slot empty";
        div.textContent = "Aguardando 2º jogador...";
      }
      stagingMembersGridEl.appendChild(div);
    }
  }

  if (btnStartStagingMatchEl) {
    const amHost = !myRoomOwnerId || myRoomOwnerId === myClientId;
    btnStartStagingMatchEl.disabled = !amHost;
    btnStartStagingMatchEl.textContent = amHost
      ? (myRoomMembers.length >= 2 ? "Iniciar Partida Agora" : "Iniciar Partida (Aguardando Rival)")
      : "Aguardando o Líder Iniciar...";
  }

  renderInvitePlayersList(stagingInviteListEl);
}

function renderInvitePlayersList(container) {
  if (!container) return;
  container.innerHTML = "";
  const candidates = onlinePlayersList.filter((p) => {
    if (myClientId && p.id === myClientId) return false;
    if (!myClientId && p.name === playerDisplayName) return false;
    return true;
  });

  if (candidates.length === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "10.5px";
    empty.style.color = "#94a3b8";
    empty.style.padding = "4px 2px";
    empty.textContent = "Nenhum outro jogador online no momento.";
    container.appendChild(empty);
    return;
  }

  candidates.forEach((p) => {
    const row = document.createElement("div");
    row.className = "online-player-row";

    const info = document.createElement("div");
    info.innerHTML = `
      <div class="staging-member-name">${p.name}</div>
      <div class="staging-member-role">${p.inMatch ? "Em batalha" : (p.roomCode ? `Na sala ${p.roomCode}` : "No lobby")}</div>
    `;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "invite-btn";
    btn.textContent = "Convidar";
    btn.disabled = Boolean(p.inMatch);
    btn.addEventListener("click", () => {
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        appendChatMessage("Sistema", "Sem conexão com o servidor para enviar convite.", "sys");
        return;
      }
      if (!myRoomCode) {
        myRoomMapId = selectedMapId;
        myRoomRounds = selectedRounds;
        sendWs({
          type: "create_room",
          mapId: selectedMapId,
          rounds: selectedRounds
        });
      }
      sendWs({
        type: "invite_player",
        targetId: p.id,
        targetName: p.name,
        mapId: myRoomMapId || selectedMapId,
        rounds: myRoomRounds || selectedRounds
      });
      btn.textContent = "Enviado!";
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = "Convidar";
        btn.disabled = false;
      }, 2500);
      appendChatMessage("Sistema", `Convite enviado para ${p.name}.`, "sys");
    });

    row.appendChild(info);
    row.appendChild(btn);
    container.appendChild(row);
  });
}

function showInviteToast(invite) {
  pendingInvite = invite;
  if (!inviteToastEl) return;
  const mapObj = getMapById(invite.mapId);
  if (inviteToastTitleEl) {
    inviteToastTitleEl.textContent = `Convite de ${invite.fromName || "Jogador"}!`;
  }
  if (inviteToastSubEl) {
    inviteToastSubEl.textContent = `Arena: ${mapObj.name} • ${invite.rounds || 4} Rounds • Sala ${invite.roomCode || ""}`;
  }
  inviteToastEl.classList.add("show");
  if (inviteToastTimer) clearTimeout(inviteToastTimer);
  inviteToastTimer = setTimeout(() => {
    hideInviteToast();
  }, 15000);
}

function hideInviteToast() {
  pendingInvite = null;
  if (inviteToastEl) inviteToastEl.classList.remove("show");
  if (inviteToastTimer) {
    clearTimeout(inviteToastTimer);
    inviteToastTimer = null;
  }
}

if (btnAcceptInviteEl) {
  btnAcceptInviteEl.addEventListener("click", () => {
    if (!pendingInvite) return;
    const inv = pendingInvite;
    hideInviteToast();
    if (socket && socket.readyState === WebSocket.OPEN) {
      sendWs({
        type: "respond_invite",
        inviteId: inv.inviteId,
        fromId: inv.fromId,
        roomCode: inv.roomCode,
        accept: true
      });
      if (inv.roomCode) {
        sendWs({ type: "join_room", roomCode: inv.roomCode });
      }
    }
    selectedMapId = inv.mapId || selectedMapId;
    selectedRounds = inv.rounds || selectedRounds;
    myRoomCode = inv.roomCode || null;
    myRoomMapId = selectedMapId;
    myRoomRounds = selectedRounds;
    updateLobbyConfigSummary();
    openRoomsModal("create");
  });
}

if (btnDeclineInviteEl) {
  btnDeclineInviteEl.addEventListener("click", () => {
    if (pendingInvite && socket && socket.readyState === WebSocket.OPEN) {
      sendWs({
        type: "respond_invite",
        inviteId: pendingInvite.inviteId,
        fromId: pendingInvite.fromId,
        roomCode: pendingInvite.roomCode,
        accept: false
      });
    }
    hideInviteToast();
  });
}

function setRoomHubTab(tab) {
  roomHubTab = tab === "find" ? "find" : "create";
  if (tabCreateRoomEl) tabCreateRoomEl.classList.toggle("active", roomHubTab === "create");
  if (tabFindRoomEl) tabFindRoomEl.classList.toggle("active", roomHubTab === "find");
  if (panelCreateRoomEl) panelCreateRoomEl.style.display = roomHubTab === "create" ? "block" : "none";
  if (panelFindRoomEl) panelFindRoomEl.style.display = roomHubTab === "find" ? "block" : "none";
  renderStagingRoomUI();
  if (roomHubTab === "find") {
    renderPublicRoomsList();
    renderInvitePlayersList(findOnlinePlayersListEl);
    if (socket && socket.readyState === WebSocket.OPEN) {
      sendWs({ type: "request_rooms" });
    }
  }
}

function openRoomsModal(defaultTab = "create") {
  if (!isAuthenticated || !roomsModalBackdropEl) return;
  renderRoomMapSelector();
  renderRoomRoundsSelector();
  setRoomHubTab(defaultTab);
  roomsModalBackdropEl.classList.add("open");
}

function closeRoomsModal() {
  if (roomsModalBackdropEl) roomsModalBackdropEl.classList.remove("open");
}

function renderPublicRoomsList() {
  if (!publicRoomsListEl) return;
  const query = (roomSearchInputEl ? roomSearchInputEl.value : "").trim().toLowerCase();
  const filtered = publicRoomsList.filter((r) => {
    if (!query) return true;
    const mapObj = getMapById(r.mapId);
    const hay = `${r.code || ""} ${r.hostName || ""} ${mapObj.name || ""}`.toLowerCase();
    return hay.includes(query);
  });

  publicRoomsListEl.innerHTML = "";
  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "11px";
    empty.style.color = "#94a3b8";
    empty.style.textAlign = "center";
    empty.style.padding = "12px 6px";
    empty.textContent = publicRoomsList.length === 0
      ? "Nenhuma sala pública aberta no momento. Crie uma sala!"
      : "Nenhuma sala encontrada para esse filtro.";
    publicRoomsListEl.appendChild(empty);
    return;
  }

  filtered.forEach((r) => {
    const mapObj = getMapById(r.mapId);
    const item = document.createElement("div");
    item.className = "room-item";

    const left = document.createElement("div");
    const title = document.createElement("div");
    title.className = "room-item-title";
    title.textContent = `Sala ${r.code} • ${r.hostName || "Jogador"}`;

    const meta = document.createElement("div");
    meta.className = "room-item-meta";
    meta.textContent = `${mapObj.name} • ${r.rounds || 4} Rounds • ${r.playersCount || 1}/2`;

    left.appendChild(title);
    left.appendChild(meta);

    const joinBtn = document.createElement("button");
    joinBtn.type = "button";
    joinBtn.className = "join-room-btn";
    joinBtn.textContent = "Entrar";
    joinBtn.addEventListener("click", () => {
      selectedMapId = mapObj.id;
      selectedRounds = r.rounds || 4;
      myRoomCode = r.code;
      myRoomMapId = mapObj.id;
      myRoomRounds = selectedRounds;
      updateLobbyConfigSummary();
      if (socket && socket.readyState === WebSocket.OPEN) {
        sendWs({ type: "join_room", roomCode: r.code });
        sendWs({ type: "start_room_match", roomCode: r.code, mapId: mapObj.id, rounds: selectedRounds });
      }
      enterMatchArena(mapObj.id, selectedRounds, r.code);
    });

    item.appendChild(left);
    item.appendChild(joinBtn);
    publicRoomsListEl.appendChild(item);
  });
}

if (btnOpenRoomsModalEl) btnOpenRoomsModalEl.addEventListener("click", () => openRoomsModal("create"));
if (btnCloseRoomsModalEl) btnCloseRoomsModalEl.addEventListener("click", closeRoomsModal);
if (tabCreateRoomEl) tabCreateRoomEl.addEventListener("click", () => setRoomHubTab("create"));
if (tabFindRoomEl) tabFindRoomEl.addEventListener("click", () => setRoomHubTab("find"));
if (roomSearchInputEl) roomSearchInputEl.addEventListener("input", renderPublicRoomsList);
if (btnRefreshRoomsEl) {
  btnRefreshRoomsEl.addEventListener("click", () => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      sendWs({ type: "request_rooms" });
    }
    renderPublicRoomsList();
    renderInvitePlayersList(findOnlinePlayersListEl);
  });
}
if (roomsModalBackdropEl) {
  roomsModalBackdropEl.addEventListener("click", (e) => {
    if (e.target === roomsModalBackdropEl) closeRoomsModal();
  });
}

if (btnStartRoomFightEl) {
  btnStartRoomFightEl.addEventListener("click", () => {
    ensureAudio();
    const localCode = myRoomCode || ("R" + Math.floor(1000 + Math.random() * 9000));
    myRoomCode = localCode;
    myRoomOwnerId = myClientId || "me";
    myRoomMapId = selectedMapId;
    myRoomRounds = selectedRounds;
    myRoomMembers = [{ id: myClientId || "me", name: playerDisplayName, isHost: true }];

    updateLobbyConfigSummary();
    renderStagingRoomUI();

    if (socket && socket.readyState === WebSocket.OPEN) {
      sendWs({
        type: "create_room",
        code: localCode,
        mapId: selectedMapId,
        rounds: selectedRounds
      });
    }
    appendChatMessage("Sistema", `Sala ${localCode} aberta em espera (${getMapById(selectedMapId).name}, ${selectedRounds}R). Convide um jogador ou inicie!`, "sys");
  });
}

if (btnLeaveStagingRoomEl) {
  btnLeaveStagingRoomEl.addEventListener("click", () => {
    if (socket && socket.readyState === WebSocket.OPEN && myRoomCode) {
      sendWs({ type: "leave_room", roomCode: myRoomCode });
    }
    myRoomCode = null;
    myRoomOwnerId = null;
    myRoomMembers = [];
    updateLobbyConfigSummary();
    renderStagingRoomUI();
  });
}

if (btnStartStagingMatchEl) {
  btnStartStagingMatchEl.addEventListener("click", () => {
    ensureAudio();
    const mapToUse = myRoomMapId || selectedMapId;
    const roundsToUse = myRoomRounds || selectedRounds;
    if (socket && socket.readyState === WebSocket.OPEN) {
      sendWs({
        type: "start_room_match",
        roomCode: myRoomCode,
        mapId: mapToUse,
        rounds: roundsToUse
      });
    }
    enterMatchArena(mapToUse, roundsToUse, myRoomCode);
  });
}

// ================= BOTÕES DO HUD EM BATALHA =================
function renderHudButtons() {
  if (!hudButtonsEl) return;
  hudButtonsEl.innerHTML = "";

  const btnLobby = document.createElement("button");
  btnLobby.type = "button";
  btnLobby.className = "ui-btn";
  btnLobby.textContent = "Lobby";
  btnLobby.addEventListener("click", returnToLobbyShowcase);

  const btnReset = document.createElement("button");
  btnReset.type = "button";
  btnReset.className = "ui-btn";
  btnReset.textContent = "Reiniciar";
  btnReset.addEventListener("click", () => {
    currentRound = 1;
    myScore = 0;
    rivalScore = 0;
    matchOver = false;
    updateHudIdentity();
    resetPositions();
    showBanner("PARTIDA REINICIADA!", `Round 1 de ${totalRounds}`, 1200);
  });

  hudButtonsEl.appendChild(btnLobby);
  hudButtonsEl.appendChild(btnReset);
}
renderHudButtons();

// ================= BANNER CENTRAL =================
const bannerEl = document.getElementById("duel-banner");
const bannerTitleEl = document.getElementById("banner-title");
const bannerSubEl = document.getElementById("banner-sub");
let bannerTimer = null;

function showBanner(title, sub, duration = 1700) {
  if (!bannerEl || !bannerTitleEl || !bannerSubEl) return;
  bannerTitleEl.textContent = title;
  bannerSubEl.textContent = sub;
  bannerEl.classList.add("show");
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    bannerEl.classList.remove("show");
  }, duration);
}

// ================= CHAT & WEBSOCKET MULTIPLAYER =================
function appendChatMessage(sender, text, kind = "rival") {
  if (!chatMessagesEl) return;
  const line = document.createElement("div");
  line.className = "chat-line";

  const tag = document.createElement("span");
  tag.className = kind === "sys" ? "tag-sys" : (kind === "you" ? "tag-you" : "tag-rival");
  tag.textContent = `${sender}: `;

  const body = document.createTextNode(text);
  line.appendChild(tag);
  line.appendChild(body);
  chatMessagesEl.appendChild(line);

  while (chatMessagesEl.children.length > 40) {
    chatMessagesEl.removeChild(chatMessagesEl.firstChild);
  }
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

if (btnToggleChatEl && chatDockEl) {
  btnToggleChatEl.addEventListener("click", () => {
    const isMin = chatDockEl.classList.toggle("minimized");
    btnToggleChatEl.textContent = isMin ? "+" : "—";
  });
}

let socket = null;
let reconnectTimer = null;
let lastStateSentAt = 0;

const remotePlayers = new Map();

function sendWs(payload) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    try {
      socket.send(JSON.stringify(payload));
    } catch (e) {}
  }
}

function syncRivalHudFromRemote() {
  const entries = Array.from(remotePlayers.values());
  if (entries.length > 0) {
    const r = entries[0];
    if (uiRivalNameEl) uiRivalNameEl.textContent = r.name || "Rival";
    drawAvatarPortrait(rivalAvatarEl, getSkinById(r.skinId), r.hasConicalHat !== undefined ? r.hasConicalHat : true);
  } else {
    if (uiRivalNameEl) uiRivalNameEl.textContent = "Aguardando";
    drawAvatarPortrait(rivalAvatarEl, SKINS[1], true);
  }
}

function handleServerMessage(raw) {
  let msg = null;
  try {
    msg = JSON.parse(raw);
  } catch (e) {
    return;
  }
  if (!msg || !msg.type) return;

  if (msg.type === "welcome") {
    if (msg.clientId) myClientId = msg.clientId;
    if (authSession && authSession.username && authSession.token && !isAuthenticated) {
      sendWs({
        type: "auth_session",
        username: authSession.username,
        token: authSession.token
      });
    } else if (isAuthenticated) {
      sendWs({
        type: "profile_update",
        name: playerDisplayName,
        skinId: currentSkin.id,
        hasConicalHat,
        matchWins
      });
      sendWs({ type: "request_rooms" });
      sendWs({ type: "request_ranking" });
    }
    return;
  }

  if (msg.type === "auth_ok") {
    if (btnPlayStartEl) btnPlayStartEl.disabled = false;
    const uname = msg.username || (startNameInputEl ? startNameInputEl.value.trim() : playerDisplayName);
    if (msg.token) {
      authSession = { username: uname, token: msg.token };
      saveAuthSession(authSession);
    }
    setAuthFeedback("Acesso autorizado!", true);
    enterAuthenticatedLobby(uname, msg.stats || null);
    return;
  }

  if (msg.type === "auth_error") {
    if (btnPlayStartEl) btnPlayStartEl.disabled = false;
    if (msg.invalidSession) {
      saveAuthSession(null);
      authSession = null;
    }
    setAuthFeedback(msg.message || "Usuário ou senha inválidos.", false);
    return;
  }

  if (msg.type === "ranking_update" || msg.type === "ranking_list") {
    if (Array.isArray(msg.ranking)) {
      globalRankingData = msg.ranking;
      renderRankingModal(globalRankingData);
    }
    return;
  }

  if (msg.type === "online_players") {
    if (Array.isArray(msg.players)) {
      onlinePlayersList = msg.players;
      renderInvitePlayersList(stagingInviteListEl);
      renderInvitePlayersList(findOnlinePlayersListEl);
    }
    return;
  }

  if (msg.type === "room_invite") {
    showInviteToast(msg);
    appendChatMessage("Sistema", `${msg.fromName || "Jogador"} convidou você para a sala ${msg.roomCode || ""}.`, "sys");
    return;
  }

  if (msg.type === "invite_declined") {
    appendChatMessage("Sistema", `${msg.byName || "Jogador"} recusou o convite da sala.`, "sys");
    return;
  }

  if (msg.type === "room_joined" || msg.type === "room_state") {
    myRoomCode = msg.code || msg.roomCode || myRoomCode;
    myRoomOwnerId = msg.ownerId || myRoomOwnerId;
    if (msg.mapId) {
      myRoomMapId = msg.mapId;
      selectedMapId = msg.mapId;
    }
    if (msg.rounds) {
      myRoomRounds = msg.rounds;
      selectedRounds = msg.rounds;
    }
    if (Array.isArray(msg.members)) {
      myRoomMembers = msg.members;
    }
    updateLobbyConfigSummary();
    renderStagingRoomUI();
    return;
  }

  if (msg.type === "room_left") {
    myRoomCode = null;
    myRoomOwnerId = null;
    myRoomMembers = [];
    updateLobbyConfigSummary();
    renderStagingRoomUI();
    return;
  }

  if (msg.type === "match_start") {
    const mId = msg.mapId || myRoomMapId || selectedMapId;
    const rnds = msg.rounds || myRoomRounds || selectedRounds;
    enterMatchArena(mId, rnds, msg.roomCode || myRoomCode);
    return;
  }

  if (msg.type === "rooms_list") {
    publicRoomsList = Array.isArray(msg.rooms) ? msg.rooms : [];
    renderPublicRoomsList();
    return;
  }

  if (msg.type === "chat") {
    const sender = msg.sender || "Jogador";
    const text = String(msg.text || "").slice(0, 140);
    if (!text) return;
    const isSelf = Boolean(myClientId && msg.senderId && msg.senderId === myClientId);
    appendChatMessage(sender, text, isSelf ? "you" : "rival");
    return;
  }

  if (msg.type === "player_state") {
    if (!msg.id || (myClientId && msg.id === myClientId)) return;
    remotePlayers.set(msg.id, {
      id: msg.id,
      name: msg.name || "Rival",
      skinId: msg.skinId || "sakura_rat",
      hasConicalHat: msg.hasConicalHat !== undefined ? Boolean(msg.hasConicalHat) : true,
      x: Number(msg.x) || 500,
      y: Number(msg.y) || 250,
      vx: Number(msg.vx) || 0,
      vy: Number(msg.vy) || 0,
      facing: msg.facing === -1 ? -1 : 1,
      dashing: Boolean(msg.dashing),
      lastSeen: performance.now()
    });
    syncRivalHudFromRemote();
    return;
  }

  if (msg.type === "player_left") {
    if (msg.id) {
      remotePlayers.delete(msg.id);
      syncRivalHudFromRemote();
    }
    return;
  }

  if (msg.type === "round_ko") {
    if (!inMatch || matchOver) return;
    if (msg.victimId && myClientId && msg.victimId === myClientId) {
      handleRoundOutcome(false, "Você foi derrubado!");
    } else {
      handleRoundOutcome(true, "Rival derrubado!");
    }
  }
}

function connectChatWs() {
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }
  if (uiChatStatusEl) uiChatStatusEl.textContent = "Conectando...";

  try {
    socket = new WebSocket(wsUrl);
  } catch (e) {
    if (uiChatStatusEl) uiChatStatusEl.textContent = "Offline";
    scheduleReconnect();
    return;
  }

  socket.addEventListener("open", () => {
    if (uiChatStatusEl) uiChatStatusEl.textContent = "Online";
    if (btnPlayStartEl && !isAuthenticated) btnPlayStartEl.disabled = false;
    appendChatMessage("Sistema", "Conectado ao servidor ELDASH.", "sys");

    if (authSession && authSession.username && authSession.token && !isAuthenticated) {
      sendWs({
        type: "auth_session",
        username: authSession.username,
        token: authSession.token
      });
    } else if (isAuthenticated) {
      sendWs({
        type: "profile_update",
        name: playerDisplayName,
        skinId: currentSkin.id,
        hasConicalHat,
        matchWins
      });
      sendWs({ type: "request_rooms" });
      sendWs({ type: "request_ranking" });
    }
  });

  socket.addEventListener("message", (event) => {
    handleServerMessage(event.data);
  });

  socket.addEventListener("close", () => {
    if (uiChatStatusEl) uiChatStatusEl.textContent = "Reconectando...";
    remotePlayers.clear();
    syncRivalHudFromRemote();
    scheduleReconnect();
  });

  socket.addEventListener("error", () => {
    if (uiChatStatusEl) uiChatStatusEl.textContent = "Sem sinal";
  });
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectChatWs();
  }, 2600);
}

if (chatFormEl && chatInputEl) {
  chatFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = chatInputEl.value.trim();
    if (!text) return;
    chatInputEl.value = "";

    if (socket && socket.readyState === WebSocket.OPEN) {
      sendWs({
        type: "chat",
        sender: playerDisplayName,
        text
      });
    } else {
      appendChatMessage(playerDisplayName, text, "you");
      appendChatMessage("Sistema", "Mensagem local (servidor offline).", "sys");
    }
  });
}

// ================= FÍSICA, MOVIMENTAÇÃO, DASH & DOUBLE JUMP =================
const WORLD_W = 960;
const WORLD_H = 540;
let viewScale = 1;
let viewOffsetX = 0;
let viewOffsetY = 0;

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  viewScale = Math.min(w / WORLD_W, h / WORLD_H);
  viewOffsetX = (w - WORLD_W * viewScale) * 0.5;
  viewOffsetY = (h - WORLD_H * viewScale) * 0.5;
}
window.addEventListener("resize", resizeCanvas);
window.addEventListener("orientationchange", () => setTimeout(resizeCanvas, 120));
resizeCanvas();

const player = {
  x: 180,
  y: 260,
  vx: 0,
  vy: 0,
  r: 15,
  facing: 1,
  onGround: false,
  dropThroughTimer: 0,
  jumpsUsed: 0,
  maxJumps: 2,
  jumpCharges: 2,
  maxJumpCharges: 2,
  jumpRechargeTimer: 0,
  jumpRechargeDuration: 15.0,
  dashCharges: 2,
  maxDashCharges: 2,
  dashRechargeTimer: 0,
  dashRechargeDuration: 10.0,
  dashTimer: 0,
  dashCooldown: 0,
  bounces: 0,
  knockbackTimer: 0,
  invulnTimer: 0
};

const particles = [];
function spawnParticles(x, y, color, count = 8, speed = 150) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (0.35 + Math.random() * 0.85) * speed;
    particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 40,
      life: 0.28 + Math.random() * 0.25,
      maxLife: 0.53,
      size: 2.5 + Math.random() * 3,
      color
    });
  }
}

function resetPositions() {
  const sp = currentMap.spawnA || { x: 180, y: 260 };
  player.x = sp.x;
  player.y = sp.y;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.onGround = false;
  player.dropThroughTimer = 0;
  player.jumpsUsed = 0;
  player.jumpCharges = player.maxJumpCharges;
  player.jumpRechargeTimer = 0;
  player.dashCharges = player.maxDashCharges;
  player.dashRechargeTimer = 0;
  player.dashTimer = 0;
  player.dashCooldown = 0;
  player.bounces = 0;
  player.knockbackTimer = 0;
  player.invulnTimer = 0.6;
}

function handleRoundOutcome(wonRound, reasonText) {
  if (matchOver) return;
  matchOver = true;

  if (wonRound) {
    myScore += 1;
    sfxWin();
  } else {
    rivalScore += 1;
    sfxLose();
  }
  updateHudIdentity();

  const neededWins = Math.floor(totalRounds / 2) + 1;
  const finishedMatch = myScore >= neededWins || rivalScore >= neededWins || currentRound >= totalRounds;

  if (finishedMatch) {
    const wonMatch = myScore > rivalScore;
    if (wonMatch) {
      matchWins += 1;
      savePlayerProgress(true);
      showBanner("VITÓRIA NA LUTA!", `Placar final ${myScore} - ${rivalScore} • +1 Vitória!`, 2400);
    } else {
      showBanner("DERROTA NA LUTA", `Placar final ${myScore} - ${rivalScore}`, 2400);
    }
    roundResetTimer = setTimeout(() => {
      currentRound = 1;
      myScore = 0;
      rivalScore = 0;
      matchOver = false;
      updateHudIdentity();
      resetPositions();
    }, 2500);
  } else {
    showBanner(wonRound ? "PONTO SEU!" : "PONTO DO RIVAL", `${reasonText} • Placar ${myScore} - ${rivalScore}`, 1600);
    roundResetTimer = setTimeout(() => {
      currentRound += 1;
      matchOver = false;
      updateHudIdentity();
      resetPositions();
    }, 1700);
  }
}

const inputState = {
  left: false,
  right: false,
  down: false
};

function triggerJumpAction() {
  if (!inMatch || matchOver) return;
  ensureAudio();

  if (player.onGround) {
    player.vy = -520;
    player.onGround = false;
    player.jumpsUsed = 1;
    sfxJump(false);
    spawnParticles(player.x, player.y + player.r, currentSkin.ear, 6, 110);
    return;
  }

  if (player.jumpsUsed < player.maxJumps && player.jumpCharges > 0) {
    player.vy = -540;
    player.jumpsUsed += 1;
    player.jumpCharges -= 1;
    if (player.jumpRechargeTimer <= 0) {
      player.jumpRechargeTimer = player.jumpRechargeDuration;
    }
    sfxJump(true);
    spawnParticles(player.x, player.y + player.r, "#fde047", 11, 160);
  }
}

function triggerDashAction() {
  if (!inMatch || matchOver) return;
  ensureAudio();

  if (player.dashCharges > 0 && player.dashCooldown <= 0) {
    player.dashCharges -= 1;
    if (player.dashRechargeTimer <= 0) {
      player.dashRechargeTimer = player.dashRechargeDuration;
    }
    player.dashTimer = 0.17;
    player.dashCooldown = 0.24;
    const dir = inputState.left ? -1 : (inputState.right ? 1 : player.facing);
    player.facing = dir;
    player.vx = dir * 780;
    player.vy = -45;
    sfxDash();
    spawnParticles(player.x, player.y, currentSkin.body, 12, 190);
  }
}

window.addEventListener("keydown", (e) => {
  if (!inMatch) return;
  const tag = document.activeElement ? document.activeElement.tagName : "";
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if (e.code === "ArrowLeft" || e.code === "KeyA") {
    inputState.left = true;
    player.facing = -1;
  } else if (e.code === "ArrowRight" || e.code === "KeyD") {
    inputState.right = true;
    player.facing = 1;
  } else if (e.code === "ArrowDown" || e.code === "KeyS") {
    inputState.down = true;
    if (player.onGround) {
      player.dropThroughTimer = 0.18;
      player.onGround = false;
    }
  } else if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    if (!e.repeat) triggerJumpAction();
  } else if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyK" || e.code === "KeyX") {
    e.preventDefault();
    if (!e.repeat) triggerDashAction();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") inputState.left = false;
  if (e.code === "ArrowRight" || e.code === "KeyD") inputState.right = false;
  if (e.code === "ArrowDown" || e.code === "KeyS") inputState.down = false;
});

function bindTouchHold(btnId, onPress, onRelease) {
  const el = document.getElementById(btnId);
  if (!el) return;
  const down = (e) => {
    e.preventDefault();
    el.classList.add("pressed");
    onPress();
  };
  const up = (e) => {
    e.preventDefault();
    el.classList.remove("pressed");
    if (onRelease) onRelease();
  };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("pointerleave", up);
}

bindTouchHold(
  "btn-left",
  () => { inputState.left = true; player.facing = -1; },
  () => { inputState.left = false; }
);
bindTouchHold(
  "btn-right",
  () => { inputState.right = true; player.facing = 1; },
  () => { inputState.right = false; }
);
bindTouchHold("btn-jump", triggerJumpAction, null);
bindTouchHold("btn-dash", triggerDashAction, null);

const dashFillEl = document.getElementById("dash-fill");
const jumpSpecialFillEl = document.getElementById("jump-special-fill");
const uiDashTxtEl = document.getElementById("ui-dash-txt");
const uiJumpTxtEl = document.getElementById("ui-jump-txt");
const uiBouncesEl = document.getElementById("ui-bounces");
const btnDashEl = document.getElementById("btn-dash");
const btnJumpEl = document.getElementById("btn-jump");
const dashCooldownLabelEl = document.getElementById("dash-cooldown-label");
const jumpCooldownLabelEl = document.getElementById("jump-cooldown-label");

function updateCooldownHud() {
  const dashPct = player.dashCharges === player.maxDashCharges
    ? 100
    : Math.max(0, Math.min(100, (1 - player.dashRechargeTimer / player.dashRechargeDuration) * 100));
  if (dashFillEl) dashFillEl.style.width = `${dashPct}%`;
  if (uiDashTxtEl) {
    uiDashTxtEl.textContent = player.dashCharges > 0
      ? `${player.dashCharges}X Pronto!`
      : `${player.dashRechargeTimer.toFixed(1)}s`;
  }
  if (btnDashEl) {
    btnDashEl.classList.toggle("special-ready", player.dashCharges > 0);
    btnDashEl.classList.toggle("cooling", player.dashCharges === 0);
  }
  if (dashCooldownLabelEl) {
    dashCooldownLabelEl.textContent = player.dashCharges > 0
      ? `${player.dashCharges}X DASH`
      : `${player.dashRechargeTimer.toFixed(1)}s`;
  }

  const jumpPct = player.jumpCharges === player.maxJumpCharges
    ? 100
    : Math.max(0, Math.min(100, (1 - player.jumpRechargeTimer / player.jumpRechargeDuration) * 100));
  if (jumpSpecialFillEl) jumpSpecialFillEl.style.width = `${jumpPct}%`;
  if (uiJumpTxtEl) {
    uiJumpTxtEl.textContent = player.jumpCharges > 0
      ? `${player.jumpCharges}X Pronto!`
      : `${player.jumpRechargeTimer.toFixed(1)}s`;
  }
  if (btnJumpEl) {
    btnJumpEl.classList.toggle("special-ready", player.jumpCharges > 0);
    btnJumpEl.classList.toggle("cooling", player.jumpCharges === 0);
  }
  if (jumpCooldownLabelEl) {
    jumpCooldownLabelEl.textContent = player.jumpCharges > 0
      ? `${player.jumpCharges}X PULO`
      : `${player.jumpRechargeTimer.toFixed(1)}s`;
  }

  if (uiBouncesEl) uiBouncesEl.textContent = String(player.bounces);
}

function updatePhysics(dt, nowMs) {
  if (player.dashCharges < player.maxDashCharges) {
    player.dashRechargeTimer -= dt;
    if (player.dashRechargeTimer <= 0) {
      player.dashCharges += 1;
      player.dashRechargeTimer = player.dashCharges < player.maxDashCharges
        ? player.dashRechargeDuration
        : 0;
    }
  }

  if (player.jumpCharges < player.maxJumpCharges) {
    player.jumpRechargeTimer -= dt;
    if (player.jumpRechargeTimer <= 0) {
      player.jumpCharges += 1;
      player.jumpRechargeTimer = player.jumpCharges < player.maxJumpCharges
        ? player.jumpRechargeDuration
        : 0;
    }
  }

  if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  if (player.dropThroughTimer > 0) player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);

  if (inMatch && !matchOver) {
    if (player.dashTimer > 0) {
      player.dashTimer = Math.max(0, player.dashTimer - dt);
    } else if (player.knockbackTimer > 0) {
      player.knockbackTimer = Math.max(0, player.knockbackTimer - dt);
    } else {
      const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
      const targetVx = moveDir * 315;
      const accel = player.onGround ? 2600 : 1700;
      if (player.vx < targetVx) {
        player.vx = Math.min(targetVx, player.vx + accel * dt);
      } else if (player.vx > targetVx) {
        player.vx = Math.max(targetVx, player.vx - accel * dt);
      }
      if (moveDir !== 0) player.facing = moveDir;
    }

    const gravity = currentMap.hardcore ? 1480 : 1320;
    player.vy = Math.min(860, player.vy + gravity * dt);

    const prevY = player.y;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    if (player.x - player.r < 24) {
      player.x = 24 + player.r;
      if (player.vx < -140) {
        player.vx = Math.abs(player.vx) * 0.65;
        player.bounces += 1;
        sfxBounce();
      } else {
        player.vx = 0;
      }
    } else if (player.x + player.r > WORLD_W - 24) {
      player.x = WORLD_W - 24 - player.r;
      if (player.vx > 140) {
        player.vx = -Math.abs(player.vx) * 0.65;
        player.bounces += 1;
        sfxBounce();
      } else {
        player.vx = 0;
      }
    }

    let landed = false;
    if (player.vy >= 0 && player.dropThroughTimer <= 0) {
      for (const plat of currentMap.platforms) {
        const withinX = player.x + player.r * 0.75 >= plat.x && player.x - player.r * 0.75 <= plat.x + plat.w;
        const prevBottom = prevY + player.r;
        const currBottom = player.y + player.r;
        if (withinX && prevBottom <= plat.y + 8 && currBottom >= plat.y) {
          player.y = plat.y - player.r;
          player.vy = 0;
          landed = true;
          player.jumpsUsed = 0;
          break;
        }
      }
    }
    player.onGround = landed;

    for (const [id, rp] of remotePlayers.entries()) {
      if (nowMs - rp.lastSeen > 5000) {
        remotePlayers.delete(id);
        continue;
      }
      const dx = player.x - rp.x;
      const dy = player.y - rp.y;
      const dist = Math.hypot(dx, dy);
      const minDist = player.r + 15;
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        player.x += nx * overlap;
        player.y += ny * overlap;

        const isAttacking = player.dashTimer > 0;
        const kbSpeed = isAttacking ? 560 : 320;
        player.vx = nx * kbSpeed + (nx >= 0 ? 120 : -120);
        player.vy = Math.min(player.vy, -240);
        player.knockbackTimer = 0.16;
        player.bounces += 1;
        sfxHit(isAttacking);
        spawnParticles((player.x + rp.x) * 0.5, (player.y + rp.y) * 0.5, "#fde047", 9, 170);
      }
    }

    if (player.y - player.r > WORLD_H + 35) {
      handleRoundOutcome(false, "Você caiu fora da arena!");
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
  }

  if (isAuthenticated && socket && socket.readyState === WebSocket.OPEN && nowMs - lastStateSentAt >= 65) {
    lastStateSentAt = nowMs;
    sendWs({
      type: "player_state",
      name: playerDisplayName,
      skinId: currentSkin.id,
      hasConicalHat,
      x: Math.round(player.x),
      y: Math.round(player.y),
      vx: Math.round(player.vx),
      vy: Math.round(player.vy),
      facing: player.facing,
      dashing: player.dashTimer > 0,
      inMatch
    });
  }
}

// ================= RENDERIZAÇÃO DO CANVAS =================
function renderScene(nowSec) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx.clearRect(0, 0, w, h);

  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, currentMap.bgTop);
  bgGrad.addColorStop(1, currentMap.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(viewOffsetX, viewOffsetY);
  ctx.scale(viewScale, viewScale);

  ctx.strokeStyle = `${currentMap.platformStroke}14`;
  ctx.lineWidth = 1;
  for (let gx = 40; gx < WORLD_W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, WORLD_H);
    ctx.stroke();
  }
  for (let gy = 40; gy < WORLD_H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(WORLD_W, gy);
    ctx.stroke();
  }

  for (const plat of currentMap.platforms) {
    ctx.save();
    ctx.fillStyle = currentMap.platformFill;
    ctx.strokeStyle = plat.oneWay ? currentMap.accent : currentMap.platformStroke;
    ctx.lineWidth = plat.oneWay ? 2 : 2.5;
    drawRoundedRect(ctx, plat.x, plat.y, plat.w, plat.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `${currentMap.accent}55`;
    drawRoundedRect(ctx, plat.x + 3, plat.y + 1, plat.w - 6, 3, 2);
    ctx.fill();
    ctx.restore();
  }

  for (const rp of remotePlayers.values()) {
    const rSkin = getSkinById(rp.skinId);
    const rHat = rp.hasConicalHat !== undefined ? rp.hasConicalHat : true;
    ctx.save();
    ctx.translate(rp.x, rp.y);
    drawCharacterSprite(ctx, rSkin, {
      earLift: Math.sin(nowSec * 6 + rp.x * 0.02) * 1.4,
      bambooSway: Math.sin(nowSec * 4.5 + rp.y * 0.02) * 1.5,
      facing: rp.facing,
      strokeColor: "#f472b6",
      lineWidth: 2,
      showTail: true,
      tailWave: Math.sin(nowSec * 7) * 3,
      conicalHat: rHat
    });
    ctx.font = "700 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f9a8d4";
    ctx.fillText(rp.name || "Rival", 0, -24);
    ctx.restore();
  }

  if (inMatch) {
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.invulnTimer > 0 && Math.floor(nowSec * 16) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }
    drawCharacterSprite(ctx, currentSkin, {
      earLift: Math.sin(nowSec * 7) * 1.6,
      bambooSway: Math.sin(nowSec * 5) * 1.8,
      facing: player.facing,
      strokeColor: "#ffffff",
      lineWidth: 2,
      showTail: true,
      tailWave: Math.sin(nowSec * 8) * 3.2,
      conicalHat: hasConicalHat
    });
    ctx.restore();
  }

  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  if (lobbyReady && !inMatch) {
    drawHeroShowcaseCanvas(nowSec);
  }
}

// ================= LOOP PRINCIPAL =================
let lastFrameTime = performance.now();

function gameLoop(nowMs) {
  const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameTime) / 1000));
  lastFrameTime = nowMs;

  updatePhysics(dt, nowMs);
  updateCooldownHud();
  renderScene(nowMs / 1000);

  requestAnimationFrame(gameLoop);
}

// ================= INICIALIZAÇÃO =================
setAuthMode("login");
updateSoundButtonLabel();
renderRoomMapSelector();
renderRoomRoundsSelector();
renderLobbySkins();
updateLobbyConfigSummary();
updateHudIdentity();
resetPositions();
connectChatWs();

if (authSession && authSession.username) {
  if (startNameInputEl) startNameInputEl.value = authSession.username;
  setAuthFeedback(`Sessão salva para ${authSession.username}. Entrando...`, true);
}

requestAnimationFrame(gameLoop);
```[cite: 9]
