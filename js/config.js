/* ================= CONFIGURAÇÕES, ESTADO GLOBAL & UTILITÁRIOS ================= */
const AUTH_TOKEN_KEY = 'eldash_auth_token';

function getServerHttpBase() {
  const proto = window.location.protocol === 'https:' ? 'https:' : 'http:';
  const host = window.location.hostname || 'localhost';
  const port = window.location.protocol === 'https:' ? '' : ':3000';
  return `${proto}//${host}${port}`;
}

const API_BASE = getServerHttpBase();

function resolveApiBaseUrl() {
  try {
    if (typeof API_BASE === 'string' && API_BASE.trim()) {
      return API_BASE.trim().replace(/\/+$/, '');
    }
  } catch (e) {}
  return window.location.origin;
}

function getServerWsUrl() {
  const apiUrl = resolveApiBaseUrl();
  try {
    const parsed = new URL(apiUrl);
    const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProto}//${parsed.host}`;
  } catch (e) {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname || 'localhost';
    const port = window.location.protocol === 'https:' ? '' : ':3000';
    return `${wsProto}//${host}${port}`;
  }
}

const WS_URL = getServerWsUrl();

function isMobileDevice() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
         (navigator.maxTouchPoints > 1 && Math.min(window.innerWidth, window.innerHeight) < 820);
}

function parseClientBoolean(value, fallback = true) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
  }
  if (typeof value === 'string') {
    const norm = value.trim().toLowerCase();
    if (norm === 'true' || norm === '1' || norm === 't') return true;
    if (norm === 'false' || norm === '0' || norm === 'f') return false;
  }
  return fallback;
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

const STATE_SEND_INTERVAL = isMobileDevice() ? 50 : 33;
const MAX_PARTICLES = isMobileDevice() ? 24 : 45;

const roomConfig = {
  mapIdx: 0,
  totalRounds: 4,
  roomLabel: 'Sala Principal'
};
