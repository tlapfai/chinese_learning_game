export type CanadaProvinceCode =
  | 'ON'
  | 'QC'
  | 'BC'
  | 'AB'
  | 'MB'
  | 'SK'
  | 'NS'
  | 'NB'
  | 'NL'
  | 'PE'
  | 'YT'
  | 'NT'
  | 'NU';

export interface CanadaProvinceDef {
  code: CanadaProvinceCode;
  name: string;
  zhName: string;
  kind: 'Province' | 'Territory';
}

export const CANADA_PROVINCES: CanadaProvinceDef[] = [
  { code: 'ON', name: 'Ontario', zhName: '安大略省', kind: 'Province' },
  { code: 'QC', name: 'Quebec', zhName: '魁北克省', kind: 'Province' },
  { code: 'BC', name: 'British Columbia', zhName: '卑詩省', kind: 'Province' },
  { code: 'AB', name: 'Alberta', zhName: '亞伯達省', kind: 'Province' },
  { code: 'MB', name: 'Manitoba', zhName: '曼尼托巴省', kind: 'Province' },
  { code: 'SK', name: 'Saskatchewan', zhName: '沙省', kind: 'Province' },
  { code: 'NS', name: 'Nova Scotia', zhName: '新斯科舍省', kind: 'Province' },
  { code: 'NB', name: 'New Brunswick', zhName: '紐賓士域省', kind: 'Province' },
  { code: 'NL', name: 'Newfoundland and Labrador', zhName: '紐芬蘭與拉布拉多省', kind: 'Province' },
  { code: 'PE', name: 'Prince Edward Island', zhName: '愛德華王子島省', kind: 'Province' },
  { code: 'YT', name: 'Yukon', zhName: '育空地區', kind: 'Territory' },
  { code: 'NT', name: 'Northwest Territories', zhName: '西北地區', kind: 'Territory' },
  { code: 'NU', name: 'Nunavut', zhName: '努納福特地區', kind: 'Territory' },
];

export interface CanadaCityEntry {
  city: string;
  province: CanadaProvinceCode;
  regionTag: 'GTA' | 'Major';
  hint?: string;
}

/**
 * Comprehensive Canadian Cities Bank:
 * - Most Greater Toronto Area (GTA) municipalities (24 cities & towns -> Ontario)
 * - Major cities & capitals across all 10 Provinces & 3 Territories
 */
export const CANADA_CITIES: CanadaCityEntry[] = [
  // ===== Greater Toronto Area (GTA -> Ontario) =====
  { city: 'Toronto', province: 'ON', regionTag: 'GTA', hint: 'Capital of Ontario & home to the CN Tower' },
  { city: 'Mississauga', province: 'ON', regionTag: 'GTA', hint: 'Major GTA city just west of Toronto' },
  { city: 'Brampton', province: 'ON', regionTag: 'GTA', hint: 'Peel Region city in the GTA' },
  { city: 'Markham', province: 'ON', regionTag: 'GTA', hint: 'York Region tech hub in the GTA' },
  { city: 'Vaughan', province: 'ON', regionTag: 'GTA', hint: 'GTA city north of Toronto' },
  { city: 'Richmond Hill', province: 'ON', regionTag: 'GTA', hint: 'York Region city in the GTA' },
  { city: 'Oakville', province: 'ON', regionTag: 'GTA', hint: 'Halton Region lakeside town in the GTA' },
  { city: 'Burlington', province: 'ON', regionTag: 'GTA', hint: 'Western gateway of the GTA on Lake Ontario' },
  { city: 'Ajax', province: 'ON', regionTag: 'GTA', hint: 'Durham Region town east of Toronto' },
  { city: 'Pickering', province: 'ON', regionTag: 'GTA', hint: 'Durham Region city right east of Scarborough' },
  { city: 'Whitby', province: 'ON', regionTag: 'GTA', hint: 'Durham Region town in the eastern GTA' },
  { city: 'Oshawa', province: 'ON', regionTag: 'GTA', hint: 'Largest city in Durham Region (eastern GTA)' },
  { city: 'Aurora', province: 'ON', regionTag: 'GTA', hint: 'York Region town north of Richmond Hill' },
  { city: 'Newmarket', province: 'ON', regionTag: 'GTA', hint: 'Regional seat of York Region in the GTA' },
  { city: 'Milton', province: 'ON', regionTag: 'GTA', hint: 'Fast-growing Halton Region town in the GTA' },
  { city: 'Caledon', province: 'ON', regionTag: 'GTA', hint: 'Northern Peel Region town in the GTA' },
  { city: 'Whitchurch-Stouffville', province: 'ON', regionTag: 'GTA', hint: 'York Region town east of Richmond Hill' },
  { city: 'King City', province: 'ON', regionTag: 'GTA', hint: 'York Region community in the GTA' },
  { city: 'Georgina', province: 'ON', regionTag: 'GTA', hint: 'Northern York Region town on Lake Simcoe' },
  { city: 'East Gwillimbury', province: 'ON', regionTag: 'GTA', hint: 'York Region town north of Newmarket' },
  { city: 'Halton Hills', province: 'ON', regionTag: 'GTA', hint: 'Halton Region town including Georgetown & Acton' },
  { city: 'Clarington', province: 'ON', regionTag: 'GTA', hint: 'Eastern Durham Region municipality in the GTA' },
  { city: 'Uxbridge', province: 'ON', regionTag: 'GTA', hint: 'Trail Capital of Canada in Durham Region (GTA)' },
  { city: 'Scugog', province: 'ON', regionTag: 'GTA', hint: 'Durham Region township including Port Perry (GTA)' },

  // ===== Ontario (Other Major Cities) =====
  { city: 'Ottawa', province: 'ON', regionTag: 'Major', hint: 'National capital of Canada' },
  { city: 'Hamilton', province: 'ON', regionTag: 'Major', hint: 'City of Waterfalls at the western tip of Lake Ontario' },
  { city: 'London', province: 'ON', regionTag: 'Major', hint: 'The Forest City in Southwestern Ontario' },
  { city: 'Kitchener', province: 'ON', regionTag: 'Major', hint: 'Twin city with Waterloo' },
  { city: 'Waterloo', province: 'ON', regionTag: 'Major', hint: 'Famous university & technology city' },
  { city: 'Windsor', province: 'ON', regionTag: 'Major', hint: 'Southernmost city in Canada across from Detroit' },
  { city: 'Kingston', province: 'ON', regionTag: 'Major', hint: 'The Limestone City on Lake Ontario' },
  { city: 'Guelph', province: 'ON', regionTag: 'Major', hint: 'The Royal City west of the GTA' },
  { city: 'Barrie', province: 'ON', regionTag: 'Major', hint: 'City on Kempenfelt Bay (Lake Simcoe)' },
  { city: 'Niagara Falls', province: 'ON', regionTag: 'Major', hint: 'Famous waterfall city on the Niagara River' },
  { city: 'Sudbury', province: 'ON', regionTag: 'Major', hint: 'Home of the Big Nickel in Northern Ontario' },
  { city: 'Thunder Bay', province: 'ON', regionTag: 'Major', hint: 'Port city on Lake Superior' },

  // ===== Quebec =====
  { city: 'Montreal', province: 'QC', regionTag: 'Major', hint: 'Largest French-speaking city in North America' },
  { city: 'Quebec City', province: 'QC', regionTag: 'Major', hint: 'Historic walled capital city on the St. Lawrence' },
  { city: 'Laval', province: 'QC', regionTag: 'Major', hint: 'Large island city just north of Montreal' },
  { city: 'Gatineau', province: 'QC', regionTag: 'Major', hint: 'Across the Ottawa River from Ottawa' },
  { city: 'Longueuil', province: 'QC', regionTag: 'Major', hint: 'South Shore city across from Montreal' },
  { city: 'Sherbrooke', province: 'QC', regionTag: 'Major', hint: 'Major city in the Eastern Townships' },
  { city: 'Trois-Rivières', province: 'QC', regionTag: 'Major', hint: 'Historic city between Montreal and Quebec City' },
  { city: 'Saguenay', province: 'QC', regionTag: 'Major', hint: 'City near the scenic Saguenay Fjord' },

  // ===== British Columbia =====
  { city: 'Vancouver', province: 'BC', regionTag: 'Major', hint: 'Major Pacific coastal seaport city' },
  { city: 'Victoria', province: 'BC', regionTag: 'Major', hint: 'Provincial capital on Vancouver Island' },
  { city: 'Surrey', province: 'BC', regionTag: 'Major', hint: 'Large Metro Vancouver city' },
  { city: 'Burnaby', province: 'BC', regionTag: 'Major', hint: 'City immediately east of Vancouver' },
  { city: 'Richmond', province: 'BC', regionTag: 'Major', hint: 'Home of Vancouver International Airport (YVR)' },
  { city: 'Kelowna', province: 'BC', regionTag: 'Major', hint: 'City in the Okanagan Valley' },
  { city: 'Abbotsford', province: 'BC', regionTag: 'Major', hint: 'Fraser Valley city east of Metro Vancouver' },
  { city: 'Coquitlam', province: 'BC', regionTag: 'Major', hint: 'Tri-Cities community in Metro Vancouver' },
  { city: 'Nanaimo', province: 'BC', regionTag: 'Major', hint: 'Harbour city on Vancouver Island' },
  { city: 'Kamloops', province: 'BC', regionTag: 'Major', hint: 'Interior city where the Thompson Rivers meet' },
  { city: 'Whistler', province: 'BC', regionTag: 'Major', hint: 'World-famous ski resort town' },

  // ===== Alberta =====
  { city: 'Calgary', province: 'AB', regionTag: 'Major', hint: 'Home of the Calgary Stampede near the Rockies' },
  { city: 'Edmonton', province: 'AB', regionTag: 'Major', hint: 'Provincial capital & home of West Edmonton Mall' },
  { city: 'Red Deer', province: 'AB', regionTag: 'Major', hint: 'City halfway between Calgary and Edmonton' },
  { city: 'Lethbridge', province: 'AB', regionTag: 'Major', hint: 'Southern city known for its High Level Bridge' },
  { city: 'Banff', province: 'AB', regionTag: 'Major', hint: 'Rocky Mountain resort town in Banff National Park' },
  { city: 'Medicine Hat', province: 'AB', regionTag: 'Major', hint: 'The Gas City in southeastern Alberta' },
  { city: 'Fort McMurray', province: 'AB', regionTag: 'Major', hint: 'Northeastern city in the Athabasca region' },
  { city: 'St. Albert', province: 'AB', regionTag: 'Major', hint: 'Botanical Arts City northwest of Edmonton' },

  // ===== Manitoba =====
  { city: 'Winnipeg', province: 'MB', regionTag: 'Major', hint: 'Provincial capital at the Forks of the Red & Assiniboine' },
  { city: 'Brandon', province: 'MB', regionTag: 'Major', hint: 'The Wheat City in southwestern Manitoba' },
  { city: 'Steinbach', province: 'MB', regionTag: 'Major', hint: 'City southeast of Winnipeg' },
  { city: 'Churchill', province: 'MB', regionTag: 'Major', hint: 'Polar Bear Capital of the World on Hudson Bay' },
  { city: 'Thompson', province: 'MB', regionTag: 'Major', hint: 'Hub of Northern Manitoba' },

  // ===== Saskatchewan =====
  { city: 'Saskatoon', province: 'SK', regionTag: 'Major', hint: 'Largest city in the province, City of Bridges' },
  { city: 'Regina', province: 'SK', regionTag: 'Major', hint: 'Provincial capital & RCMP training depot' },
  { city: 'Prince Albert', province: 'SK', regionTag: 'Major', hint: 'Gateway to the North on the North Saskatchewan River' },
  { city: 'Moose Jaw', province: 'SK', regionTag: 'Major', hint: 'Home of Mac the Moose' },

  // ===== Nova Scotia =====
  { city: 'Halifax', province: 'NS', regionTag: 'Major', hint: 'Atlantic port capital city' },
  { city: 'Sydney', province: 'NS', regionTag: 'Major', hint: 'Largest community on Cape Breton Island' },
  { city: 'Dartmouth', province: 'NS', regionTag: 'Major', hint: 'City of Lakes across Halifax Harbour' },
  { city: 'Lunenburg', province: 'NS', regionTag: 'Major', hint: 'Colorful UNESCO heritage coastal town' },

  // ===== New Brunswick =====
  { city: 'Moncton', province: 'NB', regionTag: 'Major', hint: 'Hub City of the Maritimes' },
  { city: 'Saint John', province: 'NB', regionTag: 'Major', hint: 'Port city on the Bay of Fundy' },
  { city: 'Fredericton', province: 'NB', regionTag: 'Major', hint: 'Provincial capital on the Saint John River' },
  { city: 'Dieppe', province: 'NB', regionTag: 'Major', hint: 'Fast-growing Acadian city next to Moncton' },

  // ===== Newfoundland and Labrador =====
  { city: "St. John's", province: 'NL', regionTag: 'Major', hint: 'Easternmost capital city in North America' },
  { city: 'Corner Brook', province: 'NL', regionTag: 'Major', hint: 'Western port city on the Bay of Islands' },
  { city: 'Gander', province: 'NL', regionTag: 'Major', hint: 'Historic aviation crossroads town' },
  { city: 'Mount Pearl', province: 'NL', regionTag: 'Major', hint: 'Neighboring city to St. John\'s' },

  // ===== Prince Edward Island =====
  { city: 'Charlottetown', province: 'PE', regionTag: 'Major', hint: 'Birthplace of Confederation & island capital' },
  { city: 'Summerside', province: 'PE', regionTag: 'Major', hint: 'Second-largest city on Canada\'s smallest province' },

  // ===== Territories (Yukon, Northwest Territories, Nunavut) =====
  { city: 'Whitehorse', province: 'YT', regionTag: 'Major', hint: 'Capital of the Yukon along the Yukon River' },
  { city: 'Dawson City', province: 'YT', regionTag: 'Major', hint: 'Historic Klondike Gold Rush town' },
  { city: 'Yellowknife', province: 'NT', regionTag: 'Major', hint: 'Aurora Borealis capital on Great Slave Lake' },
  { city: 'Inuvik', province: 'NT', regionTag: 'Major', hint: 'Arctic town in the Mackenzie Delta' },
  { city: 'Iqaluit', province: 'NU', regionTag: 'Major', hint: 'Capital of Nunavut on Baffin Island' },
  { city: 'Rankin Inlet', province: 'NU', regionTag: 'Major', hint: 'Community on the northwestern shore of Hudson Bay' },
];

export type CanadaMatchMode = 'all_mix' | 'gta_focus' | 'provinces_territories';

export interface CanadaMatchQuestion {
  city: string;
  regionTag: 'GTA' | 'Major';
  hint?: string;
  correctCode: CanadaProvinceCode;
  options: CanadaProvinceDef[]; // Always 3 distinct provinces / territories
  correctIdx: number;
}

const PROVINCE_MAP = new Map<CanadaProvinceCode, CanadaProvinceDef>(
  CANADA_PROVINCES.map((p) => [p.code, p])
);

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildCanadaMatchQuestion(entry: CanadaCityEntry): CanadaMatchQuestion {
  const correctProv = PROVINCE_MAP.get(entry.province)!;
  const distractors = shuffle(
    CANADA_PROVINCES.filter((p) => p.code !== entry.province)
  ).slice(0, 2);
  const options = shuffle([correctProv, ...distractors]);
  const correctIdx = options.findIndex((o) => o.code === entry.province);
  return {
    city: entry.city,
    regionTag: entry.regionTag,
    hint: entry.hint,
    correctCode: entry.province,
    options,
    correctIdx,
  };
}

export function pickCanadaMatchRound(mode: CanadaMatchMode, count = 10): CanadaMatchQuestion[] {
  const gtaPool = shuffle(CANADA_CITIES.filter((c) => c.regionTag === 'GTA'));
  const nonOnPool = shuffle(CANADA_CITIES.filter((c) => c.province !== 'ON'));
  const majorPool = shuffle(CANADA_CITIES.filter((c) => c.regionTag === 'Major'));

  let chosen: CanadaCityEntry[] = [];
  if (mode === 'gta_focus') {
    // 5 GTA cities + 5 non-Ontario cities so player genuinely matches instead of blindly clicking Ontario
    chosen = shuffle([...gtaPool.slice(0, 5), ...nonOnPool.slice(0, count - 5)]);
  } else if (mode === 'provinces_territories') {
    // Broad cross-Canada sampling across provinces & territories
    const byProv = new Map<CanadaProvinceCode, CanadaCityEntry[]>();
    for (const c of majorPool) {
      const list = byProv.get(c.province) ?? [];
      list.push(c);
      byProv.set(c.province, list);
    }
    const provOrder = shuffle(Array.from(byProv.keys()));
    for (const code of provOrder) {
      if (chosen.length >= count) break;
      const list = byProv.get(code);
      if (list && list.length > 0) chosen.push(list[0]);
    }
    if (chosen.length < count) {
      const used = new Set(chosen.map((c) => c.city));
      for (const c of majorPool) {
        if (chosen.length >= count) break;
        if (!used.has(c.city)) {
          chosen.push(c);
          used.add(c.city);
        }
      }
    }
    chosen = shuffle(chosen);
  } else {
    // All Canada Mix: 3 GTA cities + 7 diverse major cities across Canada
    const pickedGta = gtaPool.slice(0, 3);
    const used = new Set(pickedGta.map((c) => c.city));
    const others = shuffle(CANADA_CITIES.filter((c) => !used.has(c.city) && c.regionTag === 'Major')).slice(
      0,
      count - pickedGta.length
    );
    chosen = shuffle([...pickedGta, ...others]);
  }

  return chosen.slice(0, count).map(buildCanadaMatchQuestion);
}
