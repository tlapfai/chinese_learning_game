import * as THREE from 'three';
import { createVehicle3D, type Vehicle3DHandle } from '../engine/threeModels';
import { DynamicLabelSprite } from '../engine/threeTextures';
import {
  EUROPEAN_COUNTRIES,
  FACILITY_SPECS,
  getTerrainAt,
  MAP_COLS,
  MAP_ROWS,
  UNIT_SPECS,
} from './europeMapData';
import { HEX_SIZE, hexKey, hexToWorld, worldToHex } from './europeEngine';
import type {
  CountryCity,
  EuropeGameState,
  EuropeUnitType,
  FacilityType,
  FieldUnit,
  HexCoord,
  LandmarkStyle,
  SandboxFacility,
} from './types';

export interface HighlightOverlay {
  moveHexes: HexCoord[];
  attackHexes: HexCoord[];
  buildHexes: HexCoord[];
  selectedHex: HexCoord | null;
}

const FLAG_EMOJI: Record<string, string> = {
  GB: '🇬🇧',
  IE: '🇮🇪',
  FR: '🇫🇷',
  NL: '🇳🇱',
  BE: '🇧🇪',
  ES: '🇪🇸',
  PT: '🇵🇹',
  IT: '🇮🇹',
  GR: '🇬🇷',
  DE: '🇩🇪',
  CH: '🇨🇭',
  AT: '🇦🇹',
  CZ: '🇨🇿',
  PL: '🇵🇱',
  DK: '🇩🇰',
  NO: '🇳🇴',
  SE: '🇸🇪',
  FI: '🇫🇮',
  UA: '🇺🇦',
  RO: '🇷🇴',
};

function makeMat(color: string | number, roughness = 0.65, metalness = 0.08): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function createLandmarkMesh(style: LandmarkStyle, roofColor: string): THREE.Group {
  const g = new THREE.Group();
  const wallMat = makeMat('#f8fafc', 0.65, 0.05);
  const stoneMat = makeMat('#cbd5e1', 0.72, 0.05);
  const roofMat = makeMat(roofColor, 0.5, 0.12);
  const goldMat = makeMat('#facc15', 0.35, 0.4);
  const darkMat = makeMat('#334155', 0.7, 0.15);

  // Base pedestal
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.45, 6), stoneMat);
  base.position.y = 0.22;
  base.receiveShadow = true;
  g.add(base);

  if (style === 'eiffel') {
    const leg1 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.6, 4), darkMat);
    leg1.position.y = 2.0;
    leg1.rotation.y = Math.PI / 4;
    leg1.castShadow = true;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 1.1), goldMat);
    deck.position.y = 1.6;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.9, 6), goldMat);
    tip.position.y = 4.1;
    g.add(leg1, deck, tip);
  } else if (style === 'clocktower') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.7, 1.0), makeMat('#e2c799'));
    tower.position.y = 1.65;
    tower.castShadow = true;
    const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.06, 12), wallMat);
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.y = 2.45;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.25, 4), roofMat);
    spire.position.y = 3.6;
    spire.rotation.y = Math.PI / 4;
    g.add(tower, clockFace, spire);
  } else if (style === 'windmill') {
    const mill = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 2.2, 8), roofMat);
    mill.position.y = 1.4;
    mill.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.7, 8), darkMat);
    cap.position.y = 2.85;
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 0.08), wallMat);
    blade1.position.set(0, 2.0, 0.72);
    blade1.rotation.z = 0.5;
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.08), wallMat);
    blade2.position.set(0, 2.0, 0.72);
    blade2.rotation.z = 0.5;
    g.add(mill, cap, blade1, blade2);
  } else if (style === 'colosseum') {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.32, 1.35, 14, 1, true),
      makeMat('#fde68a', 0.7, 0.05)
    );
    ring.material.side = THREE.DoubleSide;
    ring.position.y = 1.05;
    ring.castShadow = true;
    const topBand = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.14, 8, 16), roofMat);
    topBand.rotation.x = Math.PI / 2;
    topBand.position.y = 1.72;
    g.add(ring, topBand);
  } else if (style === 'parthenon') {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.25, 1.4), wallMat);
    floor.position.y = 0.55;
    g.add(floor);
    for (const cx of [-0.75, -0.25, 0.25, 0.75]) {
      for (const cz of [-0.48, 0.48]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.25, 8), wallMat);
        col.position.set(cx, 1.25, cz);
        col.castShadow = true;
        g.add(col);
      }
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.75, 4), roofMat);
    roof.scale.set(1.05, 1, 0.75);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.25;
    g.add(roof);
  } else if (style === 'chalet') {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 1.35), makeMat('#b45309'));
    cabin.position.y = 1.0;
    cabin.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.05, 4), wallMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.05;
    g.add(cabin, roof);
  } else if (style === 'dome') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 1.7), makeMat('#fef3c7'));
    body.position.y = 1.0;
    body.castShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.82, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
    dome.position.y = 1.6;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 6), goldMat);
    finial.position.y = 2.6;
    g.add(body, dome, finial);
  } else if (style === 'harbor') {
    const house = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.2), wallMat);
    house.position.set(-0.25, 0.9, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.85, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-0.25, 1.8, 0);
    const light = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.3, 8), makeMat('#ef4444'));
    light.position.set(0.7, 1.55, 0.25);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), goldMat);
    lamp.position.set(0.7, 2.8, 0.25);
    g.add(house, roof, light, lamp);
  } else if (style === 'cathedral') {
    const nave = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 1.3), makeMat('#e2e8f0'));
    nave.position.y = 1.02;
    nave.castShadow = true;
    for (const sx of [-0.62, 0.62]) {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.1, 0.46), wallMat);
      tw.position.set(sx, 1.45, 0.35);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.05, 4), roofMat);
      sp.rotation.y = Math.PI / 4;
      sp.position.set(sx, 2.95, 0.35);
      g.add(tw, sp);
    }
    g.add(nave);
  } else {
    // Classic fairytale European castle
    const keep = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.45, 1.5), wallMat);
    keep.position.y = 1.1;
    keep.castShadow = true;
    g.add(keep);
    for (const [tx, tz] of [
      [-0.78, -0.72],
      [0.78, -0.72],
      [-0.78, 0.72],
      [0.78, 0.72],
    ]) {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.9, 8), stoneMat);
      turret.position.set(tx, 1.35, tz);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 8), roofMat);
      cone.position.set(tx, 2.7, tz);
      g.add(turret, cone);
    }
  }

  return g;
}

function createFacilityMesh(type: FacilityType, level: 1 | 2 | 3): THREE.Group {
  const g = new THREE.Group();
  const spec = FACILITY_SPECS[type];
  const mainMat = makeMat(spec.color, 0.5, 0.15);
  const wallMat = makeMat('#f8fafc', 0.68, 0.05);
  const goldMat = makeMat('#facc15', 0.3, 0.45);
  const scaleH = level === 3 ? 1.45 : level === 2 ? 1.2 : 1.0;

  if (type === 'farm') {
    const plot = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.28, 2.1), makeMat('#a3e635'));
    plot.position.y = 0.16;
    g.add(plot);
    for (let i = -0.7; i <= 0.7; i += 0.46) {
      const row = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.26 * scaleH, 0.22), makeMat('#eab308'));
      row.position.set(0, 0.34 * scaleH, i);
      g.add(row);
    }
    const barn = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7 * scaleH, 0.7), makeMat('#dc2626'));
    barn.position.set(-0.65, 0.45 * scaleH, -0.55);
    g.add(barn);
  } else if (type === 'mint' || type === 'granary') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 1.15, 8), wallMat);
    body.position.y = 0.6;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.9, 8), type === 'mint' ? goldMat : mainMat);
    roof.position.y = 1.6;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.1, 6, 16), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    g.add(body, roof, ring);
  } else if (type === 'tower') {
    const tw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.95), makeMat('#64748b'));
    tw.position.y = 1.05;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.45, 1.25), makeMat('#334155'));
    top.position.y = 2.25;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.75, 4), makeMat('#ef4444'));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.85;
    g.add(tw, top, roof);
  } else if (type === 'music' || type === 'drum') {
    const stage = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.18, 0.5, 8), mainMat);
    stage.position.y = 0.25;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.0, 10), goldMat);
    pillar.position.y = 0.95;
    g.add(stage, pillar);
  } else {
    const house = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9 * scaleH, 1.3), wallMat);
    house.position.y = 0.45 * scaleH;
    house.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.85, 4), mainMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.9 * scaleH + 0.42;
    g.add(house, roof);
  }

  // Star pips for Lv.2 / Lv.3
  if (level >= 2) {
    for (let s = 0; s < level; s++) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
      star.position.set((s - (level - 1) / 2) * 0.5, 2.2 * scaleH * 0.75 + 0.4, 0);
      g.add(star);
    }
  }
  return g;
}

function unitTypeToModelKind(t: EuropeUnitType): string {
  switch (t) {
    case 'bike':
      return 'bike';
    case 'van':
      return 'delivery_van';
    case 'watergun':
      return 'ice_cream';
    case 'sportscar':
      return 'ev_sport';
    case 'firetruck':
      return 'fire_truck';
    case 'boat':
      return 'speedboat';
  }
}

interface CityVisual {
  cityId: string;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  label: DynamicLabelSprite;
  lastFactionId: string | null;
  lastTroops: number;
}

interface UnitVisual {
  unitId: string;
  unitType: EuropeUnitType;
  group: THREE.Group;
  vehicle: Vehicle3DHandle;
  label: DynamicLabelSprite;
  confuseHalo: THREE.Mesh;
  targetPos: THREE.Vector3;
  targetYaw: number;
}

interface FxVisual {
  id: string;
  sprite: DynamicLabelSprite;
  startY: number;
  bornAt: number;
}

export class Europe3DRenderer {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.35);

  private oceanMesh!: THREE.Mesh;
  private cityVisuals = new Map<string, CityVisual>();
  private facilityVisuals = new Map<string, { type: FacilityType; level: number; group: THREE.Group; label: DynamicLabelSprite }>();
  private unitVisuals = new Map<string, UnitVisual>();
  private fireVisuals = new Map<string, THREE.Group>();
  private fxVisuals = new Map<string, FxVisual>();
  private seenFxIds = new Set<string>();

  private highlightGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();

  // Camera state
  private camTarget = new THREE.Vector3(-4, 0, 2);
  private camDesiredTarget = new THREE.Vector3(-4, 0, 2);
  private camDistance = 42;
  private camDesiredDistance = 42;
  private camPitch = 0.92; // Classic 3D strategy angle (~53 degrees)

  // Input state
  private keys = new Set<string>();
  private isDragging = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private dragMoved = false;

  private rafId = 0;
  private lastFrameMs = performance.now();
  private disposed = false;

  private onHexClick: (hex: HexCoord) => void;

  constructor(container: HTMLElement, onHexClick: (hex: HexCoord) => void) {
    this.container = container;
    this.onHexClick = onHexClick;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7dd3fc');
    this.scene.fog = new THREE.Fog('#bae6fd', 120, 260);

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.5, 400);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.setupLighting();
    this.buildStaticEuropeMap();
    this.scene.add(this.highlightGroup);
    this.scene.add(this.dynamicGroup);

    this.bindEvents();
    this.updateCameraTransform(1);
    this.loop();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight('#ffffff', '#38bdf8', 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fffbeb', 1.35);
    sun.position.set(45, 80, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -95;
    sun.shadow.camera.right = 95;
    sun.shadow.camera.top = 75;
    sun.shadow.camera.bottom = -75;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 220;
    this.scene.add(sun);
  }

  private buildStaticEuropeMap(): void {
    // Ocean backdrop plane
    const oceanGeo = new THREE.PlaneGeometry(340, 260, 1, 1);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      roughness: 0.35,
      metalness: 0.15,
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = -0.15;
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);

    // Reusable Hex Tile Geometry (pointy-top cylinder rotated by 0 -> 6 sides)
    const hexGeo = new THREE.CylinderGeometry(HEX_SIZE * 0.97, HEX_SIZE * 0.99, 0.55, 6);
    const seaHexGeo = new THREE.CylinderGeometry(HEX_SIZE * 0.96, HEX_SIZE * 0.96, 0.08, 6);

    const terrainMats: Record<string, THREE.MeshStandardMaterial> = {
      plain: makeMat('#86efac', 0.78, 0.02),
      forest: makeMat('#4ade80', 0.82, 0.02),
      mountain: makeMat('#94a3b8', 0.88, 0.04),
      pass: makeMat('#fde68a', 0.75, 0.05),
      city: makeMat('#fef08a', 0.65, 0.05),
      sea: new THREE.MeshStandardMaterial({
        color: '#0ea5e9',
        roughness: 0.3,
        metalness: 0.1,
        transparent: true,
        opacity: 0.55,
      }),
    };

    const treeTrunkMat = makeMat('#78350f', 0.9, 0.02);
    const treeLeafMat = makeMat('#15803d', 0.75, 0.02);
    const peakMat = makeMat('#64748b', 0.85, 0.04);
    const snowMat = makeMat('#f8fafc', 0.5, 0.05);
    const archMat = makeMat('#a8a29e', 0.75, 0.05);

    const hexBorderMat = new THREE.LineBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.14 });
    const borderPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const ang = (Math.PI / 3) * i + Math.PI / 6;
      borderPoints.push(new THREE.Vector3(Math.cos(ang) * HEX_SIZE * 0.96, 0.29, Math.sin(ang) * HEX_SIZE * 0.96));
    }
    const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPoints);

    const mapGroup = new THREE.Group();

    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        const t = getTerrainAt(c, r);
        const { x, z } = hexToWorld(c, r);

        if (t === 'sea') {
          const tile = new THREE.Mesh(seaHexGeo, terrainMats.sea);
          tile.position.set(x, -0.05, z);
          mapGroup.add(tile);
          continue;
        }

        const tile = new THREE.Mesh(hexGeo, terrainMats[t] ?? terrainMats.plain);
        tile.position.set(x, t === 'mountain' ? 0.35 : 0.12, z);
        tile.receiveShadow = true;
        mapGroup.add(tile);

        const outline = new THREE.Line(borderGeo, hexBorderMat);
        outline.position.set(x, t === 'mountain' ? 0.35 : 0.12, z);
        mapGroup.add(outline);

        // Decorative 3D terrain props
        if (t === 'forest') {
          for (const [ox, oz, sc] of [
            [-0.75, -0.45, 0.9],
            [0.65, -0.35, 1.05],
            [0.05, 0.65, 0.85],
          ]) {
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * sc, 0.16 * sc, 0.65 * sc, 5), treeTrunkMat);
            trunk.position.set(x + ox, 0.65, z + oz);
            const crown = new THREE.Mesh(new THREE.ConeGeometry(0.58 * sc, 1.35 * sc, 6), treeLeafMat);
            crown.position.set(x + ox, 1.38 * sc, z + oz);
            crown.castShadow = true;
            mapGroup.add(trunk, crown);
          }
        } else if (t === 'mountain') {
          const peak = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.1, 6), peakMat);
          peak.position.set(x, 2.0, z);
          peak.castShadow = true;
          const snow = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.15, 6), snowMat);
          snow.position.set(x, 3.05, z);
          mapGroup.add(peak, snow);
        } else if (t === 'pass') {
          // Iconic RTK11 Mountain Pass gate!
          const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.4, 0.35), archMat);
          p1.position.set(x - 0.85, 1.05, z);
          const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.4, 0.35), archMat);
          p2.position.set(x + 0.85, 1.05, z);
          const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.38, 0.55), makeMat('#d97706'));
          top.position.set(x, 1.85, z);
          mapGroup.add(p1, p2, top);
        }
      }
    }

    this.scene.add(mapGroup);

    // Pre-create all 20 European country city bases + 3D landmarks
    for (const seed of EUROPEAN_COUNTRIES) {
      const { x, z } = hexToWorld(seed.col, seed.row);
      const group = new THREE.Group();
      group.position.set(x, 0.38, z);

      const landmark = createLandmarkMesh(seed.landmark, '#f97316');
      group.add(landmark);

      const ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(1.9, 2.38, 6),
        new THREE.MeshBasicMaterial({ color: '#94a3b8', side: THREE.DoubleSide })
      );
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.rotation.z = Math.PI / 6;
      ringMesh.position.y = 0.08;
      group.add(ringMesh);

      const label = new DynamicLabelSprite(340, 104);
      label.sprite.position.set(0, 4.9, 0);
      group.add(label.sprite);

      this.scene.add(group);
      this.cityVisuals.set(seed.id, {
        cityId: seed.id,
        group,
        ringMesh,
        label,
        lastFactionId: '__init__',
        lastTroops: -1,
      });
    }
  }

  public syncState(state: EuropeGameState, overlay: HighlightOverlay): void {
    // 1. Update 20 European country cities
    const factionMap = new Map(state.factions.map((f) => [f.id, f]));
    for (const city of Object.values(state.cities)) {
      const vis = this.cityVisuals.get(city.id);
      if (!vis) continue;
      const fac = city.factionId ? factionMap.get(city.factionId) : null;
      const color = fac ? fac.color : '#64748b';
      if (vis.lastFactionId !== city.factionId || vis.lastTroops !== city.troops) {
        vis.lastFactionId = city.factionId;
        vis.lastTroops = city.troops;
        (vis.ringMesh.material as THREE.MeshBasicMaterial).color.set(color);
        const flag = FLAG_EMOJI[city.flagCode] ?? '🏰';
        vis.label.update(
          `${flag} ${city.name}`,
          fac ? color : '#334155',
          '#ffffff',
          '#ffffff',
          5.2,
          1.55,
          {
            subText: `👥${city.troops}  🛡️${city.defense}`,
            subTextColor: '#fef08a',
            fontSize: 32,
            borderWidth: 6,
            radius: 22,
          }
        );
      }
    }

    // 2. Sync Sandbox Facilities
    const unitHexKeys = new Set(Object.values(state.units).map((u) => hexKey(u.col, u.row)));
    const activeFacKeys = new Set(Object.keys(state.facilities));
    for (const [k, existing] of this.facilityVisuals.entries()) {
      if (!activeFacKeys.has(k)) {
        this.dynamicGroup.remove(existing.group);
        existing.label.dispose();
        this.facilityVisuals.delete(k);
      }
    }
    for (const fac of Object.values(state.facilities)) {
      const existing = this.facilityVisuals.get(fac.key);
      if (existing && existing.type === fac.type && existing.level === fac.level) {
        existing.label.sprite.visible = !unitHexKeys.has(fac.key);
        continue;
      }
      if (existing) {
        this.dynamicGroup.remove(existing.group);
        existing.label.dispose();
        this.facilityVisuals.delete(fac.key);
      }
      const { x, z } = hexToWorld(fac.col, fac.row);
      const meshGroup = createFacilityMesh(fac.type, fac.level);
      meshGroup.position.set(x, 0.38, z);

      const spec = FACILITY_SPECS[fac.type];
      const label = new DynamicLabelSprite(240, 64);
      label.update(
        `${spec.emoji}${spec.name}${fac.level > 1 ? ` Lv.${fac.level}` : ''}`,
        'rgba(15,23,42,0.85)',
        spec.color,
        '#ffffff',
        3.2,
        0.9,
        {
          fontSize: 24,
          borderWidth: 4,
          radius: 14,
        }
      );
      label.sprite.position.set(0, 2.7, 0);
      label.sprite.visible = !unitHexKeys.has(fac.key);
      meshGroup.add(label.sprite);

      this.dynamicGroup.add(meshGroup);
      this.facilityVisuals.set(fac.key, { type: fac.type, level: fac.level, group: meshGroup, label });
    }

    // 3. Sync Field Units (reusing cute Low-Poly 3D vehicles from threeModels.ts!)
    const activeUnitIds = new Set(Object.keys(state.units));
    for (const [uid, vis] of this.unitVisuals.entries()) {
      if (!activeUnitIds.has(uid)) {
        this.dynamicGroup.remove(vis.group);
        vis.vehicle.dispose();
        vis.label.dispose();
        this.unitVisuals.delete(uid);
      }
    }

    for (const unit of Object.values(state.units)) {
      const fac = factionMap.get(unit.factionId);
      const mainOff = state.officers[unit.mainOfficerId];
      const { x, z } = hexToWorld(unit.col, unit.row);
      let vis = this.unitVisuals.get(unit.id);

      // Rebuild mesh if unit transformed between land vehicle and boat!
      if (vis && vis.unitType !== unit.unitType) {
        this.dynamicGroup.remove(vis.group);
        vis.vehicle.dispose();
        vis.label.dispose();
        this.unitVisuals.delete(unit.id);
        vis = undefined;
      }

      if (!vis) {
        const group = new THREE.Group();
        group.position.set(x, unit.unitType === 'boat' ? 0.05 : 0.42, z);

        const vehicle = createVehicle3D(
          unitTypeToModelKind(unit.unitType),
          44,
          24,
          fac?.color ?? '#3b82f6',
          '#ffffff',
          fac?.accentColor ?? '#fef08a'
        );
        vehicle.group.scale.setScalar(0.068);
        vehicle.tagSprite.sprite.visible = false;
        group.add(vehicle.group);

        // Cute Q-version officer head + hat sitting right on/above vehicle!
        const rider = new THREE.Group();
        const torso = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.34, 0.55, 8),
          makeMat(mainOff?.shirtColor ?? fac?.color ?? '#2563eb')
        );
        torso.position.y = 1.45;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 10, 10),
          makeMat('#fde68a')
        );
        head.position.y = 1.92;
        const hat = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.36, 0.25, 8),
          makeMat(mainOff?.hatColor ?? '#f59e0b')
        );
        hat.position.y = 2.22;
        rider.add(torso, head, hat);
        group.add(rider);

        // Confusion halo
        const confuseHalo = new THREE.Mesh(
          new THREE.TorusGeometry(0.75, 0.09, 6, 16),
          new THREE.MeshBasicMaterial({ color: '#c084fc' })
        );
        confuseHalo.rotation.x = Math.PI / 2;
        confuseHalo.position.y = 2.65;
        confuseHalo.visible = false;
        group.add(confuseHalo);

        const label = new DynamicLabelSprite(340, 98);
        label.sprite.position.set(0, 3.65, 0);
        group.add(label.sprite);

        this.dynamicGroup.add(group);
        vis = {
          unitId: unit.id,
          unitType: unit.unitType,
          group,
          vehicle,
          label,
          confuseHalo,
          targetPos: new THREE.Vector3(x, unit.unitType === 'boat' ? 0.05 : 0.42, z),
          targetYaw: unit.facing,
        };
        this.unitVisuals.set(unit.id, vis);
      }

      vis.targetPos.set(x, unit.unitType === 'boat' ? 0.05 : 0.42, z);
      vis.targetYaw = unit.facing;
      vis.confuseHalo.visible = unit.confusedTurns > 0;

      const spec = UNIT_SPECS[unit.unitType];
      const statusTag = unit.confusedTurns > 0 ? '💫混亂 ' : unit.acted ? '✓ ' : '';
      vis.label.update(
        `${statusTag}${mainOff?.emoji ?? ''}${mainOff?.name ?? '部隊'} · ${spec.name}`,
        unit.acted ? '#475569' : fac?.color ?? '#2563eb',
        unit.confusedTurns > 0 ? '#c084fc' : '#ffffff',
        '#ffffff',
        4.6,
        1.35,
        {
          subText: `👥${unit.troops}  ⚡氣${unit.will}`,
          subTextColor: '#fef08a',
          fontSize: 28,
          borderWidth: 5,
          radius: 20,
        }
      );
    }

    // 4. Sync Fire Hexes
    const activeFireKeys = new Set(Object.keys(state.fireHexes));
    for (const [fk, g] of this.fireVisuals.entries()) {
      if (!activeFireKeys.has(fk)) {
        this.dynamicGroup.remove(g);
        this.fireVisuals.delete(fk);
      }
    }
    for (const fk of activeFireKeys) {
      if (this.fireVisuals.has(fk)) continue;
      const [c, r] = fk.split(',').map(Number);
      const { x, z } = hexToWorld(c, r);
      const fg = new THREE.Group();
      fg.position.set(x, 0.5, z);
      const flame1 = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.8, 6), new THREE.MeshBasicMaterial({ color: '#f97316' }));
      flame1.position.y = 0.9;
      const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.3, 6), new THREE.MeshBasicMaterial({ color: '#facc15' }));
      flame2.position.set(0.3, 0.65, 0.25);
      fg.add(flame1, flame2);
      this.dynamicGroup.add(fg);
      this.fireVisuals.set(fk, fg);
    }

    // 5. Spawn rising FX popups for new events
    for (const ev of state.fxEvents) {
      if (this.seenFxIds.has(ev.id)) continue;
      this.seenFxIds.add(ev.id);
      const { x, z } = hexToWorld(ev.col, ev.row);
      const sprite = new DynamicLabelSprite(340, 82);
      sprite.update(ev.text, ev.color, '#ffffff', '#ffffff', 5.0, 1.25, {
        fontSize: 32,
        borderWidth: 6,
        radius: 22,
      });
      sprite.sprite.position.set(x, 5.2, z);
      this.dynamicGroup.add(sprite.sprite);
      this.fxVisuals.set(ev.id, { id: ev.id, sprite, startY: 5.2, bornAt: performance.now() });
    }

    // 6. Rebuild Highlight Rings
    while (this.highlightGroup.children.length > 0) {
      const child = this.highlightGroup.children[0];
      this.highlightGroup.remove(child);
    }
    const addHighlightHexes = (list: HexCoord[], color: string, opacity: number, yOff: number) => {
      if (list.length === 0) return;
      const geo = new THREE.CylinderGeometry(HEX_SIZE * 0.88, HEX_SIZE * 0.88, 0.08, 6);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
      for (const h of list) {
        const { x, z } = hexToWorld(h.col, h.row);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, yOff, z);
        this.highlightGroup.add(m);
      }
    };
    addHighlightHexes(overlay.moveHexes, '#38bdf8', 0.48, 0.43);
    addHighlightHexes(overlay.buildHexes, '#22c55e', 0.5, 0.44);
    addHighlightHexes(overlay.attackHexes, '#ef4444', 0.55, 0.46);

    if (overlay.selectedHex) {
      const { x, z } = hexToWorld(overlay.selectedHex.col, overlay.selectedHex.row);
      const selRing = new THREE.Mesh(
        new THREE.RingGeometry(HEX_SIZE * 0.78, HEX_SIZE * 0.98, 6),
        new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })
      );
      selRing.rotation.x = -Math.PI / 2;
      selRing.rotation.z = Math.PI / 6;
      selRing.position.set(x, 0.52, z);
      selRing.name = 'selected_ring';
      this.highlightGroup.add(selRing);
    }
  }

  public focusOnHex(col: number, row: number): void {
    const { x, z } = hexToWorld(col, row);
    this.camDesiredTarget.set(x, 0, z);
  }

  public zoomBy(delta: number): void {
    this.camDesiredDistance = Math.max(18, Math.min(82, this.camDesiredDistance + delta));
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.style.cursor = 'grab';

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 7) {
        this.dragMoved = true;
      }
      const panScale = this.camDistance * 0.0024;
      this.camDesiredTarget.x = Math.max(-85, Math.min(85, this.camDesiredTarget.x - dx * panScale));
      this.camDesiredTarget.z = Math.max(-52, Math.min(55, this.camDesiredTarget.z - dy * panScale));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      dom.style.cursor = 'grab';
      if (!this.dragMoved && e.button === 0) {
        const rect = dom.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
        const hit = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
          const hex = worldToHex(hit.x, hit.z);
          this.onHexClick(hex);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.zoomBy(e.deltaY * 0.03);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      this.keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.key.toLowerCase());
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(320, this.container.clientWidth);
      const h = Math.max(240, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    this.cleanupListeners = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupListeners: () => void = () => {};

  private updateCameraTransform(alpha: number): void {
    this.camTarget.lerp(this.camDesiredTarget, alpha);
    this.camDistance += (this.camDesiredDistance - this.camDistance) * alpha;
    const y = Math.sin(this.camPitch) * this.camDistance;
    const zOff = Math.cos(this.camPitch) * this.camDistance;
    this.camera.position.set(this.camTarget.x, y, this.camTarget.z + zOff);
    this.camera.lookAt(this.camTarget.x, 0, this.camTarget.z);
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;

    // Keyboard panning
    const panSpd = this.camDistance * 0.85 * dt;
    if (this.keys.has('w') || this.keys.has('arrowup')) this.camDesiredTarget.z -= panSpd;
    if (this.keys.has('s') || this.keys.has('arrowdown')) this.camDesiredTarget.z += panSpd;
    if (this.keys.has('a') || this.keys.has('arrowleft')) this.camDesiredTarget.x -= panSpd;
    if (this.keys.has('d') || this.keys.has('arrowright')) this.camDesiredTarget.x += panSpd;
    this.camDesiredTarget.x = Math.max(-85, Math.min(85, this.camDesiredTarget.x));
    this.camDesiredTarget.z = Math.max(-52, Math.min(55, this.camDesiredTarget.z));

    this.updateCameraTransform(1 - Math.exp(-10 * dt));

    // Gentle ocean wave shimmer
    this.oceanMesh.position.y = -0.15 + Math.sin(now * 0.0018) * 0.06;

    // Smooth unit movement interpolation + gentle bobbing + confusion halo spin
    const moveAlpha = 1 - Math.exp(-12 * dt);
    for (const vis of this.unitVisuals.values()) {
      vis.group.position.lerp(vis.targetPos, moveAlpha);
      if (vis.unitType === 'boat') {
        vis.group.position.y = 0.06 + Math.sin(now * 0.004 + vis.targetPos.x) * 0.08;
      }
      // Face vehicle (+X forward in threeModels.ts -> yaw offset -PI/2)
      vis.vehicle.group.rotation.y = vis.targetYaw - Math.PI / 2;
      if (vis.confuseHalo.visible) {
        vis.confuseHalo.rotation.z = now * 0.005;
      }
    }

    // Pulse selected hex ring
    const selRing = this.highlightGroup.getObjectByName('selected_ring');
    if (selRing) {
      const s = 1 + Math.sin(now * 0.007) * 0.06;
      selRing.scale.set(s, s, 1);
    }

    // Animate fire hexes
    for (const fg of this.fireVisuals.values()) {
      const flicker = 0.85 + Math.sin(now * 0.015 + fg.position.x) * 0.2;
      fg.scale.set(1, flicker, 1);
    }

    // Rise & fade floating FX popups
    for (const [id, fx] of this.fxVisuals.entries()) {
      const age = (now - fx.bornAt) / 1000;
      if (age > 2.2) {
        this.dynamicGroup.remove(fx.sprite.sprite);
        fx.sprite.dispose();
        this.fxVisuals.delete(id);
      } else {
        fx.sprite.sprite.position.y = fx.startY + age * 2.1;
        (fx.sprite.sprite.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - Math.max(0, age - 1.3) / 0.9);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.cleanupListeners();
    for (const v of this.cityVisuals.values()) v.label.dispose();
    for (const v of this.facilityVisuals.values()) v.label.dispose();
    for (const v of this.unitVisuals.values()) {
      v.vehicle.dispose();
      v.label.dispose();
    }
    for (const fx of this.fxVisuals.values()) fx.sprite.dispose();
    this.renderer.dispose();
    this.container.innerHTML = '';
  }
}

export { hexKey };
export type { CountryCity, FieldUnit, SandboxFacility };
