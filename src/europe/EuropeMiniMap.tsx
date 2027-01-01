import { useEffect, useRef } from 'react';
import { getTerrainAt, MAP_COLS, MAP_ROWS } from './europeMapData';
import type { EuropeGameState, HexCoord } from './types';

interface EuropeMiniMapProps {
  state: EuropeGameState;
  selectedHex: HexCoord | null;
  onJumpToHex: (col: number, row: number) => void;
}

export function EuropeMiniMap({ state, selectedHex, onJumpToHex }: EuropeMiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const cellW = cw / (MAP_COLS + 0.5);
    const cellH = ch / MAP_ROWS;

    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, cw, ch);

    for (let r = 0; r < MAP_ROWS; r++) {
      const xOff = (r & 1) ? cellW * 0.5 : 0;
      for (let c = 0; c < MAP_COLS; c++) {
        const t = getTerrainAt(c, r);
        if (t === 'sea') continue;
        if (t === 'plain') ctx.fillStyle = '#86efac';
        else if (t === 'forest') ctx.fillStyle = '#22c55e';
        else if (t === 'mountain') ctx.fillStyle = '#64748b';
        else if (t === 'pass') ctx.fillStyle = '#fde047';
        else ctx.fillStyle = '#fef08a';
        ctx.fillRect(c * cellW + xOff, r * cellH, cellW + 0.6, cellH + 0.6);
      }
    }

    const facColor = new Map(state.factions.map((f) => [f.id, f.color]));

    // Draw 20 European countries
    for (const city of Object.values(state.cities)) {
      const xOff = (city.row & 1) ? cellW * 0.5 : 0;
      const cx = city.col * cellW + xOff + cellW * 0.5;
      const cy = city.row * cellH + cellH * 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.3, 0, Math.PI * 2);
      ctx.fillStyle = city.factionId ? (facColor.get(city.factionId) ?? '#94a3b8') : '#e2e8f0';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
    }

    // Draw units as bright diamonds
    for (const u of Object.values(state.units)) {
      const xOff = (u.row & 1) ? cellW * 0.5 : 0;
      const cx = u.col * cellW + xOff + cellW * 0.5;
      const cy = u.row * cellH + cellH * 0.5;
      ctx.fillStyle = facColor.get(u.factionId) ?? '#facc15';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 3.6);
      ctx.lineTo(cx + 3.6, cy);
      ctx.lineTo(cx, cy + 3.6);
      ctx.lineTo(cx - 3.6, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Highlight selected hex
    if (selectedHex) {
      const xOff = (selectedHex.row & 1) ? cellW * 0.5 : 0;
      const cx = selectedHex.col * cellW + xOff + cellW * 0.5;
      const cy = selectedHex.row * cellH + cellH * 0.5;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 5, cy - 5, 10, 10);
    }
  }, [state, selectedHex]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const col = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(nx * MAP_COLS)));
    const row = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(ny * MAP_ROWS)));
    onJumpToHex(col, row);
  };

  return (
    <div className="bg-slate-900/85 backdrop-blur-md rounded-2xl border-2 border-sky-400/70 p-1.5 shadow-xl">
      <div className="flex items-center justify-between px-1 pb-1 text-[10px] font-black text-sky-200">
        <span>🗺️ 歐洲全圖（點擊跳轉）</span>
        <span>20 國</span>
      </div>
      <canvas
        id="europe-minimap"
        ref={canvasRef}
        width={216}
        height={144}
        onClick={handleClick}
        className="w-[180px] sm:w-[216px] h-[120px] sm:h-[144px] rounded-xl cursor-pointer block border border-sky-500/40"
      />
    </div>
  );
}
