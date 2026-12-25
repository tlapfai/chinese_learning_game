import centralTowerImgUrl from '../assets/central_tower.png';
import cotaiResortImgUrl from '../assets/cotai_resort.png';
import cultureMuseumImgUrl from '../assets/culture_museum.png';
import fruitMarketImgUrl from '../assets/fruit_market.png';
import hkAirportImgUrl from '../assets/hk_airport.png';
import hkSchoolImgUrl from '../assets/hk_school.png';
import langhamPlaceImgUrl from '../assets/langham_place.png';
import macauScienceImgUrl from '../assets/macau_science.png';
import peakTowerImgUrl from '../assets/peak_tower.png';
import ruinsOfStPaulImgUrl from '../assets/ruins_of_st_paul.png';
import taiOStiltImgUrl from '../assets/tai_o_stilt.png';
import wishingTreeImgUrl from '../assets/wishing_tree.png';

export type LandmarkPlazaTheme =
  | 'macau_stone'
  | 'hk_granite'
  | 'campus_court'
  | 'garden_stone'
  | 'airport_apron'
  | 'timber_deck';

export type LandmarkFlankStyle = 'hedges' | 'lanterns' | 'bollards' | 'none';
export type LandmarkRearStyle = 'ruins' | 'low_curb' | 'none';

export interface LandmarkArtDef {
  buildingId: string;
  cacheKey: string;
  imageUrl: string;
  /** Default aspect ratio (naturalHeight / naturalWidth) prior to image load */
  defaultAspect: number;
  /** World width of the illustrated facade plane */
  facadeW: number;
  /** Gentle backward X tilt (radians, negative tilts north away from south camera) */
  tiltRad: number;
  /** Extra plaza width/depth margin beyond building footprint */
  plazaPadW: number;
  plazaPadH: number;
  plazaTheme: LandmarkPlazaTheme;
  flankStyle: LandmarkFlankStyle;
  rearStyle: LandmarkRearStyle;
  /** Which plaza side to mount the heritage signpost pole (default: 'right') */
  signSide?: 'left' | 'right';
  /** Signpost offset from chosen side edge (positive = outward) */
  signPostOffsetX: number;
  signPostOffsetZ: number;
  signScaleW: number;
  signScaleH: number;
  signBorderColor: string;
  /** Tint & subtle warm night glow */
  tintColor?: string;
  emissiveColor?: string;
  emissiveIntensity?: number;
  /** Minimap drawImage icon width multiplier */
  minimapScale: number;
}

export const LANDMARK_ART_LIST: LandmarkArtDef[] = [
  // ================= 九龍校園區（起點地標） =================
  {
    buildingId: 'school',
    cacheKey: 'landmark_hk_school',
    imageUrl: hkSchoolImgUrl,
    defaultAspect: 308 / 640,
    facadeW: 256,
    tiltRad: -0.36,
    plazaPadW: 16,
    plazaPadH: 10,
    plazaTheme: 'campus_court',
    flankStyle: 'hedges',
    rearStyle: 'low_curb',
    signSide: 'right',
    signPostOffsetX: -24,
    signPostOffsetZ: 8,
    signScaleW: 96,
    signScaleH: 28,
    signBorderColor: '#fde68a',
    tintColor: '#fffdf7',
    emissiveColor: '#453014',
    emissiveIntensity: 0.14,
    minimapScale: 2.0,
  },
  {
    buildingId: 'langham_mall',
    cacheKey: 'landmark_langham_place',
    imageUrl: langhamPlaceImgUrl,
    defaultAspect: 598 / 640,
    facadeW: 184,
    tiltRad: -0.38,
    plazaPadW: 24,
    plazaPadH: 20,
    plazaTheme: 'hk_granite',
    flankStyle: 'bollards',
    rearStyle: 'low_curb',
    signSide: 'left',
    signPostOffsetX: 4,
    signPostOffsetZ: -16,
    signScaleW: 92,
    signScaleH: 25,
    signBorderColor: '#bae6fd',
    tintColor: '#ffffff',
    emissiveColor: '#1e3a5f',
    emissiveIntensity: 0.18,
    minimapScale: 1.9,
  },

  // ================= 旺角商店街 =================
  {
    buildingId: 'fruit_stand',
    cacheKey: 'landmark_fruit_market',
    imageUrl: fruitMarketImgUrl,
    defaultAspect: 422 / 640,
    facadeW: 206,
    tiltRad: -0.36,
    plazaPadW: 22,
    plazaPadH: 20,
    plazaTheme: 'hk_granite',
    flankStyle: 'none',
    rearStyle: 'low_curb',
    signPostOffsetX: 10,
    signPostOffsetZ: -20,
    signScaleW: 94,
    signScaleH: 26,
    signBorderColor: '#fde047',
    tintColor: '#fffcf5',
    emissiveColor: '#422c12',
    emissiveIntensity: 0.14,
    minimapScale: 1.9,
  },

  // ================= 港島中環與山頂 =================
  {
    buildingId: 'central_tower',
    cacheKey: 'landmark_central_tower',
    imageUrl: centralTowerImgUrl,
    defaultAspect: 640 / 407,
    facadeW: 124,
    tiltRad: -0.38,
    plazaPadW: 26,
    plazaPadH: 24,
    plazaTheme: 'hk_granite',
    flankStyle: 'bollards',
    rearStyle: 'low_curb',
    signPostOffsetX: 12,
    signPostOffsetZ: -20,
    signScaleW: 100,
    signScaleH: 26,
    signBorderColor: '#6ee7b7',
    tintColor: '#ffffff',
    emissiveColor: '#144038',
    emissiveIntensity: 0.16,
    minimapScale: 1.9,
  },
  {
    buildingId: 'peak_lookout',
    cacheKey: 'landmark_peak_tower',
    imageUrl: peakTowerImgUrl,
    defaultAspect: 631 / 640,
    facadeW: 174,
    tiltRad: -0.38,
    plazaPadW: 28,
    plazaPadH: 24,
    plazaTheme: 'hk_granite',
    flankStyle: 'hedges',
    rearStyle: 'low_curb',
    signPostOffsetX: 12,
    signPostOffsetZ: -20,
    signScaleW: 98,
    signScaleH: 26,
    signBorderColor: '#fde68a',
    tintColor: '#ffffff',
    emissiveColor: '#3a2d1d',
    emissiveIntensity: 0.15,
    minimapScale: 2.1,
  },

  // ================= 青衣島 =================
  {
    buildingId: 'culture_museum',
    cacheKey: 'landmark_culture_museum',
    imageUrl: cultureMuseumImgUrl,
    defaultAspect: 489 / 640,
    facadeW: 208,
    tiltRad: -0.37,
    plazaPadW: 28,
    plazaPadH: 24,
    plazaTheme: 'garden_stone',
    flankStyle: 'lanterns',
    rearStyle: 'low_curb',
    signPostOffsetX: 12,
    signPostOffsetZ: -20,
    signScaleW: 102,
    signScaleH: 26,
    signBorderColor: '#fde047',
    tintColor: '#fffcf5',
    emissiveColor: '#4a2010',
    emissiveIntensity: 0.15,
    minimapScale: 2.0,
  },

  // ================= 新界郊野 =================
  {
    buildingId: 'taipo_tree',
    cacheKey: 'landmark_wishing_tree',
    imageUrl: wishingTreeImgUrl,
    defaultAspect: 624 / 640,
    facadeW: 184,
    tiltRad: -0.38,
    plazaPadW: 30,
    plazaPadH: 26,
    plazaTheme: 'garden_stone',
    flankStyle: 'lanterns',
    rearStyle: 'none',
    signPostOffsetX: 12,
    signPostOffsetZ: -20,
    signScaleW: 104,
    signScaleH: 26,
    signBorderColor: '#fde047',
    tintColor: '#fffdf7',
    emissiveColor: '#3f2a10',
    emissiveIntensity: 0.14,
    minimapScale: 2.1,
  },

  // ================= 大嶼山與大澳 =================
  {
    buildingId: 'airport_island',
    cacheKey: 'landmark_hk_airport',
    imageUrl: hkAirportImgUrl,
    defaultAspect: 299 / 640,
    facadeW: 348,
    tiltRad: -0.36,
    plazaPadW: 36,
    plazaPadH: 28,
    plazaTheme: 'airport_apron',
    flankStyle: 'bollards',
    rearStyle: 'none',
    signPostOffsetX: 14,
    signPostOffsetZ: -22,
    signScaleW: 100,
    signScaleH: 26,
    signBorderColor: '#7dd3fc',
    tintColor: '#ffffff',
    emissiveColor: '#1e3a5f',
    emissiveIntensity: 0.18,
    minimapScale: 2.0,
  },
  {
    buildingId: 'taio_seafood',
    cacheKey: 'landmark_tai_o_stilt',
    imageUrl: taiOStiltImgUrl,
    defaultAspect: 401 / 640,
    facadeW: 222,
    tiltRad: -0.36,
    plazaPadW: 28,
    plazaPadH: 24,
    plazaTheme: 'timber_deck',
    flankStyle: 'none',
    rearStyle: 'none',
    signPostOffsetX: 12,
    signPostOffsetZ: -20,
    signScaleW: 96,
    signScaleH: 26,
    signBorderColor: '#fed7aa',
    tintColor: '#fffcf7',
    emissiveColor: '#452814',
    emissiveIntensity: 0.15,
    minimapScale: 2.0,
  },

  // ================= 澳門半島與路氹城 =================
  {
    buildingId: 'ruins_st_paul',
    cacheKey: 'landmark_ruins_of_st_paul',
    imageUrl: ruinsOfStPaulImgUrl,
    defaultAspect: 768 / 659,
    facadeW: 158,
    tiltRad: -0.38,
    plazaPadW: 34,
    plazaPadH: 30,
    plazaTheme: 'macau_stone',
    flankStyle: 'hedges',
    rearStyle: 'ruins',
    signPostOffsetX: 12,
    signPostOffsetZ: -24,
    signScaleW: 96,
    signScaleH: 26,
    signBorderColor: '#fde68a',
    tintColor: '#fffaf0',
    emissiveColor: '#4a3316',
    emissiveIntensity: 0.14,
    minimapScale: 2.2,
  },
  {
    buildingId: 'cotai_resort',
    cacheKey: 'landmark_cotai_resort',
    imageUrl: cotaiResortImgUrl,
    defaultAspect: 511 / 640,
    facadeW: 244,
    tiltRad: -0.38,
    plazaPadW: 34,
    plazaPadH: 28,
    plazaTheme: 'macau_stone',
    flankStyle: 'hedges',
    rearStyle: 'low_curb',
    signPostOffsetX: 12,
    signPostOffsetZ: -22,
    signScaleW: 104,
    signScaleH: 26,
    signBorderColor: '#fde047',
    tintColor: '#fffdf5',
    emissiveColor: '#523812',
    emissiveIntensity: 0.18,
    minimapScale: 2.1,
  },
  {
    buildingId: 'macau_science',
    cacheKey: 'landmark_macau_science',
    imageUrl: macauScienceImgUrl,
    defaultAspect: 568 / 640,
    facadeW: 194,
    tiltRad: -0.38,
    plazaPadW: 28,
    plazaPadH: 24,
    plazaTheme: 'hk_granite',
    flankStyle: 'bollards',
    rearStyle: 'none',
    signPostOffsetX: 12,
    signPostOffsetZ: -20,
    signScaleW: 102,
    signScaleH: 26,
    signBorderColor: '#7dd3fc',
    tintColor: '#ffffff',
    emissiveColor: '#1e3a5f',
    emissiveIntensity: 0.16,
    minimapScale: 2.0,
  },
];

export const LANDMARK_ART_MAP: Record<string, LandmarkArtDef> = Object.fromEntries(
  LANDMARK_ART_LIST.map((item) => [item.buildingId, item])
);
