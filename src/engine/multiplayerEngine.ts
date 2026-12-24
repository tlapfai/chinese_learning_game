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
export const FAST_SYNC_INTERVAL_MS = 1000 / 30; // 30Hz (33.33ms)
export const BUFFERED_DROP_LIMIT_BYTES = 8192;

const utf8Encoder = new TextEncoder();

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

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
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
  let keyBytes: Uint8Array = utf8Encoder.encode(secret);
  const msgBytes = utf8Encoder.encode(message);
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
      const key = await crypto.subtle.importKey(
        'raw',
        utf8Encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-1' },
        false,
        ['sign']
      );
      const sig = await crypto.subtle.sign('HMAC', key, utf8Encoder.encode(message));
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
    targetAngle: 0,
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

// ==================== ULTRA-COMPACT FAST CHANNEL PACKETS (30Hz, reliable:false) ====================
export interface CompactDrivenVehicle {
  i: string; // uid
  x: number; // Math.round(x)
  y: number; // Math.round(y)
  a: number; // round1(angle)
  v: number; // Math.round(speed)
  u: number; // Math.round(fuel)
  h: number; // Math.round(hp)
  z?: number; // round1(jumpZ), omitted if 0
}

export interface CompactPosPacket {
  t: 'p';
  q?: number; // monotonic sequence number (stamped by engine)
  x: number; // Math.round(x)
  y: number; // Math.round(y)
  a: number; // round1(angle)
  f: 1 | -1; // facing
  w: number; // round1(walkPhase)
  s?: 1; // shieldActive (omitted if false)
  d?: string; // drivingVehicleUid (omitted if null)
  p?: string; // passengerVehicleUid (omitted if null)
  v?: CompactDrivenVehicle;
}

export interface CompactRobberDelta {
  i: string; // robber id
  x: number; // Math.round(x)
  y: number; // Math.round(y)
  w: number; // round1(walkPhase)
  j: number; // round1(jailedSec)
  m?: string; // taunt (omitted if null)
  k?: number; // round1(tauntTimer) (omitted if 0)
}

export interface CompactVehicleDelta {
  i: string; // uid
  x: number; // Math.round(x)
  y: number; // Math.round(y)
  a: number; // round1(angle)
  v: number; // Math.round(speed)
  u: number; // Math.round(fuel)
  h: number; // Math.round(hp)
  z?: number; // round1(jumpZ), omitted if 0
  d?: 'h' | 'g'; // driverId short ('h' | 'g'), omitted if null
  p?: 'h' | 'g'; // passengerId short ('h' | 'g'), omitted if null
}

export interface CompactWorldDeltaPacket {
  t: 'w';
  q?: number; // monotonic sequence number (stamped by engine)
  r: CompactRobberDelta[];
  v?: CompactVehicleDelta[]; // ONLY moving or dirty vehicles (stationary vehicles omitted!)
}

export interface NetPingPacket {
  t: 'ping';
  ts: number;
}

export interface NetPongPacket {
  t: 'pong';
  ts: number;
}

export type FastNetPacket = CompactPosPacket | CompactWorldDeltaPacket | NetPingPacket | NetPongPacket;

// ==================== RELIABLE EVENT CHANNEL PACKETS (reliable:true) ====================
export interface NetVehicleFullSnapshot {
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

export type ReliableNetMessage =
  | {
      type: 'profile_sync';
      role: PlayerRole;
      name: string;
      career: CareerId;
      equipped: EquippedGear;
      ownedHouses: string[];
      savedHouseVehicles: SavedHouseVehicle[];
      activePetId?: import('../types/game').PetId | null;
      activeTrail?: import('../types/game').DrivingTrailId;
      hasBodyguard?: boolean;
    }
  | {
      type: 'world_full';
      robbers: CompactRobberDelta[];
      vehicles: NetVehicleFullSnapshot[];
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
      event: 'robbed_you' | 'trigger_arrest_quiz' | 'arrest_result' | 'coop_arrest_bonus';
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
    }
  | {
      type: 'civic_sync';
      projects: import('../types/game').CivicProjectId[];
      schoolStage?: number;
    }
  | {
      type: 'env_sync';
      dayTime: number;
      weather: import('../types/game').WeatherKind;
      festival: import('../types/game').FestivalMode;
      riddleBestStreak?: number;
    }
  | {
      type: 'skill_fx';
      skill: 'doctor_heal' | 'chef_boost' | 'detective_ping' | 'dragonboat_finish';
      fromName: string;
      value?: number;
    }
  | {
      type: 'special_npc_sync';
      npcs: { id: string; x: number; y: number; active: boolean }[];
    };

export type NetMessage = FastNetPacket | ReliableNetMessage;

type WssEnvelope =
  | { ctrl: 'hello'; sid: string }
  | { ctrl: 'welcome'; sid: string; to: string }
  | { ctrl: 'ping'; sid: string }
  | { ctrl: 'bye'; sid: string }
  | { ctrl: 'msg'; sid: string; data: NetMessage };

export type PeerConnStatus = 'idle' | 'creating' | 'waiting' | 'connecting' | 'connected' | 'error';
export type ActiveTransport = 'none' | 'webrtc' | 'wss';

export interface NetDiagnostics {
  pingMs: number | null;
  rxHz: number;
  lastPacketBytes: number;
  bufferedBytes: number;
  transport: ActiveTransport;
  fastChannelOpen: boolean;
  droppedBackpressure: number;
}

export interface JoinRoomOptions {
  preferRelay?: boolean;
}

export interface MultiplayerCallbacks {
  onStatusChange: (status: PeerConnStatus, roomCode: string, detail?: string) => void;
  onMessage: (msg: NetMessage) => void;
  onPeerConnected: () => void;
  onPeerDisconnected: () => void;
}

function measurePacketBytes(obj: unknown): number {
  try {
    return utf8Encoder.encode(JSON.stringify(obj)).length;
  } catch {
    return 0;
  }
}

export class PeerMultiplayerClient {
  private peer: Peer | null = null;
  // Dual WebRTC DataChannels: reliableConn ('evt', reliable:true) + fastConn ('pos', reliable:false)
  private reliableConn: DataConnection | null = null;
  private fastConn: DataConnection | null = null;
  private hostWssListeners: MqttWssConnection[] = [];
  private activeWss: MqttWssConnection | null = null;
  private activeTransport: ActiveTransport = 'none';
  private hostPeerReady = false;
  private hostWssReadyCount = 0;

  private sessionToken = 0;
  private localSessionId = '';
  private remoteSessionId = '';

  // Monotonic sequence counters for reliable:false out-of-order rejection
  private txPosSeq = 0;
  private txWorldSeq = 0;
  private rxPosSeq = 0;
  private rxWorldSeq = 0;

  // Live diagnostics metrics
  private pingMs: number | null = null;
  private lastPacketBytes = 0;
  private droppedBackpressure = 0;
  private rxPosTimestamps: number[] = [];
  private rttTimer: ReturnType<typeof setInterval> | null = null;

  private connectTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private wssHelloTimer: ReturnType<typeof setInterval> | null = null;
  private wssHeartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastWssRxAt = 0;
  private lastWssTxAt = 0;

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
      return Boolean(this.reliableConn?.open || this.fastConn?.open);
    }
    if (this.activeTransport === 'wss') {
      return Boolean(this.activeWss && this.activeWss.isReady());
    }
    return false;
  }

  public getFastBufferedAmount(): number {
    if (this.activeTransport === 'webrtc') {
      const ch = this.fastConn?.open ? this.fastConn : this.reliableConn;
      return ch?.dataChannel?.bufferedAmount ?? 0;
    }
    if (this.activeTransport === 'wss') {
      return this.activeWss?.getBufferedAmount() ?? 0;
    }
    return 0;
  }

  public getTotalBufferedAmount(): number {
    if (this.activeTransport === 'webrtc') {
      return (
        (this.fastConn?.dataChannel?.bufferedAmount ?? 0) +
        (this.reliableConn?.dataChannel?.bufferedAmount ?? 0)
      );
    }
    if (this.activeTransport === 'wss') {
      return this.activeWss?.getBufferedAmount() ?? 0;
    }
    return 0;
  }

  public getDiagnostics(): NetDiagnostics {
    const now = performance.now();
    // Prune timestamps older than 1000ms for exact sliding-window Hz
    while (this.rxPosTimestamps.length > 0 && now - this.rxPosTimestamps[0] > 1000) {
      this.rxPosTimestamps.shift();
    }
    return {
      pingMs: this.pingMs,
      rxHz: this.rxPosTimestamps.length,
      lastPacketBytes: this.lastPacketBytes,
      bufferedBytes: this.getTotalBufferedAmount(),
      transport: this.activeTransport,
      fastChannelOpen: Boolean(this.activeTransport === 'webrtc' && this.fastConn?.open),
      droppedBackpressure: this.droppedBackpressure,
    };
  }

  private resetDiagnostics(): void {
    this.pingMs = null;
    this.lastPacketBytes = 0;
    this.droppedBackpressure = 0;
    this.rxPosTimestamps = [];
    this.txPosSeq = 0;
    this.txWorldSeq = 0;
    this.rxPosSeq = 0;
    this.rxWorldSeq = 0;
  }

  private startRttLoop(token: number): void {
    if (this.rttTimer) clearInterval(this.rttTimer);
    const sendPing = () => {
      if (token !== this.sessionToken || !this.isConnected()) return;
      this.sendRawFast({ t: 'ping', ts: Math.round(performance.now() * 10) / 10 }, false);
    };
    sendPing();
    this.rttTimer = setInterval(sendPing, 1000);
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
    if (this.rttTimer) {
      clearInterval(this.rttTimer);
      this.rttTimer = null;
    }
  }

  private closePeerOnly(): void {
    try {
      this.fastConn?.close();
    } catch {
      // ignore
    }
    try {
      this.reliableConn?.close();
    } catch {
      // ignore
    }
    try {
      this.peer?.destroy();
    } catch {
      // ignore
    }
    this.fastConn = null;
    this.reliableConn = null;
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
    const raw = JSON.stringify(env);
    const ok = conn.publish(txTopic, raw);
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
        `房間已建立！房號：${this.roomCode}（已啟用雙通道 P2P＋雲端中繼，等待夥伴加入...）`
      );
    } else if (this.hostWssReadyCount > 0) {
      this.setStatus(
        'waiting',
        `房間已建立！房號：${this.roomCode}（☁️ 雲端中繼已就緒，等待夥伴加入...）`
      );
    } else if (this.hostPeerReady) {
      this.setStatus(
        'waiting',
        `房間已建立！房號：${this.roomCode}（⚡ 雙通道 P2P 已就緒，等待夥伴加入...）`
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
    if (this.rttTimer) {
      clearInterval(this.rttTimer);
      this.rttTimer = null;
    }
    this.activeTransport = 'none';
    this.remoteSessionId = '';
    this.resetDiagnostics();
    if (this.role === 'host') {
      this.activeWss = null;
      this.setStatus('waiting', `夥伴已離線，房間 ${this.roomCode} 持續等待重新連線...`);
    } else {
      this.closeWssOnly(false);
      this.setStatus('idle', '夥伴已離線');
    }
    this.cb.onPeerDisconnected();
  }

  private dispatchIncomingMessage(raw: unknown): void {
    if (!raw || typeof raw !== 'object') return;
    const obj = raw as Record<string, unknown>;

    // Handle internal lightweight RTT ping/pong immediately
    if (obj.t === 'ping' && typeof obj.ts === 'number') {
      this.sendRawFast({ t: 'pong', ts: obj.ts }, false);
      return;
    }
    if (obj.t === 'pong' && typeof obj.ts === 'number') {
      this.pingMs = Math.max(0, Math.round(performance.now() - obj.ts));
      return;
    }

    // Fast position packets: track Hz, bytes & discard stale out-of-order packets
    if (obj.t === 'p' || obj.t === 'w') {
      const seq = typeof obj.q === 'number' ? obj.q : 0;
      if (obj.t === 'p') {
        if (seq > 0 && seq < this.rxPosSeq) return; // stale out-of-order packet
        if (seq > 0) this.rxPosSeq = seq;
      } else {
        if (seq > 0 && seq < this.rxWorldSeq) return; // stale out-of-order packet
        if (seq > 0) this.rxWorldSeq = seq;
      }
      const now = performance.now();
      this.rxPosTimestamps.push(now);
      while (this.rxPosTimestamps.length > 0 && now - this.rxPosTimestamps[0] > 1000) {
        this.rxPosTimestamps.shift();
      }
      this.lastPacketBytes = measurePacketBytes(raw);
      this.cb.onMessage(raw as NetMessage);
      return;
    }

    if ('type' in obj) {
      this.cb.onMessage(raw as NetMessage);
    }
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
    this.setStatus('creating', '正在建立雙人房間（高速雙通道 P2P＋雲端中繼）...');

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
      if (this.activeTransport === 'wss') {
        try {
          incoming.close();
        } catch {
          // ignore
        }
        return;
      }
      if (incoming.label === 'pos') {
        this.bindWebRtcFastChannel(incoming, token);
      } else {
        this.bindWebRtcReliableChannel(incoming, token, () => {
          if (token !== this.sessionToken || this.isConnected()) return;
          this.updateHostWaitingStatus();
        });
      }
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
      if (this.hostWssReadyCount > 0 || this.isConnected()) return;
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
      if (this.activeTransport === 'webrtc' && this.reliableConn?.open) return;

      const wasConnected = this.activeTransport === 'wss' && this.remoteSessionId === env.sid;
      if (this.reliableConn && !this.reliableConn.open) {
        try {
          this.reliableConn.close();
        } catch {
          // ignore
        }
        this.reliableConn = null;
      }
      if (this.fastConn && !this.fastConn.open) {
        try {
          this.fastConn.close();
        } catch {
          // ignore
        }
        this.fastConn = null;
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
        this.resetDiagnostics();
        this.startWssHeartbeat(token);
        this.startRttLoop(token);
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
      this.dispatchIncomingMessage(env.data);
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

    this.setStatus('connecting', `正在嘗試雙通道 P2P 直連房間 ${this.roomCode}...`);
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

      // Channel 1: Reliable ordered channel for critical gameplay events
      const evtConn = peer.connect(targetId, {
        label: 'evt',
        reliable: true,
        serialization: 'json',
      });
      this.bindWebRtcReliableChannel(evtConn, token, () => {
        fallbackToWss('P2P 協商受防火牆／NAT 阻擋');
      });

      // Channel 2: Unreliable unordered fast channel (reliable:false) for 30Hz positions & RTT
      const posConn = peer.connect(targetId, {
        label: 'pos',
        reliable: false,
        serialization: 'json',
      });
      this.bindWebRtcFastChannel(posConn, token);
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
          this.resetDiagnostics();
          this.startWssHeartbeat(token);
          this.startRttLoop(token);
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
          this.dispatchIncomingMessage(env.data);
        }
      },
      onError: () => {
        if (!settled) tryNextBroker();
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

  // ==================== WEBRTC DUAL-CHANNEL BINDINGS ====================
  private bindWebRtcReliableChannel(
    conn: DataConnection,
    token: number,
    onInitialFailure?: () => void
  ): void {
    if (this.reliableConn && this.reliableConn !== conn) {
      try {
        this.reliableConn.close();
      } catch {
        // ignore
      }
    }
    this.reliableConn = conn;
    let opened = false;
    let failedHandled = false;

    const handleFail = () => {
      if (token !== this.sessionToken || this.reliableConn !== conn || opened || failedHandled) return;
      failedHandled = true;
      if (onInitialFailure) onInitialFailure();
    };

    conn.on('open', () => {
      if (token !== this.sessionToken || this.reliableConn !== conn || this.activeTransport === 'wss') {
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
      const alreadyConnected = this.activeTransport === 'webrtc';
      this.activeTransport = 'webrtc';
      if (!alreadyConnected) {
        this.resetDiagnostics();
        this.startRttLoop(token);
        this.setStatus(
          'connected',
          this.fastConn?.open
            ? '雙人連線已建立！（⚡ 雙通道 P2P 極速直連）'
            : '雙人連線已建立！（⚡ P2P 直連通道）'
        );
        this.cb.onPeerConnected();
      }
    });

    conn.on('iceStateChanged', (iceState) => {
      if (token !== this.sessionToken || this.reliableConn !== conn || opened) return;
      if (iceState === 'checking' && this.role === 'guest') {
        this.setStatus('connecting', `已找到房間 ${this.roomCode}，正在建立 P2P 雙通道...`);
      } else if (iceState === 'failed') {
        handleFail();
      }
    });

    conn.on('data', (raw) => {
      if (token !== this.sessionToken || this.reliableConn !== conn) return;
      this.dispatchIncomingMessage(raw);
    });

    conn.on('close', () => {
      if (token !== this.sessionToken || this.reliableConn !== conn) return;
      if (!opened) {
        handleFail();
        return;
      }
      this.reliableConn = null;
      try {
        this.fastConn?.close();
      } catch {
        // ignore
      }
      this.fastConn = null;
      if (this.activeTransport === 'webrtc') {
        if (this.rttTimer) {
          clearInterval(this.rttTimer);
          this.rttTimer = null;
        }
        this.activeTransport = 'none';
        this.resetDiagnostics();
        this.setStatus(this.role === 'host' ? 'waiting' : 'idle', '夥伴已離線');
        this.cb.onPeerDisconnected();
      }
    });

    conn.on('error', () => {
      if (token !== this.sessionToken || this.reliableConn !== conn) return;
      if (!opened) handleFail();
    });
  }

  private bindWebRtcFastChannel(conn: DataConnection, token: number): void {
    if (this.fastConn && this.fastConn !== conn) {
      try {
        this.fastConn.close();
      } catch {
        // ignore
      }
    }
    this.fastConn = conn;

    conn.on('open', () => {
      if (token !== this.sessionToken || this.fastConn !== conn || this.activeTransport === 'wss') {
        try {
          conn.close();
        } catch {
          // ignore
        }
        return;
      }
      if (this.activeTransport === 'webrtc') {
        this.setStatus('connected', '雙人連線已建立！（⚡ 雙通道 P2P 極速直連）');
      }
    });

    conn.on('data', (raw) => {
      if (token !== this.sessionToken || this.fastConn !== conn) return;
      this.dispatchIncomingMessage(raw);
    });

    conn.on('close', () => {
      if (this.fastConn === conn) {
        this.fastConn = null;
      }
    });

    conn.on('error', () => {
      // Fast channel is optional acceleration; reliableConn keeps gameplay alive if fastConn drops
      if (this.fastConn === conn) {
        this.fastConn = null;
      }
    });
  }

  // ==================== DUAL-CHANNEL SEND API ====================
  private sendRawFast(pkt: FastNetPacket, applyBackpressure: boolean): boolean {
    if (applyBackpressure && this.getFastBufferedAmount() > BUFFERED_DROP_LIMIT_BYTES) {
      this.droppedBackpressure += 1;
      return false;
    }

    if (this.activeTransport === 'webrtc') {
      const ch = this.fastConn?.open ? this.fastConn : this.reliableConn;
      if (ch?.open) {
        try {
          ch.send(pkt);
          if (pkt.t === 'p' || pkt.t === 'w') {
            this.lastPacketBytes = measurePacketBytes(pkt);
          }
          return true;
        } catch {
          return false;
        }
      }
      return false;
    }

    if (this.activeTransport === 'wss' && this.activeWss?.isReady()) {
      const ok = this.publishWssEnvelope(this.activeWss, {
        ctrl: 'msg',
        sid: this.localSessionId,
        data: pkt,
      });
      if (ok && (pkt.t === 'p' || pkt.t === 'w')) {
        this.lastPacketBytes = measurePacketBytes(pkt);
      }
      return ok;
    }

    return false;
  }

  /**
   * Sends high-frequency position / delta world packets on the fast unordered
   * channel (reliable: false) with backpressure drop protection (> 8192 bytes).
   */
  public sendFast(pkt: CompactPosPacket | CompactWorldDeltaPacket): boolean {
    if (pkt.t === 'p') {
      pkt.q = ++this.txPosSeq;
    } else {
      pkt.q = ++this.txWorldSeq;
    }
    return this.sendRawFast(pkt, true);
  }

  /**
   * Sends critical discrete events on the reliable ordered channel (reliable: true).
   */
  public sendReliable(msg: ReliableNetMessage): void {
    if (this.activeTransport === 'webrtc' && this.reliableConn?.open) {
      try {
        this.reliableConn.send(msg);
      } catch {
        // ignore transient send errors
      }
      return;
    }

    if (this.activeTransport === 'wss' && this.activeWss?.isReady()) {
      this.publishWssEnvelope(this.activeWss, {
        ctrl: 'msg',
        sid: this.localSessionId,
        data: msg,
      });
    }
  }

  /** Backwards-compatible alias routing critical messages via sendReliable. */
  public send(msg: ReliableNetMessage): void {
    this.sendReliable(msg);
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
    this.resetDiagnostics();
    this.status = 'idle';
  }
}

// ==================== COMPACT DELTA SERIALIZERS ====================
export function serializeRobbersCompact(robbers: RobberEntity[]): CompactRobberDelta[] {
  return robbers.map((r) => {
    const item: CompactRobberDelta = {
      i: r.id,
      x: Math.round(r.x),
      y: Math.round(r.y),
      w: round1(r.walkPhase),
      j: round1(r.jailedSec),
    };
    if (r.taunt) item.m = r.taunt;
    if (r.tauntTimer > 0.05) item.k = round1(r.tauntTimer);
    return item;
  });
}

export function serializeMovingVehiclesCompact(
  vehicles: WorldVehicle[],
  nowMs: number
): CompactVehicleDelta[] {
  const out: CompactVehicleDelta[] = [];
  for (const v of vehicles) {
    const active =
      (v.driverId !== null && v.driverId !== undefined) ||
      Math.abs(v.speed) > 1 ||
      (v.dirtyUntil !== undefined && v.dirtyUntil >= nowMs);
    if (!active) continue;
    const item: CompactVehicleDelta = {
      i: v.uid,
      x: Math.round(v.x),
      y: Math.round(v.y),
      a: round1(v.angle),
      v: Math.round(v.speed),
      u: Math.round(v.fuel),
      h: Math.round(v.hp),
    };
    if (v.jumpZ > 0.2) item.z = round1(v.jumpZ);
    if (v.driverId === 'host') item.d = 'h';
    else if (v.driverId === 'guest') item.d = 'g';
    if (v.passengerId === 'host') item.p = 'h';
    else if (v.passengerId === 'guest') item.p = 'g';
    out.push(item);
  }
  return out;
}

export function serializeAllVehiclesFull(vehicles: WorldVehicle[]): NetVehicleFullSnapshot[] {
  return vehicles.map((v) => ({
    uid: v.uid,
    typeId: v.typeId,
    category: v.category,
    x: Math.round(v.x),
    y: Math.round(v.y),
    angle: round1(v.angle),
    speed: Math.round(v.speed),
    fuel: Math.round(v.fuel),
    hp: Math.round(v.hp),
    jumpZ: round1(v.jumpZ),
    driverId: v.driverId ?? null,
    passengerId: v.passengerId ?? null,
    custom: v.custom,
    savedHouseId: v.savedHouseId,
  }));
}
