import * as THREE from 'three';

const FONT_FAMILY = '"Noto Sans TC", "PingFang HK", "Microsoft JhengHei", sans-serif';

/**
 * Single reusable offscreen 2D canvas shared by ALL sign & sprite textures.
 * Keeps total browser <canvas> count at 1 instead of 700+, preventing Safari /
 * iOS / mobile GPU canvas-memory eviction that causes building signs to vanish!
 */
let scratchCanvas: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function getScratchContext(cw: number, ch: number): CanvasRenderingContext2D | null {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCanvas.width = cw;
    scratchCanvas.height = ch;
    scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (!scratchCtx) return null;
  if (scratchCanvas.width !== cw || scratchCanvas.height !== ch) {
    scratchCanvas.width = cw;
    scratchCanvas.height = ch;
  }
  return scratchCtx;
}

const textureCache = new Map<string, THREE.DataTexture>();
const sharedSpriteCache = new Map<string, THREE.DataTexture>();

function createDataTextureFromScratch(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number
): THREE.DataTexture {
  const pixels = new Uint8Array(ctx.getImageData(0, 0, cw, ch).data);
  const tex = new THREE.DataTexture(pixels, cw, ch, THREE.RGBAFormat);
  tex.flipY = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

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
    ctx.fillText(line2Raw, cw / 2, ch * 0.7, maxW);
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

export function createTextSignTexture(key: string, opts: TextSignOptions): THREE.DataTexture {
  const existing = textureCache.get(key);
  if (existing) {
    return existing;
  }

  const cw = opts.width ?? 512;
  const ch = opts.height ?? 144;
  const ctx = getScratchContext(cw, ch);
  let tex: THREE.DataTexture;
  if (ctx) {
    paintSignCanvas(ctx, opts);
    tex = createDataTextureFromScratch(ctx, cw, ch);
  } else {
    tex = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
  }

  textureCache.set(key, tex);
  return tex;
}

export function disposeTextureCache(): void {
  for (const tex of textureCache.values()) {
    tex.dispose();
  }
  textureCache.clear();
  for (const tex of sharedSpriteCache.values()) {
    tex.dispose();
  }
  sharedSpriteCache.clear();
}

/**
 * Memory-safe dynamic sprite label backed by a single shared scratch <canvas>
 * and GPU DataTextures:
 * - Zero per-sprite <canvas> elements (immune to Safari/iOS canvas memory cap!)
 * - Lazy GPU texture binding (unused badges allocate 0 bytes of VRAM)
 * - Automatic shared texture deduplication for static/repeated signs (e.g. 76x 🚪 門口 -> 1 texture!)
 * - Automatic in-place owned DataTexture for rapidly changing timers/bubbles (zero cache bloat!)
 */
export class DynamicLabelSprite {
  public readonly sprite: THREE.Sprite;
  private readonly cw: number;
  private readonly ch: number;
  private readonly material: THREE.SpriteMaterial;
  private ownedTexture: THREE.DataTexture | null = null;
  private lastSignature = '';
  private updateCount = 0;
  private hasTexture = false;
  private desiredVisible = true;

  constructor(canvasWidth = 384, canvasHeight = 96, depthTest = false) {
    this.cw = canvasWidth;
    this.ch = canvasHeight;

    this.material = new THREE.SpriteMaterial({
      map: null,
      transparent: true,
      depthTest,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.renderOrder = depthTest ? 2 : 12;
    this.sprite.visible = false;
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
    const sig = `${this.cw}x${this.ch}|${text}|${bgColor}|${borderColor}|${textColor}|${opts?.subText ?? ''}|${opts?.subTextColor ?? ''}|${opts?.fontSize ?? ''}|${opts?.borderWidth ?? 6}|${opts?.radius ?? 24}|${opts?.transparentBg ? 1 : 0}|${opts?.allowWrap ? 1 : 0}`;
    if (sig === this.lastSignature && this.hasTexture) return;
    this.lastSignature = sig;
    this.updateCount++;

    const paintOpts: TextSignOptions = {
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
    };

    // Static / rarely-changing labels share deduplicated textures across the entire world
    if (this.updateCount <= 2 && !this.ownedTexture) {
      let shared = sharedSpriteCache.get(sig);
      if (!shared) {
        const ctx = getScratchContext(this.cw, this.ch);
        if (ctx) {
          paintSignCanvas(ctx, paintOpts);
          shared = createDataTextureFromScratch(ctx, this.cw, this.ch);
          sharedSpriteCache.set(sig, shared);
        }
      }
      if (shared) {
        this.material.map = shared;
        this.material.needsUpdate = true;
        this.hasTexture = true;
        this.sprite.visible = this.desiredVisible;
        return;
      }
    }

    // Frequently-changing labels (timers, chat bubbles, distances) reuse a single owned DataTexture in-place
    const ctx = getScratchContext(this.cw, this.ch);
    if (!ctx) return;
    paintSignCanvas(ctx, paintOpts);
    const src = ctx.getImageData(0, 0, this.cw, this.ch).data;

    if (!this.ownedTexture) {
      this.ownedTexture = new THREE.DataTexture(new Uint8Array(src), this.cw, this.ch, THREE.RGBAFormat);
      this.ownedTexture.flipY = true;
      this.ownedTexture.colorSpace = THREE.SRGBColorSpace;
      this.ownedTexture.minFilter = THREE.LinearFilter;
      this.ownedTexture.magFilter = THREE.LinearFilter;
      this.ownedTexture.generateMipmaps = false;
      this.ownedTexture.needsUpdate = true;
      this.material.map = this.ownedTexture;
      this.material.needsUpdate = true;
    } else {
      (this.ownedTexture.image.data as Uint8Array).set(src);
      this.ownedTexture.needsUpdate = true;
    }
    this.hasTexture = true;
    this.sprite.visible = this.desiredVisible;
  }

  public setVisible(v: boolean): void {
    this.desiredVisible = v;
    this.sprite.visible = v && this.hasTexture;
  }

  public dispose(): void {
    this.ownedTexture?.dispose();
    this.ownedTexture = null;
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
    fog: false,
    toneMapped: false,
  });
  return new THREE.Mesh(geo, mat);
}
