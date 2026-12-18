import * as THREE from 'three';

const FONT_FAMILY = '"Noto Sans TC", "PingFang HK", "Microsoft JhengHei", sans-serif';
const MAX_CACHE_SIZE = 280;

const textureCache = new Map<string, THREE.CanvasTexture>();

function drawRoundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export interface TextSignOptions {
  text: string;
  icon?: string;
  subText?: string;
  bgColor?: string;
  borderColor?: string;
  textColor?: string;
  subTextColor?: string;
  borderWidth?: number;
  width?: number;
  height?: number;
  fontSize?: number;
  subFontSize?: number;
  radius?: number;
  allowWrap?: boolean;
  transparentBg?: boolean;
}

function paintSignCanvas(ctx: CanvasRenderingContext2D, opts: TextSignOptions): void {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  ctx.clearRect(0, 0, cw, ch);

  const bw = opts.borderWidth ?? 6;
  const pad = Math.max(4, bw / 2 + 2);
  const rad = opts.radius ?? 22;

  if (!opts.transparentBg) {
    drawRoundRectPath(ctx, pad, pad, cw - pad * 2, ch - pad * 2, rad);
    ctx.fillStyle = opts.bgColor ?? '#0f172a';
    ctx.fill();
    if (bw > 0 && opts.borderColor) {
      ctx.strokeStyle = opts.borderColor;
      ctx.lineWidth = bw;
      ctx.stroke();
    }
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fullText = opts.icon ? `${opts.icon} ${opts.text}` : opts.text;
  const shouldWrap = Boolean(opts.allowWrap && opts.text.length > 8);

  if (shouldWrap) {
    // Clean split for long Hong Kong landmark names like 油蔴地天主教小學（海泓道）
    const parenIdx = opts.text.indexOf('（');
    const line1Raw =
      parenIdx > 0
        ? opts.text.slice(0, parenIdx)
        : opts.text.slice(0, Math.ceil(opts.text.length / 2));
    const line2Raw =
      parenIdx > 0
        ? opts.text.slice(parenIdx)
        : opts.text.slice(Math.ceil(opts.text.length / 2));
    const line1 = opts.icon ? `${opts.icon} ${line1Raw}` : line1Raw;

    const fs1 = opts.fontSize ?? Math.round(ch * 0.29);
    const fs2 = opts.subFontSize ?? Math.round(ch * 0.24);
    const maxW = cw - pad * 2 - 20;

    ctx.fillStyle = opts.textColor ?? '#ffffff';
    ctx.font = `900 ${fs1}px ${FONT_FAMILY}`;
    ctx.fillText(line1, cw / 2, ch * 0.34, maxW);

    ctx.fillStyle = opts.subTextColor ?? '#fde047';
    ctx.font = `900 ${fs2}px ${FONT_FAMILY}`;
    ctx.fillText(line2Raw, cw / 2, ch * 0.70, maxW);
  } else if (opts.subText) {
    const fs1 = opts.fontSize ?? Math.round(ch * 0.32);
    const fs2 = opts.subFontSize ?? Math.round(ch * 0.22);
    const maxW = cw - pad * 2 - 18;

    ctx.fillStyle = opts.textColor ?? '#ffffff';
    ctx.font = `900 ${fs1}px ${FONT_FAMILY}`;
    ctx.fillText(fullText, cw / 2, ch * 0.36, maxW);

    ctx.fillStyle = opts.subTextColor ?? '#fef08a';
    ctx.font = `900 ${fs2}px ${FONT_FAMILY}`;
    ctx.fillText(opts.subText, cw / 2, ch * 0.71, maxW);
  } else {
    const fs = opts.fontSize ?? Math.round(ch * 0.44);
    const maxW = cw - pad * 2 - 18;
    ctx.fillStyle = opts.textColor ?? '#ffffff';
    ctx.font = `900 ${fs}px ${FONT_FAMILY}`;
    if (opts.transparentBg) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = Math.max(4, Math.round(fs * 0.14));
      ctx.lineJoin = 'round';
      ctx.strokeText(fullText, cw / 2, ch / 2 + 1, maxW);
    }
    ctx.fillText(fullText, cw / 2, ch / 2 + 1, maxW);
  }
}

export function createTextSignTexture(key: string, opts: TextSignOptions): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) {
    // LRU touch
    textureCache.delete(key);
    textureCache.set(key, existing);
    return existing;
  }

  if (textureCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = textureCache.keys().next().value;
    if (oldestKey !== undefined) {
      const oldTex = textureCache.get(oldestKey);
      oldTex?.dispose();
      textureCache.delete(oldestKey);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = opts.width ?? 512;
  canvas.height = opts.height ?? 144;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    paintSignCanvas(ctx, opts);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  textureCache.set(key, tex);
  return tex;
}

export function disposeTextureCache(): void {
  for (const tex of textureCache.values()) {
    tex.dispose();
  }
  textureCache.clear();
}

/**
 * Reusable dynamic sprite label with dirty-checking so updating countdowns,
 * chat bubbles, vehicle tags, or guide distances causes ZERO per-frame allocations.
 */
export class DynamicLabelSprite {
  public readonly sprite: THREE.Sprite;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly texture: THREE.CanvasTexture;
  private readonly material: THREE.SpriteMaterial;
  private lastSignature = '';

  constructor(canvasWidth = 384, canvasHeight = 96, depthTest = false) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = canvasWidth;
    this.canvas.height = canvasHeight;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    this.material = new THREE.SpriteMaterial({
      map: this.texture,
      transparent: true,
      depthTest,
      depthWrite: false,
    });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.renderOrder = depthTest ? 2 : 12;
  }

  public update(
    text: string,
    bgColor: string,
    borderColor: string,
    textColor: string,
    scaleW: number,
    scaleH: number,
    opts?: {
      subText?: string;
      subTextColor?: string;
      fontSize?: number;
      borderWidth?: number;
      radius?: number;
      transparentBg?: boolean;
      allowWrap?: boolean;
    }
  ): void {
    this.sprite.scale.set(scaleW, scaleH, 1);
    const sig = `${text}|${bgColor}|${borderColor}|${textColor}|${opts?.subText ?? ''}|${opts?.subTextColor ?? ''}|${opts?.fontSize ?? ''}|${opts?.transparentBg ? 1 : 0}|${opts?.allowWrap ? 1 : 0}`;
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;

    if (this.ctx) {
      paintSignCanvas(this.ctx, {
        text,
        bgColor,
        borderColor,
        textColor,
        subText: opts?.subText,
        subTextColor: opts?.subTextColor,
        fontSize: opts?.fontSize,
        borderWidth: opts?.borderWidth ?? 6,
        radius: opts?.radius ?? 24,
        transparentBg: opts?.transparentBg,
        allowWrap: opts?.allowWrap,
      });
      this.texture.needsUpdate = true;
    }
  }

  public setVisible(v: boolean): void {
    this.sprite.visible = v;
  }

  public dispose(): void {
    this.texture.dispose();
    this.material.dispose();
  }
}

/**
 * Helper to create a crisp ground/wall plaque mesh from a cached text texture.
 */
export function createSignPlane(
  key: string,
  opts: TextSignOptions,
  worldW: number,
  worldH: number,
  depthWrite = true
): THREE.Mesh {
  const tex = createTextSignTexture(key, opts);
  const geo = new THREE.PlaneGeometry(worldW, worldH);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite,
    toneMapped: false,
  });
  return new THREE.Mesh(geo, mat);
}
