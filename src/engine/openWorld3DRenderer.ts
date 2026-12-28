import * as THREE from 'three';
import {
  BRIDGES,
  CITY_ATMS,
  CITY_BUILDINGS,
  CITY_HOUSES,
  CITY_NPCS,
  CIVIC_MACAU_BRIDGE,
  CIVIC_PED_BRIDGE,
  CURVED_ROADS,
  DISTRICT_LIST,
  getTerrainElevation,
  H_ROADS,
  HZMB_TOLL_ZONE,
  MAIN_ROAD_W,
  MAINLAND_COAST_SAMPLES,
  MAINLAND_MAX_Y,
  NARROW_TRAIL_GATES,
  OCEAN_ISLANDS,
  PARK_LAKE,
  PARKING_LOTS,
  PHONE_BOOTHS,
  PRISON_CELL,
  RESERVOIR_LAKE,
  ROAD_LABELS,
  ROUNDABOUT,
  SEA_START_X,
  SUB_ROAD_W,
  TRANSIT_STOPS,
  VICTORIA_HARBOUR,
  V_ROADS,
  WOODEN_PIERS,
  WORLD_H,
  WORLD_W,
} from '../data/cityMap';
import { FACTION_GRAFFITI, FACTION_INFO, GOLDEN_RADICALS, STUNT_RAMPS } from '../data/sandboxData';
import { DISCOVERY_ZONES } from '../data/stageBData';
import { getVehicleSpec } from '../data/vehicles';
import type {
  ActiveMission,
  ActiveSideJob,
  AutoRideState,
  CityBuilding,
  FlightAnimState,
  GameState,
  InspectorEntity,
  LostItemState,
  ParkingTicketAlert,
  PedestrianEntity,
  PetId,
  PlayerState,
  RemotePlayerState,
  RivalTreasureEvent,
  RobberEntity,
  SpecialNpcEntity,
  StreetRaceState,
  TrafficCarEntity,
  WorldEnvState,
  WorldVehicle,
} from '../types/game';
import { formatCountdown } from './miniMapRenderer';
import { getMissionGuideTarget } from './missionEngine';
import {
  createAirplane3D,
  createCharacter3D,
  createGuideArrow3D,
  createNpc3D,
  createPedestrian3D,
  createPet3D,
  createQuizShield3D,
  createRobber3D,
  createSpecialNpc3D,
  createVehicle3D,
  type Airplane3DHandle,
  type Character3DHandle,
  type Npc3DHandle,
  type Pedestrian3DHandle,
  type Robber3DHandle,
  type Vehicle3DHandle,
} from './threeModels';
import { LANDMARK_ART_MAP } from '../data/landmarkAssets';
import {
  createLandmarkPlazaTexture,
  createSignPlane,
  disposeTextureCache,
  DynamicLabelSprite,
  loadCanvasImageTexture,
} from './threeTextures';

export type CameraPreset = 'standard' | 'wide' | 'street';

export const CAMERA_PRESETS: Record<CameraPreset, { height: number; backZ: number; label: string }> = {
  standard: { height: 450, backZ: 330, label: '標準 3D' },
  wide: { height: 640, backZ: 240, label: '高空俯瞰' },
  street: { height: 280, backZ: 345, label: '低角度街景' },
};

const CAMERA_PRESET_ORDER: CameraPreset[] = ['standard', 'wide', 'street'];

export interface Stage2WorldExtras {
  activeSideJob: ActiveSideJob | null;
  inspector: InspectorEntity;
  streetRace: StreetRaceState;
  lostItem: LostItemState;
  raceInvitePos: { x: number; y: number } | null;
  flightAnim: FlightAnimState;
  remotePlayer: RemotePlayerState;
  specialNpcs?: SpecialNpcEntity[];
  worldEnv?: WorldEnvState;
  petPos?: { x: number; y: number; angle: number };
  policeHintPos?: { x: number; y: number; untilMs: number } | null;
  detectiveVisionUntilMs?: number;
  rivalTreasure?: RivalTreasureEvent | null;
  parkingAlert?: ParkingTicketAlert | null;
}

interface BuildingHandle {
  def: CityBuilding;
  height: number;
  wallMats: THREE.MeshStandardMaterial[];
  alphaMats: THREE.MeshStandardMaterial[];
  roofMat: THREE.MeshStandardMaterial;
  signSprite: DynamicLabelSprite;
  subSprite: DynamicLabelSprite;
  doorSprite: DynamicLabelSprite;
  saleBadge: DynamicLabelSprite;
  rentBadge: DynamicLabelSprite;
  highlightRing: THREE.Mesh;
  highlightMat: THREE.MeshBasicMaterial;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  fireGroup: THREE.Group;
  flames: THREE.Mesh[];
  occlusionOpacity: number;
}

interface PhoneBoothHandle {
  id: string;
  baseX: number;
  baseZ: number;
  boothGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  badge: DynamicLabelSprite;
}

interface StuntRampHandle {
  id: string;
  baseX: number;
  corrSprite: THREE.Sprite;
  wrongSprite: THREE.Sprite;
  corrBaseY: number;
  wrongBaseY: number;
}

interface GarageSignHandle {
  houseId: string;
  houseName: string;
  padMat: THREE.MeshStandardMaterial;
  label: DynamicLabelSprite;
}

function getBuildingHeight(b: CityBuilding): number {
  if (b.height) return b.height;
  if (b.kind === 'lighthouse') return 92;
  if (b.kind === 'airport') return 42;
  if (b.kind === 'helipad') return 8;
  if (b.kind === 'school_donate') return 22;
  if (b.kind === 'ferry_booth') return 30;
  if (b.kind === 'toll_gate') return 34;
  if (b.kind === 'school') return 48;
  if (b.kind === 'bank') return 64;
  if (b.kind === 'hospital') return 58;
  if (b.kind === 'police') return 46;
  if (b.kind === 'fire') return 44;
  if (b.kind === 'library') return 46;
  if (b.kind === 'museum') return 44;
  if (b.kind === 'mall') return 58;
  if (b.kind === 'mtr') return 36;
  if (b.kind === 'tunnel') return 30;
  if (b.kind === 'prison_entry') return 30;
  if (b.kind === 'stadium') return 28;
  if (b.kind === 'lookout') return 44;
  if (b.kind === 'campsite') return 18;
  if (b.kind === 'convenience') return 34;
  if (b.kind === 'house') {
    if (b.houseId === 'house_peak_villa') return 58;
    if (b.houseId === 'house_villa') return 44;
    if (b.houseId === 'house_market') return 66;
    if (b.houseId === 'house_park') return 60;
    return 48;
  }
  if (b.kind === 'park' || b.kind === 'botanical' || b.kind === 'zoo') return 14;
  if (b.kind === 'gas_station') return 28;
  if (b.kind === 'bus_terminal') return 32;
  return 38;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export class OpenWorld3DRenderer {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpNdc = new THREE.Vector2();

  // Stage B & GBA dynamic 3D systems
  private readonly civicGroups = new Map<string, THREE.Group>();
  private schoolStageGroups: THREE.Group[] = [];
  private observatoryDome: THREE.Group | null = null;
  private helipadRotors: THREE.Group[] = [];
  private ferrisWheelRotor: THREE.Group | null = null;
  private rainLines: THREE.LineSegments | null = null;
  private readonly fogPlanes = new Map<string, THREE.Mesh>();
  private readonly specialNpcHandles = new Map<string, { group: THREE.Group; badge: DynamicLabelSprite }>();
  private readonly collectibleSprites = new Map<string, DynamicLabelSprite>();
  private rivalChestGroup: THREE.Group | null = null;
  private localPetMesh: THREE.Group | null = null;
  private localPetId: PetId | null = null;
  private policeHintGroup: THREE.Group | null = null;
  private trailPool: THREE.Mesh[] = [];
  private trailIdx = 0;
  private trailAccum = 0;

  private cameraPreset: CameraPreset = 'standard';
  private zoomMult = 1.0;
  private camFocusX = 480;
  private camFocusZ = 560;

  // Dynamic environment animations
  private waveMeshes: THREE.Mesh[] = [];
  private lighthouseBeam: THREE.Mesh | null = null;
  private trafficRedMats: THREE.MeshBasicMaterial[] = [];
  private trafficGreenMats: THREE.MeshBasicMaterial[] = [];
  private garageSigns: GarageSignHandle[] = [];
  private prisonSign: DynamicLabelSprite;

  // Static entity handles
  private readonly buildingHandles: BuildingHandle[] = [];
  private readonly phoneBooths: PhoneBoothHandle[] = [];
  private readonly stuntRamps: StuntRampHandle[] = [];
  private readonly goldenRadicalMeshes = new Map<string, THREE.Group>();
  private readonly graffitiMeshes = new Map<string, THREE.Group>();
  private readonly npcHandles: Npc3DHandle[] = [];

  // Dynamic entity handles
  private readonly vehicleHandles = new Map<string, Vehicle3DHandle>();
  private readonly trafficHandles = new Map<string, Vehicle3DHandle>();
  private readonly pedHandles: Pedestrian3DHandle[] = [];
  private readonly robberHandles = new Map<string, Robber3DHandle>();
  private readonly partHandles = new Map<string, THREE.Group>();

  private readonly inspectorUnits = new Map<
    string,
    { kind: 'car' | 'heli'; handle: Vehicle3DHandle; badge: DynamicLabelSprite }
  >();
  private autoRideBus: Vehicle3DHandle;
  private autoRideTaxi: Vehicle3DHandle;
  private autoRideBadge: DynamicLabelSprite;

  private raceGateGroup: THREE.Group;
  private raceLeftPillar: THREE.Mesh;
  private raceRightPillar: THREE.Mesh;
  private raceTopLabel: DynamicLabelSprite;
  private raceBotLabel: DynamicLabelSprite;

  private lostItemGroup: THREE.Group;
  private lostItemBadge: DynamicLabelSprite;
  private raceInviteGroup: THREE.Group;
  private raceInviteBadge: DynamicLabelSprite;

  private localCharHandle: Character3DHandle;
  private localCharKey = '';
  private localShield: { group: THREE.Group; ring: THREE.Mesh };
  private localBubble: DynamicLabelSprite;
  private hungryBubble: DynamicLabelSprite;

  private remoteCharHandle: Character3DHandle | null = null;
  private remoteCharKey = '';
  private remoteNameSprite: DynamicLabelSprite;
  private remoteShield: { group: THREE.Group; ring: THREE.Mesh };
  private remoteBubble: DynamicLabelSprite;

  private airplaneHandle: Airplane3DHandle;
  private guideArrow: { group: THREE.Group; arrow: THREE.Mesh; label: DynamicLabelSprite };

  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7dd3fc');
    this.scene.fog = new THREE.Fog('#bae6fd', 1400, 3100);

    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);

    this.camera = new THREE.PerspectiveCamera(46, w / h, 10, 5200);
    this.camera.position.set(this.camFocusX, 450, this.camFocusZ + 330);
    this.camera.lookAt(this.camFocusX, 0, this.camFocusZ - 18);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.id = 'gameCanvas';
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
    container.appendChild(canvas);

    // Bright daytime Hong Kong lighting (smoothly modulated by Stage B Day/Night cycle)
    this.hemiLight = new THREE.HemisphereLight('#e0f2fe', '#94a3b8', 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fffbeb', 1.25);
    this.sunLight.position.set(520, 760, 480);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 100;
    this.sunLight.shadow.camera.far = 2200;
    const sc = 720;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Build static Hong Kong & 青衣島 world
    this.buildWorldGroundAndSea();
    this.buildRoadsAndLabels();
    this.buildLakeAndTrees();
    this.buildParkingLots();
    this.prisonSign = this.buildPrisonCell();
    this.buildBuildings();
    this.buildStreetProps();
    this.buildNpcs();
    this.buildStageBProps();

    // Dynamic singletons (Polite Inspector pursuit squad spawns dynamically in inspectorUnits!)

    this.autoRideBus = createVehicle3D('bus', 58, 26, '#f59e0b', '#fef3c7', '#ffffff');
    this.autoRideTaxi = createVehicle3D('taxi', 44, 23, '#ef4444', '#fef3c7', '#facc15');
    this.autoRideBadge = new DynamicLabelSprite(384, 72, false);
    this.autoRideBadge.sprite.position.set(0, 46, 0);
    this.autoRideBus.group.visible = false;
    this.autoRideTaxi.group.visible = false;
    this.autoRideBadge.setVisible(false);
    this.scene.add(this.autoRideBus.group, this.autoRideTaxi.group, this.autoRideBadge.sprite);

    // Street race dual gates
    this.raceGateGroup = new THREE.Group();
    const pGeo = new THREE.BoxGeometry(16, 46, 56);
    this.raceLeftPillar = new THREE.Mesh(
      pGeo,
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72 })
    );
    this.raceLeftPillar.position.set(0, 23, -38);
    this.raceRightPillar = new THREE.Mesh(
      pGeo,
      new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.72 })
    );
    this.raceRightPillar.position.set(0, 23, 38);
    this.raceTopLabel = new DynamicLabelSprite(256, 68, false);
    this.raceTopLabel.sprite.position.set(0, 58, -38);
    this.raceBotLabel = new DynamicLabelSprite(256, 68, false);
    this.raceBotLabel.sprite.position.set(0, 58, 38);
    this.raceGateGroup.add(
      this.raceLeftPillar,
      this.raceRightPillar,
      this.raceTopLabel.sprite,
      this.raceBotLabel.sprite
    );
    this.raceGateGroup.visible = false;
    this.scene.add(this.raceGateGroup);

    // Lost item
    this.lostItemGroup = new THREE.Group();
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(18, 16, 14),
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.5 })
    );
    bag.position.y = 11;
    const bagRing = new THREE.Mesh(
      new THREE.TorusGeometry(22, 2.2, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.75 })
    );
    bagRing.rotation.x = Math.PI / 2;
    bagRing.position.y = 3.5;
    this.lostItemBadge = new DynamicLabelSprite(288, 64, false);
    this.lostItemBadge.update('🎒 遺失物！', '#ecfdf5', '#059669', '#065f46', 58, 15);
    this.lostItemBadge.sprite.position.set(0, 34, 0);
    this.lostItemGroup.add(bag, bagRing, this.lostItemBadge.sprite);
    this.lostItemGroup.visible = false;
    this.scene.add(this.lostItemGroup);

    // Race invite
    this.raceInviteGroup = new THREE.Group();
    const flagPole = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 36, 8),
      new THREE.MeshStandardMaterial({ color: '#0f172a' })
    );
    flagPole.position.y = 18;
    const flagBoard = new THREE.Mesh(
      new THREE.BoxGeometry(20, 12, 2),
      new THREE.MeshBasicMaterial({ color: '#facc15' })
    );
    flagBoard.position.set(10, 30, 0);
    this.raceInviteBadge = new DynamicLabelSprite(320, 64, false);
    this.raceInviteBadge.update('🏁 街頭賽車邀請', '#0f172a', '#facc15', '#fde047', 68, 16);
    this.raceInviteBadge.sprite.position.set(0, 48, 0);
    this.raceInviteGroup.add(flagPole, flagBoard, this.raceInviteBadge.sprite);
    this.raceInviteGroup.visible = false;
    this.scene.add(this.raceInviteGroup);

    // Local character defaults (rebuilt whenever outfit/career changes)
    this.localCharHandle = createCharacter3D(
      { hat: 'detective', cape: 'none', acc: 'none', outfit: 'uniform' },
      'detective'
    );
    this.localCharKey = 'detective|none|none|uniform|detective';
    this.scene.add(this.localCharHandle.group);

    this.localShield = createQuizShield3D();
    this.scene.add(this.localShield.group);

    this.localBubble = new DynamicLabelSprite(448, 84, false);
    this.localBubble.setVisible(false);
    this.scene.add(this.localBubble.sprite);

    this.hungryBubble = new DynamicLabelSprite(320, 68, false);
    this.hungryBubble.update('🍙 好肚餓呀！', '#fef2f2', '#dc2626', '#b91c1c', 64, 16);
    this.hungryBubble.setVisible(false);
    this.scene.add(this.hungryBubble.sprite);

    // Remote partner sprites
    this.remoteNameSprite = new DynamicLabelSprite(320, 64, false);
    this.remoteNameSprite.setVisible(false);
    this.scene.add(this.remoteNameSprite.sprite);
    this.remoteShield = createQuizShield3D();
    this.scene.add(this.remoteShield.group);
    this.remoteBubble = new DynamicLabelSprite(448, 84, false);
    this.remoteBubble.setVisible(false);
    this.scene.add(this.remoteBubble.sprite);

    // Airplane & guide arrow
    this.airplaneHandle = createAirplane3D();
    this.scene.add(this.airplaneHandle.group);

    this.guideArrow = createGuideArrow3D();
    this.scene.add(this.guideArrow.group);
  }

  public getCameraPreset(): CameraPreset {
    return this.cameraPreset;
  }

  public cycleCameraPreset(): CameraPreset {
    const idx = CAMERA_PRESET_ORDER.indexOf(this.cameraPreset);
    this.cameraPreset = CAMERA_PRESET_ORDER[(idx + 1) % CAMERA_PRESET_ORDER.length];
    return this.cameraPreset;
  }

  public adjustZoom(deltaY: number): void {
    this.zoomMult = clamp(this.zoomMult + (deltaY > 0 ? 0.08 : -0.08), 0.68, 1.48);
  }

  public resize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public screenToWorld(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.tmpNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.tmpNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.tmpNdc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this.tmpVec);
    if (!hit) return null;
    return {
      x: clamp(hit.x, 48, WORLD_W - 48),
      y: clamp(hit.z, 48, WORLD_H - 48),
    };
  }

  private buildWorldGroundAndSea(): void {
    // Huge deep ocean plane underneath & past edges so camera never shows void
    const oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_W + 3000, WORLD_H + 2600),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35, metalness: 0.2 })
    );
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.set(WORLD_W / 2 + 400, -2, WORLD_H / 2);
    oceanMesh.receiveShadow = true;
    this.scene.add(oceanMesh);

    // Subtle ocean shallow strip along shoreline
    const shallow = new THREE.Mesh(
      new THREE.PlaneGeometry(200, MAINLAND_MAX_Y + 400),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.45 })
    );
    shallow.rotation.x = -Math.PI / 2;
    shallow.position.set(SEA_START_X + 90, -1.4, MAINLAND_MAX_Y / 2);
    this.scene.add(shallow);

    // Subtle wave strips across Greater Bay Area waters (dynamically skipping all 8 landmasses!)
    const waveMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.4,
    });
    for (let wy = 140; wy < WORLD_H - 60; wy += 280) {
      for (let wx = 3050; wx < WORLD_W + 140; wx += 340) {
        let onLand = false;
        for (const isl of OCEAN_ISLANDS) {
          if (wx > isl.x - 45 && wx < isl.x + isl.w + 45 && wy > isl.y - 45 && wy < isl.y + isl.h + 45) {
            onLand = true;
            break;
          }
        }
        if (onLand) continue;
        const wave = new THREE.Mesh(new THREE.BoxGeometry(64, 0.8, 4.8), waveMat);
        wave.position.set(wx, -0.6, wy);
        wave.userData.baseX = wx;
        wave.userData.phase = wy * 0.03 + wx * 0.01;
        this.scene.add(wave);
        this.waveMeshes.push(wave);
      }
    }

    // Strait, Harbour & Pearl River Estuary labels
    const seaLabels: { id: string; text: string; x: number; z: number }[] = [
      { id: 'sea_strait_label', text: '青衣海峽', x: 3350, z: 740 },
      { id: 'victoria_harbour_label', text: '維多利亞港', x: 2520, z: 2070 },
      { id: 'lingding_label', text: '珠江口・伶仃洋', x: 6420, z: 2920 },
      { id: 'hzmb_bay_label', text: '港珠澳海灣航道', x: 8560, z: 2560 },
    ];
    for (const sl of seaLabels) {
      const sign = createSignPlane(
        sl.id,
        {
          text: sl.text,
          textColor: '#e0f2fe',
          transparentBg: true,
          width: 448,
          height: 96,
          fontSize: 48,
        },
        240,
        52,
        false
      );
      sign.rotation.x = -Math.PI / 2;
      sign.position.set(sl.x, -0.1, sl.z);
      this.scene.add(sign);
    }

    // Indented multi-bay Mainland shoreline shape (x from 0 to getMainlandCoastX(y), stopping at MAINLAND_MAX_Y)
    const coastShape = new THREE.Shape();
    coastShape.moveTo(0, 0);
    for (const pt of MAINLAND_COAST_SAMPLES) {
      coastShape.lineTo(pt.x, pt.y);
    }
    coastShape.lineTo(0, MAINLAND_MAX_Y);
    coastShape.closePath();

    const mainlandGeo = new THREE.ExtrudeGeometry(coastShape, { depth: 2.2, bevelEnabled: false });
    mainlandGeo.rotateX(Math.PI / 2);
    const mainlandMesh = new THREE.Mesh(
      mainlandGeo,
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.9 })
    );
    mainlandMesh.position.y = 0.0;
    mainlandMesh.receiveShadow = true;
    this.scene.add(mainlandMesh);

    // Cut out Victoria Harbour water channel clearly above mainland base
    const vhWater = new THREE.Mesh(
      new THREE.BoxGeometry(VICTORIA_HARBOUR.w + 260, 2.8, VICTORIA_HARBOUR.h),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.28, metalness: 0.22 })
    );
    vhWater.position.set(
      VICTORIA_HARBOUR.x + (VICTORIA_HARBOUR.w + 260) / 2,
      -0.4,
      VICTORIA_HARBOUR.y + VICTORIA_HARBOUR.h / 2
    );
    this.scene.add(vhWater);

    // District ground planes on Mainland (skip offshore districts)
    for (const d of DISTRICT_LIST) {
      if (d.id === 'ocean' || d.id === 'new_territories' || d.id === 'macau') continue;
      const g = new THREE.Mesh(
        new THREE.BoxGeometry(d.bounds.w, 1.4, d.bounds.h),
        new THREE.MeshStandardMaterial({ color: d.groundColor, roughness: 0.9 })
      );
      g.position.set(d.bounds.x + d.bounds.w / 2, -0.5, d.bounds.y + d.bounds.h / 2);
      g.receiveShadow = true;
      this.scene.add(g);

      const dLabel = createSignPlane(
        `district_watermark_${d.id}`,
        {
          text: d.name,
          textColor: d.accentColor,
          transparentBg: true,
          width: 512,
          height: 112,
          fontSize: 52,
        },
        360,
        78,
        false
      );
      (dLabel.material as THREE.MeshBasicMaterial).opacity = 0.2;
      dLabel.rotation.x = -Math.PI / 2;
      dLabel.position.set(d.bounds.x + d.bounds.w / 2, 0.35, d.bounds.y + d.bounds.h / 2);
      this.scene.add(dLabel);
    }

    // Kai Tak Airport Runway 13/31 Peninsula (replaces plain grey slab with full runway markings & green infield!)
    const kaiTakGrass = new THREE.Mesh(
      new THREE.BoxGeometry(460, 2.8, 260),
      new THREE.MeshStandardMaterial({ color: '#86efac', roughness: 0.9 })
    );
    kaiTakGrass.position.set(2980, 0.5, 1775);
    kaiTakGrass.receiveShadow = true;
    this.scene.add(kaiTakGrass);

    const kaiTakRunway = new THREE.Mesh(
      new THREE.BoxGeometry(424, 1.2, 92),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 })
    );
    kaiTakRunway.position.set(2974, 2.2, 1765);
    kaiTakRunway.receiveShadow = true;
    this.scene.add(kaiTakRunway);

    const rwyWhiteMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    const rwyYellowMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    // Edge lines along runway north & south borders
    for (const dz of [-41, 41]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(412, 0.3, 2.2), rwyYellowMat);
      edge.position.set(2974, 2.95, 1765 + dz);
      this.scene.add(edge);
    }
    // Piano-key threshold bars on both ends
    for (const rx of [2778, 3170]) {
      for (const dz of [-28, -14, 0, 14, 28]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 6), rwyWhiteMat);
        bar.position.set(rx, 2.95, 1765 + dz);
        this.scene.add(bar);
      }
    }
    // Dashed runway centerline
    for (let cx = 2824; cx <= 3124; cx += 42) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 3.2), rwyWhiteMat);
      dash.position.set(cx, 2.95, 1765);
      this.scene.add(dash);
    }
    // Painted runway label so its purpose is unmistakable from above!
    const kaiTakRwyLabel = createSignPlane(
      'kaitak_runway_label',
      {
        text: '✈️ 啟德機場跑道 13/31',
        textColor: '#fef08a',
        transparentBg: true,
        width: 448,
        height: 80,
        fontSize: 38,
      },
      196,
      36,
      false
    );
    kaiTakRwyLabel.rotation.x = -Math.PI / 2;
    kaiTakRwyLabel.position.set(2974, 3.1, 1848);
    this.scene.add(kaiTakRwyLabel);

    // Greater Bay Area Landmasses: 青衣島, 新界, 大嶼山, 大澳, 港珠澳雙人工島, 澳門半島 & 路氹城!
    const islandSubtitles: Record<string, string> = {
      tsing_yi: '青怡花園 · 青衣城 · 運動場 · 燈塔 · 文化館',
      new_territories: '吐露港公路 · 大帽山單車徑 · 大埔許願樹 · 沙田 · 西貢',
      chek_lap_kok: '赤臘角機場 · 青衣貨櫃碼頭 · 北大嶼山公路',
      tai_o: '大澳海鮮檔 · 北岸大澳碼頭',
      hzmb_hk_port: '港珠澳大橋過關檢查站 · 過橋費 🪙200',
      hzmb_mid_island: '港珠澳大橋海中景觀人工島',
      macau_peninsula: '大三巴牌坊 · 手信街葡撻 · 舊式茶樓 · 外港碼頭',
      cotai: '路氹金光渡假村 · 氹仔葡撻店 · 科學文化館 · 氹仔碼頭',
    };

    for (const isl of OCEAN_ISLANDS) {
      const foam = new THREE.Mesh(
        new THREE.BoxGeometry(isl.w + 38, 1, isl.h + 38),
        new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.45 })
      );
      foam.position.set(isl.x + isl.w / 2, -1.0, isl.y + isl.h / 2);
      this.scene.add(foam);

      const sandColor =
        isl.id === 'hzmb_hk_port' || isl.id === 'hzmb_mid_island' ? '#94a3b8' : '#fde68a';
      const sand = new THREE.Mesh(
        new THREE.BoxGeometry(isl.w, 4.2, isl.h),
        new THREE.MeshStandardMaterial({ color: sandColor, roughness: 0.9 })
      );
      sand.position.set(isl.x + isl.w / 2, 0.1, isl.y + isl.h / 2);
      sand.receiveShadow = true;
      sand.castShadow = true;
      this.scene.add(sand);

      const grassColor =
        isl.id === 'chek_lap_kok' || isl.id === 'hzmb_hk_port' || isl.id === 'hzmb_mid_island'
          ? '#e2e8f0'
          : isl.id === 'macau_peninsula'
            ? '#fef3c7'
            : isl.id === 'cotai'
              ? '#fde68a'
              : isl.id === 'tai_o'
                ? '#d9f99d'
                : '#bbf7d0';
      const grass = new THREE.Mesh(
        new THREE.BoxGeometry(isl.w - 40, 2.2, isl.h - 40),
        new THREE.MeshStandardMaterial({ color: grassColor, roughness: 0.88 })
      );
      grass.position.set(isl.x + isl.w / 2, 2.2, isl.y + isl.h / 2);
      grass.receiveShadow = true;
      this.scene.add(grass);

      // Wide airport runway on 大嶼山 (south-west airfield, clear of Lantau roads!)
      if (isl.id === 'chek_lap_kok') {
        const runway = new THREE.Mesh(
          new THREE.BoxGeometry(460, 1.4, 82),
          new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 })
        );
        runway.position.set(4450, 3.2, 2705);
        this.scene.add(runway);
      }

      const bgCol =
        isl.id === 'macau_peninsula' || isl.id === 'cotai'
          ? 'rgba(146, 64, 14, 0.9)'
          : isl.id === 'hzmb_hk_port' || isl.id === 'hzmb_mid_island'
            ? 'rgba(30, 58, 138, 0.9)'
            : 'rgba(6, 95, 70, 0.88)';
      const islSign = createSignPlane(
        `island_title_${isl.id}`,
        {
          text: `🏝️ ${isl.name}`,
          subText: islandSubtitles[isl.id] ?? isl.name,
          bgColor: bgCol,
          borderColor: '#fde047',
          textColor: '#ffffff',
          subTextColor: '#fef08a',
          width: 576,
          height: 128,
          fontSize: 42,
          subFontSize: 20,
        },
        270,
        64,
        false
      );
      islSign.rotation.x = -Math.PI / 2;
      islSign.position.set(
        isl.x + isl.w / 2,
        4.2,
        isl.id === 'tai_o' ? isl.y + isl.h - 68 : isl.y + 92
      );
      this.scene.add(islSign);
    }

    // HZMB Hong Kong Port Overhead Toll Arch ($200 bridge toll checkpoint!)
    const tollArch = new THREE.Group();
    const tollPillarMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.4 });
    const tp1 = new THREE.Mesh(new THREE.BoxGeometry(14, 72, 14), tollPillarMat);
    tp1.position.set(HZMB_TOLL_ZONE.x + HZMB_TOLL_ZONE.w / 2, 36, HZMB_TOLL_ZONE.y + 18);
    const tp2 = tp1.clone();
    tp2.position.z = HZMB_TOLL_ZONE.y + HZMB_TOLL_ZONE.h - 18;
    const tBeam = new THREE.Mesh(
      new THREE.BoxGeometry(22, 18, HZMB_TOLL_ZONE.h - 10),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35 })
    );
    tBeam.position.set(HZMB_TOLL_ZONE.x + HZMB_TOLL_ZONE.w / 2, 72, HZMB_TOLL_ZONE.y + HZMB_TOLL_ZONE.h / 2);
    const tollSign = new DynamicLabelSprite(420, 76, false);
    tollSign.update('🛂 港珠澳大橋過關收費站 🪙200', '#0c4a6e', '#fde047', '#fef08a', 148, 26);
    tollSign.sprite.position.set(
      HZMB_TOLL_ZONE.x + HZMB_TOLL_ZONE.w / 2,
      106,
      HZMB_TOLL_ZONE.y + HZMB_TOLL_ZONE.h / 2
    );
    tollArch.add(tp1, tp2, tBeam, tollSign.sprite);
    this.scene.add(tollArch);

    // ===== ELEVATED 3D CROSS-HARBOUR & CROSS-SEA BRIDGES (Boats sail freely UNDERNEATH!) =====
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 });
    const bridgeRailMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.35 });
    const towerMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.3 });
    const cableMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1' });
    const bDashMat = new THREE.MeshBasicMaterial({ color: '#facc15' });

    for (const br of BRIDGES) {
      const segs = 12;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const tm = (t0 + t1) / 2;
        const y0 = Math.sin(t0 * Math.PI) * br.deckHeight;
        const y1 = Math.sin(t1 * Math.PI) * br.deckHeight;
        const ym = (y0 + y1) / 2;

        if (br.axis === 'h') {
          const segLen = br.w / segs + 4;
          const sx = br.x + tm * br.w;
          const sz = br.y + br.h / 2;
          const deck = new THREE.Mesh(new THREE.BoxGeometry(segLen, 4, br.h), bridgeDeckMat);
          deck.position.set(sx, ym + 1.5, sz);
          deck.rotation.z = Math.atan2(y1 - y0, br.w / segs);
          deck.castShadow = true;
          deck.receiveShadow = true;
          this.scene.add(deck);

          const railN = new THREE.Mesh(new THREE.BoxGeometry(segLen, 7, 4), bridgeRailMat);
          railN.position.set(sx, ym + 6.5, br.y + 3);
          const railS = railN.clone();
          railS.position.z = br.y + br.h - 3;
          this.scene.add(railN, railS);

          const dash = new THREE.Mesh(new THREE.BoxGeometry(segLen * 0.55, 0.5, 3.2), bDashMat);
          dash.position.set(sx, ym + 3.8, sz);
          this.scene.add(dash);
        } else {
          const segLen = br.h / segs + 4;
          const sx = br.x + br.w / 2;
          const sz = br.y + tm * br.h;
          const deck = new THREE.Mesh(new THREE.BoxGeometry(br.w, 4, segLen), bridgeDeckMat);
          deck.position.set(sx, ym + 1.5, sz);
          deck.rotation.x = -Math.atan2(y1 - y0, br.h / segs);
          deck.castShadow = true;
          deck.receiveShadow = true;
          this.scene.add(deck);

          const railW = new THREE.Mesh(new THREE.BoxGeometry(4, 7, segLen), bridgeRailMat);
          railW.position.set(br.x + 3, ym + 6.5, sz);
          const railE = railW.clone();
          railE.position.x = br.x + br.w - 3;
          this.scene.add(railW, railE);

          const dashV = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, segLen * 0.55), bDashMat);
          dashV.position.set(sx, ym + 3.8, sz);
          this.scene.add(dashV);
        }
      }

      // Twin suspension towers & overhead sign
      const cx = br.x + br.w / 2;
      const cz = br.y + br.h / 2;
      for (const frac of [0.28, 0.72]) {
        const tx = br.axis === 'h' ? br.x + br.w * frac : cx;
        const tz = br.axis === 'v' ? br.y + br.h * frac : cz;
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(14, 128, 14), towerMat);
        const p2 = p1.clone();
        if (br.axis === 'h') {
          p1.position.set(tx, 60, br.y + 4);
          p2.position.set(tx, 60, br.y + br.h - 4);
        } else {
          p1.position.set(br.x + 4, 60, tz);
          p2.position.set(br.x + br.w - 4, 60, tz);
        }
        const cross = new THREE.Mesh(
          new THREE.BoxGeometry(br.axis === 'h' ? 10 : br.w + 8, 12, br.axis === 'h' ? br.h + 8 : 10),
          towerMat
        );
        cross.position.set(tx, 108, tz);
        this.scene.add(p1, p2, cross);
      }

      if (br.axis === 'h') {
        const cable = new THREE.Mesh(new THREE.BoxGeometry(br.w * 0.44, 2.5, 2.5), cableMat);
        cable.position.set(cx, 106, br.y + 4);
        const cable2 = cable.clone();
        cable2.position.z = br.y + br.h - 4;
        this.scene.add(cable, cable2);
      } else {
        const cable = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, br.h * 0.44), cableMat);
        cable.position.set(br.x + 4, 106, cz);
        const cable2 = cable.clone();
        cable2.position.x = br.x + br.w - 4;
        this.scene.add(cable, cable2);
      }

      const brSign = new DynamicLabelSprite(384, 72, false);
      brSign.update(`🌉 ${br.name}`, '#0c4a6e', '#fde047', '#fef08a', 132, 24);
      brSign.sprite.position.set(cx, 132, cz);
      this.scene.add(brSign.sprite);
    }

    // Well-spaced 3D Wooden Piers on pilings (both horizontal and vertical!)
    const woodMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.85 });
    const pileMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 });
    for (const pier of WOODEN_PIERS) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(pier.w, 4.2, pier.h), woodMat);
      deck.position.set(pier.x + pier.w / 2, 2.2, pier.y + pier.h / 2);
      deck.castShadow = true;
      deck.receiveShadow = true;
      this.scene.add(deck);

      if (pier.h > pier.w) {
        for (let pz = pier.y + 18; pz < pier.y + pier.h - 8; pz += 42) {
          const p1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 12, 8), pileMat);
          p1.position.set(pier.x + 8, -1, pz);
          const p2 = p1.clone();
          p2.position.x = pier.x + pier.w - 8;
          this.scene.add(p1, p2);
        }
      } else {
        for (let px = pier.x + 18; px < pier.x + pier.w - 8; px += 46) {
          const p1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 12, 8), pileMat);
          p1.position.set(px, -1, pier.y + 8);
          const p2 = p1.clone();
          p2.position.z = pier.y + pier.h - 8;
          this.scene.add(p1, p2);
        }
      }

      const pSign = createSignPlane(
        `pier_sign_${pier.id}`,
        {
          text: `⚓ ${pier.name}`,
          bgColor: '#0f172a',
          borderColor: '#fde047',
          textColor: '#fde047',
          width: 384,
          height: 76,
          fontSize: 32,
        },
        104,
        24,
        false
      );
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: (pSign.material as THREE.MeshBasicMaterial).map,
          transparent: true,
          depthTest: false,
        })
      );
      sp.scale.set(100, 22, 1);
      sp.position.set(pier.x + pier.w / 2, 26, pier.y + pier.h / 2);
      sp.renderOrder = 10;
      this.scene.add(sp);
    }

    // Mainland Raised Sidewalk Blocks & Plazas
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });
    for (let c = 0; c < V_ROADS.length - 1; c++) {
      for (let r = 0; r < H_ROADS.length - 1; r++) {
        const x1 =
          V_ROADS[c] + (V_ROADS[c] === 100 || V_ROADS[c] === 1400 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2);
        const x2 =
          V_ROADS[c + 1] -
          (V_ROADS[c + 1] === 1400 || V_ROADS[c + 1] === 2700 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2);
        const y1 =
          H_ROADS[r] + (H_ROADS[r] === 100 || H_ROADS[r] === 1000 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2);
        const y2 =
          H_ROADS[r + 1] -
          (H_ROADS[r + 1] === 1000 || H_ROADS[r + 1] === 1900 ? MAIN_ROAD_W / 2 : SUB_ROAD_W / 2);

        const bw = x2 - x1;
        const bh = y2 - y1;
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;

        const sw = new THREE.Mesh(new THREE.BoxGeometry(bw, 2.4, bh), sidewalkMat);
        sw.position.set(cx, 1.2, cy);
        sw.receiveShadow = true;
        this.scene.add(sw);

        const dist = DISTRICT_LIST.find(
          (dd) =>
            cx >= dd.bounds.x &&
            cx < dd.bounds.x + dd.bounds.w &&
            cy >= dd.bounds.y &&
            cy < dd.bounds.y + dd.bounds.h
        );
        const plaza = new THREE.Mesh(
          new THREE.BoxGeometry(bw - 44, 0.8, bh - 44),
          new THREE.MeshStandardMaterial({
            color: dist ? dist.plazaColor : '#f8fafc',
            roughness: 0.9,
          })
        );
        plaza.position.set(cx, 2.5, cy);
        plaza.receiveShadow = true;
        this.scene.add(plaza);
      }
    }
  }

  private buildRoadsAndLabels(): void {
    const asphaltMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92 });
    const dashMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    const whiteMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });

    for (const ry of H_ROADS) {
      const rw = ry === 100 || ry === 1000 || ry === 1900 ? MAIN_ROAD_W : SUB_ROAD_W;
      const road = new THREE.Mesh(new THREE.BoxGeometry(2692, 0.8, rw), asphaltMat);
      road.position.set(54 + 2692 / 2, 0.2, ry);
      road.receiveShadow = true;
      this.scene.add(road);

      for (let dx = 120; dx < 2680; dx += 48) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(24, 0.3, 3.2), dashMat);
        dash.position.set(dx, 0.72, ry);
        this.scene.add(dash);
      }
    }

    for (const rx of V_ROADS) {
      const rw = rx === 100 || rx === 1400 || rx === 2700 ? MAIN_ROAD_W : SUB_ROAD_W;
      const roadLen = 1900;
      const road = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.8, roadLen), asphaltMat);
      road.position.set(rx, 0.2, 54 + roadLen / 2);
      road.receiveShadow = true;
      this.scene.add(road);

      for (let dz = 120; dz < 1900; dz += 48) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 24), dashMat);
        dash.position.set(rx, 0.72, dz);
        this.scene.add(dash);
      }
    }

    // ===== SMOOTH CURVED 3D ROADS, TRAMWAY & NARROW MOUNTAIN TRAILS =====
    const railMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1' });
    const trailMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.92 });
    const bollardMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 });

    for (const cr of CURVED_ROADS) {
      const pts = cr.sampledPoints;
      // All offshore island roads sit cleanly above island grass deck (y = 3.55)!
      const isOffshoreRoad = pts.length > 0 && pts[0].x > 3600;
      const baseY = isOffshoreRoad ? 3.55 : 0.35;
      const segMat = cr.isNarrowTrail
        ? trailMat
        : cr.color
          ? new THREE.MeshStandardMaterial({ color: cr.color, roughness: 0.92 })
          : asphaltMat;

      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const ang = Math.atan2(dy, dx);
        const mx = (a.x + b.x) / 2;
        const mz = (a.y + b.y) / 2;

        const seg = new THREE.Mesh(new THREE.BoxGeometry(len + 8, 0.9, cr.width), segMat);
        seg.position.set(mx, baseY, mz);
        seg.rotation.y = -ang;
        seg.receiveShadow = true;
        this.scene.add(seg);

        if (cr.isTramway) {
          // Dual steel Ding-Ding tram rails!
          for (const offset of [-11, 11]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 4, 0.4, 2.2), railMat);
            rail.position.set(mx - Math.sin(ang) * offset, baseY + 0.6, mz + Math.cos(ang) * offset);
            rail.rotation.y = -ang;
            this.scene.add(rail);
          }
        } else if (!cr.isNarrowTrail && i % 2 === 0) {
          const dash = new THREE.Mesh(new THREE.BoxGeometry(Math.min(24, len * 0.62), 0.3, 3.0), dashMat);
          dash.position.set(mx, baseY + 0.58, mz);
          dash.rotation.y = -ang;
          this.scene.add(dash);
        }
      }
    }

    // Narrow trail anti-car bollards & warning signs
    for (const gate of NARROW_TRAIL_GATES) {
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 16, 8), bollardMat);
      b1.position.set(gate.x - 16, 8, gate.y);
      const b2 = b1.clone();
      b2.position.x = gate.x + 16;
      const gSign = new DynamicLabelSprite(320, 64, false);
      gSign.update('🚶🚲 窄徑禁私家車', '#78350f', '#fde047', '#fef08a', 68, 15);
      gSign.sprite.position.set(gate.x, 30, gate.y);
      this.scene.add(b1, b2, gSign.sprite);
    }

    // Crosswalks & 3D Traffic Lights
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
    for (const rx of V_ROADS) {
      for (const ry of H_ROADS) {
        if (rx === ROUNDABOUT.x && ry === ROUNDABOUT.y) continue;
        for (let s = -22; s <= 22; s += 11) {
          const cw1 = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 4.2), whiteMat);
          cw1.position.set(rx - 46, 0.75, ry + s);
          const cw2 = cw1.clone();
          cw2.position.x = rx + 46;
          const cw3 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 12), whiteMat);
          cw3.position.set(rx + s, 0.75, ry - 46);
          const cw4 = cw3.clone();
          cw4.position.z = ry + 46;
          this.scene.add(cw1, cw2, cw3, cw4);
        }

        if (rx > 100 && rx < 2700 && ry > 100 && ry < 1900) {
          const lx = rx - 52;
          const lz = ry - 52;
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 34, 8), poleMat);
          pole.position.set(lx, 17, lz);
          pole.castShadow = true;
          const head = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13, 6.5), poleMat);
          head.position.set(lx, 34, lz);
          const redMat = new THREE.MeshBasicMaterial({ color: '#450a0a' });
          const greenMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
          this.trafficRedMats.push(redMat);
          this.trafficGreenMats.push(greenMat);
          const redOrb = new THREE.Mesh(new THREE.SphereGeometry(2.3, 8, 8), redMat);
          redOrb.position.set(lx, 36.8, lz + 3.2);
          const greenOrb = new THREE.Mesh(new THREE.SphereGeometry(2.3, 8, 8), greenMat);
          greenOrb.position.set(lx, 31.4, lz + 3.2);
          this.scene.add(pole, head, redOrb, greenOrb);
        }
      }
    }

    // Civic Plaza Grand Roundabout + 3D Fountain
    const rRoad = new THREE.Mesh(
      new THREE.CylinderGeometry(ROUNDABOUT.outerR, ROUNDABOUT.outerR, 0.9, 40),
      asphaltMat
    );
    rRoad.position.set(ROUNDABOUT.x, 0.35, ROUNDABOUT.y);
    rRoad.receiveShadow = true;
    const rRing = new THREE.Mesh(
      new THREE.RingGeometry(
        (ROUNDABOUT.outerR + ROUNDABOUT.innerR) / 2 - 2,
        (ROUNDABOUT.outerR + ROUNDABOUT.innerR) / 2 + 2,
        40
      ),
      dashMat
    );
    rRing.rotation.x = -Math.PI / 2;
    rRing.position.set(ROUNDABOUT.x, 0.9, ROUNDABOUT.y);

    const rIsland = new THREE.Mesh(
      new THREE.CylinderGeometry(ROUNDABOUT.innerR, ROUNDABOUT.innerR + 2, 4.5, 32),
      new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.85 })
    );
    rIsland.position.set(ROUNDABOUT.x, 2.2, ROUNDABOUT.y);
    rIsland.receiveShadow = true;
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 26, 7, 24),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.25, metalness: 0.2 })
    );
    basin.position.set(ROUNDABOUT.x, 5.5, ROUNDABOUT.y);
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(5, 8, 16, 14),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 })
    );
    spout.position.set(ROUNDABOUT.x, 12, ROUNDABOUT.y);
    const rLabel = createSignPlane(
      'roundabout_label',
      {
        text: '市政圓環',
        bgColor: '#0284c7',
        borderColor: '#ffffff',
        textColor: '#ffffff',
        width: 256,
        height: 72,
        fontSize: 38,
      },
      74,
      20,
      false
    );
    const rSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: (rLabel.material as THREE.MeshBasicMaterial).map,
        transparent: true,
        depthTest: false,
      })
    );
    rSprite.scale.set(78, 22, 1);
    rSprite.position.set(ROUNDABOUT.x, 34, ROUNDABOUT.y);
    this.scene.add(rRoad, rRing, rIsland, basin, spout, rSprite);

    // Authentic Hong Kong Street Labels flat on asphalt
    for (let i = 0; i < ROAD_LABELS.length; i++) {
      const rl = ROAD_LABELS[i];
      const plaque = createSignPlane(
        `road_label_${rl.name}`,
        {
          text: rl.name,
          bgColor: 'rgba(15, 23, 42, 0.9)',
          borderColor: '#f8fafc',
          textColor: '#fef08a',
          width: 320,
          height: 82,
          fontSize: 42,
          borderWidth: 5,
        },
        96,
        24,
        false
      );
      plaque.rotation.x = -Math.PI / 2;
      if (rl.orientation === 'v') {
        plaque.rotation.z = Math.PI / 2;
      }
      plaque.position.set(rl.x, 1.15, rl.y);
      plaque.renderOrder = 2;
      this.scene.add(plaque);
    }
  }

  private buildLakeAndTrees(): void {
    const lake = new THREE.Mesh(
      new THREE.BoxGeometry(PARK_LAKE.w, 1.4, PARK_LAKE.h),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.2, metalness: 0.25 })
    );
    lake.position.set(PARK_LAKE.x + PARK_LAKE.w / 2, 2.5, PARK_LAKE.y + PARK_LAKE.h / 2);
    lake.receiveShadow = true;
    this.scene.add(lake);

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(PARK_LAKE.w + 18, 4, 42),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.85 })
    );
    bridge.position.set(PARK_LAKE.x + PARK_LAKE.w / 2, 4.2, 1228);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    this.scene.add(bridge);

    const lakeSign = createSignPlane(
      'lake_label',
      {
        text: '翠綠湖',
        textColor: '#0c4a6e',
        transparentBg: true,
        width: 256,
        height: 76,
        fontSize: 48,
      },
      92,
      28,
      false
    );
    lakeSign.rotation.x = -Math.PI / 2;
    lakeSign.position.set(PARK_LAKE.x + PARK_LAKE.w / 2, 3.6, PARK_LAKE.y + 52);
    this.scene.add(lakeSign);

    // Country Park Shing Mun Reservoir (城門水塘)
    const resMesh = new THREE.Mesh(
      new THREE.BoxGeometry(RESERVOIR_LAKE.w, 1.8, RESERVOIR_LAKE.h),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.2, metalness: 0.25 })
    );
    resMesh.position.set(
      RESERVOIR_LAKE.x + RESERVOIR_LAKE.w / 2,
      1.1,
      RESERVOIR_LAKE.y + RESERVOIR_LAKE.h / 2
    );
    this.scene.add(resMesh);
    const resSign = createSignPlane(
      'reservoir_label',
      {
        text: '城門水塘',
        textColor: '#ffffff',
        transparentBg: true,
        width: 320,
        height: 84,
        fontSize: 48,
      },
      140,
      36,
      false
    );
    resSign.rotation.x = -Math.PI / 2;
    resSign.position.set(
      RESERVOIR_LAKE.x + RESERVOIR_LAKE.w / 2,
      2.6,
      RESERVOIR_LAKE.y + RESERVOIR_LAKE.h / 2
    );
    this.scene.add(resSign);

    const treeSpots: [number, number][] = [
      [255, 845],
      [520, 1580],
      [625, 1650],
      [1220, 1660],
      [340, 2180],
      [780, 2190],
      [1040, 2820],
      [620, 2990],
      [1950, 2740],
      [2720, 2680],
      [3860, 480],
      [3860, 1280],
      [4680, 480],
      [5090, 980],
      [5040, 1580],
      [4280, 1560],
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.8 });
    for (const [tx, tz] of treeSpots) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5, 22, 8), trunkMat);
      trunk.position.set(tx, 13, tz);
      trunk.castShadow = true;
      const crown1 = new THREE.Mesh(new THREE.SphereGeometry(18, 12, 10), leafMat1);
      crown1.position.set(tx, 30, tz);
      crown1.castShadow = true;
      const crown2 = new THREE.Mesh(new THREE.SphereGeometry(11, 10, 8), leafMat2);
      crown2.position.set(tx - 6, 38, tz - 5);
      this.scene.add(trunk, crown1, crown2);
    }
  }

  private buildParkingLots(): void {
    const lotMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
    const lineMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });

    for (const lot of PARKING_LOTS) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(lot.w, 1.0, lot.h), lotMat);
      pad.position.set(lot.x + lot.w / 2, 2.7, lot.y + lot.h / 2);
      pad.receiveShadow = true;
      this.scene.add(pad);

      for (let px = lot.x + 56; px < lot.x + lot.w - 20; px += 56) {
        const ln = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, lot.h - 32), lineMat);
        ln.position.set(px, 3.3, lot.y + lot.h / 2 - 8);
        this.scene.add(ln);
      }

      const sign = createSignPlane(
        `parking_lot_${lot.label}`,
        {
          text: `🅿️ ${lot.label}`,
          textColor: '#fde047',
          transparentBg: true,
          width: 320,
          height: 64,
          fontSize: 32,
        },
        118,
        24,
        false
      );
      sign.rotation.x = -Math.PI / 2;
      sign.position.set(lot.x + lot.w / 2, 3.4, lot.y + lot.h - 11);
      this.scene.add(sign);
    }

    for (const house of CITY_HOUSES) {
      if (!house.hasParking || !house.parkingZone) continue;
      const pz = house.parkingZone;
      const padMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85 });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(pz.w, 1.2, pz.h), padMat);
      pad.position.set(pz.x + pz.w / 2, 2.8, pz.y + pz.h / 2);
      pad.receiveShadow = true;
      this.scene.add(pad);

      const borderMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
      pz.slots.forEach((s) => {
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(46, 0.3, 2), borderMat);
        b1.position.set(s.x, 3.55, s.y - 31);
        const b2 = b1.clone();
        b2.position.z = s.y + 31;
        const b3 = new THREE.Mesh(new THREE.BoxGeometry(2, 0.3, 62), borderMat);
        b3.position.set(s.x - 23, 3.55, s.y);
        const b4 = b3.clone();
        b4.position.x = s.x + 23;
        this.scene.add(b1, b2, b3, b4);
      });

      const label = new DynamicLabelSprite(384, 68, false);
      label.sprite.position.set(pz.x + pz.w / 2, 16, pz.y + pz.h - 2);
      this.scene.add(label.sprite);

      this.garageSigns.push({
        houseId: house.id,
        houseName: house.name,
        padMat,
        label,
      });
    }
  }

  private buildPrisonCell(): DynamicLabelSprite {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(PRISON_CELL.w, 2.6, PRISON_CELL.h),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.85 })
    );
    floor.position.set(PRISON_CELL.x + PRISON_CELL.w / 2, 3.3, PRISON_CELL.y + PRISON_CELL.h / 2);
    floor.receiveShadow = true;
    this.scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(PRISON_CELL.w, 42, 10), wallMat);
    backWall.position.set(PRISON_CELL.x + PRISON_CELL.w / 2, 23, PRISON_CELL.y + 5);
    backWall.castShadow = true;
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(10, 32, PRISON_CELL.h), wallMat);
    leftWall.position.set(PRISON_CELL.x + 5, 18, PRISON_CELL.y + PRISON_CELL.h / 2);
    const rightWall = leftWall.clone();
    rightWall.position.x = PRISON_CELL.x + PRISON_CELL.w - 5;
    this.scene.add(backWall, leftWall, rightWall);

    // Dark vertical steel bars across front (+Z) so jailed robbers are clearly visible inside!
    const barMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.7 });
    for (let bx = PRISON_CELL.x + 18; bx < PRISON_CELL.x + PRISON_CELL.w - 14; bx += 16) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 36, 8), barMat);
      bar.position.set(bx, 20, PRISON_CELL.y + PRISON_CELL.h - 4);
      bar.castShadow = true;
      this.scene.add(bar);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(PRISON_CELL.w, 4, 5), barMat);
    topBar.position.set(PRISON_CELL.x + PRISON_CELL.w / 2, 38, PRISON_CELL.y + PRISON_CELL.h - 4);
    this.scene.add(topBar);

    const sign = new DynamicLabelSprite(384, 72, false);
    sign.sprite.position.set(PRISON_CELL.x + PRISON_CELL.w / 2, 54, PRISON_CELL.y + 12);
    this.scene.add(sign.sprite);
    return sign;
  }

  private buildBuildings(): void {
    const windowMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });

    for (const b of CITY_BUILDINGS) {
      const h = getBuildingHeight(b);
      const cx = b.x + b.w / 2;
      const cz = b.y + b.h / 2;

      const wallMat = new THREE.MeshStandardMaterial({
        color: b.trimColor,
        roughness: 0.72,
      });
      const roofMat = new THREE.MeshStandardMaterial({
        color: b.roofColor,
        roughness: 0.62,
      });
      const wallMats: THREE.MeshStandardMaterial[] = [wallMat];
      const alphaMats: THREE.MeshStandardMaterial[] = [];
      let customSignPos: [number, number, number] | null = null;
      let customSubPos: [number, number, number] | null = null;

      const landmarkArt = LANDMARK_ART_MAP[b.id];

      if (b.kind === 'lighthouse') {
        // Iconic red-and-white striped lighthouse tower + rotating beam!
        const base = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.75, 16, b.h * 0.75), roofMat);
        base.position.set(cx, 10, cz);
        base.castShadow = true;
        base.receiveShadow = true;
        this.scene.add(base);
        wallMats.push(roofMat);

        for (let i = 0; i < 5; i++) {
          const bandMat = new THREE.MeshStandardMaterial({
            color: i % 2 === 0 ? '#ffffff' : '#ef4444',
            roughness: 0.5,
          });
          wallMats.push(bandMat);
          const band = new THREE.Mesh(
            new THREE.CylinderGeometry(18 - i * 1.4, 19.5 - i * 1.4, 15, 16),
            bandMat
          );
          band.position.set(cx, 25 + i * 15, cz);
          band.castShadow = true;
          this.scene.add(band);
        }
        const lamp = new THREE.Mesh(
          new THREE.SphereGeometry(12, 14, 12),
          new THREE.MeshBasicMaterial({ color: '#fef08a' })
        );
        lamp.position.set(cx, 102, cz);
        this.scene.add(lamp);

        const beamGeo = new THREE.ConeGeometry(42, 240, 16, 1, true);
        beamGeo.rotateZ(-Math.PI / 2);
        beamGeo.translate(120, 0, 0);
        this.lighthouseBeam = new THREE.Mesh(
          beamGeo,
          new THREE.MeshBasicMaterial({
            color: '#fef08a',
            transparent: true,
            opacity: 0.2,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        this.lighthouseBeam.position.set(cx, 102, cz);
        this.scene.add(this.lighthouseBeam);
      } else if (landmarkArt) {
        // Iconic Hong Kong & Macau Landmark Showcase:
        // Transparent Q-version PNG drawn via ctx.drawImage() + tailored plaza & subtle 3D grounding accents!
        const plazaTex = createLandmarkPlazaTexture(landmarkArt.plazaTheme);
        const plazaMat = new THREE.MeshStandardMaterial({
          map: plazaTex,
          transparent: true,
          roughness: 0.92,
          metalness: 0.0,
          depthWrite: false,
        });
        const plazaMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(b.w + landmarkArt.plazaPadW, b.h + landmarkArt.plazaPadH),
          plazaMat
        );
        plazaMesh.rotation.x = -Math.PI / 2;
        plazaMesh.position.set(cx, 3.65, cz + 4);
        plazaMesh.receiveShadow = true;
        this.scene.add(plazaMesh);

        // Optional low rear stone walls / architectural curbs framing the footprint behind the facade
        const isWarmStone =
          landmarkArt.plazaTheme === 'macau_stone' ||
          landmarkArt.plazaTheme === 'campus_court' ||
          landmarkArt.plazaTheme === 'garden_stone';
        const stoneMat = new THREE.MeshStandardMaterial({
          color: isWarmStone ? '#d6c3a3' : '#cbd5e1',
          roughness: 0.88,
          metalness: 0.02,
        });
        const stoneCapMat = new THREE.MeshStandardMaterial({
          color: isWarmStone ? '#b99d74' : '#94a3b8',
          roughness: 0.82,
          metalness: 0.04,
        });

        if (landmarkArt.rearStyle === 'ruins') {
          wallMats.push(stoneMat, stoneCapMat);
          const rearWall = new THREE.Mesh(new THREE.BoxGeometry(b.w - 68, 9, 10), stoneMat);
          rearWall.position.set(cx, 7.8, b.y + 18);
          rearWall.castShadow = true;
          rearWall.receiveShadow = true;
          const rearCap = new THREE.Mesh(new THREE.BoxGeometry(b.w - 64, 2.5, 12.5), stoneCapMat);
          rearCap.position.set(cx, 13.2, b.y + 18);
          rearCap.castShadow = true;
          this.scene.add(rearWall, rearCap);

          for (const side of [-1, 1]) {
            const sx = cx + side * (b.w / 2 - 38);
            const sideWall = new THREE.Mesh(new THREE.BoxGeometry(9, 7, b.h - 46), stoneMat);
            sideWall.position.set(sx, 6.8, cz - 8);
            sideWall.castShadow = true;
            sideWall.receiveShadow = true;
            this.scene.add(sideWall);
          }
        } else if (landmarkArt.rearStyle === 'low_curb') {
          wallMats.push(stoneMat);
          const rearCurb = new THREE.Mesh(new THREE.BoxGeometry(b.w - 36, 5, 7), stoneMat);
          rearCurb.position.set(cx, 6.0, b.y + 12);
          rearCurb.castShadow = true;
          rearCurb.receiveShadow = true;
          this.scene.add(rearCurb);
        }

        // Subtle 3D corner accents flanking the plaza entrance
        if (landmarkArt.flankStyle !== 'none') {
          for (const side of [-1, 1]) {
            const fx = cx + side * (b.w / 2 - 12);
            const fz = b.y + b.h - 12;
            if (landmarkArt.flankStyle === 'hedges') {
              const planter = new THREE.Mesh(new THREE.BoxGeometry(18, 6.5, 18), stoneCapMat);
              planter.position.set(fx, 6.6, fz);
              planter.castShadow = true;
              planter.receiveShadow = true;
              const bush = new THREE.Mesh(
                new THREE.DodecahedronGeometry(10, 1),
                new THREE.MeshStandardMaterial({ color: '#4d9a54', roughness: 0.85 })
              );
              bush.position.set(fx, 14.8, fz);
              bush.scale.set(1.05, 0.85, 1.05);
              bush.castShadow = true;
              this.scene.add(planter, bush);
            } else if (landmarkArt.flankStyle === 'lanterns') {
              const post = new THREE.Mesh(
                new THREE.CylinderGeometry(2.4, 3.2, 22, 8),
                new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.65 })
              );
              post.position.set(fx, 14.5, fz);
              post.castShadow = true;
              const lantern = new THREE.Mesh(
                new THREE.SphereGeometry(5.5, 10, 10),
                new THREE.MeshStandardMaterial({
                  color: '#ef4444',
                  emissive: '#f97316',
                  emissiveIntensity: 0.55,
                  roughness: 0.4,
                })
              );
              lantern.position.set(fx, 26.5, fz);
              lantern.scale.set(1.05, 0.88, 1.05);
              this.scene.add(post, lantern);
            } else if (landmarkArt.flankStyle === 'bollards') {
              const bollard = new THREE.Mesh(
                new THREE.CylinderGeometry(3.2, 3.8, 12, 10),
                stoneCapMat
              );
              bollard.position.set(fx, 9.5, fz);
              bollard.castShadow = true;
              const cap = new THREE.Mesh(
                new THREE.SphereGeometry(3.2, 8, 8),
                new THREE.MeshStandardMaterial({
                  color: '#fef08a',
                  emissive: '#facc15',
                  emissiveIntensity: 0.4,
                  roughness: 0.35,
                })
              );
              cap.position.set(fx, 16, fz);
              this.scene.add(bollard, cap);
            }
          }
        }

        // Transparent Q-version landmark facade (loaded via ctx.drawImage -> DataTexture)
        const facadeW = landmarkArt.facadeW;
        const facadeH = facadeW * landmarkArt.defaultAspect;
        const tiltRad = landmarkArt.tiltRad;
        const baseY = 3.8;
        const baseZ = b.y + b.h - 2;

        const facadeMat = new THREE.MeshStandardMaterial({
          color: landmarkArt.tintColor ?? '#fffaf0',
          emissive: landmarkArt.emissiveColor ?? '#4a3316',
          emissiveIntensity: landmarkArt.emissiveIntensity ?? 0.14,
          transparent: true,
          alphaTest: 0.08,
          roughness: 0.92,
          metalness: 0.0,
          side: THREE.DoubleSide,
        });
        alphaMats.push(facadeMat);

        const facadeGeo = new THREE.PlaneGeometry(facadeW, facadeH);
        const facadeMesh = new THREE.Mesh(facadeGeo, facadeMat);
        facadeMesh.rotation.x = tiltRad;
        facadeMesh.position.set(
          cx,
          baseY + (facadeH / 2) * Math.cos(Math.abs(tiltRad)),
          baseZ - (facadeH / 2) * Math.sin(Math.abs(tiltRad))
        );
        facadeMesh.visible = false;
        this.scene.add(facadeMesh);

        loadCanvasImageTexture(landmarkArt.cacheKey, landmarkArt.imageUrl, (tex, nw, nh) => {
          if (this.disposed) return;
          const exactH = facadeW * (nh / Math.max(1, nw));
          if (Math.abs(exactH - facadeH) > 1) {
            facadeMesh.scale.set(1, exactH / facadeH, 1);
            facadeMesh.position.set(
              cx,
              baseY + (exactH / 2) * Math.cos(Math.abs(tiltRad)),
              baseZ - (exactH / 2) * Math.sin(Math.abs(tiltRad))
            );
          }
          facadeMat.map = tex;
          facadeMat.needsUpdate = true;
          facadeMesh.visible = true;
        });

        // Heritage signpost pole on the chosen plaza side so the signboard never blocks the facade, neighbors, or top HUD
        const signDir = landmarkArt.signSide === 'left' ? -1 : 1;
        const postX = cx + signDir * (b.w / 2 + landmarkArt.signPostOffsetX);
        const postZ = b.y + b.h + landmarkArt.signPostOffsetZ;
        const postMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.7 });
        const signPost = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 46, 8), postMat);
        signPost.position.set(postX, 26, postZ);
        signPost.castShadow = true;
        this.scene.add(signPost);

        customSignPos = [postX, 62, postZ];
        customSubPos = [postX, 38, postZ + 8];
      } else {
        // Main solid 3D building body
        const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, h, b.h), wallMat);
        body.position.set(cx, 2.8 + h / 2, cz);
        body.castShadow = true;
        body.receiveShadow = true;
        this.scene.add(body);

        // Roof cap
        const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 4, 6, b.h + 4), roofMat);
        roof.position.set(cx, 2.8 + h + 3, cz);
        roof.castShadow = true;
        roof.receiveShadow = true;
        this.scene.add(roof);

        // Decorative front windows (+Z facade facing the south camera)
        if (b.kind !== 'park' && b.kind !== 'botanical' && b.kind !== 'zoo' && h >= 30) {
          const rows = h >= 55 ? 3 : 2;
          const cols = Math.max(2, Math.floor((b.w - 30) / 36));
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const wx = b.x + (b.w / (cols + 1)) * (c + 1);
              const wy = 14 + r * ((h - 18) / rows);
              const win = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 1.5), windowMat);
              win.position.set(wx, wy, b.y + b.h + 0.6);
              this.scene.add(win);
            }
          }
        }

        // Airport ATC control tower + runway markings
        if (b.kind === 'airport') {
          const towerMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
          wallMats.push(towerMat);
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(11, 14, 58, 12), towerMat);
          tower.position.set(cx + b.w * 0.28, 32, cz - b.h * 0.22);
          tower.castShadow = true;
          const cab = new THREE.Mesh(
            new THREE.CylinderGeometry(16, 13, 12, 12),
            new THREE.MeshBasicMaterial({ color: '#38bdf8' })
          );
          cab.position.set(cx + b.w * 0.28, 66, cz - b.h * 0.22);
          this.scene.add(tower, cab);
        }

        // Colored awning on shops & restaurants
        if (
          b.kind === 'bakery' ||
          b.kind === 'food' ||
          b.kind === 'flower' ||
          b.kind === 'bookstore' ||
          b.kind === 'fruit' ||
          b.kind === 'clothing' ||
          b.kind === 'stationery' ||
          b.kind === 'dogman_club' ||
          b.kind === 'canada_match' ||
          b.kind === 'venetian_prime'
        ) {
          const awning = new THREE.Mesh(
            new THREE.BoxGeometry(b.w - 14, 3.5, 14),
            new THREE.MeshStandardMaterial({ color: b.signBg, roughness: 0.55 })
          );
          awning.position.set(cx, 17, b.y + b.h + 6);
          awning.castShadow = true;
          this.scene.add(awning);
        }

        // Dog Man Comic Club vibrant comic-book styling (yellow trim, giant 3D open comic book & comic bubble!)
        if (b.kind === 'dogman_club') {
          const trimMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4 });
          const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 8, 3.5, b.h + 8), trimMat);
          roofTrim.position.set(cx, 2.8 + h + 7, cz);
          this.scene.add(roofTrim);

          // Giant 3D open comic book on the left rooftop
          const bookGrp = new THREE.Group();
          bookGrp.position.set(cx - b.w * 0.28, 2.8 + h + 11, cz - 14);
          const coverMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 });
          const pageMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.7 });
          const spineMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.45 });
          const leftPage = new THREE.Mesh(new THREE.BoxGeometry(24, 2.6, 30), pageMat);
          leftPage.position.set(-11, 2.5, 0);
          leftPage.rotation.z = 0.22;
          const rightPage = new THREE.Mesh(new THREE.BoxGeometry(24, 2.6, 30), pageMat);
          rightPage.position.set(11, 2.5, 0);
          rightPage.rotation.z = -0.22;
          const baseCover = new THREE.Mesh(new THREE.BoxGeometry(50, 2.2, 33), coverMat);
          const spine = new THREE.Mesh(new THREE.BoxGeometry(5, 4.5, 33.5), spineMat);
          spine.position.y = 1.2;
          bookGrp.add(baseCover, spine, leftPage, rightPage);
          this.scene.add(bookGrp);

          // Comic speech bubble accent on right rooftop
          const comicBubble = new DynamicLabelSprite(256, 72, false);
          comicBubble.update('💬 POW! COMICS!', '#facc15', '#1d4ed8', '#1e3a8a', 68, 19, {
            fontSize: 30,
            borderWidth: 8,
            radius: 26,
          });
          comicBubble.sprite.position.set(cx + b.w * 0.3, h + 28, cz - 18);
          this.scene.add(comicBubble.sprite);
        }

        // Canada City Match (Macau Peninsula): Red-White-Red Canadian Flag Roof & Maple Badge
        if (b.kind === 'canada_match') {
          const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
          const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 });
          const centerStripe = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.46, 3.2, b.h - 10), whiteMat);
          centerStripe.position.set(cx, 2.8 + h + 7.2, cz);
          const maplePillar = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 4, 8), redMat);
          maplePillar.position.set(cx, 2.8 + h + 10, cz - 12);
          this.scene.add(centerStripe, maplePillar);

          const mapleBadge = new DynamicLabelSprite(256, 72, false);
          mapleBadge.update('🍁 CANADA QUIZ!', '#ffffff', '#dc2626', '#b91c1c', 74, 20, {
            fontSize: 28,
            borderWidth: 8,
            radius: 24,
          });
          mapleBadge.sprite.position.set(cx, h + 30, cz - 18);
          this.scene.add(mapleBadge.sprite);
        }

        // Venetian Macau (Cotai): Grand Golden Dome, Twin Renaissance Towers & Canal Blue Accent
        if (b.kind === 'venetian_prime') {
          const goldMat = new THREE.MeshStandardMaterial({
            color: '#facc15',
            metalness: 0.35,
            roughness: 0.35,
          });
          const canalMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.25 });
          const creamMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.5 });

          const crownTrim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 10, 4.5, b.h + 10), goldMat);
          crownTrim.position.set(cx, 2.8 + h + 7, cz);
          const grandDome = new THREE.Mesh(
            new THREE.SphereGeometry(34, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
            goldMat
          );
          grandDome.position.set(cx, 2.8 + h + 9, cz - 12);
          const leftTower = new THREE.Mesh(new THREE.BoxGeometry(26, 26, 26), creamMat);
          leftTower.position.set(cx - b.w * 0.36, 2.8 + h + 20, cz - 16);
          const rightTower = new THREE.Mesh(new THREE.BoxGeometry(26, 26, 26), creamMat);
          rightTower.position.set(cx + b.w * 0.36, 2.8 + h + 20, cz - 16);
          const canalRibbon = new THREE.Mesh(new THREE.BoxGeometry(b.w - 24, 1.5, 16), canalMat);
          canalRibbon.position.set(cx, 1.8, b.y + b.h + 9);
          this.scene.add(crownTrim, grandDome, leftTower, rightTower, canalRibbon);

          const primeBanner = new DynamicLabelSprite(280, 72, false);
          primeBanner.update('🔢 PRIME ≤ 150', '#fef08a', '#b45309', '#78350f', 78, 20, {
            fontSize: 28,
            borderWidth: 8,
            radius: 24,
          });
          primeBanner.sprite.position.set(cx, h + 52, cz - 12);
          this.scene.add(primeBanner.sprite);
        }
      }

      // Crisp rooftop / elevated signboard (positioned cleanly toward front roof edge so top HUD never covers it!)
      const signSprite = new DynamicLabelSprite(512, 148, false);
      const isLong = b.shortSign.length > 8;
      signSprite.update(
        `${b.icon} ${b.shortSign}`,
        b.signBg,
        landmarkArt ? landmarkArt.signBorderColor : '#ffffff',
        '#ffffff',
        landmarkArt
          ? landmarkArt.signScaleW
          : isLong
            ? 148
            : Math.min(138, Math.max(88, b.w * 0.72)),
        landmarkArt ? landmarkArt.signScaleH : isLong ? 46 : 34,
        {
          allowWrap: isLong,
          fontSize: isLong ? 40 : 48,
        }
      );
      if (customSignPos) {
        signSprite.sprite.position.set(customSignPos[0], customSignPos[1], customSignPos[2]);
      } else {
        signSprite.sprite.position.set(cx, h + (isLong ? 26 : 21), cz + Math.min(24, b.h * 0.18));
      }
      this.scene.add(signSprite.sprite);

      // Dynamic sub-status label directly below/front of sign
      const subSprite = new DynamicLabelSprite(448, 68, false);
      if (customSubPos) {
        subSprite.sprite.position.set(customSubPos[0], customSubPos[1], customSubPos[2]);
      } else {
        subSprite.sprite.position.set(cx, h + 12, b.y + b.h - 4);
      }
      this.scene.add(subSprite.sprite);

      // Doorway mat + label
      const doorMat = new THREE.Mesh(
        new THREE.BoxGeometry(44, 1.2, 16),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      doorMat.position.set(b.doorX, 3.2, b.y + b.h + 6);
      this.scene.add(doorMat);

      const doorSprite = new DynamicLabelSprite(256, 60, false);
      doorSprite.sprite.position.set(b.doorX, 16, b.y + b.h + 12);
      this.scene.add(doorSprite.sprite);

      // Flash sale & rent badges
      const saleBadge = new DynamicLabelSprite(288, 64, false);
      saleBadge.update('🔥 廣播半價！', '#dc2626', '#fef08a', '#fef08a', 64, 15);
      saleBadge.sprite.position.set(b.x + b.w - 32, h + 46, cz - 14);
      saleBadge.setVisible(false);
      this.scene.add(saleBadge.sprite);

      const rentBadge = new DynamicLabelSprite(320, 68, false);
      rentBadge.sprite.position.set(b.x + 42, h + 48, cz - 10);
      rentBadge.setVisible(false);
      this.scene.add(rentBadge.sprite);

      // Mission highlight ring + vertical glowing sky beacon
      const highlightMat = new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0.85,
      });
      const highlightRing = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(b.w, b.h) * 0.56, Math.max(b.w, b.h) * 0.64, 32),
        highlightMat
      );
      highlightRing.rotation.x = -Math.PI / 2;
      highlightRing.position.set(cx, 3.8, cz);
      highlightRing.visible = false;
      this.scene.add(highlightRing);

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beamMesh = new THREE.Mesh(new THREE.CylinderGeometry(24, 36, 260, 16, 1, true), beamMat);
      beamMesh.position.set(b.doorX, 130, b.y + b.h + 8);
      beamMesh.visible = false;
      this.scene.add(beamMesh);

      // Fire target animated 3D flames/smoke
      const fireGroup = new THREE.Group();
      const flames: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const fm = new THREE.Mesh(
          new THREE.SphereGeometry(12, 10, 10),
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? '#ef4444' : '#f97316',
            transparent: true,
            opacity: 0.88,
          })
        );
        fm.position.set(b.x + 36 + i * ((b.w - 72) / 3), h + 18, cz + (i % 2 === 0 ? -10 : 10));
        fireGroup.add(fm);
        flames.push(fm);
      }
      fireGroup.visible = false;
      this.scene.add(fireGroup);

      this.buildingHandles.push({
        def: b,
        height: h,
        wallMats,
        alphaMats,
        roofMat,
        signSprite,
        subSprite,
        doorSprite,
        saleBadge,
        rentBadge,
        highlightRing,
        highlightMat,
        beamMesh,
        beamMat,
        fireGroup,
        flames,
        occlusionOpacity: 1,
      });
    }
  }

  private buildStreetProps(): void {
    // 4 ATM Kiosks
    for (const atm of CITY_ATMS) {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(30, 32, 24),
        new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.45 })
      );
      body.position.set(atm.x, 18, atm.y);
      body.castShadow = true;
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(20, 12, 2),
        new THREE.MeshBasicMaterial({ color: '#99f6e4' })
      );
      screen.position.set(atm.x, 22, atm.y + 12.2);
      const badge = new DynamicLabelSprite(256, 68, false);
      badge.update('🏧 ATM', '#0f766e', '#fde047', '#ffffff', 46, 15, {
        subText: '提款機',
        subTextColor: '#fde047',
      });
      badge.sprite.position.set(atm.x, 46, atm.y);
      this.scene.add(body, screen, badge.sprite);
    }

    // 8 Bus / Taxi Transit Stops
    for (const stop of TRANSIT_STOPS) {
      const isBus = stop.mode === 'bus';
      const shelter = new THREE.Mesh(
        new THREE.BoxGeometry(58, 4, 24),
        new THREE.MeshStandardMaterial({ color: isBus ? '#d97706' : '#dc2626', roughness: 0.5 })
      );
      shelter.position.set(stop.x, 28, stop.y);
      shelter.castShadow = true;
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(2, 2, 28, 8),
        new THREE.MeshStandardMaterial({ color: '#475569' })
      );
      pole.position.set(stop.x - 24, 14, stop.y);
      const pole2 = pole.clone();
      pole2.position.x = stop.x + 24;
      const badge = new DynamicLabelSprite(320, 72, false);
      badge.update(
        isBus ? '🚌 巴士站' : '🚕 的士站',
        isBus ? '#d97706' : '#dc2626',
        '#ffffff',
        '#ffffff',
        62,
        17,
        { subText: stop.name.slice(0, 6), subTextColor: '#fef08a' }
      );
      badge.sprite.position.set(stop.x, 42, stop.y);
      this.scene.add(shelter, pole, pole2, badge.sprite);
    }

    // 4 Red Public Phone Booths
    for (const pb of PHONE_BOOTHS) {
      const g = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(24, 38, 24),
        new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 })
      );
      box.position.y = 21;
      box.castShadow = true;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(16, 18, 25),
        new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.8 })
      );
      glass.position.y = 24;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(27, 5, 27),
        new THREE.MeshStandardMaterial({ color: '#991b1b' })
      );
      cap.position.y = 41;
      g.add(box, glass, cap);
      g.position.set(pb.x, 0, pb.y);
      this.scene.add(g);

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.8,
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(24, 29, 28), ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(pb.x, 4, pb.y);
      ringMesh.visible = false;
      this.scene.add(ringMesh);

      const badge = new DynamicLabelSprite(320, 68, false);
      badge.update('☎️ 鈴鈴鈴！快接！', '#fef2f2', '#dc2626', '#b91c1c', 74, 17);
      badge.sprite.position.set(pb.x, 58, pb.y);
      badge.setVisible(false);
      this.scene.add(badge.sprite);

      this.phoneBooths.push({
        id: pb.id,
        baseX: pb.x,
        baseZ: pb.y,
        boothGroup: g,
        ringMesh,
        ringMat,
        badge,
      });
    }

    // 4 Stunt Ramps + Floating Elevated Sky Word Signs
    const rampMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55 });
    for (const ramp of STUNT_RAMPS) {
      const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(ramp.w, 12, ramp.h), rampMat);
      rampMesh.position.set(ramp.x + ramp.w / 2, 4, ramp.y + ramp.h / 2);
      rampMesh.castShadow = true;
      const isHoriz = ramp.dir === 'east' || ramp.dir === 'west';
      if (isHoriz) {
        rampMesh.rotation.z = ramp.dir === 'east' ? 0.24 : -0.24;
      } else {
        rampMesh.rotation.x = ramp.dir === 'south' ? -0.24 : 0.24;
      }
      this.scene.add(rampMesh);

      const rTag = new DynamicLabelSprite(220, 56, false);
      rTag.update('⚡跳台', '#0f172a', '#facc15', '#fde047', 44, 12);
      rTag.sprite.position.set(ramp.x + ramp.w / 2, 22, ramp.y + ramp.h / 2);
      this.scene.add(rTag.sprite);

      const cx = ramp.x + ramp.w / 2 + ramp.signOffsetX;
      const cz = ramp.y + ramp.h / 2 + ramp.signOffsetY;
      const corrX = isHoriz ? cx : cx - 32;
      const corrZ = isHoriz ? cz - 22 : cz;
      const wrongX = isHoriz ? cx : cx + 32;
      const wrongZ = isHoriz ? cz + 22 : cz;

      const cLabel = new DynamicLabelSprite(256, 72, false);
      cLabel.update(ramp.correctWord, '#fef08a', '#ca8a04', '#0f172a', 52, 17);
      cLabel.sprite.position.set(corrX, 66, corrZ);
      this.scene.add(cLabel.sprite);

      const wLabel = new DynamicLabelSprite(256, 72, false);
      wLabel.update(ramp.wrongWord, '#fef08a', '#ca8a04', '#0f172a', 52, 17);
      wLabel.sprite.position.set(wrongX, 66, wrongZ);
      this.scene.add(wLabel.sprite);

      this.stuntRamps.push({
        id: ramp.id,
        baseX: ramp.x,
        corrSprite: cLabel.sprite,
        wrongSprite: wLabel.sprite,
        corrBaseY: 66,
        wrongBaseY: 66,
      });
    }

    // 20 Spinning Golden Radicals
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#d97706',
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.65,
    });
    for (const gr of GOLDEN_RADICALS) {
      const g = new THREE.Group();
      const tile = new THREE.Mesh(new THREE.BoxGeometry(22, 22, 5), goldMat);
      tile.position.y = 20;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(19, 1.8, 8, 20),
        new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.65 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 5;

      const charLabel = new DynamicLabelSprite(128, 128, false);
      charLabel.update(gr.char, '#facc15', '#92400e', '#78350f', 26, 26, { fontSize: 78, borderWidth: 10 });
      charLabel.sprite.position.y = 22;

      g.add(tile, ring, charLabel.sprite);
      g.position.set(gr.x, 0, gr.y);
      this.scene.add(g);
      this.goldenRadicalMeshes.set(gr.id, g);
    }

    // 9 Faction Graffiti Spots
    for (const gf of FACTION_GRAFFITI) {
      const f = FACTION_INFO[gf.factionId];
      const g = new THREE.Group();
      const badge = new DynamicLabelSprite(320, 72, false);
      badge.update(`🎨 ${gf.corruptedWord}`, '#fdf4ff', f.color, '#86198f', 68, 17);
      badge.sprite.position.y = 18;
      g.add(badge.sprite);
      g.position.set(gf.x, 0, gf.y);
      this.scene.add(g);
      this.graffitiMeshes.set(gf.id, g);
    }
  }

  private buildNpcs(): void {
    for (const npc of CITY_NPCS) {
      const handle = createNpc3D(npc);
      this.scene.add(handle.group);
      this.npcHandles.push(handle);
    }
  }

  private syncLocalAvatar(state: GameState): void {
    const key = `${state.equipped.hat}|${state.equipped.cape}|${state.equipped.acc}|${state.equipped.outfit}|${state.career}`;
    if (key !== this.localCharKey) {
      this.scene.remove(this.localCharHandle.group);
      this.localCharHandle.dispose();
      this.localCharHandle = createCharacter3D(state.equipped, state.career);
      this.localCharKey = key;
      this.scene.add(this.localCharHandle.group);
    }
  }

  private syncRemoteAvatar(remote: RemotePlayerState): void {
    const key = `${remote.equipped.hat}|${remote.equipped.cape}|${remote.equipped.acc}|${remote.equipped.outfit}|${remote.career}`;
    if (!this.remoteCharHandle || key !== this.remoteCharKey) {
      if (this.remoteCharHandle) {
        this.scene.remove(this.remoteCharHandle.group);
        this.remoteCharHandle.dispose();
      }
      this.remoteCharHandle = createCharacter3D(remote.equipped, remote.career);
      this.remoteCharKey = key;
      this.scene.add(this.remoteCharHandle.group);
    }
  }

  public render(
    state: GameState,
    player: PlayerState,
    vehicles: WorldVehicle[],
    traffic: TrafficCarEntity[],
    pedestrians: PedestrianEntity[],
    robbers: RobberEntity[],
    mission: ActiveMission | null,
    autoRide: AutoRideState,
    ringingPhoneId: string | null,
    extras: Stage2WorldExtras,
    nowMs: number,
    dt: number
  ): void {
    if (this.disposed) return;
    const t = nowMs / 1000;
    const remote = extras.remotePlayer;

    // 1. Animate ocean waves, lighthouse beam, traffic lights
    for (const w of this.waveMeshes) {
      w.position.x = (w.userData.baseX as number) + Math.sin(t * 1.8 + (w.userData.phase as number)) * 16;
    }
    if (this.lighthouseBeam) {
      this.lighthouseBeam.rotation.y = t * 0.9;
    }
    const greenPhase = Math.floor(t / 4) % 2 === 0;
    for (const rm of this.trafficRedMats) rm.color.set(greenPhase ? '#450a0a' : '#ef4444');
    for (const gm of this.trafficGreenMats) gm.color.set(greenPhase ? '#22c55e' : '#052e16');

    // 2. Smooth 3D camera following player
    const targetX = clamp(player.x, 120, WORLD_W - 120);
    const targetZ = clamp(player.y, 120, WORLD_H - 120);
    const camAlpha = Math.min(1, dt * 8);
    this.camFocusX += (targetX - this.camFocusX) * camAlpha;
    this.camFocusZ += (targetZ - this.camFocusZ) * camAlpha;

    const preset = CAMERA_PRESETS[this.cameraPreset];
    const camH = preset.height * this.zoomMult;
    const camBack = preset.backZ * this.zoomMult;
    this.camera.position.set(this.camFocusX, camH, this.camFocusZ + camBack);
    this.camera.lookAt(this.camFocusX, 0, this.camFocusZ - 18);

    // Shadow frustum tracks player area for crisp mobile/desktop shadows
    this.sunLight.position.set(this.camFocusX + 380, 720, this.camFocusZ + 320);
    this.sunLight.target.position.set(this.camFocusX, 0, this.camFocusZ);

    // 3. Update private garage pads & labels
    for (const gs of this.garageSigns) {
      const owned = state.ownedHouses.includes(gs.houseId);
      const partnerOwned = remote.connected && remote.ownedHouses.includes(gs.houseId);
      gs.padMat.color.set(owned ? '#0f766e' : partnerOwned ? '#0369a1' : '#64748b');
      gs.label.update(
        owned
          ? '🅿️ 私人車庫（保留改裝）'
          : partnerOwned
            ? `🤝 夥伴的${gs.houseName}車位`
            : `🔒 ${gs.houseName}車位`,
        owned || partnerOwned ? '#0f172a' : 'rgba(15,23,42,0.72)',
        owned || partnerOwned ? '#fde047' : '#cbd5e1',
        owned || partnerOwned ? '#fef08a' : '#f1f5f9',
        96,
        17
      );
    }

    // 4. Update police prison sign
    const jailedCount = robbers.filter((r) => r.jailedSec > 0).length;
    this.prisonSign.update(
      `🚔 警察局監獄 (${jailedCount}/2)`,
      '#1e3a8a',
      '#93c5fd',
      '#ffffff',
      110,
      18
    );

    // 5. Update buildings (viewport-culled dynamic typo signs, mission rings, fire flames, occlusion fade)
    const bCullX = 2400 * this.zoomMult;
    const bCullZ = 1850 * this.zoomMult;
    for (const bh of this.buildingHandles) {
      const b = bh.def;
      const nearCam =
        Math.abs(b.x + b.w / 2 - this.camFocusX) <= bCullX + b.w &&
        Math.abs(b.y + b.h / 2 - this.camFocusZ) <= bCullZ + b.h;
      const isMissionPin =
        (mission?.type === 'delivery' && mission.targetBuildingId === b.id) ||
        (mission?.type === 'taxi_clue' && mission.targetBuildingId === b.id);
      if (!nearCam && !isMissionPin) {
        bh.signSprite.setVisible(false);
        bh.subSprite.setVisible(false);
        bh.doorSprite.setVisible(false);
        bh.saleBadge.setVisible(false);
        bh.rentBadge.setVisible(false);
        continue;
      }
      bh.signSprite.setVisible(true);
      bh.doorSprite.setVisible(true);
      const typoTarget =
        mission?.type === 'typo_patrol'
          ? mission.typoTargets?.find((tt) => tt.buildingId === b.id && !tt.fixed)
          : undefined;
      const isFireTarget =
        extras.activeSideJob?.kind === 'fire' && extras.activeSideJob.targetBuildingId === b.id;
      const isAmbTarget =
        extras.activeSideJob?.kind === 'ambulance' && extras.activeSideJob.targetBuildingId === b.id;
      const isMissionDest =
        (mission?.type === 'delivery' && mission.targetBuildingId === b.id) ||
        (mission?.type === 'taxi_clue' && mission.targetBuildingId === b.id) ||
        (mission?.type === 'radical_hunt' &&
          mission.readyToAssemble &&
          mission.radicalReturnBuildingId === b.id) ||
        Boolean(typoTarget) ||
        isFireTarget ||
        isAmbTarget ||
        (extras.lostItem.active && extras.lostItem.pickedUp && extras.lostItem.returnBuildingId === b.id);

      const houseDef = b.houseId ? CITY_HOUSES.find((h) => h.id === b.houseId) : undefined;
      const isOwnedHouse = Boolean(houseDef && state.ownedHouses.includes(houseDef.id));
      const isPartnerHouse = Boolean(
        houseDef && !isOwnedHouse && remote.connected && remote.ownedHouses.includes(houseDef.id)
      );
      const ownedShop = state.ownedShops[b.id];
      const isFlashSale = state.flashSaleBuildingId === b.id;

      bh.roofMat.color.set(isOwnedHouse ? '#f59e0b' : isPartnerHouse ? '#0284c7' : b.roofColor);

      const displaySign = typoTarget ? typoTarget.corruptedSign : b.shortSign;
      const signBg = typoTarget ? '#701a75' : b.signBg;
      const isLong = displaySign.length > 8;
      bh.signSprite.update(
        `${b.icon} ${displaySign}`,
        signBg,
        '#ffffff',
        typoTarget ? '#f0abfc' : '#ffffff',
        isLong ? 148 : Math.min(138, Math.max(88, b.w * 0.72)),
        isLong ? 46 : 34,
        { allowWrap: isLong, fontSize: isLong ? 40 : 48 }
      );

      let subText = '';
      if (typoTarget) subText = '⚡ 招牌好像寫錯字了！';
      else if (isFireTarget) subText = '🔥 冒煙警報！快開消防車滅火！';
      else if (houseDef) {
        subText = isOwnedHouse
          ? '⭐ 我的家（免費休息）'
          : isPartnerHouse
            ? '🤝 夥伴的家（歡迎參觀！）'
            : `🏷️ 待售 🪙 ${houseDef.price}`;
      } else if (ownedShop) {
        subText =
          ownedShop.pendingRent > 0
            ? `💰 Lv.${ownedShop.level} 可收租 +${ownedShop.pendingRent}`
            : `⭐ 我的店 Lv.${ownedShop.level}`;
      } else if (b.kind === 'airport') {
        subText = '✈️ 啟德 ⇄ 赤臘角 · $100';
      } else if (b.kind === 'dogman_club') {
        subText = '📖 Dog Man Comic Club · 英文問答';
      } else if (b.kind === 'canada_match') {
        subText = '🍁 Canada Cities · 英文省區配對';
      } else if (b.kind === 'venetian_prime') {
        subText = '🔢 150 以內質數智慧挑戰';
      }

      if (subText) {
        bh.subSprite.setVisible(true);
        bh.subSprite.update(subText, 'rgba(15,23,42,0.88)', '#fde047', '#fef08a', 112, 19);
      } else {
        bh.subSprite.setVisible(false);
      }

      bh.doorSprite.update(
        typoTarget
          ? '🔍 修復'
          : isOwnedHouse
            ? '🏠 回家'
            : isPartnerHouse
              ? '🤝 參觀'
              : isFireTarget
                ? '🚒 滅火'
                : '🚪 門口',
        '#fde047',
        '#92400e',
        '#78350f',
        50,
        14
      );

      bh.saleBadge.setVisible(isFlashSale);
      if (ownedShop && ownedShop.pendingRent > 0) {
        bh.rentBadge.setVisible(true);
        bh.rentBadge.update(`💰 收租 +${ownedShop.pendingRent}`, '#059669', '#fde047', '#fef08a', 76, 17);
        bh.rentBadge.sprite.position.y = bh.height + 48 + Math.sin(t * 5) * 4;
      } else {
        bh.rentBadge.setVisible(false);
      }

      bh.highlightRing.visible = isMissionDest;
      bh.beamMesh.visible = isMissionDest;
      if (isMissionDest) {
        const pulse = 0.5 + Math.sin(t * 6) * 0.3;
        const col = isFireTarget ? '#ef4444' : typoTarget ? '#d946ef' : '#facc15';
        bh.highlightMat.color.set(col);
        bh.highlightMat.opacity = pulse;
        bh.beamMat.color.set(col);
        bh.beamMat.opacity = pulse * 0.25;
      }

      bh.fireGroup.visible = isFireTarget;
      if (isFireTarget) {
        bh.flames.forEach((fm, idx) => {
          fm.position.y = bh.height + 16 + ((t * 36 + idx * 14) % 34);
          const sc = 0.75 + Math.sin(t * 10 + idx) * 0.3;
          fm.scale.setScalar(sc);
        });
      }

      // Auto Building Occlusion Fade: if building sits south of player in camera corridor, fade softly!
      const inXCorridor = player.x > b.x - 28 && player.x < b.x + b.w + 28;
      const inFrontSouth = b.y + b.h > player.y + 12 && b.y < player.y + 220;
      const wantFade = inXCorridor && inFrontSouth && bh.height >= 32;
      const targetOp = wantFade ? 0.32 : 1.0;
      bh.occlusionOpacity += (targetOp - bh.occlusionOpacity) * Math.min(1, dt * 10);
      const isTrans = bh.occlusionOpacity < 0.98;
      for (const wm of bh.wallMats) {
        if (wm.transparent !== isTrans) {
          wm.transparent = isTrans;
          wm.needsUpdate = true;
        }
        wm.opacity = bh.occlusionOpacity;
      }
      for (const am of bh.alphaMats) {
        am.opacity = bh.occlusionOpacity;
        am.depthWrite = !isTrans;
      }
      if (bh.roofMat.transparent !== isTrans) {
        bh.roofMat.transparent = isTrans;
        bh.roofMat.needsUpdate = true;
      }
      bh.roofMat.opacity = bh.occlusionOpacity;
    }

    // 6. Phone booths ringing animation
    for (const pb of this.phoneBooths) {
      const isRinging = ringingPhoneId === pb.id;
      pb.boothGroup.position.x = pb.baseX + (isRinging ? Math.sin(t * 36) * 2.5 : 0);
      pb.ringMesh.visible = isRinging;
      pb.badge.setVisible(isRinging);
      if (isRinging) {
        const s = 1 + ((t * 1.4) % 1.1);
        pb.ringMesh.scale.setScalar(s);
        pb.ringMat.opacity = Math.max(0.1, 0.9 - (s - 1) * 0.75);
      }
    }

    // 7. Stunt ramp floating word signs bobbing
    for (const sr of this.stuntRamps) {
      const bob = Math.sin(t * 4.5 + sr.baseX) * 5;
      sr.corrSprite.position.y = sr.corrBaseY + bob;
      sr.wrongSprite.position.y = sr.wrongBaseY - bob;
    }

    // 8. Golden radicals & Faction graffiti visibility
    for (const gr of GOLDEN_RADICALS) {
      const m = this.goldenRadicalMeshes.get(gr.id);
      if (!m) continue;
      const show = !state.collectedRadicalIds.includes(gr.id);
      m.visible = show;
      if (show) {
        m.rotation.y = t * 2.2 + gr.x * 0.01;
        m.position.y = Math.sin(t * 4 + gr.y) * 4;
      }
    }
    for (const gf of FACTION_GRAFFITI) {
      const m = this.graffitiMeshes.get(gf.id);
      if (m) m.visible = !state.cleanedGraffitiIds.includes(gf.id);
    }

    // 9. Mission NPCs bouncing exclamation orbs
    for (let i = 0; i < this.npcHandles.length; i++) {
      this.npcHandles[i].bangGroup.position.y = 58 + Math.sin(t * 4.8 + i) * 4;
    }

    // 10. Mission scattered radical parts
    const activePartIds = new Set<string>();
    if (mission?.type === 'radical_hunt' && mission.scatteredParts) {
      for (const part of mission.scatteredParts) {
        if (part.collected) continue;
        activePartIds.add(part.id);
        let pg = this.partHandles.get(part.id);
        if (!pg) {
          pg = new THREE.Group();
          const sp = new DynamicLabelSprite(192, 192, false);
          sp.update(part.char, '#ffffff', '#0d9488', '#0f172a', 34, 34, { fontSize: 96, borderWidth: 12 });
          sp.sprite.position.y = 24;
          const halo = new THREE.Mesh(
            new THREE.RingGeometry(18, 25, 24),
            new THREE.MeshBasicMaterial({ color: '#14b8a6', transparent: true, opacity: 0.7 })
          );
          halo.rotation.x = -Math.PI / 2;
          halo.position.y = 4;
          pg.add(sp.sprite, halo);
          this.scene.add(pg);
          this.partHandles.set(part.id, pg);
        }
        pg.position.set(part.x, Math.sin(t * 5 + part.x) * 4, part.y);
      }
    }
    for (const [id, pg] of this.partHandles) {
      if (!activePartIds.has(id)) {
        this.scene.remove(pg);
        this.partHandles.delete(id);
      }
    }

    // 11. Street race dual gates, lost item, race invite
    if (extras.streetRace.active) {
      const cp = extras.streetRace.checkpoints[extras.streetRace.checkpointIdx];
      if (cp) {
        this.raceGateGroup.visible = true;
        this.raceGateGroup.position.set(cp.x, 0, cp.y);
        const topWord = cp.correctSide === 'top' ? cp.correctWord : cp.wrongWord;
        const botWord = cp.correctSide === 'bottom' ? cp.correctWord : cp.wrongWord;
        this.raceTopLabel.update(topWord, '#0f172a', '#38bdf8', '#ffffff', 62, 18);
        this.raceBotLabel.update(botWord, '#0f172a', '#fb923c', '#ffffff', 62, 18);
      } else {
        this.raceGateGroup.visible = false;
      }
    } else {
      this.raceGateGroup.visible = false;
    }

    if (extras.lostItem.active && !extras.lostItem.pickedUp) {
      this.lostItemGroup.visible = true;
      this.lostItemGroup.position.set(extras.lostItem.x, Math.sin(t * 5) * 3, extras.lostItem.y);
    } else {
      this.lostItemGroup.visible = false;
    }

    if (extras.raceInvitePos && !extras.streetRace.active) {
      this.raceInviteGroup.visible = true;
      this.raceInviteGroup.position.set(extras.raceInvitePos.x, 0, extras.raceInvitePos.y);
    } else {
      this.raceInviteGroup.visible = false;
    }

    // Viewport culling bounds around active camera focus
    const cullX = 1480 * this.zoomMult;
    const cullZ = 1150 * this.zoomMult;
    const inView = (wx: number, wy: number) =>
      Math.abs(wx - this.camFocusX) <= cullX && Math.abs(wy - this.camFocusZ) <= cullZ;
    const hasPedBridge = Boolean(state.civicProjects?.includes('civic_ped_bridge'));
    const hasMacauBridge = Boolean(state.civicProjects?.includes('civic_macau_shortcut'));
    const elevAt = (x: number, y: number) => getTerrainElevation(x, y, hasPedBridge, hasMacauBridge);

    // 12. Ambient traffic cars (supports straight roads, curved roads & HK Ding-Ding Tram!)
    const liveTrafficIds = new Set<string>();
    for (const tc of traffic) {
      liveTrafficIds.add(tc.id);
      let th = this.trafficHandles.get(tc.id);
      if (!th) {
        th = createVehicle3D(
          tc.kind,
          tc.kind === 'bus' || tc.kind === 'tram' ? 54 : 42,
          tc.kind === 'bus' || tc.kind === 'tram' ? 24 : 22,
          tc.color,
          '#f8fafc',
          '#fde047'
        );
        this.scene.add(th.group);
        this.trafficHandles.set(tc.id, th);
      }
      const tx = tc.x !== undefined ? tc.x : tc.axis === 'h' ? tc.pos : tc.laneCoord;
      const tz = tc.y !== undefined ? tc.y : tc.axis === 'h' ? tc.laneCoord : tc.pos;
      const visible = inView(tx, tz);
      th.group.visible = visible;
      if (!visible) continue;
      const ang =
        tc.angle !== undefined
          ? tc.angle
          : tc.axis === 'h'
            ? tc.dir > 0
              ? 0
              : Math.PI
            : tc.dir > 0
              ? Math.PI / 2
              : -Math.PI / 2;
      const elev = elevAt(tx, tz);
      th.group.position.set(tx, 0.8 + elev, tz);
      th.group.rotation.y = -ang;
    }
    for (const [id, th] of this.trafficHandles) {
      if (!liveTrafficIds.has(id)) {
        this.scene.remove(th.group);
        th.dispose();
        this.trafficHandles.delete(id);
      }
    }

    // 13. GTA-Style Multi-Unit Polite Inspector Pursuit Squad (Police Cars + Police Helicopters!)
    const liveInspectorIds = new Set<string>();
    if (extras.inspector.active && extras.inspector.units && extras.inspector.units.length > 0) {
      for (const u of extras.inspector.units) {
        liveInspectorIds.add(u.id);
        let entry = this.inspectorUnits.get(u.id);
        if (!entry || entry.kind !== u.kind) {
          if (entry) {
            this.scene.remove(entry.handle.group);
            entry.handle.dispose();
            entry.badge.dispose();
          }
          const isHeli = u.kind === 'heli';
          const handle = isHeli
            ? createVehicle3D('inspector_heli', 58, 30, '#1e3a8a', '#f8fafc', '#facc15')
            : createVehicle3D('patrol_car', 46, 24, '#1e3a8a', '#fde047', '#facc15');
          const badge = new DynamicLabelSprite(340, 64, false);
          badge.update(
            isHeli ? `🚁 督察直升機` : `🔔 禮貌督察車`,
            '#0f172a',
            isHeli ? '#38bdf8' : '#facc15',
            isHeli ? '#e0f2fe' : '#fde047',
            70,
            15
          );
          badge.sprite.position.set(0, isHeli ? 42 : 44, 0);
          handle.group.add(badge.sprite);
          this.scene.add(handle.group);
          entry = { kind: u.kind, handle, badge };
          this.inspectorUnits.set(u.id, entry);
        }
        entry.handle.group.visible = true;
        if (u.kind === 'heli') {
          const altY = u.z + Math.sin(t * 3.8 + u.x * 0.01) * 2.4;
          entry.handle.group.position.set(u.x, altY, u.y);
          entry.handle.group.rotation.y = -u.angle;
          entry.handle.group.rotation.z = -0.14;
          entry.handle.setFlightState?.(altY, u.speed, nowMs);
          entry.handle.setSiren(nowMs);
        } else {
          entry.handle.group.position.set(u.x, 0.8 + elevAt(u.x, u.y), u.y);
          entry.handle.group.rotation.y = -u.angle;
          entry.handle.group.rotation.z = 0;
          entry.handle.setSiren(nowMs);
        }
      }
    }
    for (const [id, entry] of this.inspectorUnits) {
      if (!liveInspectorIds.has(id)) {
        this.scene.remove(entry.handle.group);
        entry.handle.dispose();
        entry.badge.dispose();
        this.inspectorUnits.delete(id);
      }
    }

    // 14. Parked & Player/Partner Vehicles + Ocean Boats + Aircraft (with viewport culling & bridge elevation!)
    const liveVehIds = new Set<string>();
    for (const v of vehicles) {
      liveVehIds.add(v.uid);
      const spec = getVehicleSpec(v.typeId);
      const customColor = v.custom?.bodyColor ?? state.vehicleCustoms[v.typeId]?.bodyColor;
      let vh = this.vehicleHandles.get(v.uid);
      if (!vh) {
        vh = createVehicle3D(
          v.typeId,
          spec.width,
          spec.height,
          customColor ?? spec.bodyColor,
          spec.roofColor,
          spec.accentColor
        );
        this.scene.add(vh.group);
        this.vehicleHandles.set(v.uid, vh);
      }
      const isLocalDriving = v.uid === player.drivingVehicleUid;
      const isPartnerDriving = remote.connected && v.uid === remote.drivingVehicleUid;
      const showVeh = isLocalDriving || isPartnerDriving || inView(v.x, v.y);
      vh.group.visible = showVeh;
      if (!showVeh) continue;

      if (customColor) vh.setBodyColor(customColor);
      else vh.setBodyColor(spec.bodyColor);

      const elev = v.category === 'boat' ? 0 : elevAt(v.x, v.y);
      const isPlane = v.typeId === 'prop_plane';
      const isHeli = v.typeId === 'helicopter';
      const isAircraft = isPlane || isHeli;
      const baseY =
        v.category === 'boat'
          ? Math.sin(t * 2.8 + v.x * 0.02) * 1.1
          : isAircraft && v.jumpZ > 4
            ? 0.8 + v.jumpZ * 0.95 + Math.sin(t * (isHeli ? 3.8 : 3.2)) * 2.0
            : 0.8 + elev + v.jumpZ * 0.9;
      vh.group.position.set(v.x, baseY, v.y);
      vh.group.rotation.y = -v.angle;
      if (isHeli) {
        const tilt = v.jumpZ > 6 && v.speed > 25 ? -0.14 : 0;
        vh.group.rotation.z = tilt;
        vh.setFlightState?.(baseY, v.speed, nowMs);
      } else if (isPlane) {
        const climbPitch = v.jumpZ > 6 && v.jumpZ < 98 && v.speed > 45 ? 0.16 : 0;
        vh.group.rotation.z = climbPitch;
        vh.setFlightState?.(baseY, v.speed, nowMs);
      } else {
        vh.group.rotation.z = 0;
      }
      vh.setSiren(nowMs);
      vh.setWake(v.speed, nowMs);

      const isCoRiding = Boolean(
        (isLocalDriving && remote.connected && remote.passengerVehicleUid === v.uid) ||
          (isPartnerDriving && player.passengerVehicleUid === v.uid)
      );

      if (isCoRiding) {
        vh.tagSprite.setVisible(true);
        vh.tagSprite.update('🤝 雙人同乘中', '#065f46', '#6ee7b7', '#ecfdf5', 74, 16);
      } else if (isPartnerDriving) {
        vh.tagSprite.setVisible(true);
        vh.tagSprite.update(`🤝 ${remote.name}`, '#0369a1', '#7dd3fc', '#e0f2fe', 70, 16);
      } else if (!isLocalDriving) {
        vh.tagSprite.setVisible(true);
        vh.tagSprite.update(
          v.savedHouseId ? `⭐${spec.name}` : spec.name,
          'rgba(15,23,42,0.85)',
          v.savedHouseId ? '#6ee7b7' : spec.sideJobKind ? '#fda4af' : '#fde047',
          v.savedHouseId ? '#6ee7b7' : spec.sideJobKind ? '#fda4af' : '#fde047',
          62,
          14
        );
      } else {
        vh.tagSprite.setVisible(false);
      }
    }
    for (const [uid, vh] of this.vehicleHandles) {
      if (!liveVehIds.has(uid)) {
        this.scene.remove(vh.group);
        vh.dispose();
        this.vehicleHandles.delete(uid);
      }
    }

    // 15. Auto-ride public Bus / Taxi
    if (autoRide.active) {
      const isBus = autoRide.mode === 'bus';
      this.autoRideBus.group.visible = isBus;
      this.autoRideTaxi.group.visible = !isBus;
      const activeAuto = isBus ? this.autoRideBus : this.autoRideTaxi;
      const autoElev = elevAt(autoRide.x, autoRide.y);
      activeAuto.group.position.set(autoRide.x, 0.8 + autoElev, autoRide.y);
      activeAuto.group.rotation.y = -autoRide.angle;
      this.autoRideBadge.setVisible(true);
      this.autoRideBadge.update(
        `前往：${autoRide.destinationName.slice(0, 6)}`,
        '#0f172a',
        '#facc15',
        '#fde047',
        88,
        18
      );
      this.autoRideBadge.sprite.position.set(autoRide.x, 46 + autoElev, autoRide.y);
    } else {
      this.autoRideBus.group.visible = false;
      this.autoRideTaxi.group.visible = false;
      this.autoRideBadge.setVisible(false);
    }

    // 16. Pedestrians (viewport culled)
    while (this.pedHandles.length < pedestrians.length) {
      const p = pedestrians[this.pedHandles.length];
      const ph = createPedestrian3D(p.shirtColor, p.hairColor);
      this.scene.add(ph.group);
      this.pedHandles.push(ph);
    }
    for (let i = 0; i < this.pedHandles.length; i++) {
      const ph = this.pedHandles[i];
      const p = pedestrians[i];
      if (!p || !inView(p.x, p.y)) {
        ph.group.visible = false;
        continue;
      }
      ph.group.visible = true;
      ph.group.position.set(p.x, 2.4 + elevAt(p.x, p.y), p.y);
      ph.bodyGroup.position.y = Math.abs(Math.sin(p.walkPhase)) * 1.8;
      if (p.bubbleText) {
        ph.bubbleSprite.setVisible(true);
        ph.bubbleSprite.update(p.bubbleText, '#ffffff', '#64748b', '#0f172a', 88, 17);
      } else {
        ph.bubbleSprite.setVisible(false);
      }
    }

    // 17. 2 Stealth Robbers (street or inside Police Prison Cell — NO "劫匪" text!)
    for (const r of robbers) {
      let rh = this.robberHandles.get(r.id);
      if (!rh) {
        rh = createRobber3D();
        this.scene.add(rh.group);
        this.robberHandles.set(r.id, rh);
      }
      const isJailed = r.jailedSec > 0;
      const showR = isJailed || inView(r.x, r.y);
      rh.group.visible = showR;
      if (!showR) continue;
      rh.group.position.set(r.x, isJailed ? 4.4 : 2.4 + elevAt(r.x, r.y), r.y);
      rh.animateWalk(r.walkPhase, isJailed);

      if (isJailed) {
        rh.statusSprite.setVisible(true);
        rh.statusSprite.update(`🔒 ${formatCountdown(r.jailedSec)}`, '#0f172a', '#facc15', '#fde047', 58, 16);
      } else if (r.taunt) {
        rh.statusSprite.setVisible(true);
        rh.statusSprite.update(r.taunt, '#fff1f2', '#e11d48', '#9f1239', 108, 18);
      } else {
        rh.statusSprite.setVisible(false);
      }
    }

    // 18. Remote Co-op Partner Avatar (NOW ALSO MOUNTED ON BICYCLE & MOTORCYCLE!)
    if (remote.connected) {
      this.syncRemoteAvatar(remote);
      const rVeh = remote.drivingVehicleUid
        ? vehicles.find((v) => v.uid === remote.drivingVehicleUid) ?? null
        : null;
      const remoteRidingOpen = Boolean(rVeh && (rVeh.typeId === 'bike' || rVeh.typeId === 'motorcycle'));
      const showOnFoot = !remote.drivingVehicleUid && !remote.passengerVehicleUid;
      const showRemoteChar = showOnFoot || remoteRidingOpen;
      const rElev = elevAt(remote.x, remote.y);

      if (this.remoteCharHandle) {
        this.remoteCharHandle.group.visible = showRemoteChar;
        if (remoteRidingOpen && rVeh) {
          this.remoteCharHandle.group.position.set(
            rVeh.x,
            0.8 + elevAt(rVeh.x, rVeh.y) + rVeh.jumpZ * 0.9 + 11,
            rVeh.y
          );
          this.remoteCharHandle.group.rotation.y = Math.PI / 2 - rVeh.angle;
          this.remoteCharHandle.setRidingPose(rVeh.typeId === 'bike', rVeh.speed, nowMs);
        } else if (showOnFoot) {
          this.remoteCharHandle.group.rotation.y = 0;
          this.remoteCharHandle.resetPose();
          this.remoteCharHandle.group.position.set(remote.x, 2.4 + rElev, remote.y);
          this.remoteCharHandle.animateWalk(remote.walkPhase, remote.facing);
        }
      }
      this.remoteNameSprite.setVisible(showOnFoot);
      if (showOnFoot) {
        this.remoteNameSprite.update(`🤝 ${remote.name}`, '#0369a1', '#7dd3fc', '#ffffff', 64, 15);
        this.remoteNameSprite.sprite.position.set(remote.x, 48 + rElev, remote.y);
      }
      this.remoteShield.group.visible = remote.shieldActive;
      if (remote.shieldActive) {
        this.remoteShield.group.position.set(remote.x, 2.4 + rElev, remote.y);
        this.remoteShield.ring.rotation.z = t * 1.8;
      }
      if (remote.bubbleText && nowMs < remote.bubbleExpiresAt) {
        this.remoteBubble.setVisible(true);
        this.remoteBubble.update(remote.bubbleText, '#ffffff', '#0284c7', '#0f172a', 108, 22);
        this.remoteBubble.sprite.position.set(remote.x, (remoteRidingOpen ? 76 : 66) + rElev, remote.y);
      } else {
        this.remoteBubble.setVisible(false);
      }
    } else {
      if (this.remoteCharHandle) this.remoteCharHandle.group.visible = false;
      this.remoteNameSprite.setVisible(false);
      this.remoteShield.group.visible = false;
      this.remoteBubble.setVisible(false);
    }

    // 19. Local Player Character (NOW CLEARLY MOUNTED ON BICYCLE & MOTORCYCLE!)
    this.syncLocalAvatar(state);
    const localVeh = player.drivingVehicleUid
      ? vehicles.find((v) => v.uid === player.drivingVehicleUid) ?? null
      : null;
    const localRidingOpen = Boolean(
      localVeh && (localVeh.typeId === 'bike' || localVeh.typeId === 'motorcycle')
    );
    const localOnFoot =
      !player.drivingVehicleUid &&
      !player.passengerVehicleUid &&
      !autoRide.active &&
      !extras.flightAnim.active;
    const localVisible = (localOnFoot || localRidingOpen) && !extras.flightAnim.active;
    const lElev = elevAt(player.x, player.y);

    const blinkHide = localVisible && player.robberImmunitySec > 0 && Math.floor(t * 12) % 2 === 0;
    this.localCharHandle.group.visible = localVisible && !blinkHide;
    if (localRidingOpen && localVeh) {
      this.localCharHandle.group.position.set(
        localVeh.x,
        0.8 + elevAt(localVeh.x, localVeh.y) + localVeh.jumpZ * 0.9 + 11,
        localVeh.y
      );
      this.localCharHandle.group.rotation.y = Math.PI / 2 - localVeh.angle;
      this.localCharHandle.setRidingPose(localVeh.typeId === 'bike', localVeh.speed, nowMs);
    } else if (localOnFoot) {
      this.localCharHandle.group.rotation.y = 0;
      this.localCharHandle.resetPose();
      this.localCharHandle.group.position.set(player.x, 2.4 + lElev, player.y);
      this.localCharHandle.animateWalk(player.walkPhase, player.facing);
    }

    this.localShield.group.visible = player.shieldActive && !extras.flightAnim.active;
    if (player.shieldActive) {
      this.localShield.group.position.set(player.x, 2.4 + lElev, player.y);
      this.localShield.ring.rotation.z = t * 1.8;
    }

    const showHungry = localOnFoot && state.stamina < 25 && !player.shieldActive;
    this.hungryBubble.setVisible(showHungry);
    if (showHungry) {
      this.hungryBubble.sprite.position.set(player.x, 58 + lElev + Math.sin(t * 5) * 3, player.y);
    }

    if (player.bubbleText && nowMs < player.bubbleExpiresAt) {
      this.localBubble.setVisible(true);
      this.localBubble.update(player.bubbleText, '#ffffff', '#f59e0b', '#0f172a', 108, 22);
      this.localBubble.sprite.position.set(player.x, (localRidingOpen ? 76 : 68) + lElev, player.y);
    } else {
      this.localBubble.setVisible(false);
    }

    // 20. True 3D Airplane Flight between 啟德機場 & 赤臘角機場
    if (extras.flightAnim.active) {
      const fl = extras.flightAnim;
      const p = fl.progress;
      const px = fl.startX + (fl.endX - fl.startX) * p;
      const pz = fl.startY + (fl.endY - fl.startY) * p;
      const alt = 24 + Math.pow(Math.max(0, Math.sin(p * Math.PI)), 0.65) * 165;
      const ang = Math.atan2(fl.endY - fl.startY, fl.endX - fl.startX);
      const pitch = Math.cos(p * Math.PI) * 0.25;

      this.airplaneHandle.group.visible = true;
      this.airplaneHandle.planeMesh.position.set(px, alt, pz);
      this.airplaneHandle.planeMesh.rotation.set(0, -ang, pitch);
      this.airplaneHandle.shadowMesh.position.set(px, 2.8, pz);
      const sc = 1 + Math.sin(p * Math.PI) * 0.3;
      this.airplaneHandle.shadowMesh.scale.setScalar(sc);
      this.airplaneHandle.labelSprite.setVisible(true);
      this.airplaneHandle.labelSprite.update(`✈️ 飛往 ${fl.toName}`, '#0f172a', '#38bdf8', '#e0f2fe', 102, 20);
      this.airplaneHandle.labelSprite.sprite.position.set(px, alt + 36, pz);
    } else {
      this.airplaneHandle.group.visible = false;
    }

    // 21. Dynamic 3D Directional Guide Arrow
    let guide: { x: number; y: number; label: string } | null = null;
    if (extras.streetRace.active) {
      const cp = extras.streetRace.checkpoints[extras.streetRace.checkpointIdx];
      if (cp) guide = { x: cp.x, y: cp.y, label: '賽車門' };
    } else if (extras.activeSideJob?.targetBuildingId) {
      const b = CITY_BUILDINGS.find((bb) => bb.id === extras.activeSideJob?.targetBuildingId);
      if (b) guide = { x: b.doorX, y: b.doorY, label: b.shortSign };
    } else if (extras.lostItem.active && extras.lostItem.pickedUp) {
      const b = CITY_BUILDINGS.find((bb) => bb.id === extras.lostItem.returnBuildingId);
      if (b) guide = { x: b.doorX, y: b.doorY, label: '歸還失物' };
    } else if (state.showGuideArrow && mission) {
      guide = getMissionGuideTarget(mission, player.x, player.y);
    }

    if (guide && !extras.flightAnim.active) {
      const dist = Math.hypot(guide.x - player.x, guide.y - player.y);
      if (dist > 75) {
        const ang = Math.atan2(guide.y - player.y, guide.x - player.x);
        const orbitR = 54;
        const ax = player.x + Math.cos(ang) * orbitR;
        const az = player.y + Math.sin(ang) * orbitR;
        this.guideArrow.group.visible = true;
        this.guideArrow.group.position.set(ax, 0, az);
        this.guideArrow.arrow.rotation.y = -ang;
        const meters = Math.round(dist / 12);
        this.guideArrow.label.update(
          `${guide.label.slice(0, 4)} ${meters}m`,
          'rgba(15,23,42,0.88)',
          '#facc15',
          '#fef08a',
          68,
          16
        );
      } else {
        this.guideArrow.group.visible = false;
      }
    } else {
      this.guideArrow.group.visible = false;
    }

    this.updateStageBVisuals(state, player, extras, nowMs, dt, t);
    this.renderer.render(this.scene, this.camera);
  }

  private buildStageBProps(): void {
    // 1. Civic Project: Southern Pedestrian/Bike Shortcut Bridge
    const pedBridge = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(CIVIC_PED_BRIDGE.w, 6, CIVIC_PED_BRIDGE.h),
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.6 })
    );
    deck.position.set(CIVIC_PED_BRIDGE.x + CIVIC_PED_BRIDGE.w / 2, 26, CIVIC_PED_BRIDGE.y + CIVIC_PED_BRIDGE.h / 2);
    const railMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 });
    const railN = new THREE.Mesh(new THREE.BoxGeometry(CIVIC_PED_BRIDGE.w, 8, 4), railMat);
    railN.position.set(CIVIC_PED_BRIDGE.x + CIVIC_PED_BRIDGE.w / 2, 33, CIVIC_PED_BRIDGE.y + 2);
    const railS = railN.clone();
    railS.position.z = CIVIC_PED_BRIDGE.y + CIVIC_PED_BRIDGE.h - 2;
    const pedSign = new DynamicLabelSprite(384, 72, false);
    pedSign.update('🌉 青衣南步行捷徑橋', '#0c4a6e', '#fde047', '#fef08a', 120, 22);
    pedSign.sprite.position.set(CIVIC_PED_BRIDGE.x + CIVIC_PED_BRIDGE.w / 2, 62, CIVIC_PED_BRIDGE.y + CIVIC_PED_BRIDGE.h / 2);
    pedBridge.add(deck, railN, railS, pedSign.sprite);
    pedBridge.visible = false;
    this.scene.add(pedBridge);
    this.civicGroups.set('civic_ped_bridge', pedBridge);

    // 2. Civic Project: School Outdoor Reading Pavilion & Playground
    const schoolPark = new THREE.Group();
    const gazebo = new THREE.Mesh(
      new THREE.CylinderGeometry(34, 34, 6, 8),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.7 })
    );
    gazebo.position.set(420, 6, 405);
    const gRoof = new THREE.Mesh(
      new THREE.ConeGeometry(42, 26, 8),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 })
    );
    gRoof.position.set(420, 44, 405);
    const gSign = new DynamicLabelSprite(384, 72, false);
    gSign.update('📖 小學戶外圖書樂園', '#991b1b', '#fde047', '#ffffff', 110, 20);
    gSign.sprite.position.set(420, 74, 405);
    schoolPark.add(gazebo, gRoof, gSign.sprite);
    schoolPark.visible = false;
    this.scene.add(schoolPark);
    this.civicGroups.set('civic_school_park', schoolPark);

    // 3. Civic Project: Rotating 3D Victoria Harbour Ferris Wheel
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(2660, 0, 1120);
    const legMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.4 });
    const legL = new THREE.Mesh(new THREE.BoxGeometry(10, 140, 10), legMat);
    legL.position.set(-22, 70, 0);
    legL.rotation.z = -0.18;
    const legR = legL.clone();
    legR.position.x = 22;
    legR.rotation.z = 0.18;
    const rotor = new THREE.Group();
    rotor.position.set(0, 128, 0);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(82, 5, 10, 28),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    rotor.add(rim);
    const podColors = ['#ef4444', '#facc15', '#10b981', '#ec4899', '#8b5cf6', '#f97316'];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(2, 82, 2), legMat);
      spoke.position.set(Math.cos(ang) * 41, Math.sin(ang) * 41, 0);
      spoke.rotation.z = ang - Math.PI / 2;
      const pod = new THREE.Mesh(
        new THREE.BoxGeometry(12, 12, 12),
        new THREE.MeshBasicMaterial({ color: podColors[i % podColors.length] })
      );
      pod.position.set(Math.cos(ang) * 82, Math.sin(ang) * 82, 0);
      rotor.add(spoke, pod);
    }
    const fwSign = new DynamicLabelSprite(384, 72, false);
    fwSign.update('🎡 維港海濱摩天輪', '#0f172a', '#38bdf8', '#fde047', 110, 22);
    fwSign.sprite.position.set(0, 228, 0);
    wheelGroup.add(legL, legR, rotor, fwSign.sprite);
    wheelGroup.visible = false;
    this.scene.add(wheelGroup);
    this.civicGroups.set('civic_ferris_wheel', wheelGroup);
    this.ferrisWheelRotor = rotor;

    // 4. Civic Project: Luxury Twin Prison Dome
    const luxPrison = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(42, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25, metalness: 0.7 })
    );
    dome.position.set(PRISON_CELL.x + PRISON_CELL.w / 2, 54, PRISON_CELL.y + PRISON_CELL.h / 2);
    const lSign = new DynamicLabelSprite(384, 72, false);
    lSign.update('👑 豪華雙人模範監倉', '#1e3a8a', '#facc15', '#fef08a', 115, 22);
    lSign.sprite.position.set(PRISON_CELL.x + PRISON_CELL.w / 2, 108, PRISON_CELL.y + PRISON_CELL.h / 2);
    luxPrison.add(dome, lSign.sprite);
    luxPrison.visible = false;
    this.scene.add(luxPrison);
    this.civicGroups.set('civic_luxury_prison', luxPrison);

    // 4b. Civic Project: Fundable Grand Northern HK-Macau Express Shortcut Bridge (新界 ⇄ 澳門半島)
    const macauBridge = new THREE.Group();
    const mbDeckMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72 });
    const mbGoldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35, metalness: 0.55 });
    const mbSegs = 12;
    for (let i = 0; i < mbSegs; i++) {
      const t0 = i / mbSegs;
      const t1 = (i + 1) / mbSegs;
      const tm = (t0 + t1) / 2;
      const y0 = Math.sin(t0 * Math.PI) * CIVIC_MACAU_BRIDGE.deckHeight;
      const y1 = Math.sin(t1 * Math.PI) * CIVIC_MACAU_BRIDGE.deckHeight;
      const ym = (y0 + y1) / 2;
      const segLen = CIVIC_MACAU_BRIDGE.w / mbSegs + 5;
      const sx = CIVIC_MACAU_BRIDGE.x + tm * CIVIC_MACAU_BRIDGE.w;
      const sz = CIVIC_MACAU_BRIDGE.y + CIVIC_MACAU_BRIDGE.h / 2;
      const mDeck = new THREE.Mesh(new THREE.BoxGeometry(segLen, 4.5, CIVIC_MACAU_BRIDGE.h), mbDeckMat);
      mDeck.position.set(sx, ym + 1.8, sz);
      mDeck.rotation.z = Math.atan2(y1 - y0, CIVIC_MACAU_BRIDGE.w / mbSegs);
      const rN = new THREE.Mesh(new THREE.BoxGeometry(segLen, 7, 4), mbGoldMat);
      rN.position.set(sx, ym + 6.8, CIVIC_MACAU_BRIDGE.y + 3);
      const rS = rN.clone();
      rS.position.z = CIVIC_MACAU_BRIDGE.y + CIVIC_MACAU_BRIDGE.h - 3;
      macauBridge.add(mDeck, rN, rS);
    }
    for (const frac of [0.28, 0.72]) {
      const tx = CIVIC_MACAU_BRIDGE.x + CIVIC_MACAU_BRIDGE.w * frac;
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(16, 134, 16), mbGoldMat);
      p1.position.set(tx, 64, CIVIC_MACAU_BRIDGE.y + 4);
      const p2 = p1.clone();
      p2.position.z = CIVIC_MACAU_BRIDGE.y + CIVIC_MACAU_BRIDGE.h - 4;
      macauBridge.add(p1, p2);
    }
    const mbSign = new DynamicLabelSprite(448, 76, false);
    mbSign.update('🌉 港珠澳北線跨海捷徑大橋', '#78350f', '#fde047', '#fef08a', 152, 26);
    mbSign.sprite.position.set(
      CIVIC_MACAU_BRIDGE.x + CIVIC_MACAU_BRIDGE.w / 2,
      142,
      CIVIC_MACAU_BRIDGE.y + CIVIC_MACAU_BRIDGE.h / 2
    );
    macauBridge.add(mbSign.sprite);
    macauBridge.visible = false;
    this.scene.add(macauBridge);
    this.civicGroups.set('civic_macau_shortcut', macauBridge);

    // 4c. Alma Mater Permanent 3-Stage 3D Campus Expansions beside 油蔴地天主教小學
    // Stage 1: Glass Digital Library Wing (west of school)
    const st1 = new THREE.Group();
    const libWing = new THREE.Mesh(
      new THREE.BoxGeometry(82, 42, 62),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.25, metalness: 0.35 })
    );
    libWing.position.set(222, 22, 428);
    const libRoof = new THREE.Mesh(
      new THREE.BoxGeometry(88, 6, 68),
      new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.45 })
    );
    libRoof.position.set(222, 45, 428);
    const libSign = new DynamicLabelSprite(320, 64, false);
    libSign.update('💻 母校數碼圖書館', '#0c4a6e', '#7dd3fc', '#ffffff', 96, 18);
    libSign.sprite.position.set(222, 62, 428);
    st1.add(libWing, libRoof, libSign.sprite);
    st1.visible = false;
    this.scene.add(st1);

    // Stage 2: Indoor Air-Conditioned Sports Arena Dome (east of school)
    const st2 = new THREE.Group();
    const gymBase = new THREE.Mesh(
      new THREE.BoxGeometry(92, 34, 64),
      new THREE.MeshStandardMaterial({ color: '#fb923c', roughness: 0.55 })
    );
    gymBase.position.set(590, 18, 250);
    const gymArch = new THREE.Mesh(
      new THREE.CylinderGeometry(32, 32, 92, 16, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
    );
    gymArch.rotation.z = Math.PI / 2;
    gymArch.position.set(590, 35, 250);
    const gymSign = new DynamicLabelSprite(320, 64, false);
    gymSign.update('🏀 室內冷氣運動場', '#9a3412', '#fed7aa', '#ffffff', 96, 18);
    gymSign.sprite.position.set(590, 72, 250);
    st2.add(gymBase, gymArch, gymSign.sprite);
    st2.visible = false;
    this.scene.add(st2);

    // Stage 3: Rotating Starry Observatory Dome atop 油蔴地天主教小學 roof!
    const st3 = new THREE.Group();
    const obsBase = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 32, 18, 18),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35 })
    );
    obsBase.position.set(301, 102, 260);
    const obsRotor = new THREE.Group();
    obsRotor.position.set(301, 112, 260);
    const obsDome = new THREE.Mesh(
      new THREE.SphereGeometry(28, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.45 })
    );
    const scope = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.6, 30, 10),
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.3, metalness: 0.6 })
    );
    scope.rotation.z = -Math.PI / 4;
    scope.position.set(14, 22, 0);
    obsRotor.add(obsDome, scope);
    const obsSign = new DynamicLabelSprite(320, 64, false);
    obsSign.update('🔭 母校星空天文台 (+50%)', '#1e3a8a', '#fde047', '#fef08a', 112, 20);
    obsSign.sprite.position.set(301, 156, 260);
    st3.add(obsBase, obsRotor, obsSign.sprite);
    st3.visible = false;
    this.scene.add(st3);
    this.observatoryDome = obsRotor;
    this.schoolStageGroups = [st1, st2, st3];

    // 4d. 3D Helipads with Parked Sightseeing Helicopters (Peak Villa + Macau Peninsula!)
    const heliCoords = [
      { x: 2555, z: 3490, color: '#0ea5e9' },
      { x: 11410, z: 1295, color: '#f59e0b' },
    ];
    for (const hc of heliCoords) {
      const hPad = new THREE.Group();
      hPad.position.set(hc.x, 9, hc.z);
      const circle = new THREE.Mesh(
        new THREE.RingGeometry(24, 30, 28),
        new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })
      );
      circle.rotation.x = -Math.PI / 2;
      circle.position.y = 1.2;
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(14, 14, 10),
        new THREE.MeshStandardMaterial({ color: hc.color, roughness: 0.3, metalness: 0.35 })
      );
      body.scale.set(1.45, 0.85, 0.9);
      body.position.y = 14;
      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(24, 4, 4),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
      );
      tail.position.set(-22, 15, 0);
      const skidMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
      const sk1 = new THREE.Mesh(new THREE.BoxGeometry(26, 2, 2), skidMat);
      sk1.position.set(0, 3, -9);
      const sk2 = sk1.clone();
      sk2.position.z = 9;
      const rotor = new THREE.Group();
      rotor.position.set(0, 26, 0);
      const b1 = new THREE.Mesh(
        new THREE.BoxGeometry(56, 1.2, 3.2),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 })
      );
      const b2 = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.2, 56),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 })
      );
      rotor.add(b1, b2);
      hPad.add(circle, body, tail, sk1, sk2, rotor);
      this.scene.add(hPad);
      this.helipadRotors.push(rotor);
    }

    // 5. 3D T3 Rain Streak Field (follows camera focus)
    const rainCount = 340;
    const rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 1400;
      const ry = Math.random() * 420;
      const rz = (Math.random() - 0.5) * 1100;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 8;
      rainPositions[i * 6 + 4] = ry - 26;
      rainPositions[i * 6 + 5] = rz + 6;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    this.rainLines = new THREE.LineSegments(
      rainGeo,
      new THREE.LineBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.62 })
    );
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    // 6. Soft translucent Exploration Fog Planes over undiscovered remote zones
    for (const z of DISCOVERY_ZONES) {
      if (
        z.id !== 'cheklapkok_taio' &&
        z.id !== 'hk_island_park' &&
        z.id !== 'new_territories' &&
        z.id !== 'macau'
      ) {
        continue;
      }
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(z.bounds.w, z.bounds.h),
        new THREE.MeshBasicMaterial({
          color: '#e2e8f0',
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(z.bounds.x + z.bounds.w / 2, 165, z.bounds.y + z.bounds.h / 2);
      plane.visible = false;
      this.scene.add(plane);
      this.fogPlanes.set(z.id, plane);
    }

    // 7. Rival Detective Treasure Chest
    const chest = new THREE.Group();
    const cBox = new THREE.Mesh(
      new THREE.BoxGeometry(24, 18, 18),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.5, roughness: 0.3 })
    );
    cBox.position.y = 10;
    const cBadge = new DynamicLabelSprite(256, 60, false);
    cBadge.update('💎 限時寶箱！', '#78350f', '#fde047', '#fef08a', 76, 18);
    cBadge.sprite.position.y = 36;
    chest.add(cBox, cBadge.sprite);
    chest.visible = false;
    this.scene.add(chest);
    this.rivalChestGroup = chest;

    // 8. Police / Detective ground hint ring (3D ONLY — NEVER on mini-map!)
    const hint = new THREE.Group();
    const hRing = new THREE.Mesh(
      new THREE.RingGeometry(24, 34, 24),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    hRing.rotation.x = -Math.PI / 2;
    hRing.position.y = 4.5;
    const hLabel = new DynamicLabelSprite(256, 60, false);
    hLabel.update('👣 可疑腳印方向', '#0c4a6e', '#38bdf8', '#e0f2fe', 78, 16);
    hLabel.sprite.position.y = 26;
    hint.add(hRing, hLabel.sprite);
    hint.visible = false;
    this.scene.add(hint);
    this.policeHintGroup = hint;

    // 9. Lightweight Driving Trail Sparkle Pool
    const trailGeo = new THREE.SphereGeometry(4.5, 6, 6);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0 })
      );
      m.visible = false;
      this.scene.add(m);
      this.trailPool.push(m);
    }
  }

  private updateStageBVisuals(
    state: GameState,
    player: PlayerState,
    extras: Stage2WorldExtras,
    nowMs: number,
    dt: number,
    t: number
  ): void {
    // 1. Day/Night & Weather Lighting Cycle
    const env = extras.worldEnv;
    const dayTime = env?.dayTime ?? 0.42;
    const isRain = env?.weather === 't3_rain';
    const isNight = dayTime >= 0.72 || dayTime < 0.18;
    const isDusk = dayTime >= 0.62 && dayTime < 0.72;

    if (isRain) {
      (this.scene.background as THREE.Color).set('#475569');
      (this.scene.fog as THREE.Fog).color.set('#64748b');
      this.sunLight.intensity = 0.65;
      this.sunLight.color.set('#cbd5e1');
      this.hemiLight.intensity = 0.85;
    } else if (isNight) {
      (this.scene.background as THREE.Color).set('#0f172a');
      (this.scene.fog as THREE.Fog).color.set('#1e293b');
      this.sunLight.intensity = 0.45;
      this.sunLight.color.set('#93c5fd');
      this.hemiLight.intensity = 0.72;
    } else if (isDusk) {
      (this.scene.background as THREE.Color).set('#fb923c');
      (this.scene.fog as THREE.Fog).color.set('#fdba74');
      this.sunLight.intensity = 0.95;
      this.sunLight.color.set('#fed7aa');
      this.hemiLight.intensity = 0.95;
    } else {
      (this.scene.background as THREE.Color).set('#7dd3fc');
      (this.scene.fog as THREE.Fog).color.set('#bae6fd');
      this.sunLight.intensity = 1.25;
      this.sunLight.color.set('#fffbeb');
      this.hemiLight.intensity = 1.15;
    }

    // 2. Rain Streak Animation
    if (this.rainLines) {
      this.rainLines.visible = isRain;
      if (isRain) {
        this.rainLines.position.set(this.camFocusX, 0, this.camFocusZ);
        const attr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i += 2) {
          let y = attr.getY(i) - 420 * dt;
          if (y < 0) y = 420;
          attr.setY(i, y);
          attr.setY(i + 1, y - 26);
        }
        attr.needsUpdate = true;
      }
    }

    // 3. Toggle Permanent Civic Projects, School Expansion Stages & Animate Ferris Wheel / Observatory / Helipads
    this.civicGroups.forEach((grp, id) => {
      grp.visible = Boolean(state.civicProjects?.includes(id as import('../types/game').CivicProjectId));
    });
    if (this.ferrisWheelRotor && this.civicGroups.get('civic_ferris_wheel')?.visible) {
      this.ferrisWheelRotor.rotation.z = t * 0.28;
    }
    const sStage = state.schoolStage ?? 0;
    this.schoolStageGroups.forEach((grp, idx) => {
      grp.visible = sStage >= idx + 1;
    });
    if (this.observatoryDome && sStage >= 3) {
      this.observatoryDome.rotation.y = t * 0.35;
    }
    for (const r of this.helipadRotors) {
      r.rotation.y = t * 3.8;
    }

    const hasPedBridge = Boolean(state.civicProjects?.includes('civic_ped_bridge'));
    const hasMacauBridge = Boolean(state.civicProjects?.includes('civic_macau_shortcut'));

    // 4. Toggle Exploration Fog Cloud Planes
    this.fogPlanes.forEach((plane, zoneId) => {
      plane.visible = !state.discoveredZones?.includes(zoneId as import('../types/game').DiscoveryZoneId);
    });

    // 5. Render Special NPCs (viewport culled)
    const cullX = 1650 * this.zoomMult;
    const cullZ = 1280 * this.zoomMult;
    if (extras.specialNpcs) {
      for (const npc of extras.specialNpcs) {
        let handle = this.specialNpcHandles.get(npc.id);
        if (!handle) {
          const group = createSpecialNpc3D(npc.kind, npc.color);
          const badge = new DynamicLabelSprite(320, 64, false);
          badge.sprite.position.set(0, 44, 0);
          group.add(badge.sprite);
          this.scene.add(group);
          handle = { group, badge };
          this.specialNpcHandles.set(npc.id, handle);
        }
        const near =
          Math.abs(npc.x - this.camFocusX) <= cullX &&
          Math.abs(npc.y - this.camFocusZ) <= cullZ;
        handle.group.visible = npc.active && near;
        if (handle.group.visible) {
          const elev = getTerrainElevation(npc.x, npc.y, hasPedBridge, hasMacauBridge);
          handle.group.position.set(npc.x, elev + Math.abs(Math.sin(npc.walkPhase)) * 2.5, npc.y);
          handle.badge.update(`${npc.icon} ${npc.name}`, '#0f172a', '#fde047', '#ffffff', 76, 15);
        }
      }
    }

    // 6. Active Pet Companion
    const wantPet = state.activePetId ?? null;
    if (wantPet !== this.localPetId) {
      if (this.localPetMesh) {
        this.scene.remove(this.localPetMesh);
        this.localPetMesh = null;
      }
      this.localPetId = wantPet;
      if (wantPet) {
        this.localPetMesh = createPet3D(wantPet);
        this.scene.add(this.localPetMesh);
      }
    }
    if (this.localPetMesh && extras.petPos) {
      const pElev = getTerrainElevation(
        extras.petPos.x,
        extras.petPos.y,
        hasPedBridge,
        hasMacauBridge
      );
      this.localPetMesh.position.set(
        extras.petPos.x,
        pElev + (wantPet === 'parrot' ? 16 + Math.sin(t * 7) * 3 : Math.abs(Math.sin(t * 8)) * 2),
        extras.petPos.y
      );
      this.localPetMesh.rotation.y = -extras.petPos.angle;
    }

    // 7. Rival Chest
    if (this.rivalChestGroup) {
      this.rivalChestGroup.visible = Boolean(extras.rivalTreasure?.active);
      if (extras.rivalTreasure?.active) {
        this.rivalChestGroup.position.set(extras.rivalTreasure.x, Math.sin(t * 4) * 3, extras.rivalTreasure.y);
      }
    }

    // 8. Rain & Festival Collectibles
    const allItems = [...(env?.rainCards ?? []), ...(env?.festivalItems ?? [])];
    const activeIds = new Set<string>();
    for (const item of allItems) {
      if (item.collected) continue;
      activeIds.add(item.id);
      let sp = this.collectibleSprites.get(item.id);
      if (!sp) {
        sp = new DynamicLabelSprite(256, 64, false);
        sp.update(`${item.icon} ${item.label}`, '#1e3a8a', '#fde047', '#ffffff', 64, 16);
        this.scene.add(sp.sprite);
        this.collectibleSprites.set(item.id, sp);
      }
      sp.setVisible(true);
      sp.sprite.position.set(item.x, 22 + Math.sin(t * 5 + item.x) * 4, item.y);
    }
    this.collectibleSprites.forEach((sp, id) => {
      if (!activeIds.has(id)) sp.setVisible(false);
    });

    // 9. Police / Detective Ground Hint Ring
    if (this.policeHintGroup) {
      const ph = extras.policeHintPos;
      const showHint = Boolean(ph && nowMs < ph.untilMs);
      this.policeHintGroup.visible = showHint;
      if (showHint && ph) {
        this.policeHintGroup.position.set(ph.x, 0, ph.y);
        this.policeHintGroup.rotation.y = t * 1.4;
      }
    }

    // 10. Driving Trail FX Sparkles (from Gacha!)
    if (player.drivingVehicleUid && state.activeTrail && state.activeTrail !== 'none') {
      this.trailAccum += dt;
      if (this.trailAccum >= 0.08) {
        this.trailAccum = 0;
        const m = this.trailPool[this.trailIdx % this.trailPool.length];
        this.trailIdx++;
        const palette =
          state.activeTrail === 'rainbow'
            ? ['#ef4444', '#facc15', '#10b981', '#38bdf8', '#a855f7'][this.trailIdx % 5]
            : state.activeTrail === 'neon'
              ? '#22d3ee'
              : state.activeTrail === 'sakura'
                ? '#f472b6'
                : '#fde047';
        (m.material as THREE.MeshBasicMaterial).color.set(palette);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.85;
        m.position.set(player.x, 8, player.y);
        m.scale.setScalar(1);
        m.visible = true;
      }
    }
    for (const m of this.trailPool) {
      if (!m.visible) continue;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, mat.opacity - dt * 1.6);
      m.position.y += dt * 14;
      m.scale.multiplyScalar(0.97);
      if (mat.opacity <= 0.02) m.visible = false;
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    this.vehicleHandles.forEach((h) => h.dispose());
    this.trafficHandles.forEach((h) => h.dispose());
    this.pedHandles.forEach((h) => h.dispose());
    this.robberHandles.forEach((h) => h.dispose());
    this.buildingHandles.forEach((b) => {
      b.signSprite.dispose();
      b.subSprite.dispose();
      b.doorSprite.dispose();
      b.saleBadge.dispose();
      b.rentBadge.dispose();
    });
    this.phoneBooths.forEach((p) => p.badge.dispose());
    this.garageSigns.forEach((g) => g.label.dispose());
    this.prisonSign.dispose();
    this.inspectorUnits.forEach((u) => {
      u.handle.dispose();
      u.badge.dispose();
    });
    this.inspectorUnits.clear();
    this.autoRideBus.dispose();
    this.autoRideTaxi.dispose();
    this.autoRideBadge.dispose();
    this.raceTopLabel.dispose();
    this.raceBotLabel.dispose();
    this.lostItemBadge.dispose();
    this.raceInviteBadge.dispose();
    this.localCharHandle.dispose();
    this.localBubble.dispose();
    this.hungryBubble.dispose();
    this.remoteCharHandle?.dispose();
    this.remoteNameSprite.dispose();
    this.remoteBubble.dispose();
    this.airplaneHandle.dispose();
    this.guideArrow.label.dispose();

    disposeTextureCache();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    const canvas = this.renderer.domElement;
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
