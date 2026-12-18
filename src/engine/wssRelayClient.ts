/**
 * Lightweight, zero-dependency MQTT v3.1.1 over Secure WebSocket (WSS) client
 * for static GitHub Pages deployments.
 *
 * Used as an automatic firewall/NAT-proof relay transport whenever WebRTC P2P
 * negotiation fails (e.g., symmetric NAT, VPN, school/office firewall, or
 * browser privacy extensions blocking WebRTC ICE).
 */

export const PUBLIC_WSS_MQTT_BROKERS: { name: string; url: string }[] = [
  { name: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' },
  { name: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
  { name: 'Mosquitto', url: 'wss://test.mosquitto.org:8081/mqtt' },
];

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function encodeRemainingLength(length: number): number[] {
  const bytes: number[] = [];
  let x = length;
  do {
    let encodedByte = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) encodedByte |= 0x80;
    bytes.push(encodedByte);
  } while (x > 0);
  return bytes;
}

function encodeUtf8Field(str: string): Uint8Array {
  const utf8 = textEncoder.encode(str);
  const out = new Uint8Array(2 + utf8.length);
  out[0] = (utf8.length >> 8) & 0xff;
  out[1] = utf8.length & 0xff;
  out.set(utf8, 2);
  return out;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function buildMqttPacket(fixedHeaderByte: number, payload: Uint8Array): Uint8Array {
  const remLen = new Uint8Array(encodeRemainingLength(payload.length));
  const out = new Uint8Array(1 + remLen.length + payload.length);
  out[0] = fixedHeaderByte;
  out.set(remLen, 1);
  out.set(payload, 1 + remLen.length);
  return out;
}

function buildConnectPacket(clientId: string, keepAliveSec = 30): Uint8Array {
  const protoName = encodeUtf8Field('MQTT');
  const protoLevel = new Uint8Array([0x04]); // MQTT 3.1.1
  const connectFlags = new Uint8Array([0x02]); // Clean Session
  const keepAlive = new Uint8Array([(keepAliveSec >> 8) & 0xff, keepAliveSec & 0xff]);
  const clientIdField = encodeUtf8Field(clientId);
  return buildMqttPacket(
    0x10,
    concatBytes([protoName, protoLevel, connectFlags, keepAlive, clientIdField])
  );
}

function buildSubscribePacket(packetId: number, topic: string): Uint8Array {
  const pidBytes = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const topicField = encodeUtf8Field(topic);
  const qosByte = new Uint8Array([0x00]); // QoS 0
  return buildMqttPacket(0x82, concatBytes([pidBytes, topicField, qosByte]));
}

function buildPublishPacket(topic: string, message: string): Uint8Array {
  const topicField = encodeUtf8Field(topic);
  const body = textEncoder.encode(message);
  return buildMqttPacket(0x30, concatBytes([topicField, body])); // QoS 0, no retain
}

const PINGREQ_PACKET = new Uint8Array([0xc0, 0x00]);
const DISCONNECT_PACKET = new Uint8Array([0xe0, 0x00]);

export interface MqttWssCallbacks {
  onReady: (brokerName: string) => void;
  onMessage: (topic: string, payload: string) => void;
  onError: (reason: string) => void;
  onClose: () => void;
}

export class MqttWssConnection {
  private ws: WebSocket | null = null;
  private rxBuf: Uint8Array = new Uint8Array(0);
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;
  private ready = false;
  private nextPacketId = 1;
  private readonly clientId: string;
  public readonly brokerName: string;
  public readonly brokerUrl: string;
  private readonly subscribeTopic: string;
  private readonly cb: MqttWssCallbacks;

  constructor(
    broker: { name: string; url: string },
    subscribeTopic: string,
    cb: MqttWssCallbacks
  ) {
    this.brokerName = broker.name;
    this.brokerUrl = broker.url;
    this.subscribeTopic = subscribeTopic;
    this.cb = cb;
    const rand = Math.random().toString(36).slice(2, 10);
    this.clientId = `hkword_${Date.now().toString(36).slice(-4)}_${rand}`;
    this.open();
  }

  public isReady(): boolean {
    return this.ready && !this.closed && this.ws?.readyState === WebSocket.OPEN;
  }

  public getBufferedAmount(): number {
    return this.ws ? this.ws.bufferedAmount : 0;
  }

  private open(): void {
    try {
      const ws = new WebSocket(this.brokerUrl, 'mqtt');
      ws.binaryType = 'arraybuffer';
      this.ws = ws;

      this.connectTimer = setTimeout(() => {
        if (!this.ready && !this.closed) {
          this.failAndClose(`${this.brokerName} 中繼連線逾時`);
        }
      }, 6000);

      ws.onopen = () => {
        if (this.closed) return;
        try {
          ws.send(buildConnectPacket(this.clientId, 30));
        } catch {
          this.failAndClose(`${this.brokerName} 握手傳送失敗`);
        }
      };

      ws.onmessage = (evt) => {
        if (this.closed) return;
        if (evt.data instanceof ArrayBuffer) {
          this.handleIncomingBytes(new Uint8Array(evt.data));
        }
      };

      ws.onerror = () => {
        if (this.closed) return;
        this.failAndClose(`${this.brokerName} WebSocket 連線失敗`);
      };

      ws.onclose = () => {
        const wasReady = this.ready;
        this.cleanupTimers();
        this.ready = false;
        if (!this.closed) {
          this.closed = true;
          if (!wasReady) {
            this.cb.onError(`${this.brokerName} 中繼關閉連線`);
          }
          this.cb.onClose();
        }
      };
    } catch {
      this.failAndClose(`無法建立 ${this.brokerName} WebSocket`);
    }
  }

  private cleanupTimers(): void {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private failAndClose(reason: string): void {
    if (this.closed) return;
    this.closed = true;
    this.ready = false;
    this.cleanupTimers();
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
    this.cb.onError(reason);
  }

  private handleIncomingBytes(chunk: Uint8Array): void {
    this.rxBuf = concatBytes([this.rxBuf, chunk]);

    while (this.rxBuf.length >= 2) {
      const header = this.rxBuf[0];
      let multiplier = 1;
      let remLen = 0;
      let idx = 1;
      let completeLength = false;

      while (idx < this.rxBuf.length && idx <= 4) {
        const byte = this.rxBuf[idx];
        remLen += (byte & 0x7f) * multiplier;
        idx += 1;
        if ((byte & 0x80) === 0) {
          completeLength = true;
          break;
        }
        multiplier *= 128;
      }

      if (!completeLength) break;
      const totalLen = idx + remLen;
      if (this.rxBuf.length < totalLen) break;

      const body = this.rxBuf.subarray(idx, totalLen);
      this.rxBuf = this.rxBuf.slice(totalLen);

      const packetType = header >> 4;
      if (packetType === 2) {
        // CONNACK
        if (body.length >= 2 && body[1] === 0x00) {
          this.subscribe(this.subscribeTopic);
        } else {
          this.failAndClose(`${this.brokerName} 拒絕連線（code=${body[1] ?? -1}）`);
          return;
        }
      } else if (packetType === 9) {
        // SUBACK
        if (!this.ready) {
          this.ready = true;
          if (this.connectTimer) {
            clearTimeout(this.connectTimer);
            this.connectTimer = null;
          }
          this.pingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              try {
                this.ws.send(PINGREQ_PACKET);
              } catch {
                // ignore
              }
            }
          }, 15000);
          this.cb.onReady(this.brokerName);
        }
      } else if (packetType === 3) {
        // PUBLISH
        if (body.length < 2) continue;
        const topicLen = (body[0] << 8) | body[1];
        if (body.length < 2 + topicLen) continue;
        const topic = textDecoder.decode(body.subarray(2, 2 + topicLen));
        const qos = (header >> 1) & 0x03;
        const payloadStart = 2 + topicLen + (qos > 0 ? 2 : 0);
        if (payloadStart > body.length) continue;
        const payload = textDecoder.decode(body.subarray(payloadStart));
        this.cb.onMessage(topic, payload);
      }
      // PINGRESP (13) and others are ignored cleanly
    }
  }

  private subscribe(topic: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const pid = this.nextPacketId++;
    if (this.nextPacketId > 65535) this.nextPacketId = 1;
    try {
      this.ws.send(buildSubscribePacket(pid, topic));
    } catch {
      this.failAndClose(`${this.brokerName} 訂閱主題失敗`);
    }
  }

  public publish(topic: string, payload: string): boolean {
    if (!this.isReady() || !this.ws) return false;
    try {
      this.ws.send(buildPublishPacket(topic, payload));
      return true;
    } catch {
      return false;
    }
  }

  public close(): void {
    if (this.closed) return;
    this.closed = true;
    this.ready = false;
    this.cleanupTimers();
    try {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(DISCONNECT_PACKET);
      }
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
  }
}
