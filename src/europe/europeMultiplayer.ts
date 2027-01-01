import Peer, { type DataConnection } from 'peerjs';
import {
  generateRoomCode,
  normalizeRoomCode,
  PUBLIC_STUN_SERVERS,
} from '../engine/multiplayerEngine';
import type { GradeLevel } from '../types/game';
import type {
  EuropeGameState,
  EuropeUnitType,
  FacilityType,
  LobbyPlayerSlot,
  StratagemId,
} from './types';

const EU_PEER_PREFIX = 'eurtk-v1-';

export type EuropePeerStatus = 'idle' | 'creating' | 'waiting' | 'connecting' | 'connected' | 'error';

export type EuropeActionCommand =
  | {
      kind: 'build';
      cityId: string;
      officerId: string;
      facilityType: FacilityType;
      col: number;
      row: number;
      quizCorrect: boolean;
    }
  | {
      kind: 'absorb';
      cityId: string;
      officerId: string;
      targetKey: string;
      sacrificeKey: string;
      quizCorrect: boolean;
    }
  | { kind: 'patrol'; cityId: string; officerId: string; quizCorrect: boolean }
  | { kind: 'recruit'; cityId: string; officerId: string; quizCorrect: boolean }
  | {
      kind: 'produce';
      cityId: string;
      officerId: string;
      unitType: EuropeUnitType;
      quizCorrect: boolean;
    }
  | {
      kind: 'recruit_officer';
      cityId: string;
      officerId: string;
      targetOfficerId: string;
      quizCorrect: boolean;
    }
  | {
      kind: 'dispatch';
      cityId: string;
      mainOfficerId: string;
      subOfficerIds: string[];
      unitType: Exclude<EuropeUnitType, 'boat'>;
      troops: number;
    }
  | { kind: 'move'; unitId: string; col: number; row: number }
  | { kind: 'recall'; unitId: string }
  | {
      kind: 'attack';
      unitId: string;
      targetCol: number;
      targetRow: number;
      tacticId: string | null;
      quizCorrect: boolean;
    }
  | {
      kind: 'stratagem';
      unitId: string;
      stratagemId: StratagemId;
      targetCol: number;
      targetRow: number;
      quizCorrect: boolean;
    }
  | {
      kind: 'duel';
      attackerUnitId: string;
      defenderUnitId: string;
      attackerWon: boolean;
      quizCorrectCount: number;
    }
  | {
      kind: 'diplomacy';
      targetFactionId: string;
      diplomacyKind: 'ally' | 'surrender';
      quizCorrect: boolean;
    }
  | { kind: 'tech'; techId: string; quizCorrect: boolean }
  | { kind: 'end_turn' };

export type EuropeNetMessage =
  | {
      t: 'join_req';
      clientId: string;
      name: string;
      countryId: string;
      gradeLevel: GradeLevel;
    }
  | {
      t: 'update_slot';
      clientId: string;
      name: string;
      countryId: string;
      gradeLevel: GradeLevel;
    }
  | {
      t: 'lobby_sync';
      slots: LobbyPlayerSlot[];
      aiCount: number;
    }
  | {
      t: 'state_sync';
      state: EuropeGameState;
    }
  | {
      t: 'action_req';
      clientId: string;
      action: EuropeActionCommand;
    }
  | {
      t: 'chat';
      senderName: string;
      text: string;
    };

export const EUROPE_QUICK_CHATS: string[] = [
  '我們結盟合作吧！',
  '你的中文答題好厲害！',
  '看我的超級戰法！',
  '我要從海路進攻啦！',
  '輪到你行動囉！',
];

export interface EuropePeerCallbacks {
  onStatus: (status: EuropePeerStatus, detail: string) => void;
  onMessage: (msg: EuropeNetMessage, fromPeerId: string) => void;
  onGuestDisconnected?: (peerId: string) => void;
}

export class EuropePeerClient {
  private peer: Peer | null = null;
  private hostConns = new Map<string, DataConnection>(); // Host -> multiple Guests (up to 3)
  private guestConn: DataConnection | null = null;       // Guest -> Host
  private callbacks: EuropePeerCallbacks;
  public role: 'none' | 'host' | 'guest' = 'none';
  public roomCode = '';
  public localPeerId = '';

  constructor(callbacks: EuropePeerCallbacks) {
    this.callbacks = callbacks;
  }

  public createRoom(): string {
    this.destroy();
    const code = generateRoomCode();
    this.roomCode = code;
    this.role = 'host';
    const peerId = `${EU_PEER_PREFIX}${code.toLowerCase()}`;
    this.callbacks.onStatus('creating', `正在建立歐洲三國志房間 ${code}...`);

    const peer = new Peer(peerId, {
      debug: 0,
      config: { iceServers: PUBLIC_STUN_SERVERS },
    });
    this.peer = peer;

    peer.on('open', (id) => {
      this.localPeerId = id;
      this.callbacks.onStatus('waiting', `房間 ${code} 已就緒！最多可邀請 3 位好友連線加入`);
    });

    peer.on('connection', (conn) => {
      if (this.hostConns.size >= 3) {
        conn.close();
        return;
      }
      conn.on('open', () => {
        this.hostConns.set(conn.peer, conn);
        this.callbacks.onStatus(
          'connected',
          `房間 ${this.roomCode} 連線中（目前 ${this.hostConns.size + 1}/4 位玩家）`
        );
      });
      conn.on('data', (raw) => {
        if (raw && typeof raw === 'object' && 't' in (raw as Record<string, unknown>)) {
          this.callbacks.onMessage(raw as EuropeNetMessage, conn.peer);
        }
      });
      conn.on('close', () => {
        this.hostConns.delete(conn.peer);
        this.callbacks.onGuestDisconnected?.(conn.peer);
        this.callbacks.onStatus(
          this.hostConns.size > 0 ? 'connected' : 'waiting',
          this.hostConns.size > 0
            ? `房間 ${this.roomCode} 連線中（目前 ${this.hostConns.size + 1}/4 位玩家）`
            : `房間 ${this.roomCode} 等待好友加入...`
        );
      });
    });

    peer.on('error', (err) => {
      this.callbacks.onStatus('error', `連線發生錯誤：${err.message || err.type}`);
    });

    return code;
  }

  public joinRoom(
    rawCode: string,
    profile: { name: string; countryId: string; gradeLevel: GradeLevel }
  ): void {
    const code = normalizeRoomCode(rawCode);
    if (code.length < 4) {
      this.callbacks.onStatus('error', '請輸入有效的 4～6 碼房號');
      return;
    }
    this.destroy();
    this.roomCode = code;
    this.role = 'guest';
    const hostPeerId = `${EU_PEER_PREFIX}${code.toLowerCase()}`;
    this.callbacks.onStatus('connecting', `正在連接房間 ${code}...`);

    const peer = new Peer({
      debug: 0,
      config: { iceServers: PUBLIC_STUN_SERVERS },
    });
    this.peer = peer;

    const timeout = window.setTimeout(() => {
      if (!this.guestConn || !this.guestConn.open) {
        this.callbacks.onStatus('error', `無法連上房間 ${code}，請確認房主已開啟房間且房號正確`);
      }
    }, 10000);

    peer.on('open', (id) => {
      this.localPeerId = id;
      const conn = peer.connect(hostPeerId, { reliable: true });
      this.guestConn = conn;

      conn.on('open', () => {
        window.clearTimeout(timeout);
        this.callbacks.onStatus('connected', `已成功加入歐洲三國志房間 ${code}！`);
        this.send({
          t: 'join_req',
          clientId: id,
          name: profile.name,
          countryId: profile.countryId,
          gradeLevel: profile.gradeLevel,
        });
      });

      conn.on('data', (raw) => {
        if (raw && typeof raw === 'object' && 't' in (raw as Record<string, unknown>)) {
          this.callbacks.onMessage(raw as EuropeNetMessage, conn.peer);
        }
      });

      conn.on('close', () => {
        window.clearTimeout(timeout);
        this.callbacks.onStatus('error', '與房主的連線已中斷');
      });

      conn.on('error', (err) => {
        window.clearTimeout(timeout);
        this.callbacks.onStatus('error', `連線失敗：${err.message || err.type}`);
      });
    });

    peer.on('error', (err) => {
      window.clearTimeout(timeout);
      this.callbacks.onStatus('error', `PeerJS 錯誤：${err.message || err.type}`);
    });
  }

  public send(msg: EuropeNetMessage): void {
    if (this.role === 'host') {
      for (const conn of this.hostConns.values()) {
        if (conn.open) {
          try {
            conn.send(msg);
          } catch {
            // ignore transient send error
          }
        }
      }
    } else if (this.role === 'guest' && this.guestConn?.open) {
      try {
        this.guestConn.send(msg);
      } catch {
        // ignore
      }
    }
  }

  public getConnectedGuestCount(): number {
    return this.hostConns.size;
  }

  public destroy(): void {
    for (const c of this.hostConns.values()) {
      try {
        c.close();
      } catch {
        // ignore
      }
    }
    this.hostConns.clear();
    if (this.guestConn) {
      try {
        this.guestConn.close();
      } catch {
        // ignore
      }
      this.guestConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.role = 'none';
    this.roomCode = '';
    this.localPeerId = '';
  }
}
