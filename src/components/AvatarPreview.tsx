import { useEffect, useRef } from 'react';
import { drawDetective } from '../engine/avatarRenderer';
import type { CareerId, EquippedGear } from '../types/game';

interface AvatarPreviewProps {
  equipped: EquippedGear;
  career: CareerId;
  width?: number;
  height?: number;
  scale?: number;
  className?: string;
}

export function AvatarPreview({
  equipped,
  career,
  width = 136,
  height = 136,
  scale = 1.65,
  className = '',
}: AvatarPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);
    drawDetective(ctx, width / 2, height * 0.63, scale, 1, 0, equipped, career);
    ctx.restore();
  }, [equipped, career, width, height, scale]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className={`block mx-auto ${className}`}
    />
  );
}
