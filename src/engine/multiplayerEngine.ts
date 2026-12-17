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
import { MqttWssConnection, PUBLIC_WSS_MQTT_BROKERS } from './wssRelayClient';

export const QUICK_CHAT_BUBBLES: string[] = [
  '劫匪在這邊！',
  '快來碼頭幫忙！',
  '上我的車！',
  '去銀行存錢！',
  '一起出海！',
];

const ROOM_PREFIX = 'hkwordcity-v3-';
const WSS_TOPIC_PREFIX = 'hkwordcity/v3/';
const OPEN_RELAY_HOST = 'staticauth.openrelay.metered.ca';
const OPEN_RELAY_SECRET = 'openrelayprojectsecret';
const WEBRTC_FAST_TIMEOUT_MS = 6500;
const WSS_BROKER_WAIT_MS = 4500;
const WSS_HEARTBEAT_MS = 3000;
const WSS_SILENCE_TIMEOUT_MS = 14000;
const WSS_STATE_MIN_INTERVAL_MS = 80;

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

type WssEnvelope =
  | { ctrl: 'hello'; sid: string }
  | { ctrl: 'welcome'; sid: string; to: string }
  | { ctrl: 'ping'; sid: string }
  | { ctrl: 'bye'; sid: string }
  | { ctrl: 'msg'; sid: string; data: NetMessage };

export type PeerConnStatus = 'idle' | 'creating' | 'waiting' | 'connecting' | 'connected' | 'error';
export type ActiveTransport = 'none' | 'webrtc' | 'wss';

export interface JoinRoomOptions {
  preferRelay?: boolean;
}

export interface MultiplayerCallbacks {
  onStatusChange: (status: PeerConnStatus, roomCode: string, detail?: string) => void;
  onMessage: (msg: NetMessage) => void;
  onPeerConnected: () => void;
  onPeerDisconnected: () => void;
}

export class PeerMultiplayerClient {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private hostWssListeners: MqttWssConnection[] = [];
  private activeWss: MqttWssConnection | null = null;
  private activeTransport: ActiveTransport = 'none';
  private hostPeerReady = false;
  private hostWssReadyCount = 0;

  private sessionToken = 0;
  private localSessionId = '';
  private remoteSessionId = '';

  private connectTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private wssHelloTimer: ReturnType<typeof setInterval> | null = null;
  private wssHeartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastWssRxAt = 0;
  private lastWssTxAt = 0;
  private lastWssStateTxAt = 0;
  private lastWssWorldTxAt = 0;

  private cachedIceServers: RTCIceServer[] | null = null;
  private pageHideBound: (() => void) | null = null;

  public role: PlayerRole = 'host';
  public roomCode = '';
  public status: PeerConnStatus = 'idle';
  private cb: MultiplayerCallbacks;

  constructor(cb: MultiplayerCallbacks) {
    this.cb = cb;
    if (typeof window !== 'undefined') {
      this.pageHideBound = () => {
        if (this.activeTransport === 'wss' && this.activeWss?.isReady()) {
          this.publishWssEnvelope(this.activeWss, { ctrl: 'bye', sid: this.localSessionId });
        }
      };
      window.addEventListener('pagehide', this.pageHideBound);
    }
  }

  public isConnected(): boolean {
    if (this.activeTransport === 'webrtc') {
      return Boolean(this.conn && this.conn.open);
    }
    if (this.activeTransport === 'wss') {
      return Boolean(this.activeWss && this.activeWss.isReady());
    }
    return false;
  }

  private setStatus(status: PeerConnStatus, detail?: string): void {
    this.status = status;
    this.cb.onStatusChange(status, this.roomCode, detail);
  }

  private getRoomTopics(code: string): { h2g: string; g2h: string } {
    const clean = normalizeRoomCode(code).toLowerCase();
    return {
      h2g: `${WSS_TOPIC_PREFIX}${clean}/h2g`,
      g2h: `${WSS_TOPIC_PREFIX}${clean}/g2h`,
    };
  }

  private clearTimers(): void {
    if (this.connectTimeoutTimer) {
      clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.wssHelloTimer) {
      clearInterval(this.wssHelloTimer);
      this.wssHelloTimer = null;
    }
    if (this.wssHeartbeatTimer) {
      clearInterval(this.wssHeartbeatTimer);
      this.wssHeartbeatTimer = null;
    }
  }

  private closePeerOnly(): void {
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

  private closeWssOnly(sendBye = false): void {
    if (sendBye && this.activeTransport === 'wss' && this.activeWss?.isReady()) {
      this.publishWssEnvelope(this.activeWss, { ctrl: 'bye', sid: this.localSessionId });
    }
    for (const c of this.hostWssListeners) {
      try {
        c.close();
      } catch {
        // ignore
      }
    }
    this.hostWssListeners = [];
    if (this.activeWss) {
      try {
        this.activeWss.close();
      } catch {
        // ignore
      }
      this.activeWss = null;
    }
  }

  private publishWssEnvelope(conn: MqttWssConnection, env: WssEnvelope): boolean {
    const topics = this.getRoomTopics(this.roomCode);
    const txTopic = this.role === 'host' ? topics.h2g : topics.g2h;
    const ok = conn.publish(txTopic, JSON.stringify(env));
    if (ok) this.lastWssTxAt = performance.now();
    return ok;
  }

  private async getPeerOptions(): Promise<PeerOptions> {
    if (!this.cachedIceServers) {
      this.cachedIceServers = await buildIceServers();
    }
    return {
      debug: 0,
      pingInterval: 5000,
      config: {
        iceServers: this.cachedIceServers,
        iceCandidatePoolSize: 8,
        iceTransportPolicy: 'all',
      },
    };
  }

  private updateHostWaitingStatus(): void {
    if (this.role !== 'host' || this.isConnected()) return;
    if (this.hostPeerReady && this.hostWssReadyCount > 0) {
      this.setStatus(
        'waiting',
        `房間已建立！房號：${this.roomCode}（已啟用 P2P＋雲端中繼雙通道，等待夥伴加入...）`
      );
    } else if (this.hostWssReadyCount > 0) {
      this.setStatus(
        'waiting',
        `房間已建立！房號：${this.roomCode}（☁️ 雲端中繼已就緒，等待夥伴加入...）`
      );
    } else if (this.hostPeerReady) {
      this.setStatus(
        'waiting',
        `房間已建立！房號：${this.roomCode}（⚡ P2P 通道已就緒，等待夥伴加入...）`
      );
    }
  }

  private startWssHeartbeat(token: number): void {
    if (this.wssHeartbeatTimer) clearInterval(this.wssHeartbeatTimer);
    this.lastWssRxAt = performance.now();
    this.lastWssTxAt = performance.now();

    this.wssHeartbeatTimer = setInterval(() => {
      if (token !== this.sessionToken || this.activeTransport !== 'wss') return;
      const now = performance.now();
      if (now - this.lastWssRxAt > WSS_SILENCE_TIMEOUT_MS) {
        this.handleWssPartnerDropped(token);
        return;
      }
      if (this.activeWss?.isReady() && now - this.lastWssTxAt >= WSS_HEARTBEAT_MS - 300) {
        this.publishWssEnvelope(this.activeWss, { ctrl: 'ping', sid: this.localSessionId });
      }
    }, WSS_HEARTBEAT_MS);
  }

  private handleWssPartnerDropped(token: number): void {
    if (token !== this.sessionToken || this.activeTransport !== 'wss') return;
    if (this.wssHeartbeatTimer) {
      clearInterval(this.wssHeartbeatTimer);
      this.wssHeartbeatTimer = null;
    }
    this.activeTransport = 'none';
    this.remoteSessionId = '';
    if (this.role === 'host') {
      // Keep Host WSS listeners active so partner can rejoin right away!
      this.activeWss = null;
      this.setStatus('waiting', `夥伴已離線，房間 ${this.roomCode} 持續等待重新連線...`);
    } else {
      this.closeWssOnly(false);
      this.setStatus('idle', '夥伴已離線');
    }
    this.cb.onPeerDisconnected();
  }

  // ==================== HOST MODE ====================
  public createHostRoom(customCode?: string): string {
    this.destroy();
    const token = ++this.sessionToken;
    this.role = 'host';
    this.localSessionId = `h_${Math.random().toString(36).slice(2, 10)}`;
    this.roomCode = normalizeRoomCode(customCode || generateRoomCode()) || generateRoomCode();
    this.hostPeerReady = false;
    this.hostWssReadyCount = 0;
    this.setStatus('creating', '正在建立雙人房間（P2P＋雲端中繼雙通道）...');

    // Start BOTH PeerJS WebRTC AND WSS Cloud Relay listeners in parallel!
    void this.initHostPeer(token, !customCode);
    this.initHostWssListeners(token);
    return this.roomCode;
  }

  private async initHostPeer(token: number, allowRegenOnConflict: boolean): Promise<void> {
    const opts = await this.getPeerOptions();
    if (token !== this.sessionToken) return;

    const peerId = roomCodeToPeerId(this.roomCode);
    const peer = new Peer(peerId, opts);
    this.peer = peer;

    peer.on('open', () => {
      if (token !== this.sessionToken) return;
      this.hostPeerReady = true;
      this.updateHostWaitingStatus();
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
      // If partner is already actively connected via WSS Relay, ignore stray WebRTC retry
      if (this.activeTransport === 'wss') {
        try {
          incoming.close();
        } catch {
          // ignore
        }
        return;
      }
      this.bindWebRtcConnection(incoming, token, () => {
        if (token !== this.sessionToken || this.isConnected()) return;
        this.updateHostWaitingStatus();
      });
    });

    peer.on('disconnected', () => {
      if (token !== this.sessionToken || peer.destroyed) return;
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
      if (err.type === 'unavailable-id' && allowRegenOnConflict && !this.isConnected()) {
        this.closePeerOnly();
        this.closeWssOnly(false);
        this.roomCode = generateRoomCode();
        this.hostPeerReady = false;
        this.hostWssReadyCount = 0;
        this.setStatus('creating', `房號重複，正在自動重新產生房號 ${this.roomCode}...`);
        void this.initHostPeer(token, false);
        this.initHostWssListeners(token);
        return;
      }
      // If WSS relay is ready or already connected, swallow PeerJS signaling errors gracefully!
      if (this.hostWssReadyCount > 0 || this.isConnected()) {
        return;
      }
      // Wait briefly before surfacing an error in case WSS relay finishes connecting right behind it
      setTimeout(() => {
        if (token !== this.sessionToken || this.hostWssReadyCount > 0 || this.isConnected()) return;
        this.setStatus('error', `建立房間失敗（${err.type || err.message}），請按「🔄 重建」重試`);
      }, 2500);
    });
  }

  private initHostWssListeners(token: number): void {
    const topics = this.getRoomTopics(this.roomCode);
    let failedCount = 0;

    for (const broker of PUBLIC_WSS_MQTT_BROKERS) {
      const wss = new MqttWssConnection(broker, topics.g2h, {
        onReady: () => {
          if (token !== this.sessionToken) {
            wss.close();
            return;
          }
          this.hostWssReadyCount += 1;
          this.updateHostWaitingStatus();
        },
        onMessage: (_topic, payload) => {
          if (token !== this.sessionToken) return;
          this.handleHostWssPayload(token, wss, payload);
        },
        onError: () => {
          if (token !== this.sessionToken) return;
          failedCount += 1;
          if (
            failedCount >= PUBLIC_WSS_MQTT_BROKERS.length &&
            !this.hostPeerReady &&
            this.hostWssReadyCount === 0 &&
            !this.isConnected()
          ) {
            this.setStatus('error', '無法連上 P2P 或雲端中繼伺服器，請檢查網路狀態後重試。');
          }
        },
        onClose: () => {
          if (token !== this.sessionToken) return;
          if (this.activeTransport === 'wss' && this.activeWss === wss) {
            this.handleWssPartnerDropped(token);
          }
        },
      });
      this.hostWssListeners.push(wss);
    }
  }

  private handleHostWssPayload(token: number, wss: MqttWssConnection, raw: string): void {
    let env: WssEnvelope;
    try {
      env = JSON.parse(raw) as WssEnvelope;
    } catch {
      return;
    }
    if (!env || typeof env !== 'object' || !('ctrl' in env)) return;

    if (env.ctrl === 'hello') {
      // If WebRTC is already active and open, ignore WSS hello
      if (this.activeTransport === 'webrtc' && this.conn?.open) return;

      const wasConnected = this.activeTransport === 'wss' && this.remoteSessionId === env.sid;
      // Close any half-open WebRTC DataConnection so both sides cleanly use WSS
      if (this.conn && !this.conn.open) {
        try {
          this.conn.close();
        } catch {
          // ignore
        }
        this.conn = null;
      }

      this.activeWss = wss;
      this.activeTransport = 'wss';
      this.remoteSessionId = env.sid;
      this.lastWssRxAt = performance.now();

      this.publishWssEnvelope(wss, {
        ctrl: 'welcome',
        sid: this.localSessionId,
        to: env.sid,
      });

      if (!wasConnected) {
        this.startWssHeartbeat(token);
        this.setStatus('connected', `雙人連線已建立！（☁️ ${wss.brokerName} 雲端中繼）`);
        this.cb.onPeerConnected();
      }
      return;
    }

    if (this.activeTransport !== 'wss' || this.activeWss !== wss) return;
    if (this.remoteSessionId && env.sid !== this.remoteSessionId) return;

    this.lastWssRxAt = performance.now();
    if (env.ctrl === 'bye') {
      this.handleWssPartnerDropped(token);
    } else if (env.ctrl === 'msg' && env.data) {
      this.cb.onMessage(env.data);
    }
  }

  // ==================== GUEST MODE ====================
  public joinRoom(code: string, options?: JoinRoomOptions): void {
    this.destroy();
    const token = ++this.sessionToken;
    this.role = 'guest';
    this.localSessionId = `g_${Math.random().toString(36).slice(2, 10)}`;
    this.roomCode = normalizeRoomCode(code);
    if (this.roomCode.length < 4) {
      this.setStatus('error', '請輸入 4～6 碼有效房號！');
      return;
    }

    if (options?.preferRelay) {
      this.setStatus('connecting', `正在透過雲端中繼直連房間 ${this.roomCode}...`);
      this.joinViaWssRelay(token, 0);
      return;
    }

    this.setStatus('connecting', `正在嘗試 P2P 直連房間 ${this.roomCode}...`);
    void this.joinViaWebRtcFirst(token);
  }

  private async joinViaWebRtcFirst(token: number): Promise<void> {
    const opts = await this.getPeerOptions();
    if (token !== this.sessionToken) return;

    let fellBack = false;
    const fallbackToWss = (why: string) => {
      if (token !== this.sessionToken || fellBack || this.isConnected()) return;
      fellBack = true;
      if (this.connectTimeoutTimer) {
        clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
      }
      this.closePeerOnly();
      this.setStatus('connecting', `${why}，自動切換至雲端中繼通道連線中...`);
      this.joinViaWssRelay(token, 0);
    };

    const peer = new Peer(opts);
    this.peer = peer;

    this.connectTimeoutTimer = setTimeout(() => {
      fallbackToWss('P2P 直連逾時');
    }, WEBRTC_FAST_TIMEOUT_MS);

    peer.on('open', () => {
      if (token !== this.sessionToken || fellBack) return;
      const targetId = roomCodeToPeerId(this.roomCode);
      const conn = peer.connect(targetId, {
        reliable: true,
        serialization: 'json',
      });
      this.bindWebRtcConnection(conn, token, () => {
        fallbackToWss('P2P 協商受防火牆／NAT 阻擋');
      });
    });

    peer.on('error', () => {
      fallbackToWss('P2P 通道暫時受限');
    });
  }

  private joinViaWssRelay(token: number, brokerIdx: number): void {
    if (token !== this.sessionToken) return;
    if (brokerIdx >= PUBLIC_WSS_MQTT_BROKERS.length) {
      this.closeWssOnly(false);
      this.setStatus(
        'error',
        `無法連入房號「${this.roomCode}」：請確認房號正確且房主網頁保持開啟，或請房主按「🔄 重建」再試。`
      );
      return;
    }

    this.closeWssOnly(false);
    if (this.wssHelloTimer) {
      clearInterval(this.wssHelloTimer);
      this.wssHelloTimer = null;
    }
    if (this.connectTimeoutTimer) {
      clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }

    const broker = PUBLIC_WSS_MQTT_BROKERS[brokerIdx];
    const topics = this.getRoomTopics(this.roomCode);
    let settled = false;

    const tryNextBroker = () => {
      if (token !== this.sessionToken || settled) return;
      settled = true;
      if (this.wssHelloTimer) {
        clearInterval(this.wssHelloTimer);
        this.wssHelloTimer = null;
      }
      if (this.connectTimeoutTimer) {
        clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
      }
      this.joinViaWssRelay(token, brokerIdx + 1);
    };

    this.setStatus(
      'connecting',
      `正在透過 ☁️ ${broker.name} 雲端中繼連線房間 ${this.roomCode}（${brokerIdx + 1}/${PUBLIC_WSS_MQTT_BROKERS.length}）...`
    );

    this.connectTimeoutTimer = setTimeout(() => {
      tryNextBroker();
    }, WSS_BROKER_WAIT_MS);

    const wss = new MqttWssConnection(broker, topics.h2g, {
      onReady: () => {
        if (token !== this.sessionToken || settled) {
          wss.close();
          return;
        }
        const sendHello = () => {
          if (token !== this.sessionToken || settled) return;
          this.publishWssEnvelope(wss, { ctrl: 'hello', sid: this.localSessionId });
        };
        sendHello();
        this.wssHelloTimer = setInterval(sendHello, 1100);
      },
      onMessage: (_topic, payload) => {
        if (token !== this.sessionToken) return;
        let env: WssEnvelope;
        try {
          env = JSON.parse(payload) as WssEnvelope;
        } catch {
          return;
        }
        if (!env || typeof env !== 'object' || !('ctrl' in env)) return;

        if (!settled && env.ctrl === 'welcome' && env.to === this.localSessionId) {
          settled = true;
          if (this.wssHelloTimer) {
            clearInterval(this.wssHelloTimer);
            this.wssHelloTimer = null;
          }
          if (this.connectTimeoutTimer) {
            clearTimeout(this.connectTimeoutTimer);
            this.connectTimeoutTimer = null;
          }
          this.activeWss = wss;
          this.activeTransport = 'wss';
          this.remoteSessionId = env.sid;
          this.startWssHeartbeat(token);
          this.setStatus('connected', `雙人連線已建立！（☁️ ${broker.name} 雲端中繼）`);
          this.cb.onPeerConnected();
          return;
        }

        if (this.activeTransport !== 'wss' || this.activeWss !== wss) return;
        if (this.remoteSessionId && env.sid !== this.remoteSessionId) return;

        this.lastWssRxAt = performance.now();
        if (env.ctrl === 'bye') {
          this.handleWssPartnerDropped(token);
        } else if (env.ctrl === 'msg' && env.data) {
          this.cb.onMessage(env.data);
        }
      },
      onError: () => {
        if (!settled) {
          tryNextBroker();
        }
      },
      onClose: () => {
        if (token !== this.sessionToken) return;
        if (!settled) {
          tryNextBroker();
        } else if (this.activeTransport === 'wss' && this.activeWss === wss) {
          this.handleWssPartnerDropped(token);
        }
      },
    });

    this.activeWss = wss;
  }

  // ==================== WEBRTC DATA CONNECTION BINDING ====================
  private bindWebRtcConnection(
    conn: DataConnection,
    token: number,
    onInitialFailure?: () => void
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

    const handleFail = () => {
      if (token !== this.sessionToken || this.conn !== conn || opened || failedHandled) return;
      failedHandled = true;
      if (onInitialFailure) onInitialFailure();
    };

    conn.on('open', () => {
      if (token !== this.sessionToken || this.conn !== conn || this.activeTransport === 'wss') {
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
      this.activeTransport = 'webrtc';
      this.setStatus('connected', '雙人連線已建立！（⚡ P2P 直連通道）');
      this.cb.onPeerConnected();
    });

    conn.on('iceStateChanged', (iceState) => {
      if (token !== this.sessionToken || this.conn !== conn || opened) return;
      if (iceState === 'checking' && this.role === 'guest') {
        this.setStatus('connecting', `已找到房間 ${this.roomCode}，正在測試 P2P 直連...`);
      } else if (iceState === 'failed') {
        handleFail();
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
        handleFail();
        return;
      }
      this.conn = null;
      if (this.activeTransport === 'webrtc') {
        this.activeTransport = 'none';
        this.setStatus(this.role === 'host' ? 'waiting' : 'idle', '夥伴已離線');
        this.cb.onPeerDisconnected();
      }
    });

    conn.on('error', () => {
      if (token !== this.sessionToken || this.conn !== conn) return;
      if (!opened) {
        handleFail();
      }
    });
  }

  // ==================== SEND & CLEANUP ====================
  public send(msg: NetMessage): void {
    if (this.activeTransport === 'webrtc' && this.conn?.open) {
      try {
        this.conn.send(msg);
      } catch {
        // ignore transient send errors
      }
      return;
    }

    if (this.activeTransport === 'wss' && this.activeWss?.isReady()) {
      const now = performance.now();
      // Gently pace high-frequency state updates over public WSS relay (~12.5Hz),
      // while ALWAYS sending discrete gameplay events and full snapshots immediately!
      if (msg.type === 'player_state') {
        if (now - this.lastWssStateTxAt < WSS_STATE_MIN_INTERVAL_MS) return;
        this.lastWssStateTxAt = now;
      } else if (msg.type === 'world_sync' && !msg.full) {
        if (now - this.lastWssWorldTxAt < WSS_STATE_MIN_INTERVAL_MS) return;
        this.lastWssWorldTxAt = now;
      }
      this.publishWssEnvelope(this.activeWss, {
        ctrl: 'msg',
        sid: this.localSessionId,
        data: msg,
      });
    }
  }

  public destroy(): void {
    this.sessionToken += 1;
    this.clearTimers();
    this.closeWssOnly(true);
    this.closePeerOnly();
    this.activeTransport = 'none';
    this.hostPeerReady = false;
    this.hostWssReadyCount = 0;
    this.remoteSessionId = '';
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
