import Peer, { type DataConnection } from 'peerjs';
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

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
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

export class PeerMultiplayerClient {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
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

  private bindConnection(conn: DataConnection): void {
    if (this.conn && this.conn !== conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
    }
    this.conn = conn;

    conn.on('open', () => {
      this.setStatus('connected', '雙人連線已建立！');
      this.cb.onPeerConnected();
    });

    conn.on('data', (raw) => {
      if (raw && typeof raw === 'object' && 'type' in raw) {
        this.cb.onMessage(raw as NetMessage);
      }
    });

    conn.on('close', () => {
      this.conn = null;
      this.setStatus(this.role === 'host' ? 'waiting' : 'idle', '夥伴已離線');
      this.cb.onPeerDisconnected();
    });

    conn.on('error', (err) => {
      this.setStatus('error', `連線發生錯誤：${err.message || '請重試'}`);
    });
  }

  public createHostRoom(customCode?: string): string {
    this.destroy();
    this.role = 'host';
    this.roomCode = (customCode || generateRoomCode()).toUpperCase();
    this.setStatus('creating', '正在建立雙人房間...');

    const peerId = `${ROOM_PREFIX}${this.roomCode}`;
    const peer = new Peer(peerId, { debug: 0 });
    this.peer = peer;

    peer.on('open', () => {
      this.setStatus('waiting', `房間已建立！房號：${this.roomCode}，等待夥伴加入...`);
    });

    peer.on('connection', (incoming) => {
      this.bindConnection(incoming);
    });

    peer.on('error', (err) => {
      this.setStatus('error', `建立房間失敗（${err.type || err.message}），請重試`);
    });

    return this.roomCode;
  }

  public joinRoom(code: string): void {
    this.destroy();
    this.role = 'guest';
    this.roomCode = code.trim().toUpperCase();
    if (this.roomCode.length < 4) {
      this.setStatus('error', '請輸入 4～6 碼有效房號！');
      return;
    }
    this.setStatus('connecting', `正在連線至房間 ${this.roomCode}...`);

    const peer = new Peer({ debug: 0 });
    this.peer = peer;

    peer.on('open', () => {
      const targetId = `${ROOM_PREFIX}${this.roomCode}`;
      const conn = peer.connect(targetId, { reliable: true });
      this.bindConnection(conn);
    });

    peer.on('error', (err) => {
      this.setStatus(
        'error',
        err.type === 'peer-unavailable'
          ? `找不到房號「${this.roomCode}」，請確認房主已建立房間！`
          : `連線失敗：${err.message || err.type}`
      );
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
    : vehicles.filter(
        (v) =>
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
