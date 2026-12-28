import * as THREE from 'three';
import { getCareerById } from '../data/careers';
import { WARDROBE_ITEMS } from '../data/wardrobe';
import type { CareerId, CityNpcDef, EquippedGear } from '../types/game';
import { DynamicLabelSprite, createSignPlane } from './threeTextures';

function makeStdMat(color: string | number, roughness = 0.65, metalness = 0.08): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function makeShadowMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  cast = true,
  receive = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export interface Vehicle3DHandle {
  group: THREE.Group;
  tagSprite: DynamicLabelSprite;
  kind: string;
  setBodyColor: (hex: string) => void;
  setSiren: (nowMs: number) => void;
  setWake: (speed: number, nowMs: number) => void;
  setFlightState?: (altitudeY: number, speed: number, nowMs: number) => void;
  dispose: () => void;
}

/**
 * Forward-facing +X low-poly 3D vehicles & ocean boats.
 * HARD REQUIREMENT: Bicycle (`bike`) matches private car footprint (44 × 24)!
 */
export function createVehicle3D(
  kind: string,
  w: number,
  h: number,
  bodyColor: string,
  roofColor: string,
  accentColor: string
): Vehicle3DHandle {
  const group = new THREE.Group();
  let currentColor = bodyColor;
  const bodyMat = makeStdMat(bodyColor, 0.45, 0.18);
  const roofMat = makeStdMat(roofColor, 0.5, 0.12);
  const accentMat = makeStdMat(accentColor, 0.5, 0.15);
  const darkMat = makeStdMat('#0f172a', 0.85, 0.1);
  const tireMat = makeStdMat('#1e293b', 0.9, 0.05);
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.18,
    metalness: 0.45,
    emissive: '#0284c7',
    emissiveIntensity: 0.18,
  });
  const headlightMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const taillightMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  let sirenLeftMat: THREE.MeshBasicMaterial | null = null;
  let sirenRightMat: THREE.MeshBasicMaterial | null = null;
  let wakeGroup: THREE.Group | null = null;
  let spinnerProp: THREE.Mesh | null = null;
  let mainRotor: THREE.Group | null = null;
  let tailRotor: THREE.Mesh | null = null;
  let planeShadow: THREE.Mesh | null = null;
  let heliSearchlight: THREE.Group | null = null;

  const isBoat = kind === 'speedboat' || kind === 'fishing_boat' || kind === 'tour_boat';

  if (isBoat) {
    // Sculpted pointed 3D hull facing +X (Extrude along Y)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(w / 2 + 5, 0);
    hullShape.quadraticCurveTo(w * 0.22, -h / 2 - 1, -w / 2, -h / 2 + 3);
    hullShape.lineTo(-w / 2, h / 2 - 3);
    hullShape.quadraticCurveTo(w * 0.22, h / 2 + 1, w / 2 + 5, 0);

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 8,
      bevelEnabled: true,
      bevelThickness: 1.5,
      bevelSize: 1.2,
      bevelSegments: 2,
    });
    hullGeo.rotateX(Math.PI / 2);
    const hull = makeShadowMesh(hullGeo, bodyMat);
    hull.position.y = 8;
    group.add(hull);

    // Inner deck rim
    const deckGeo = new THREE.BoxGeometry(w * 0.72, 2, h * 0.68);
    const deck = makeShadowMesh(deckGeo, accentMat, false, true);
    deck.position.set(-w * 0.08, 9.2, 0);
    group.add(deck);

    // Cabin
    const cabinW = kind === 'tour_boat' ? w * 0.58 : kind === 'fishing_boat' ? w * 0.44 : w * 0.42;
    const cabinH = kind === 'tour_boat' ? 11 : kind === 'fishing_boat' ? 10 : 7;
    const cabin = makeShadowMesh(new THREE.BoxGeometry(cabinW, cabinH, h * 0.6), roofMat);
    cabin.position.set(-w * 0.14, 9.5 + cabinH / 2, 0);
    group.add(cabin);

    // Blue angled bridge windshield
    const windshield = makeShadowMesh(new THREE.BoxGeometry(4.5, cabinH * 0.68, h * 0.54), glassMat, false, false);
    windshield.position.set(-w * 0.14 + cabinW / 2 + 0.8, 9.5 + cabinH * 0.55, 0);
    windshield.rotation.z = -0.25;
    group.add(windshield);

    // Fishing boat mast or tour boat upper rail
    if (kind === 'fishing_boat') {
      const mast = makeShadowMesh(new THREE.CylinderGeometry(0.9, 1.1, 16, 8), makeStdMat('#78350f'));
      mast.position.set(-w * 0.2, 19, 0);
      group.add(mast);
      const flag = makeShadowMesh(new THREE.BoxGeometry(8, 5, 0.8), accentMat, false, false);
      flag.position.set(-w * 0.2 - 4, 24, 0);
      group.add(flag);
    } else if (kind === 'tour_boat') {
      const stripe = makeShadowMesh(new THREE.BoxGeometry(cabinW + 2, 2, h * 0.64), accentMat, false, false);
      stripe.position.set(-w * 0.14, 9.5 + cabinH + 0.6, 0);
      group.add(stripe);
    }

    // Animated white V-wake foam trailing behind stern (-X)
    wakeGroup = new THREE.Group();
    const wakeMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.8,
    });
    const wLeft = new THREE.Mesh(new THREE.BoxGeometry(24, 0.8, 3.2), wakeMat);
    wLeft.position.set(-w / 2 - 11, 1.1, -9);
    wLeft.rotation.y = 0.35;
    const wRight = new THREE.Mesh(new THREE.BoxGeometry(24, 0.8, 3.2), wakeMat);
    wRight.position.set(-w / 2 - 11, 1.1, 9);
    wRight.rotation.y = -0.35;
    wakeGroup.add(wLeft, wRight);
    wakeGroup.visible = false;
    group.add(wakeGroup);
  } else if (kind === 'bike') {
    // ===== HARD REQUIREMENT: ENLARGED CAR-SIZED 3D BICYCLE (44 × 24 footprint!) =====
    // Soft glowing mint footprint pad so kids unmistakably read its car-sized hitbox & bike presence
    const padMat = new THREE.MeshBasicMaterial({
      color: '#34d399',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, h), padMat);
    pad.position.y = 0.8;
    group.add(pad);

    const rimMat = makeStdMat('#e2e8f0', 0.35, 0.7);
    const wheelR = 9.2;
    const wheelTube = 2.6;
    const makeBigWheel = (wx: number) => {
      const wg = new THREE.Group();
      const tire = makeShadowMesh(new THREE.TorusGeometry(wheelR, wheelTube, 10, 20), tireMat);
      const rim = makeShadowMesh(new THREE.TorusGeometry(wheelR - 2.3, 1.1, 8, 16), rimMat, false, false);
      const hub = makeShadowMesh(new THREE.CylinderGeometry(2.2, 2.2, 4.5, 10), rimMat, false, false);
      hub.rotation.x = Math.PI / 2;
      wg.add(tire, rim, hub);
      wg.position.set(wx, wheelR + wheelTube * 0.5, 0);
      return wg;
    };
    group.add(makeBigWheel(-w / 2 + 10));
    group.add(makeBigWheel(w / 2 - 10));

    // Chunky bright bike frame tubes
    const mainBar = makeShadowMesh(new THREE.BoxGeometry(w * 0.56, 3.6, 4.2), bodyMat);
    mainBar.position.set(0, 15.5, 0);
    mainBar.rotation.z = -0.08;
    group.add(mainBar);

    const downBar = makeShadowMesh(new THREE.BoxGeometry(w * 0.48, 3.2, 3.8), bodyMat);
    downBar.position.set(2, 11.5, 0);
    downBar.rotation.z = 0.45;
    group.add(downBar);

    const seatPost = makeShadowMesh(new THREE.CylinderGeometry(2.0, 2.0, 13, 10), bodyMat);
    seatPost.position.set(-7, 13.5, 0);
    seatPost.rotation.z = 0.18;
    group.add(seatPost);

    const forkPost = makeShadowMesh(new THREE.CylinderGeometry(2.1, 2.1, 16, 10), bodyMat);
    forkPost.position.set(w / 2 - 10, 14.5, 0);
    forkPost.rotation.z = 0.2;
    group.add(forkPost);

    // Oversized wide handlebar spanning full car width (h = 24)
    const handleBar = makeShadowMesh(new THREE.CylinderGeometry(1.8, 1.8, h + 1, 10), darkMat);
    handleBar.rotation.x = Math.PI / 2;
    handleBar.position.set(w / 2 - 11.5, 22, 0);
    group.add(handleBar);

    const gripMat = makeStdMat('#facc15', 0.4, 0.2);
    const gripL = makeShadowMesh(new THREE.CylinderGeometry(2.4, 2.4, 5, 10), gripMat);
    gripL.rotation.x = Math.PI / 2;
    gripL.position.set(w / 2 - 11.5, 22, -h / 2 + 1.5);
    const gripR = gripL.clone();
    gripR.position.z = h / 2 - 1.5;
    group.add(gripL, gripR);

    // Warm yellow front wicker basket
    const basket = makeShadowMesh(new THREE.BoxGeometry(10, 7.5, 15), makeStdMat('#fbbf24', 0.75, 0.05));
    basket.position.set(w / 2 - 6, 19, 0);
    group.add(basket);

    // Saddle
    const saddle = makeShadowMesh(new THREE.BoxGeometry(12, 3.8, 9), makeStdMat('#78350f', 0.8, 0.05));
    saddle.position.set(-8.5, 20.5, 0);
    group.add(saddle);
  } else if (kind === 'motorcycle') {
    // ===== SPORTY 3D MOTORCYCLE (44 × 22) =====
    const padMat = new THREE.MeshBasicMaterial({
      color: '#fb7185',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, h), padMat);
    pad.position.y = 0.8;
    group.add(pad);

    const rimMat = makeStdMat('#e2e8f0', 0.3, 0.75);
    const makeMotoWheel = (wx: number) => {
      const wg = new THREE.Group();
      const tire = makeShadowMesh(new THREE.TorusGeometry(8.2, 3.1, 10, 20), tireMat);
      const rim = makeShadowMesh(new THREE.TorusGeometry(5.6, 1.3, 8, 16), rimMat, false, false);
      wg.add(tire, rim);
      wg.position.set(wx, 9.6, 0);
      return wg;
    };
    group.add(makeMotoWheel(-w / 2 + 9.5));
    group.add(makeMotoWheel(w / 2 - 9.5));

    // Chunky sporty chassis + tank + tail
    const engine = makeShadowMesh(new THREE.BoxGeometry(20, 9.5, 11), darkMat);
    engine.position.set(-1, 11, 0);
    const tank = makeShadowMesh(new THREE.BoxGeometry(18, 7.5, 12.5), bodyMat);
    tank.position.set(4, 17, 0);
    tank.rotation.z = -0.15;
    const seat = makeShadowMesh(new THREE.BoxGeometry(16, 4.2, 10.5), makeStdMat('#0f172a', 0.8));
    seat.position.set(-10, 17.8, 0);
    const fairing = makeShadowMesh(new THREE.BoxGeometry(10, 10.5, 12), bodyMat);
    fairing.position.set(w / 2 - 11, 19.5, 0);
    fairing.rotation.z = -0.3;
    const visor = makeShadowMesh(new THREE.BoxGeometry(6, 5.5, 9), glassMat, false, false);
    visor.position.set(w / 2 - 8, 24.5, 0);
    visor.rotation.z = -0.45;
    const exhaust = makeShadowMesh(new THREE.CylinderGeometry(1.6, 1.9, 18, 8), rimMat);
    exhaust.rotation.z = Math.PI / 2 - 0.14;
    exhaust.position.set(-12, 10, 7.2);
    const handleBar = makeShadowMesh(new THREE.CylinderGeometry(1.6, 1.6, h + 1, 10), darkMat);
    handleBar.rotation.x = Math.PI / 2;
    handleBar.position.set(w / 2 - 13, 23, 0);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 6), headlightMat);
    hl.position.set(w / 2 - 6, 19.5, 0);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.8, 6.5), taillightMat);
    tl.position.set(-w / 2 + 3, 18, 0);
    group.add(engine, tank, seat, fairing, visor, exhaust, handleBar, hl, tl);
  } else if (kind === 'tram' || kind === 'hk_tram') {
    // ===== CLASSIC HK DOUBLE-DECKER DING-DING TRAM =====
    const lower = makeShadowMesh(new THREE.BoxGeometry(w, 13, h - 1), bodyMat);
    lower.position.set(0, 8, 0);
    const upper = makeShadowMesh(new THREE.BoxGeometry(w * 0.96, 12.5, h - 1.5), makeStdMat('#15803d', 0.5));
    upper.position.set(0, 20.5, 0);
    const winBand1 = makeShadowMesh(new THREE.BoxGeometry(w * 0.88, 5.5, h - 0.8), glassMat, false, false);
    winBand1.position.set(0, 9.5, 0);
    const winBand2 = makeShadowMesh(new THREE.BoxGeometry(w * 0.88, 5.5, h - 1.1), glassMat, false, false);
    winBand2.position.set(0, 20.8, 0);
    const roof = makeShadowMesh(new THREE.BoxGeometry(w * 0.98, 2.4, h - 1), makeStdMat('#fef3c7', 0.5));
    roof.position.set(0, 27.6, 0);
    const pole = makeShadowMesh(new THREE.CylinderGeometry(0.9, 1.2, 10, 8), darkMat, false, false);
    pole.position.set(0, 33, 0);
    group.add(lower, upper, winBand1, winBand2, roof, pole);
  } else if (kind === 'prop_plane') {
    // ===== MINI PROPELLER AIRCRAFT (Stage B Collector & Pilot!) =====
    const fuselage = makeShadowMesh(new THREE.BoxGeometry(w * 0.86, 11, 13), bodyMat);
    fuselage.position.set(0, 14, 0);
    const wings = makeShadowMesh(new THREE.BoxGeometry(16, 2.2, h), makeStdMat('#ffffff', 0.4));
    wings.position.set(4, 15.5, 0);
    const tail = makeShadowMesh(new THREE.BoxGeometry(10, 11, 2.6), accentMat);
    tail.position.set(-w * 0.36, 21, 0);
    const tailWing = makeShadowMesh(new THREE.BoxGeometry(8, 2, 22), makeStdMat('#ffffff', 0.4));
    tailWing.position.set(-w * 0.36, 17, 0);
    const canopy = makeShadowMesh(new THREE.BoxGeometry(16, 7, 10.5), glassMat, false, false);
    canopy.position.set(2, 21, 0);
    const prop = makeShadowMesh(new THREE.BoxGeometry(2, 20, 3.2), darkMat, false, false);
    prop.position.set(w * 0.45, 14, 0);
    prop.name = 'spinner_prop';
    spinnerProp = prop;
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#0f172a',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(24, 18), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 1.5, 0);
    shadow.visible = false;
    planeShadow = shadow;
    const wGeo = new THREE.CylinderGeometry(4, 4, 3, 10);
    wGeo.rotateX(Math.PI / 2);
    const lw = makeShadowMesh(wGeo, tireMat);
    lw.position.set(6, 4.5, 11);
    const rw = lw.clone();
    rw.position.z = -11;
    group.add(fuselage, wings, tail, tailWing, canopy, prop, lw, rw, shadow);
  } else if (kind === 'helicopter' || kind === 'inspector_heli') {
    // ===== FLYABLE 3D HELICOPTER & POLITE INSPECTOR POLICE HELICOPTER =====
    const isPoliceHeli = kind === 'inspector_heli';
    const cabin = makeShadowMesh(new THREE.BoxGeometry(30, 14, 17), bodyMat);
    cabin.position.set(5, 13, 0);
    const nose = makeShadowMesh(new THREE.BoxGeometry(10, 11, 15), glassMat, false, false);
    nose.position.set(22, 12.5, 0);
    const sideGlass = makeShadowMesh(new THREE.BoxGeometry(16, 6.5, 17.6), glassMat, false, false);
    sideGlass.position.set(11, 14.5, 0);
    const stripe = makeShadowMesh(new THREE.BoxGeometry(30.5, 2.6, 17.4), accentMat, false, false);
    stripe.position.set(5, 10, 0);
    const tailBoom = makeShadowMesh(new THREE.BoxGeometry(28, 4.5, 4.2), bodyMat);
    tailBoom.position.set(-22, 15, 0);
    const tailFin = makeShadowMesh(new THREE.BoxGeometry(7, 13, 2.2), accentMat);
    tailFin.position.set(-34, 18.5, 0);
    const tRotor = makeShadowMesh(new THREE.BoxGeometry(2.2, 11, 1.4), darkMat, false, false);
    tRotor.position.set(-35, 19, 2.4);
    tailRotor = tRotor;

    // Twin landing skids
    const skidL = makeShadowMesh(new THREE.BoxGeometry(32, 2, 2.2), darkMat);
    skidL.position.set(5, 2.2, 10.5);
    const skidR = skidL.clone();
    skidR.position.z = -10.5;
    for (const sx of [-4, 13]) {
      for (const sz of [-10.5, 10.5]) {
        const strut = makeShadowMesh(new THREE.CylinderGeometry(0.9, 0.9, 6, 6), darkMat);
        strut.position.set(sx, 5, sz * 0.88);
        group.add(strut);
      }
    }

    // Mast & 4-blade spinning main rotor
    const mast = makeShadowMesh(new THREE.CylinderGeometry(1.8, 2.2, 7, 8), darkMat);
    mast.position.set(5, 23, 0);
    const rotorGrp = new THREE.Group();
    rotorGrp.position.set(5, 26.8, 0);
    const bladeA = new THREE.Mesh(new THREE.BoxGeometry(62, 1.0, 3.6), darkMat);
    const bladeB = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.0, 62), darkMat);
    const tipMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 2.2, 10), tipMat);
    rotorGrp.add(bladeA, bladeB, hub);
    mainRotor = rotorGrp;

    // Ground shadow disc
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#0f172a',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(24, 18), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 1.5, 0);
    shadow.visible = false;
    planeShadow = shadow;

    group.add(cabin, nose, sideGlass, stripe, tailBoom, tailFin, tRotor, skidL, skidR, mast, rotorGrp, shadow);

    if (isPoliceHeli) {
      sirenLeftMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      sirenRightMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
      const bL = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4.5), sirenLeftMat);
      bL.position.set(16, 6.2, -5.5);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4.5), sirenRightMat);
      bR.position.set(16, 6.2, 5.5);
      group.add(bL, bR);

      // Police spotlight beam projecting down onto the ground!
      const slGrp = new THREE.Group();
      const beamMat = new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(34, 92, 16, 1, true), beamMat);
      beam.position.set(14, -44, 0);
      const spotRing = new THREE.Mesh(
        new THREE.RingGeometry(24, 34, 24),
        new THREE.MeshBasicMaterial({
          color: '#fde047',
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      spotRing.rotation.x = -Math.PI / 2;
      spotRing.position.set(14, -90, 0);
      slGrp.add(beam, spotRing);
      heliSearchlight = slGrp;
      group.add(slGrp);
    }
  } else if (kind === 'luxury_yacht') {
    // ===== LUXURY VICTORIA HARBOUR YACHT =====
    const hull = makeShadowMesh(new THREE.BoxGeometry(w * 0.92, 9, h - 2), bodyMat);
    hull.position.set(-2, 5.5, 0);
    const bow = makeShadowMesh(new THREE.ConeGeometry(h * 0.46, 18, 4), bodyMat);
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.position.set(w * 0.46, 5.5, 0);
    const deck1 = makeShadowMesh(new THREE.BoxGeometry(w * 0.68, 9, h * 0.72), roofMat);
    deck1.position.set(-4, 13.5, 0);
    const deck2 = makeShadowMesh(new THREE.BoxGeometry(w * 0.42, 7.5, h * 0.56), makeStdMat('#ffffff', 0.35));
    deck2.position.set(-8, 21, 0);
    const goldStripe = makeShadowMesh(new THREE.BoxGeometry(w * 0.92, 1.8, h - 1.2), accentMat, false, false);
    goldStripe.position.set(-2, 8.2, 0);
    const glass = makeShadowMesh(new THREE.BoxGeometry(w * 0.48, 4, h * 0.76), glassMat, false, false);
    glass.position.set(1, 14.5, 0);
    group.add(hull, bow, deck1, deck2, goldStripe, glass);
  } else if (kind === 'vintage_bus') {
    // ===== RETRO HK DOUBLE-DECKER BUS =====
    const lower = makeShadowMesh(new THREE.BoxGeometry(w, 12.5, h - 1), bodyMat);
    lower.position.set(0, 8, 0);
    const stripe = makeShadowMesh(new THREE.BoxGeometry(w + 0.5, 2.2, h - 0.5), makeStdMat('#fef3c7', 0.5), false, false);
    stripe.position.set(0, 14.2, 0);
    const upper = makeShadowMesh(new THREE.BoxGeometry(w * 0.98, 11.5, h - 1.4), bodyMat);
    upper.position.set(0, 20.5, 0);
    const roof = makeShadowMesh(new THREE.BoxGeometry(w * 0.96, 2.2, h - 1.8), makeStdMat('#fef3c7', 0.5));
    roof.position.set(0, 27, 0);
    const win1 = makeShadowMesh(new THREE.BoxGeometry(w * 0.88, 5, h - 0.7), glassMat, false, false);
    win1.position.set(0, 10, 0);
    const win2 = makeShadowMesh(new THREE.BoxGeometry(w * 0.88, 5, h - 1.0), glassMat, false, false);
    win2.position.set(0, 20.8, 0);
    group.add(lower, stripe, upper, roof, win1, win2);
  } else if (kind === 'red_minibus') {
    // ===== HK RED MINIBUS =====
    const lower = makeShadowMesh(new THREE.BoxGeometry(w, 10, h - 1), bodyMat);
    lower.position.set(0, 7.5, 0);
    const redRoof = makeShadowMesh(new THREE.BoxGeometry(w * 0.96, 8.5, h - 1.5), roofMat);
    redRoof.position.set(-1, 16, 0);
    const winBand = makeShadowMesh(new THREE.BoxGeometry(w * 0.86, 5.2, h - 0.8), glassMat, false, false);
    winBand.position.set(0, 15.6, 0);
    const destBoard = makeShadowMesh(new THREE.BoxGeometry(2, 3.6, 12), makeStdMat('#facc15', 0.4), false, false);
    destBoard.position.set(w * 0.48, 16.5, 0);
    group.add(lower, redRoof, winBand, destBoard);
  } else {
    // ===== LAND MOTOR VEHICLES =====
    const chassisH =
      kind === 'school_bus' || kind === 'bus'
        ? 11
        : kind === 'fire_truck' || kind === 'ambulance' || kind === 'delivery_van' || kind === 'ice_cream'
          ? 10
          : kind === 'ev_sport'
            ? 6.5
            : 8;

    const wheelR = kind === 'school_bus' || kind === 'bus' || kind === 'fire_truck' ? 5.2 : 4.6;
    const wheelPositions: [number, number][] = [
      [-w * 0.3, -h / 2 + 0.5],
      [w * 0.3, -h / 2 + 0.5],
      [-w * 0.3, h / 2 - 0.5],
      [w * 0.3, h / 2 - 0.5],
    ];
    const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 3.8, 12);
    wheelGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of wheelPositions) {
      const wheel = makeShadowMesh(wheelGeo, tireMat);
      wheel.position.set(wx, wheelR, wz);
      group.add(wheel);
    }

    // Main lower chassis
    const body = makeShadowMesh(new THREE.BoxGeometry(w, chassisH, h - 1), bodyMat);
    body.position.set(0, wheelR + chassisH * 0.42, 0);
    group.add(body);

    const chassisTop = wheelR + chassisH * 0.92;

    if (kind === 'school_bus' || kind === 'bus') {
      const upper = makeShadowMesh(new THREE.BoxGeometry(w * 0.96, 10, h - 2), roofMat);
      upper.position.set(0, chassisTop + 5, 0);
      group.add(upper);
      const winBand = makeShadowMesh(new THREE.BoxGeometry(w * 0.88, 5, h - 1.1), glassMat, false, false);
      winBand.position.set(0, chassisTop + 4.8, 0);
      group.add(winBand);
      const frontWin = makeShadowMesh(new THREE.BoxGeometry(3, 6.2, h - 3.6), glassMat, false, false);
      frontWin.position.set(w * 0.48 - 0.5, chassisTop + 4.6, 0);
      group.add(frontWin);
    } else if (kind === 'delivery_van' || kind === 'ambulance' || kind === 'ice_cream') {
      const boxLen = w * 0.64;
      const boxH = 11.5;
      const cargo = makeShadowMesh(
        new THREE.BoxGeometry(boxLen, boxH, h - 1.6),
        kind === 'ambulance' ? bodyMat : kind === 'ice_cream' ? roofMat : bodyMat
      );
      cargo.position.set(-w * 0.16, chassisTop + boxH / 2 - 0.3, 0);
      group.add(cargo);

      const cab = makeShadowMesh(new THREE.BoxGeometry(w * 0.28, 7.5, h - 2.6), roofMat);
      cab.position.set(w * 0.28, chassisTop + 3.4, 0);
      group.add(cab);

      const frontWin = makeShadowMesh(new THREE.BoxGeometry(4, 5.2, h - 3.8), glassMat, false, false);
      frontWin.position.set(w * 0.38, chassisTop + 3.8, 0);
      group.add(frontWin);

      if (kind === 'ambulance') {
        const redMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
        const cross1 = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 3.2), redMat);
        cross1.position.set(-w * 0.16, chassisTop + boxH + 0.1, 0);
        const cross2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 10), redMat);
        cross2.position.set(-w * 0.16, chassisTop + boxH + 0.1, 0);
        group.add(cross1, cross2);

        sirenLeftMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
        sirenRightMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
        const bL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 4.2), sirenLeftMat);
        bL.position.set(w * 0.24, chassisTop + 8.2, -4.5);
        const bR = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 4.2), sirenRightMat);
        bR.position.set(w * 0.24, chassisTop + 8.2, 4.5);
        group.add(bL, bR);
      } else if (kind === 'ice_cream') {
        const cone = makeShadowMesh(
          new THREE.ConeGeometry(4.2, 9, 10),
          makeStdMat('#f59e0b', 0.7, 0.05)
        );
        cone.rotation.z = Math.PI;
        cone.position.set(-w * 0.16, chassisTop + boxH + 3.5, 0);
        const scoop1 = makeShadowMesh(
          new THREE.SphereGeometry(4.2, 10, 10),
          makeStdMat('#f43f5e', 0.5, 0.05)
        );
        scoop1.position.set(-w * 0.16, chassisTop + boxH + 8.2, -2);
        const scoop2 = makeShadowMesh(
          new THREE.SphereGeometry(3.6, 10, 10),
          makeStdMat('#fef08a', 0.5, 0.05)
        );
        scoop2.position.set(-w * 0.16 + 2.5, chassisTop + boxH + 9.4, 2.2);
        group.add(cone, scoop1, scoop2);
      }
    } else if (kind === 'fire_truck') {
      const cab = makeShadowMesh(new THREE.BoxGeometry(w * 0.26, 9.5, h - 1.6), bodyMat);
      cab.position.set(w * 0.34, chassisTop + 4.5, 0);
      group.add(cab);
      const frontWin = makeShadowMesh(new THREE.BoxGeometry(3.5, 5.2, h - 3.6), glassMat, false, false);
      frontWin.position.set(w * 0.45, chassisTop + 5.2, 0);
      group.add(frontWin);

      // Tall silver ladder rack on top
      const ladderMat = makeStdMat('#e2e8f0', 0.35, 0.65);
      const rail1 = makeShadowMesh(new THREE.BoxGeometry(w * 0.72, 2.2, 1.8), ladderMat);
      rail1.position.set(-w * 0.1, chassisTop + 4.2, -4.4);
      const rail2 = rail1.clone();
      rail2.position.z = 4.4;
      group.add(rail1, rail2);
      for (let i = -3; i <= 3; i++) {
        const rung = makeShadowMesh(new THREE.BoxGeometry(1.5, 1.4, 8.8), ladderMat, false, false);
        rung.position.set(-w * 0.1 + i * 5.2, chassisTop + 4.2, 0);
        group.add(rung);
      }
      sirenLeftMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      sirenRightMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
      const bL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.5, 4.2), sirenLeftMat);
      bL.position.set(w * 0.32, chassisTop + 10.4, -4.5);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.5, 4.2), sirenRightMat);
      bR.position.set(w * 0.32, chassisTop + 10.4, 4.5);
      group.add(bL, bR);
    } else {
      // Sedan, Taxi, Patrol Car, EV Sport
      const cabinH = kind === 'ev_sport' ? 5.2 : 6.8;
      const cabin = makeShadowMesh(new THREE.BoxGeometry(w * 0.56, cabinH, h - 3.6), roofMat);
      cabin.position.set(-w * 0.06, chassisTop + cabinH / 2 - 0.5, 0);
      group.add(cabin);

      const frontWin = makeShadowMesh(
        new THREE.BoxGeometry(6.2, cabinH * 0.72, h - 4.4),
        glassMat,
        false,
        false
      );
      frontWin.position.set(w * 0.18, chassisTop + cabinH * 0.35, 0);
      frontWin.rotation.z = -0.35;
      group.add(frontWin);

      const backWin = makeShadowMesh(
        new THREE.BoxGeometry(4.5, cabinH * 0.65, h - 4.6),
        glassMat,
        false,
        false
      );
      backWin.position.set(-w * 0.3, chassisTop + cabinH * 0.35, 0);
      backWin.rotation.z = 0.32;
      group.add(backWin);

      if (kind === 'patrol_car') {
        sirenLeftMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
        sirenRightMat = new THREE.MeshBasicMaterial({ color: '#2563eb' });
        const barBase = makeShadowMesh(new THREE.BoxGeometry(4.2, 1.2, h * 0.55), darkMat, false, false);
        barBase.position.set(-w * 0.05, chassisTop + cabinH, 0);
        const lL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, h * 0.24), sirenLeftMat);
        lL.position.set(-w * 0.05, chassisTop + cabinH + 1.4, -h * 0.14);
        const lR = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, h * 0.24), sirenRightMat);
        lR.position.set(-w * 0.05, chassisTop + cabinH + 1.4, h * 0.14);
        group.add(barBase, lL, lR);
      } else if (kind === 'taxi_cab' || kind === 'taxi') {
        const taxiSign = makeShadowMesh(
          new THREE.BoxGeometry(6.5, 3.6, 11),
          makeStdMat('#facc15', 0.3, 0.2),
          false,
          false
        );
        taxiSign.position.set(-w * 0.04, chassisTop + cabinH + 1.2, 0);
        group.add(taxiSign);
      } else if (kind === 'ev_sport') {
        const spoiler = makeShadowMesh(new THREE.BoxGeometry(5.5, 1.5, h - 1.4), accentMat);
        spoiler.position.set(-w * 0.44, chassisTop + 3.2, 0);
        const pL = makeShadowMesh(new THREE.BoxGeometry(2.5, 3.6, 1.5), darkMat);
        pL.position.set(-w * 0.44, chassisTop + 1.4, -6.5);
        const pR = pL.clone();
        pR.position.z = 6.5;
        group.add(spoiler, pL, pR);
      } else {
        const stripe = makeShadowMesh(new THREE.BoxGeometry(w * 0.42, 0.9, 3.2), accentMat, false, false);
        stripe.position.set(-w * 0.06, chassisTop + cabinH - 0.1, 0);
        group.add(stripe);
      }
    }

    // Headlights (+X front) & Taillights (-X rear)
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 4.2), headlightMat);
    hlL.position.set(w / 2 + 0.1, wheelR + chassisH * 0.45, -h * 0.28);
    const hlR = hlL.clone();
    hlR.position.z = h * 0.28;
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 4.2), taillightMat);
    tlL.position.set(-w / 2 - 0.1, wheelR + chassisH * 0.45, -h * 0.28);
    const tlR = tlL.clone();
    tlR.position.z = h * 0.28;
    group.add(hlL, hlR, tlL, tlR);
  }

  const tagSprite = new DynamicLabelSprite(384, 72, false);
  tagSprite.sprite.position.set(0, isBoat ? 32 : kind === 'bike' ? 36 : 33, 0);
  tagSprite.setVisible(false);
  group.add(tagSprite.sprite);

  return {
    group,
    tagSprite,
    kind,
    setBodyColor(hex: string) {
      if (hex === currentColor) return;
      currentColor = hex;
      bodyMat.color.set(hex);
    },
    setSiren(nowMs: number) {
      if (!sirenLeftMat || !sirenRightMat) return;
      const flash = Math.floor(nowMs / 200) % 2 === 0;
      if (kind === 'patrol_car' || kind === 'inspector_heli') {
        sirenLeftMat.color.set(flash ? '#ef4444' : '#2563eb');
        sirenRightMat.color.set(flash ? '#2563eb' : '#ef4444');
      } else if (kind === 'ambulance') {
        sirenLeftMat.color.set(flash ? '#ef4444' : '#38bdf8');
        sirenRightMat.color.set(flash ? '#38bdf8' : '#ef4444');
      } else if (kind === 'fire_truck') {
        sirenLeftMat.color.set(flash ? '#ef4444' : '#facc15');
        sirenRightMat.color.set(flash ? '#facc15' : '#ef4444');
      }
    },
    setWake(speed: number, nowMs: number) {
      if (!wakeGroup) return;
      const show = speed > 15;
      wakeGroup.visible = show;
      if (show) {
        const s = 0.85 + Math.sin(nowMs / 100) * 0.2;
        wakeGroup.scale.set(s, 1, 0.9 + Math.cos(nowMs / 110) * 0.12);
      }
    },
    setFlightState(altitudeY: number, speed: number, nowMs: number) {
      const airborne = altitudeY > 8;
      if (spinnerProp && (airborne || speed > 5)) {
        spinnerProp.rotation.x = (nowMs * 0.032) % (Math.PI * 2);
      }
      if (mainRotor) {
        const spinRate = airborne || speed > 4 ? 0.026 : 0.0025;
        mainRotor.rotation.y = (nowMs * spinRate) % (Math.PI * 2);
      }
      if (tailRotor && (airborne || speed > 4)) {
        tailRotor.rotation.z = (nowMs * 0.04) % (Math.PI * 2);
      }
      if (planeShadow) {
        planeShadow.visible = airborne;
        if (airborne) {
          planeShadow.position.y = Math.min(0, -altitudeY + 2.4);
          const sc = Math.max(0.55, 1.08 - altitudeY * 0.003);
          planeShadow.scale.set(sc * 1.15, sc, 1);
        }
      }
      if (heliSearchlight) {
        heliSearchlight.visible = airborne;
        if (airborne) {
          heliSearchlight.rotation.y = Math.sin(nowMs * 0.0025) * 0.28;
        }
      }
    },
    dispose() {
      tagSprite.dispose();
    },
  };
}

export interface Character3DHandle {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  animateWalk: (phase: number, facing: number) => void;
  setRidingPose: (isPedaling: boolean, speed: number, nowMs: number) => void;
  resetPose: () => void;
  dispose: () => void;
}

export function createCharacter3D(
  equipped: EquippedGear,
  career: CareerId
): Character3DHandle {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const careerDef = getCareerById(career);
  const outfitDef =
    equipped.outfit === 'uniform'
      ? { color: careerDef.style.coat, trim: careerDef.style.trim }
      : WARDROBE_ITEMS.outfit.find((o) => o.id === equipped.outfit) ?? {
          color: careerDef.style.coat,
          trim: careerDef.style.trim,
        };

  const coatMat = makeStdMat(outfitDef.color ?? '#d97706', 0.65);
  const trimMat = makeStdMat(outfitDef.trim ?? '#78350f', 0.65);
  const pantsMat = makeStdMat(careerDef.style.pants, 0.75);
  const skinMat = makeStdMat('#fde68a', 0.55);
  const darkMat = makeStdMat('#0f172a', 0.75);

  // Legs
  const leftLeg = makeShadowMesh(new THREE.BoxGeometry(5.5, 9, 5.5), pantsMat);
  leftLeg.position.set(-3.2, 4.5, 0);
  const rightLeg = makeShadowMesh(new THREE.BoxGeometry(5.5, 9, 5.5), pantsMat);
  rightLeg.position.set(3.2, 4.5, 0);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso coat
  const torso = makeShadowMesh(new THREE.BoxGeometry(14, 13, 10), coatMat);
  torso.position.set(0, 15.5, 0);
  const belt = makeShadowMesh(new THREE.BoxGeometry(14.5, 2.5, 10.5), trimMat, false, false);
  belt.position.set(0, 11.5, 0);
  bodyGroup.add(torso, belt);

  // Arms
  const leftArm = makeShadowMesh(new THREE.BoxGeometry(4.5, 11, 4.5), coatMat);
  leftArm.position.set(-9.5, 15.5, 0);
  const rightArm = makeShadowMesh(new THREE.BoxGeometry(4.5, 11, 4.5), coatMat);
  rightArm.position.set(9.5, 15.5, 0);
  bodyGroup.add(leftArm, rightArm);

  // Head + cute eyes
  const head = makeShadowMesh(new THREE.SphereGeometry(7.8, 16, 14), skinMat);
  head.position.set(0, 29, 0);
  bodyGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(1.15, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat);
  eyeL.position.set(-2.6, 29.8, 6.9);
  const eyeR = eyeL.clone();
  eyeR.position.x = 2.6;
  bodyGroup.add(eyeL, eyeR);

  // Cape / Scarf
  if (equipped.cape === 'scarf') {
    const scarf = makeShadowMesh(new THREE.TorusGeometry(6.8, 2.0, 8, 16), makeStdMat('#ef4444'));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 22, 0);
    bodyGroup.add(scarf);
  } else if (equipped.cape === 'redcape' || equipped.cape === 'starcape') {
    const capeMat = makeStdMat(equipped.cape === 'redcape' ? '#dc2626' : '#2563eb', 0.6);
    const cape = makeShadowMesh(new THREE.BoxGeometry(15, 15, 1.8), capeMat);
    cape.position.set(0, 14.5, -6.5);
    cape.rotation.x = 0.25;
    bodyGroup.add(cape);
  }

  // Hat (wardrobe or career default)
  if (equipped.hat === 'crown') {
    const crown = makeShadowMesh(new THREE.CylinderGeometry(6.2, 5.2, 5.2, 8), makeStdMat('#facc15', 0.25, 0.7));
    crown.position.set(0, 38.2, 0);
    bodyGroup.add(crown);
  } else if (equipped.hat === 'grad') {
    const cap = makeShadowMesh(new THREE.BoxGeometry(14, 1.5, 14), darkMat);
    cap.position.set(0, 36.8, 0);
    const base = makeShadowMesh(new THREE.CylinderGeometry(5.5, 6.5, 4, 10), darkMat);
    base.position.set(0, 35, 0);
    bodyGroup.add(cap, base);
  } else if (equipped.hat === 'panda') {
    const dome = makeShadowMesh(new THREE.SphereGeometry(8.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), makeStdMat('#ffffff'));
    dome.position.set(0, 30, 0);
    const earL = makeShadowMesh(new THREE.SphereGeometry(2.8, 10, 10), darkMat);
    earL.position.set(-6.5, 37, 0);
    const earR = earL.clone();
    earR.position.x = 6.5;
    bodyGroup.add(dome, earL, earR);
  } else if (equipped.hat === 'cap') {
    const dome = makeShadowMesh(new THREE.SphereGeometry(8.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), makeStdMat('#2563eb'));
    dome.position.set(0, 30, 0);
    const visor = makeShadowMesh(new THREE.BoxGeometry(10, 1.4, 7), makeStdMat('#1d4ed8'));
    visor.position.set(0, 32, 6.5);
    bodyGroup.add(dome, visor);
  } else if (equipped.hat === 'detective') {
    // Career-specific iconic headgear!
    if (career === 'police') {
      const top = makeShadowMesh(new THREE.CylinderGeometry(8.2, 7.2, 4.5, 14), makeStdMat('#1e3a8a'));
      top.position.set(0, 36.2, 0);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 1), makeStdMat('#facc15', 0.2, 0.8));
      badge.position.set(0, 36.4, 7.6);
      const brim = makeShadowMesh(new THREE.BoxGeometry(11, 1.2, 5.5), darkMat);
      brim.position.set(0, 33.8, 5.8);
      bodyGroup.add(top, badge, brim);
    } else if (career === 'firefighter') {
      const helmet = makeShadowMesh(new THREE.SphereGeometry(8.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), makeStdMat('#dc2626'));
      helmet.position.set(0, 30.2, 0);
      const stripe = makeShadowMesh(new THREE.BoxGeometry(3.2, 2.8, 15), makeStdMat('#facc15'));
      stripe.position.set(0, 37.2, 0);
      bodyGroup.add(helmet, stripe);
    } else if (career === 'chef') {
      const toque = makeShadowMesh(new THREE.CylinderGeometry(6.8, 6.2, 9, 12), makeStdMat('#ffffff'));
      toque.position.set(0, 38.5, 0);
      bodyGroup.add(toque);
    } else if (career === 'pilot') {
      const top = makeShadowMesh(new THREE.CylinderGeometry(8.5, 7, 4, 14), makeStdMat('#1e1b4b'));
      top.position.set(0, 36, 0);
      const gold = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2, 1), makeStdMat('#facc15', 0.2, 0.8));
      gold.position.set(0, 36.4, 7.7);
      bodyGroup.add(top, gold);
    } else {
      // Classic detective hat!
      const brim = makeShadowMesh(new THREE.CylinderGeometry(10.5, 10.5, 1.6, 16), trimMat);
      brim.position.set(0, 34, 0);
      const crown = makeShadowMesh(new THREE.CylinderGeometry(6.2, 7.4, 5.8, 14), coatMat);
      crown.position.set(0, 37.2, 0);
      bodyGroup.add(brim, crown);
    }
  } else {
    const hair = makeShadowMesh(new THREE.SphereGeometry(8.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), makeStdMat('#451a03'));
    hair.position.set(0, 29.8, 0);
    bodyGroup.add(hair);
  }

  // Accessories
  if (equipped.acc === 'shades') {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3, 2.2), darkMat);
    shades.position.set(0, 29.8, 6.8);
    bodyGroup.add(shades);
  } else if (equipped.acc === 'mag') {
    const handle = makeShadowMesh(new THREE.CylinderGeometry(0.9, 0.9, 8, 8), makeStdMat('#92400e'));
    handle.position.set(11.5, 18, 4.5);
    handle.rotation.z = -0.35;
    const ring = makeShadowMesh(new THREE.TorusGeometry(3.5, 0.9, 8, 14), makeStdMat('#facc15', 0.25, 0.75));
    ring.position.set(13, 22, 4.5);
    bodyGroup.add(handle, ring);
  } else if (equipped.acc === 'wand') {
    const stick = makeShadowMesh(new THREE.CylinderGeometry(0.8, 0.8, 12, 8), makeStdMat('#7c3aed'));
    stick.position.set(11.5, 19, 3.5);
    stick.rotation.z = -0.3;
    const star = makeShadowMesh(new THREE.OctahedronGeometry(3.2), makeStdMat('#fde047', 0.2, 0.8));
    star.position.set(13.5, 25, 3.5);
    bodyGroup.add(stick, star);
  }

  return {
    group,
    bodyGroup,
    animateWalk(phase: number, facing: number) {
      bodyGroup.rotation.x = 0;
      const swing = Math.sin(phase) * 0.55;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.7;
      rightArm.rotation.x = swing * 0.7;
      bodyGroup.position.y = Math.abs(Math.sin(phase)) * 2.2;
      bodyGroup.rotation.y = facing >= 0 ? 0.32 : -0.32;
    },
    setRidingPose(isPedaling: boolean, speed: number, nowMs: number) {
      // Lean forward holding handlebars, legs bent/pedaling when moving!
      bodyGroup.rotation.y = 0;
      bodyGroup.rotation.x = 0.24;
      bodyGroup.position.y = speed > 15 ? Math.sin(nowMs / 95) * 0.9 : 0;
      leftArm.rotation.x = -0.95;
      rightArm.rotation.x = -0.95;
      if (isPedaling && speed > 12) {
        const p = (nowMs / 130) * (0.6 + Math.min(1.6, speed / 220));
        leftLeg.rotation.x = -0.65 + Math.sin(p) * 0.45;
        rightLeg.rotation.x = -0.65 - Math.sin(p) * 0.45;
      } else {
        leftLeg.rotation.x = -0.58;
        rightLeg.rotation.x = -0.58;
      }
    },
    resetPose() {
      bodyGroup.rotation.x = 0;
      bodyGroup.position.y = 0;
      leftArm.rotation.x = 0;
      rightArm.rotation.x = 0;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
    },
    dispose() {},
  };
}

export interface Robber3DHandle {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  statusSprite: DynamicLabelSprite;
  animateWalk: (phase: number, isJailed: boolean) => void;
  dispose: () => void;
}

/**
 * STRICT RULE: NEVER attach or display "劫匪" text label on robbers!
 * Only shows countdown timer when jailed or cheeky taunt bubble when roaming.
 */
export function createRobber3D(): Robber3DHandle {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const darkMat = makeStdMat('#0f172a', 0.8);
  const whiteMat = makeStdMat('#f8fafc', 0.7);
  const skinMat = makeStdMat('#fde68a', 0.6);

  const leftLeg = makeShadowMesh(new THREE.BoxGeometry(5, 8.5, 5), darkMat);
  leftLeg.position.set(-3, 4.25, 0);
  const rightLeg = makeShadowMesh(new THREE.BoxGeometry(5, 8.5, 5), darkMat);
  rightLeg.position.set(3, 4.25, 0);
  bodyGroup.add(leftLeg, rightLeg);

  // Classic black-and-white horizontal striped burglar shirt
  for (let i = 0; i < 4; i++) {
    const stripe = makeShadowMesh(
      new THREE.BoxGeometry(14.5, 3.2, 10.5),
      i % 2 === 0 ? whiteMat : darkMat
    );
    stripe.position.set(0, 10.5 + i * 3.2, 0);
    bodyGroup.add(stripe);
  }

  const head = makeShadowMesh(new THREE.SphereGeometry(7.6, 14, 12), skinMat);
  head.position.set(0, 29, 0);
  bodyGroup.add(head);

  // Black eye mask + white eyes
  const mask = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4, 3.6), darkMat);
  mask.position.set(0, 29.8, 6.2);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), eyeMat);
  eL.position.set(-2.6, 29.8, 7.9);
  const eR = eL.clone();
  eR.position.x = 2.6;
  bodyGroup.add(mask, eL, eR);

  // Dark knit beanie
  const beanie = makeShadowMesh(
    new THREE.SphereGeometry(8.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    makeStdMat('#1e293b', 0.85)
  );
  beanie.position.set(0, 30.8, 0);
  bodyGroup.add(beanie);

  const statusSprite = new DynamicLabelSprite(384, 72, false);
  statusSprite.sprite.position.set(0, 48, 0);
  statusSprite.setVisible(false);
  group.add(statusSprite.sprite);

  return {
    group,
    bodyGroup,
    statusSprite,
    animateWalk(phase: number, isJailed: boolean) {
      const swing = isJailed ? 0 : Math.sin(phase) * 0.6;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      bodyGroup.position.y = isJailed ? 0 : Math.abs(Math.sin(phase)) * 2.5;
    },
    dispose() {
      statusSprite.dispose();
    },
  };
}

export interface Pedestrian3DHandle {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  bubbleSprite: DynamicLabelSprite;
  dispose: () => void;
}

export function createPedestrian3D(shirtColor: string, hairColor: string): Pedestrian3DHandle {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const legs = makeShadowMesh(new THREE.BoxGeometry(8.5, 7.5, 5.5), makeStdMat('#334155'));
  legs.position.set(0, 3.75, 0);
  const shirt = makeShadowMesh(new THREE.BoxGeometry(11, 10, 8), makeStdMat(shirtColor));
  shirt.position.set(0, 12.5, 0);
  const head = makeShadowMesh(new THREE.SphereGeometry(5.8, 12, 10), makeStdMat('#fde68a'));
  head.position.set(0, 22, 0);
  const hair = makeShadowMesh(
    new THREE.SphereGeometry(6.1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    makeStdMat(hairColor)
  );
  hair.position.set(0, 23, 0);
  bodyGroup.add(legs, shirt, head, hair);

  const bubbleSprite = new DynamicLabelSprite(384, 72, false);
  bubbleSprite.sprite.position.set(0, 39, 0);
  bubbleSprite.setVisible(false);
  group.add(bubbleSprite.sprite);

  return {
    group,
    bodyGroup,
    bubbleSprite,
    dispose() {
      bubbleSprite.dispose();
    },
  };
}

export interface Npc3DHandle {
  group: THREE.Group;
  bangGroup: THREE.Group;
}

export function createNpc3D(npc: CityNpcDef): Npc3DHandle {
  const group = new THREE.Group();

  // Glowing pedestal ring
  const ringMat = new THREE.MeshBasicMaterial({ color: npc.shirtColor });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(18, 2.2, 8, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 3.2;
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(17.5, 24),
    new THREE.MeshBasicMaterial({ color: '#fef3c7' })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 3.0;
  group.add(ring, pad);

  // Stylized figure
  const body = makeShadowMesh(new THREE.CylinderGeometry(7.5, 9, 16, 12), makeStdMat(npc.shirtColor));
  body.position.set(0, 11, 0);
  const head = makeShadowMesh(new THREE.SphereGeometry(7.2, 14, 12), makeStdMat('#fde68a'));
  head.position.set(0, 25, 0);
  group.add(body, head);

  // Icon badge floating on front/above
  const rolePlane = createSignPlane(
    `npc_role_${npc.id}`,
    {
      text: `${npc.icon} ${npc.role}`,
      bgColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: npc.shirtColor,
      textColor: '#ffffff',
      width: 320,
      height: 76,
      fontSize: 34,
      borderWidth: 6,
    },
    52,
    13,
    false
  );
  const roleSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: (rolePlane.material as THREE.MeshBasicMaterial).map,
      transparent: true,
      depthTest: false,
    })
  );
  roleSprite.scale.set(62, 16, 1);
  roleSprite.position.set(0, 42, 0);
  roleSprite.renderOrder = 11;
  group.add(roleSprite);

  // Bouncing red exclamation orb
  const bangGroup = new THREE.Group();
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(7.5, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#ef4444' })
  );
  const bangTex = createSignPlane(
    'npc_bang',
    {
      text: '!',
      textColor: '#ffffff',
      transparentBg: true,
      width: 96,
      height: 96,
      fontSize: 74,
    },
    10,
    10,
    false
  );
  const bangSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: (bangTex.material as THREE.MeshBasicMaterial).map,
      transparent: true,
      depthTest: false,
    })
  );
  bangSprite.scale.set(13, 13, 1);
  bangSprite.renderOrder = 14;
  bangGroup.add(orb, bangSprite);
  bangGroup.position.set(0, 58, 0);
  group.add(bangGroup);

  group.position.set(npc.x, 0, npc.y);
  return { group, bangGroup };
}

export interface Airplane3DHandle {
  group: THREE.Group;
  planeMesh: THREE.Group;
  shadowMesh: THREE.Mesh;
  labelSprite: DynamicLabelSprite;
  dispose: () => void;
}

export function createAirplane3D(): Airplane3DHandle {
  const group = new THREE.Group();
  const planeMesh = new THREE.Group();
  group.add(planeMesh);

  const whiteMat = makeStdMat('#ffffff', 0.35, 0.25);
  const blueMat = makeStdMat('#0284c7', 0.35, 0.3);
  const glassMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

  // Fuselage along +X
  const body = makeShadowMesh(new THREE.CylinderGeometry(8.5, 8.5, 58, 16), whiteMat);
  body.rotation.z = Math.PI / 2;
  const nose = makeShadowMesh(new THREE.ConeGeometry(8.5, 18, 16), whiteMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(38, 0, 0);
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(10, 5.5, 11), glassMat);
  cockpit.position.set(27, 4.5, 0);
  planeMesh.add(body, nose, cockpit);

  // Swept main wings
  const wing = makeShadowMesh(new THREE.BoxGeometry(18, 2.2, 86), makeStdMat('#e0f2fe', 0.35, 0.25));
  wing.position.set(2, -1, 0);
  planeMesh.add(wing);

  // Tail wing + vertical stabilizer
  const tailWing = makeShadowMesh(new THREE.BoxGeometry(11, 1.8, 34), blueMat);
  tailWing.position.set(-25, 1, 0);
  const tailFin = makeShadowMesh(new THREE.BoxGeometry(14, 18, 2.5), blueMat);
  tailFin.position.set(-25, 9, 0);
  planeMesh.add(tailWing, tailFin);

  // Ground shadow disc
  const shadowMesh = new THREE.Mesh(
    new THREE.CircleGeometry(34, 24),
    new THREE.MeshBasicMaterial({
      color: '#0f172a',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 2.6;
  group.add(shadowMesh);

  const labelSprite = new DynamicLabelSprite(384, 72, false);
  labelSprite.setVisible(false);
  group.add(labelSprite.sprite);

  group.visible = false;
  return {
    group,
    planeMesh,
    shadowMesh,
    labelSprite,
    dispose() {
      labelSprite.dispose();
    },
  };
}

export function createQuizShield3D(): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(32, 20, 16),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    })
  );
  sphere.position.y = 18;
  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(33, 1),
    new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      wireframe: true,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  wire.position.y = 18;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(36, 2.2, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#fde047' })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 16;

  const badge = new DynamicLabelSprite(320, 68, false);
  badge.update('🛡️ 思考保護罩', '#0c4a6e', '#7dd3fc', '#e0f2fe', 68, 16);
  badge.sprite.position.set(0, 58, 0);

  group.add(sphere, wire, ring, badge.sprite);
  group.visible = false;
  return { group, ring };
}

export function createGuideArrow3D(): { group: THREE.Group; arrow: THREE.Mesh; label: DynamicLabelSprite } {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(18, 0);
  shape.lineTo(-10, -12);
  shape.lineTo(-4, 0);
  shape.lineTo(-10, 12);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 4.5, bevelEnabled: true, bevelSize: 1, bevelThickness: 1 });
  geo.rotateX(Math.PI / 2);
  const arrow = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#d97706',
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
  );
  arrow.position.y = 18;
  group.add(arrow);

  const label = new DynamicLabelSprite(320, 64, false);
  label.sprite.position.set(0, 34, 0);
  group.add(label.sprite);

  group.visible = false;
  return { group, arrow, label };
}

export function createPet3D(petId: import('../types/game').PetId): THREE.Group {
  const g = new THREE.Group();
  const bodyColor =
    petId === 'shiba'
      ? '#d97706'
      : petId === 'cat'
        ? '#f59e0b'
        : petId === 'parrot'
          ? '#10b981'
          : '#06b6d4';
  const accentColor =
    petId === 'shiba'
      ? '#fef3c7'
      : petId === 'cat'
        ? '#78350f'
        : petId === 'parrot'
          ? '#facc15'
          : '#fde047';
  const mat = makeStdMat(bodyColor, 0.55);
  const accMat = makeStdMat(accentColor, 0.5);
  const eyeMat = makeStdMat('#0f172a', 0.6);

  if (petId === 'parrot') {
    const body = makeShadowMesh(new THREE.SphereGeometry(5.5, 10, 10), mat);
    body.position.y = 14;
    const beak = makeShadowMesh(new THREE.ConeGeometry(2.1, 4.5, 6), accMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(5.8, 15, 0);
    const wingL = makeShadowMesh(new THREE.BoxGeometry(6, 2, 7), accMat);
    wingL.position.set(-1, 14, 5.5);
    const wingR = wingL.clone();
    wingR.position.z = -5.5;
    g.add(body, beak, wingL, wingR);
  } else {
    const torso = makeShadowMesh(
      new THREE.BoxGeometry(petId === 'mini_dino' ? 14 : 11, 7.5, 7.5),
      mat
    );
    torso.position.y = 7.5;
    const head = makeShadowMesh(new THREE.BoxGeometry(8, 7.2, 7.6), mat);
    head.position.set(6, 12.5, 0);
    const earL = makeShadowMesh(new THREE.ConeGeometry(2.2, 4.2, 4), accMat);
    earL.position.set(5.2, 17.5, 2.5);
    const earR = earL.clone();
    earR.position.z = -2.5;
    const tail = makeShadowMesh(new THREE.BoxGeometry(6, 2.4, 2.4), accMat);
    tail.position.set(-8, 10, 0);
    tail.rotation.z = 0.5;
    const eL = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 6), eyeMat);
    eL.position.set(10, 13.5, 2.2);
    const eR = eL.clone();
    eR.position.z = -2.2;
    g.add(torso, head, earL, earR, tail, eL, eR);
  }
  return g;
}

export function createSpecialNpc3D(kind: import('../types/game').SpecialNpcKind, color: string): THREE.Group {
  const g = new THREE.Group();
  const mat = makeStdMat(color, 0.6);
  const darkMat = makeStdMat('#0f172a', 0.7);
  const skinMat = makeStdMat('#fde68a', 0.55);

  if (kind === 'stray_pet') {
    const body = makeShadowMesh(new THREE.BoxGeometry(11, 7, 7), mat);
    body.position.y = 6.5;
    const head = makeShadowMesh(new THREE.SphereGeometry(4.5, 10, 10), mat);
    head.position.set(6, 10, 0);
    g.add(body, head);
    return g;
  }

  // Humanoid NPC
  const body = makeShadowMesh(new THREE.BoxGeometry(12, 14, 9), mat);
  body.position.y = 12;
  const head = makeShadowMesh(new THREE.SphereGeometry(6.2, 12, 10), skinMat);
  head.position.y = 25;
  const hat = makeShadowMesh(new THREE.CylinderGeometry(6.8, 6.8, 3, 10), darkMat);
  hat.position.y = 30.5;
  g.add(body, head, hat);

  if (kind === 'road_worker') {
    const coneMat = makeStdMat('#f97316', 0.5);
    for (const ox of [-22, 22]) {
      const cone = makeShadowMesh(new THREE.ConeGeometry(5, 12, 8), coneMat);
      cone.position.set(ox, 6, 16);
      g.add(cone);
    }
  } else if (kind === 'street_vendor') {
    const cart = makeShadowMesh(new THREE.BoxGeometry(24, 15, 16), makeStdMat('#ef4444', 0.45));
    cart.position.set(0, 9, 14);
    const canopy = makeShadowMesh(new THREE.BoxGeometry(28, 3, 20), makeStdMat('#fef08a', 0.5));
    canopy.position.set(0, 26, 14);
    g.add(cart, canopy);
  }
  return g;
}
