import { getCareerById } from '../data/careers';
import { WARDROBE_ITEMS } from '../data/wardrobe';
import type { CareerId, EquippedGear } from '../types/game';

export const CanvasKit = {
  roundRect(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  },
  solidBox(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string | null,
    stroke: string | null,
    lw = 2
  ): void {
    this.roundRect(c, x, y, w, h, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
    }
  },
};

/**
 * Reusable 100% opaque solid vector character renderer shared by:
 * - Main top-down HK city map
 * - Career Center live preview
 * - Detective Wardrobe enlarged preview
 */
export function drawDetective(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1,
  walkPhase: number,
  eq: EquippedGear,
  careerId: CareerId
): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  const careerObj = getCareerById(careerId);
  const outfitObj =
    WARDROBE_ITEMS.outfit.find((o) => o.id === eq.outfit) ?? WARDROBE_ITEMS.outfit[0];
  const useCareerUniform = careerId !== 'detective';
  const coatColor = useCareerUniform ? careerObj.style.coat : (outfitObj.color ?? '#d97706');
  const trimColor = useCareerUniform ? careerObj.style.trim : (outfitObj.trim ?? '#78350f');
  const bob = Math.abs(Math.sin(walkPhase)) * 3.2;

  // Ground shadow
  c.fillStyle = 'rgba(15, 23, 42, 0.28)';
  c.beginPath();
  c.ellipse(0, 26, 17, 6, 0, 0, Math.PI * 2);
  c.fill();

  c.translate(0, -bob);

  // 1. 100% Opaque Solid Cape
  if (eq.cape === 'redcape' || eq.cape === 'starcape') {
    c.fillStyle = eq.cape === 'redcape' ? '#dc2626' : '#3730a3';
    c.strokeStyle = '#0f172a';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-12, -2);
    c.lineTo(12, -2);
    c.lineTo(23, 22);
    c.lineTo(-23, 22);
    c.closePath();
    c.fill();
    c.stroke();

    // Specular highlight strip on cape
    c.fillStyle = eq.cape === 'redcape' ? '#f87171' : '#6366f1';
    c.beginPath();
    c.moveTo(-10, 0);
    c.lineTo(-5, 0);
    c.lineTo(-12, 18);
    c.lineTo(-17, 18);
    c.closePath();
    c.fill();

    if (eq.cape === 'starcape') {
      c.fillStyle = '#fde047';
      [
        [-8, 12],
        [9, 15],
        [1, 8],
      ].forEach(([sx, sy]) => {
        c.beginPath();
        c.arc(sx, sy, 2.5, 0, Math.PI * 2);
        c.fill();
      });
    }
  }

  // 2. Solid Legs
  const swing = Math.sin(walkPhase) * 4;
  CanvasKit.solidBox(c, -10, 14 + swing * 0.4, 7, 11, 3, careerObj.style.pants, '#0f172a', 2.2);
  CanvasKit.solidBox(c, 3, 14 - swing * 0.4, 7, 11, 3, careerObj.style.pants, '#0f172a', 2.2);

  // 3. Solid Torso / Instant Career Uniform
  CanvasKit.solidBox(c, -15, -4, 30, 22, 9, coatColor, '#0f172a', 2.8);

  if (careerId === 'chef') {
    c.fillStyle = '#334155';
    [-4, 4].forEach((bx) =>
      [5, 11].forEach((by) => {
        c.beginPath();
        c.arc(bx, by, 1.9, 0, Math.PI * 2);
        c.fill();
      })
    );
    c.fillStyle = '#dc2626';
    c.beginPath();
    c.moveTo(-9, -4);
    c.lineTo(9, -4);
    c.lineTo(0, 4);
    c.closePath();
    c.fill();
  } else if (careerId === 'firefighter') {
    c.fillStyle = '#facc15';
    c.fillRect(-14, 3, 28, 3.8);
    c.fillRect(-14, 11, 28, 3.8);
    c.fillStyle = '#991b1b';
    c.fillRect(-2, -4, 4, 22);
  } else if (careerId === 'banker') {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-6, -4);
    c.lineTo(6, -4);
    c.lineTo(0, 10);
    c.closePath();
    c.fill();
    c.fillStyle = '#f59e0b';
    c.beginPath();
    c.moveTo(-2, -3);
    c.lineTo(2, -3);
    c.lineTo(3, 12);
    c.lineTo(0, 15);
    c.lineTo(-3, 12);
    c.closePath();
    c.fill();
  } else if (careerId === 'police') {
    c.fillStyle = '#facc15';
    c.fillRect(-14, -4, 6, 3);
    c.fillRect(8, -4, 6, 3);
    c.fillStyle = '#0f172a';
    c.fillRect(-14, 11, 28, 3.6);
    c.fillStyle = '#facc15';
    c.beginPath();
    c.arc(6, 3, 3.2, 0, Math.PI * 2);
    c.fill();
  } else if (careerId === 'pilot') {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-5, -4);
    c.lineTo(5, -4);
    c.lineTo(0, 8);
    c.closePath();
    c.fill();
    c.fillStyle = '#facc15';
    c.fillRect(-14, 9, 5, 2.2);
    c.fillRect(-14, 13, 5, 2.2);
    c.fillRect(9, 9, 5, 2.2);
    c.fillRect(9, 13, 5, 2.2);
    c.fillRect(-5, 2, 10, 2.6);
  } else if (careerId === 'driver') {
    c.fillStyle = '#dc2626';
    c.fillRect(-14, 4, 28, 4.2);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(6, 6, 3.2, 0, Math.PI * 2);
    c.fill();
  } else if (careerId === 'librarian') {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-7, -4);
    c.lineTo(7, -4);
    c.lineTo(0, 6);
    c.closePath();
    c.fill();
    c.fillStyle = '#fde68a';
    [8, 14].forEach((by) => {
      c.beginPath();
      c.arc(0, by, 2.2, 0, Math.PI * 2);
      c.fill();
    });
  } else if (careerId === 'postman') {
    c.fillStyle = '#facc15';
    c.fillRect(-14, 2, 28, 3.6);
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.moveTo(-12, -3);
    c.lineTo(10, 17);
    c.lineWidth = 3.2;
    c.strokeStyle = '#78350f';
    c.stroke();
    c.fillStyle = '#ffffff';
    c.fillRect(4, 6, 7, 5);
  } else {
    c.fillStyle = trimColor;
    c.fillRect(-3, -4, 6, 22);
    c.fillStyle = '#fef08a';
    [3, 11].forEach((by) => {
      c.beginPath();
      c.arc(0, by, 2.3, 0, Math.PI * 2);
      c.fill();
    });
  }

  // Solid Red Scarf
  if (eq.cape === 'scarf') {
    CanvasKit.solidBox(c, -14, -6, 28, 7, 3.5, '#ef4444', '#7f1d1d', 2.4);
    CanvasKit.solidBox(c, 4, -2, 7, 14, 3, '#ef4444', '#7f1d1d', 2.4);
    c.fillStyle = '#fca5a5';
    c.fillRect(-10, -4.5, 16, 2);
  }

  // 4. Solid Head & Face
  c.fillStyle = '#fde68a';
  c.strokeStyle = '#0f172a';
  c.lineWidth = 2.8;
  c.beginPath();
  c.arc(0, -16, 15, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Hair cap when not wearing a hat
  if (eq.hat === 'none') {
    c.fillStyle = '#1e293b';
    c.beginPath();
    c.arc(0, -19, 14, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
  }

  const ex = facing * 2;
  c.fillStyle = '#fb7185';
  c.beginPath();
  c.arc(-7 + ex, -12, 2.6, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(7 + ex, -12, 2.6, 0, Math.PI * 2);
  c.fill();

  if (eq.acc === 'shades') {
    CanvasKit.solidBox(c, -12 + ex, -21, 10, 7, 2, '#0f172a', '#f8fafc', 1.8);
    CanvasKit.solidBox(c, 2 + ex, -21, 10, 7, 2, '#0f172a', '#f8fafc', 1.8);
    c.fillStyle = '#38bdf8';
    c.fillRect(-10 + ex, -19.5, 3, 2);
    c.fillRect(4 + ex, -19.5, 3, 2);
    c.fillStyle = '#0f172a';
    c.fillRect(-2 + ex, -19, 4, 2);
  } else {
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.arc(-5 + ex, -17, 2.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(5 + ex, -17, 2.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(-5.6 + ex, -17.8, 0.95, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(4.4 + ex, -17.8, 0.95, 0, Math.PI * 2);
    c.fill();
    if (careerId === 'librarian') {
      c.strokeStyle = '#92400e';
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(-5 + ex, -17, 4.6, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(5 + ex, -17, 4.6, 0, Math.PI * 2);
      c.stroke();
    }
  }

  c.strokeStyle = '#78350f';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(ex, -13, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();

  // 5. 100% Opaque Solid Hats (novelty hat overrides; 'detective' shows current career hat)
  const noveltyHat = eq.hat && eq.hat !== 'none' && eq.hat !== 'detective';
  c.strokeStyle = '#0f172a';
  c.lineWidth = 2.6;
  if (noveltyHat) {
    if (eq.hat === 'crown') {
      c.fillStyle = '#facc15';
      c.beginPath();
      c.moveTo(-12, -28);
      c.lineTo(-14, -40);
      c.lineTo(-5, -33);
      c.lineTo(0, -43);
      c.lineTo(5, -33);
      c.lineTo(14, -40);
      c.lineTo(12, -28);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ef4444';
      c.beginPath();
      c.arc(0, -32, 2.7, 0, Math.PI * 2);
      c.fill();
    } else if (eq.hat === 'cap') {
      c.fillStyle = '#2563eb';
      c.beginPath();
      c.arc(0, -26, 14, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      CanvasKit.solidBox(c, facing > 0 ? -4 : -18, -28, 22, 5, 2.5, '#1d4ed8', '#0f172a', 2.4);
      c.fillStyle = '#93c5fd';
      c.beginPath();
      c.arc(-4, -33, 2.2, 0, Math.PI * 2);
      c.fill();
    } else if (eq.hat === 'panda') {
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.arc(-11, -35, 5.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(11, -35, 5.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(0, -27, 14, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
    } else if (eq.hat === 'grad') {
      c.fillStyle = '#1e293b';
      c.beginPath();
      c.moveTo(0, -41);
      c.lineTo(20, -33);
      c.lineTo(0, -26);
      c.lineTo(-20, -33);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = '#facc15';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(15, -32);
      c.lineTo(17, -21);
      c.stroke();
    }
  } else if (eq.hat !== 'none') {
    if (careerId === 'chef') {
      CanvasKit.solidBox(c, -12, -34, 24, 9, 3, '#ffffff', '#0f172a', 2.4);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-8, -36, 7, 0, Math.PI * 2);
      c.arc(0, -40, 8, 0, Math.PI * 2);
      c.arc(8, -36, 7, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (careerId === 'firefighter') {
      c.fillStyle = '#facc15';
      c.beginPath();
      c.ellipse(0, -27, 19, 5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(0, -27, 14, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      CanvasKit.solidBox(c, -5, -38, 10, 9, 2, '#dc2626', '#0f172a', 2.2);
    } else if (careerId === 'police') {
      CanvasKit.solidBox(c, -15, -36, 30, 10, 4, '#14532d', '#0f172a', 2.4);
      CanvasKit.solidBox(c, -13, -27, 26, 4, 2, '#0f172a', '#0f172a', 1.6);
      c.fillStyle = '#facc15';
      c.beginPath();
      c.arc(0, -31, 3.3, 0, Math.PI * 2);
      c.fill();
    } else if (careerId === 'driver') {
      CanvasKit.solidBox(c, -15, -36, 30, 10, 4, '#1e3a8a', '#0f172a', 2.4);
      c.fillStyle = '#dc2626';
      c.fillRect(-14, -29, 28, 3);
      CanvasKit.solidBox(c, -13, -27, 26, 4, 2, '#0f172a', null);
    } else if (careerId === 'pilot') {
      CanvasKit.solidBox(c, -16, -37, 32, 11, 5, '#ffffff', '#0f172a', 2.4);
      CanvasKit.solidBox(c, -14, -28, 28, 5, 2, '#1e1b4b', '#0f172a', 2);
      c.fillStyle = '#facc15';
      c.fillRect(-7, -34, 14, 3);
    } else if (careerId === 'banker') {
      CanvasKit.solidBox(c, -11, -41, 22, 14, 3, '#0f172a', '#0f172a', 2.2);
      c.fillStyle = '#0f766e';
      c.fillRect(-11, -30, 22, 3.2);
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.ellipse(0, -27, 17, 4, 0, 0, Math.PI * 2);
      c.fill();
    } else if (careerId === 'librarian') {
      c.fillStyle = '#6d28d9';
      c.beginPath();
      c.ellipse(0, -30, 16, 7, -0.1, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#facc15';
      c.beginPath();
      c.arc(0, -37, 2.6, 0, Math.PI * 2);
      c.fill();
    } else if (careerId === 'postman') {
      CanvasKit.solidBox(c, -15, -36, 30, 10, 4, '#15803d', '#0f172a', 2.4);
      CanvasKit.solidBox(c, -13, -27, 26, 4, 2, '#0f172a', '#0f172a', 1.6);
      c.fillStyle = '#facc15';
      c.fillRect(-6, -33, 12, 3.2);
    } else {
      c.fillStyle = '#92400e';
      c.beginPath();
      c.ellipse(0, -27, 19, 5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#b45309';
      c.beginPath();
      c.arc(0, -27, 13, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fbbf24';
      c.fillRect(-12, -30, 24, 3.6);
    }
  }

  // 6. 100% Opaque Solid Hand Accessory / Career Prop
  const hx = facing * 19;
  if (eq.acc === 'mag') {
    c.strokeStyle = '#78350f';
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(hx, 6);
    c.lineTo(hx + facing * 6, 15);
    c.stroke();
    c.fillStyle = '#bae6fd';
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 3.2;
    c.beginPath();
    c.arc(hx, 0, 8, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(hx - 2.5, -2.5, 2, 0, Math.PI * 2);
    c.fill();
  } else if (eq.acc === 'wand') {
    c.strokeStyle = '#7c3aed';
    c.lineWidth = 3.8;
    c.beginPath();
    c.moveTo(hx - facing * 4, 14);
    c.lineTo(hx + facing * 4, -8);
    c.stroke();
    c.fillStyle = '#fde047';
    c.strokeStyle = '#b45309';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(hx + facing * 4, -10, 6, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  } else if (careerId === 'banker') {
    CanvasKit.solidBox(c, hx - 7, 5, 14, 11, 2, '#78350f', '#0f172a', 2.2);
    c.fillStyle = '#facc15';
    c.fillRect(hx - 2, 8, 4, 3);
  } else if (careerId === 'chef') {
    c.strokeStyle = '#475569';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(hx, 13);
    c.lineTo(hx, -4);
    c.stroke();
    CanvasKit.solidBox(c, hx - 5, -10, 10, 8, 2, '#e2e8f0', '#0f172a', 1.8);
  } else if (careerId === 'librarian') {
    CanvasKit.solidBox(c, hx - 6, 2, 12, 14, 2, '#0284c7', '#0f172a', 2);
    c.fillStyle = '#fef08a';
    c.fillRect(hx - 3, 5, 6, 2.5);
  } else if (careerId === 'firefighter') {
    CanvasKit.solidBox(c, hx - 4, 2, 8, 12, 2, '#facc15', '#0f172a', 2);
    c.fillStyle = '#dc2626';
    c.fillRect(hx - 3, 4, 6, 3);
  } else if (careerId === 'police') {
    CanvasKit.solidBox(c, hx - 4, 3, 8, 11, 2, '#1e293b', '#0f172a', 1.8);
    c.fillStyle = '#22c55e';
    c.beginPath();
    c.arc(hx, 6, 1.5, 0, Math.PI * 2);
    c.fill();
  } else if (careerId === 'postman') {
    CanvasKit.solidBox(c, hx - 7, 4, 14, 10, 2, '#ffffff', '#15803d', 2);
    c.strokeStyle = '#dc2626';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(hx - 6, 5);
    c.lineTo(hx, 10);
    c.lineTo(hx + 6, 5);
    c.stroke();
  } else if (careerId === 'pilot') {
    CanvasKit.solidBox(c, hx - 7, 4, 14, 11, 2, '#1e1b4b', '#facc15', 2);
    c.fillStyle = '#facc15';
    c.fillRect(hx - 3, 8, 6, 2.5);
  } else if (careerId === 'driver') {
    CanvasKit.solidBox(c, hx - 5, 4, 10, 10, 5, '#dc2626', '#ffffff', 2);
  }

  c.restore();
}
