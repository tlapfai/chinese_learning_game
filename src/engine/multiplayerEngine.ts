import Peer, { type DataConnection, type PeerOptions } from 'peerjs';
import type {
  CareerId,
  EquippedGear,
  PlayerRole,
  RemotePlayerState,
  RobberEntity,
  SavedHouseVehicle,
  VehicleCategory,
  VehicleCustomization,
  VehicleTypeId,
  WorldVehicle,
} from '../types/game';

export const QUICK_CHAT_BUBBLES: string[] = [
  '劫匪在這邊！',
  '快來碼頭幫忙！',
  '上我的車！',
  '去銀行存錢！',
  '一起出海！',
];

const ROOM_PREFIX = 'hkwordcity-v3-';
const OPEN_RELAY_HOST = 'staticauth.openrelay.metered.ca';
const OPEN_RELAY_SECRET = 'openrelayprojectsecret';
const MAX_JOIN_ATTEMPTS = 3;
const ATTEMPT_TIMEOUT_MS = 12000;

export const PUBLIC_STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.relay.metered.ca:80' },
];

export function normalizeRoomCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
}

export function roomCodeToPeerId(code: string): string {
  return `${ROOM_PREFIX}${normalizeRoomCode(code).toLowerCase()}`;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

// Pure-JS SHA-1 / HMAC-SHA1 fallback so TURN auth credentials work even in non-HTTPS LAN contexts
function sha1Bytes(input: Uint8Array): Uint8Array {
  const len = input.length;
  const bitLen = len * 8;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(input);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;
  const w = new Uint32Array(80);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 80; i++) {
      const n = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = ((n << 1) | (n >>> 31)) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let i = 0; i < 80; i++) {
      let f = 0;
      let k = 0;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = ((((a << 5) | (a >>> 27)) >>> 0) + f + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = ((b << 30) | (b >>> 2)) >>> 0;
      b = a;
      a = temp;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const out = new Uint8Array(20);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function hmacSha1SyncBase64(secret: string, message: string): string {
  const enc = new TextEncoder();
  let keyBytes: Uint8Array = enc.encode(secret);
  const msgBytes = enc.encode(message);
  if (keyBytes.length > 64) {
    keyBytes = sha1Bytes(keyBytes);
  }
  const blockKey = new Uint8Array(64);
  blockKey.set(keyBytes);

  const oPad = new Uint8Array(64 + 20);
  const iPad = new Uint8Array(64 + msgBytes.length);
  for (let i = 0; i < 64; i++) {
    oPad[i] = blockKey[i] ^ 0x5c;
    iPad[i] = blockKey[i] ^ 0x36;
  }
  iPad.set(msgBytes, 64);
  const innerHash = sha1Bytes(iPad);
  oPad.set(innerHash, 64);
  return bytesToBase64(sha1Bytes(oPad));
}

async function hmacSha1Base64(secret: string, message: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-1' },
        false,
        ['sign']
      );
      const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
      return bytesToBase64(new Uint8Array(sig));
    } catch {
      // Fall back to synchronous pure-JS HMAC-SHA1
    }
  }
  return hmacSha1SyncBase64(secret, message);
}

/**
 * Builds reliable public STUN + RFC 5766 static-auth TURN relay servers
 * (port 80/443 UDP, TCP & TURNS TLS) so two devices behind symmetric NATs
 * or strict Wi-Fi/school firewalls can negotiate WebRTC cleanly on GitHub Pages.
 */
export async function buildIceServers(): Promise<RTCIceServer[]> {
  const expiry = Math.floor(Date.now() / 1000) + 86400;
  const username = `${expiry}:hkwordcity`;
  const credential = await hmacSha1Base64(OPEN_RELAY_SECRET, username);

  return [
    ...PUBLIC_STUN_SERVERS,
    {
      urls: [
        `turn:${OPEN_RELAY_HOST}:80`,
        `turn:${OPEN_RELAY_HOST}:80?transport=tcp`,
        `turn:${OPEN_RELAY_HOST}:443`,
        `turn:${OPEN_RELAY_HOST}:443?transport=tcp`,
        `turns:${OPEN_RELAY_HOST}:443?transport=tcp`,
      ],
      username,
      credential,
    },
  ];
}

export function createInitialRemotePlayer(): RemotePlayerState {
  return {
    connected: false,
    role: 'guest',
    name: '夥伴',
    x: 460,
    y: 440,
    targetX: 460,
    targetY: 440,
    facing: 1,
    angle: 0,
    walkPhase: 0,
    career: 'detective',
    equipped: { hat: 'detective', cape: 'none', acc: 'none', outfit: 'uniform' },
    drivingVehicleUid: null,
    passengerVehicleUid: null,
    shieldActive: false,
    bubbleText: null,
    bubbleExpiresAt: 0,
    ownedHouses: [],
    savedHouseVehicles: [],
  };
}

export interface NetVehicleSnapshot {
  uid: string;
  typeId: VehicleTypeId;
  category: VehicleCategory;
  x: number;
  y: number;
  angle: number;
  speed: number;
  fuel: number;
  hp: number;
  jumpZ: number;
  driverId: PlayerRole | null;
  passengerId: PlayerRole | null;
  custom?: VehicleCustomization;
  savedHouseId?: string;
}

export interface NetRobberSnapshot {
  id: string;
  x: number;
  y: number;
  walkPhase: number;
  jailedSec: number;
  taunt: string | null;
  tauntTimer: number;
}

export type NetMessage =
  | {
      type: 'player_state';
      role: PlayerRole;
      name: string;
      x: number;
      y: number;
      facing: 1 | -1;
      angle: number;
      walkPhase: number;
      career: CareerId;
      equipped: EquippedGear;
      drivingVehicleUid: string | null;
      passengerVehicleUid: string | null;
      shieldActive: boolean;
      ownedHouses: string[];
      savedHouseVehicles: SavedHouseVehicle[];
      drivenVehicle?: {
        uid: string;
        x: number;
        y: number;
        angle: number;
        speed: number;
        fuel: number;
        hp: number;
        jumpZ: number;
      };
    }
  | {
      type: 'world_sync';
      full: boolean;
      robbers: NetRobberSnapshot[];
      vehicles: NetVehicleSnapshot[];
    }
  | {
      type: 'vehicle_req';
      action: 'board' | 'exit' | 'dock' | 'customize' | 'summon';
      uid: string;
      x?: number;
      y?: number;
      angle?: number;
      custom?: VehicleCustomization;
      typeId?: VehicleTypeId;
    }
  | {
      type: 'vehicle_res';
      ok: boolean;
      uid: string;
      seat?: 'driver' | 'passenger';
      reason?: string;
    }
  | {
      type: 'robber_event';
      event:
        | 'robbed_you'
        | 'trigger_arrest_quiz'
        | 'arrest_result'
        | 'coop_arrest_bonus';
      robberId?: string;
      robberName?: string;
      whileDriving?: boolean;
      success?: boolean;
      coins?: number;
    }
  | {
      type: 'chat_bubble';
      text: string;
    }
  | {
      type: 'bank_transfer';
      amount: number;
      fromName: string;
    };

export type PeerConnStatus = 'idle' | 'creating' | 'waiting' | 'connecting' | 'connected' | 'error';

export interface MultiplayerCallbacks {
  onStatusChange: (status: PeerConnStatus, roomCode: string, detail?: string) => void;
  onMessage: (msg: NetMessage) => void;
  onPeerConnected: () => void;
  onPeerDisconnected: () => void;
}

function translatePeerError(errType: string | undefined, message: string | undefined, roomCode: string): string {
  const lower = (message || '').toLowerCase();
  if (errType === 'peer-unavailable') {
    return `找不到房號「${roomCode}」，請確認房主已建立房間且未關閉網頁。`;
  }
  if (errType === 'unavailable-id') {
    return `房號「${roomCode}」已被佔用，請按「🔄 重建」換一個新房號。`;
  }
  if (errType === 'network' || errType === 'server-error' || errType === 'socket-error') {
    return '無法連上 PeerJS 連線伺服器，請檢查網路狀態後再試一次。';
  }
  if (errType === 'browser-incompatible') {
    return '目前瀏覽器不支援 WebRTC 雙人連線，建議改用最新版 Chrome、Edge 或 Safari。';
  }
  if (lower.includes('negotiation')) {
    return '雙人通道協商失敗（可能是路由器或防火牆阻擋 P2P），已嘗試中繼仍未連上，請雙方重新整理或切換網路再試！';
  }
  return `連線失敗：${message || errType || '請重試'}`;
}

export class PeerMultiplayerClient {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private sessionToken = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private connectTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private cachedIceServers: RTCIceServer[] | null = null;
  public role: PlayerRole = 'host';
  public roomCode = '';
  public status: PeerConnStatus = 'idle';
  private cb: MultiplayerCallbacks;

  constructor(cb: MultiplayerCallbacks) {
    this.cb = cb;
  }

  public isConnected(): boolean {
    return Boolean(this.conn && this.conn.open);
  }

  private setStatus(status: PeerConnStatus, detail?: string): void {
    this.status = status;
    this.cb.onStatusChange(status, this.roomCode, detail);
  }

  private clearTimers(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.connectTimeoutTimer) {
      clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private async getPeerOptions(relayOnly = false): Promise<PeerOptions> {
    if (!this.cachedIceServers) {
      this.cachedIceServers = await buildIceServers();
    }
    return {
      debug: 0,
      pingInterval: 5000,
      config: {
        iceServers: this.cachedIceServers,
        iceCandidatePoolSize: 10,
        iceTransportPolicy: relayOnly ? 'relay' : 'all',
      },
    };
  }

  private teardownPeerOnly(): void {
    this.clearTimers();
    try {
      this.conn?.close();
    } catch {
      // ignore
    }
    try {
      this.peer?.destroy();
    } catch {
      // ignore
    }
    this.conn = null;
    this.peer = null;
  }

  private bindConnection(
    conn: DataConnection,
    token: number,
    onRetryableFailure?: (reason: string) => void
  ): void {
    if (this.conn && this.conn !== conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
    }
    this.conn = conn;
    let opened = false;
    let failedHandled = false;

    const triggerRetryOrError = (reason: string) => {
      if (token !== this.sessionToken || this.conn !== conn || opened || failedHandled) return;
      failedHandled = true;
      if (this.connectTimeoutTimer) {
        clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
      }
      if (onRetryableFailure) {
        onRetryableFailure(reason);
      } else {
        this.setStatus('error', reason);
      }
    };

    conn.on('open', () => {
      if (token !== this.sessionToken || this.conn !== conn) {
        try {
          conn.close();
        } catch {
          // ignore
        }
        return;
      }
      opened = true;
      if (this.connectTimeoutTimer) {
        clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
      }
      this.setStatus('connected', '雙人連線已建立！');
      this.cb.onPeerConnected();
    });

    conn.on('iceStateChanged', (iceState) => {
      if (token !== this.sessionToken || this.conn !== conn || opened) return;
      if (iceState === 'checking') {
        if (this.role === 'guest') {
          this.setStatus('connecting', `已找到房間 ${this.roomCode}，正在打通雙人連線通道...`);
        }
      } else if (iceState === 'connected' || iceState === 'completed') {
        if (this.role === 'guest') {
          this.setStatus('connecting', '連線通道已就緒，正在同步香港城市狀態...');
        }
      } else if (iceState === 'failed') {
        triggerRetryOrError('WebRTC ICE 協商失敗');
      }
    });

    conn.on('data', (raw) => {
      if (token !== this.sessionToken || this.conn !== conn) return;
      if (raw && typeof raw === 'object' && 'type' in raw) {
        this.cb.onMessage(raw as NetMessage);
      }
    });

    conn.on('close', () => {
      if (token !== this.sessionToken || this.conn !== conn) return;
      if (!opened) {
        triggerRetryOrError('連線尚未完成即中斷');
        return;
      }
      this.conn = null;
      this.setStatus(this.role === 'host' ? 'waiting' : 'idle', '夥伴已離線');
      this.cb.onPeerDisconnected();
    });

    conn.on('error', (err) => {
      if (token !== this.sessionToken || this.conn !== conn) return;
      if (!opened) {
        triggerRetryOrError(translatePeerError(err.type, err.message, this.roomCode));
        return;
      }
      this.setStatus('error', translatePeerError(err.type, err.message, this.roomCode));
    });
  }

  public createHostRoom(customCode?: string): string {
    this.destroy();
    const token = ++this.sessionToken;
    this.role = 'host';
    this.roomCode = normalizeRoomCode(customCode || generateRoomCode()) || generateRoomCode();
    this.setStatus('creating', '正在建立雙人房間與中繼通道...');

    void this.initHostPeer(token, !customCode);
    return this.roomCode;
  }

  private async initHostPeer(token: number, allowRegenOnConflict: boolean): Promise<void> {
    const opts = await this.getPeerOptions(false);
    if (token !== this.sessionToken) return;

    const peerId = roomCodeToPeerId(this.roomCode);
    const peer = new Peer(peerId, opts);
    this.peer = peer;

    peer.on('open', () => {
      if (token !== this.sessionToken) return;
      this.setStatus('waiting', `房間已建立！房號：${this.roomCode}，等待夥伴加入...`);
    });

    peer.on('connection', (incoming) => {
      if (token !== this.sessionToken) {
        try {
          incoming.close();
        } catch {
          // ignore
        }
        return;
      }
      this.setStatus('connecting', '夥伴正在加入房間，建立通道中...');
      this.bindConnection(incoming, token, () => {
        if (token !== this.sessionToken) return;
        // Host stays in waiting mode so the Guest's automatic retry can reconnect cleanly!
        this.setStatus('waiting', `房間 ${this.roomCode} 等待夥伴重新連線中...`);
      });
    });

    peer.on('disconnected', () => {
      if (token !== this.sessionToken || peer.destroyed) return;
      if (!this.isConnected()) {
        this.setStatus('waiting', `房間 ${this.roomCode} 與信令伺服器重連中...`);
      }
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => {
        if (token !== this.sessionToken || peer.destroyed) return;
        try {
          peer.reconnect();
        } catch {
          // ignore
        }
      }, 1500);
    });

    peer.on('error', (err) => {
      if (token !== this.sessionToken) return;
      if (err.type === 'unavailable-id' && allowRegenOnConflict) {
        this.teardownPeerOnly();
        this.roomCode = generateRoomCode();
        this.setStatus('creating', `房號重複，正在自動重新產生房號 ${this.roomCode}...`);
        void this.initHostPeer(token, false);
        return;
      }
      // If a DataConnection already stays open, signaling blips shouldn't break gameplay
      if (this.isConnected() && (err.type === 'network' || err.type === 'disconnected')) {
        return;
      }
      this.setStatus('error', translatePeerError(err.type, err.message, this.roomCode));
    });
  }

  public joinRoom(code: string): void {
    this.destroy();
    const token = ++this.sessionToken;
    this.role = 'guest';
    this.roomCode = normalizeRoomCode(code);
    if (this.roomCode.length < 4) {
      this.setStatus('error', '請輸入 4～6 碼有效房號！');
      return;
    }
    this.setStatus('connecting', `正在連線至房間 ${this.roomCode}...`);
    void this.attemptJoin(token, 1);
  }

  private async attemptJoin(token: number, attempt: number): Promise<void> {
    if (token !== this.sessionToken) return;

    this.teardownPeerOnly();
    const relayOnly = attempt >= MAX_JOIN_ATTEMPTS;
    if (attempt === 1) {
      this.setStatus('connecting', `正在連線至房間 ${this.roomCode}（第 1/${MAX_JOIN_ATTEMPTS} 次）...`);
    } else if (relayOnly) {
      this.setStatus(
        'connecting',
        `一般通道受阻，改用安全中繼（Port 443）重試房間 ${this.roomCode}（第 ${attempt}/${MAX_JOIN_ATTEMPTS} 次）...`
      );
    } else {
      this.setStatus(
        'connecting',
        `重新嘗試連線房間 ${this.roomCode}（第 ${attempt}/${MAX_JOIN_ATTEMPTS} 次）...`
      );
    }

    const opts = await this.getPeerOptions(relayOnly);
    if (token !== this.sessionToken) return;

    const peer = new Peer(opts);
    this.peer = peer;
    let attemptSettled = false;

    const scheduleRetryOrFail = (finalMessage: string, allowMoreRetries = true) => {
      if (token !== this.sessionToken || attemptSettled) return;
      attemptSettled = true;
      this.clearTimers();

      if (allowMoreRetries && attempt < MAX_JOIN_ATTEMPTS) {
        const nextAttempt = attempt + 1;
        this.setStatus(
          'connecting',
          nextAttempt >= MAX_JOIN_ATTEMPTS
            ? '直連協商受阻，即將改用 TURN 中繼伺服器重連...'
            : `通道協商逾時，1 秒後自動重試（第 ${nextAttempt}/${MAX_JOIN_ATTEMPTS} 次）...`
        );
        this.retryTimer = setTimeout(() => {
          void this.attemptJoin(token, nextAttempt);
        }, 1000);
        return;
      }

      this.teardownPeerOnly();
      this.setStatus('error', finalMessage);
    };

    // Guard against hung ICE / signaling handshake
    this.connectTimeoutTimer = setTimeout(() => {
      if (token !== this.sessionToken || this.isConnected()) return;
      scheduleRetryOrFail(
        '連線逾時：無法完成 WebRTC 通道協商，請確認房主仍在房間畫面或遊戲中，或點擊「連線加入」再試一次。',
        true
      );
    }, ATTEMPT_TIMEOUT_MS);

    peer.on('open', () => {
      if (token !== this.sessionToken || attemptSettled) return;
      const targetId = roomCodeToPeerId(this.roomCode);
      const conn = peer.connect(targetId, {
        reliable: true,
        serialization: 'json',
      });
      this.bindConnection(conn, token, (reason) => {
        scheduleRetryOrFail(reason, true);
      });
    });

    peer.on('error', (err) => {
      if (token !== this.sessionToken) return;
      if (this.isConnected()) return;
      if (err.type === 'peer-unavailable') {
        // Retry once quickly in case Host was briefly reconnecting its signaling socket
        scheduleRetryOrFail(
          translatePeerError(err.type, err.message, this.roomCode),
          attempt === 1
        );
        return;
      }
      scheduleRetryOrFail(translatePeerError(err.type, err.message, this.roomCode), true);
    });
  }

  public send(msg: NetMessage): void {
    if (this.conn && this.conn.open) {
      try {
        this.conn.send(msg);
      } catch {
        // ignore transient send errors
      }
    }
  }

  public destroy(): void {
    this.sessionToken += 1;
    this.teardownPeerOnly();
    this.status = 'idle';
  }
}

export function serializeRobbers(robbers: RobberEntity[]): NetRobberSnapshot[] {
  return robbers.map((r) => ({
    id: r.id,
    x: Math.round(r.x * 10) / 10,
    y: Math.round(r.y * 10) / 10,
    walkPhase: Math.round(r.walkPhase * 100) / 100,
    jailedSec: Math.round(r.jailedSec * 10) / 10,
    taunt: r.taunt,
    tauntTimer: Math.round(r.tauntTimer * 10) / 10,
  }));
}

export function serializeVehicles(
  vehicles: WorldVehicle[],
  nowMs: number,
  full: boolean
): NetVehicleSnapshot[] {
  const list = full
    ? vehicles
    : vehicles.filter((v) =>
        v.driverId !== null && v.driverId !== undefined
          ? true
          : Math.abs(v.speed) > 1 || (v.dirtyUntil !== undefined && v.dirtyUntil >= nowMs)
      );
  return list.map((v) => ({
    uid: v.uid,
    typeId: v.typeId,
    category: v.category,
    x: Math.round(v.x * 10) / 10,
    y: Math.round(v.y * 10) / 10,
    angle: Math.round(v.angle * 1000) / 1000,
    speed: Math.round(v.speed * 10) / 10,
    fuel: Math.round(v.fuel),
    hp: Math.round(v.hp),
    jumpZ: Math.round(v.jumpZ * 10) / 10,
    driverId: v.driverId ?? null,
    passengerId: v.passengerId ?? null,
    custom: v.custom,
    savedHouseId: v.savedHouseId,
  }));
}
