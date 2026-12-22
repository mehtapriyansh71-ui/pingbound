import type { LocationId, RouteId } from '../types/game';

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1600;

export interface RectZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BuildingDef extends RectZone {
  id: string;
  label: string;
  locationId: LocationId;
  roofColorDay: string;
  roofColorNight: string;
  wallColorDay: string;
  wallColorNight: string;
  accentColor: string;
  style: 'library' | 'hostel' | 'classroom' | 'lab' | 'cafeteria' | 'pavilion';
  facadeHeight: number;
  doorX: number; // world x center of entrance
  signText: string;
  windowsCols: number;
  windowsRows: number;
  hasBalconies?: boolean;
}

export interface PropDef {
  x: number;
  y: number;
  kind: 'tree' | 'bush' | 'bench' | 'lamp' | 'notice_board' | 'dustbin' | 'bike_rack' | 'flag' | 'sign';
  label?: string;
  variant?: number;
  collides?: boolean;
  radius?: number;
}

export interface RoadDef extends RectZone {
  id: string;
  name: string;
  routeId?: RouteId;
  orientation: 'horizontal' | 'vertical' | 'plaza';
}

export interface SpawnZone {
  id: string;
  x: number;
  y: number;
  routeId: RouteId;
  locationId: LocationId;
}

export const ROADS: RoadDef[] = [
  // Main Avenue (direct, high visibility, higher enemy density, central horizontal artery)
  { id: 'road-main-ave', name: 'Main Avenue', routeId: 'main_avenue', x: 180, y: 720, w: 2040, h: 150, orientation: 'horizontal' },
  // Library Lane (narrower upper scenic path between Library, Quad, Classroom, Lab)
  { id: 'road-lib-lane', name: 'Library Lane', routeId: 'library_lane', x: 260, y: 390, w: 1860, h: 96, orientation: 'horizontal' },
  // Hostel Road (wider lower safer curve with more optional pickups)
  { id: 'road-hostel-road', name: 'Hostel Road', routeId: 'hostel_road', x: 240, y: 1120, w: 1920, h: 112, orientation: 'horizontal' },

  // Vertical connectors creating real route intersections
  { id: 'road-west', name: 'Library West Walk', routeId: 'library_lane', x: 380, y: 390, w: 100, h: 842, orientation: 'vertical' },
  { id: 'road-mid-west', name: 'Quad West Link', routeId: 'main_avenue', x: 850, y: 390, w: 96, h: 842, orientation: 'vertical' },
  { id: 'road-mid-east', name: 'Quad East Link', routeId: 'main_avenue', x: 1450, y: 390, w: 96, h: 842, orientation: 'vertical' },
  { id: 'road-east', name: 'Hostel East Walk', routeId: 'hostel_road', x: 1920, y: 390, w: 100, h: 842, orientation: 'vertical' },

  // Main Quadrangle Central Plaza
  { id: 'plaza-quad', name: 'Main Quadrangle', x: 960, y: 560, w: 480, h: 460, orientation: 'plaza' },
];

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'bldg-library',
    label: 'University Library',
    locationId: 'library',
    x: 190,
    y: 120,
    w: 440,
    h: 210,
    facadeHeight: 72,
    roofColorDay: '#3B637E',
    roofColorNight: '#233B4E',
    wallColorDay: '#EAE0CD',
    wallColorNight: '#5E5B66',
    accentColor: '#E85D3F',
    style: 'library',
    doorX: 410,
    signText: 'LIBRARY',
    windowsCols: 6,
    windowsRows: 2,
  },
  {
    id: 'bldg-classroom',
    label: 'Classroom Block',
    locationId: 'classroom',
    x: 960,
    y: 110,
    w: 470,
    h: 210,
    facadeHeight: 68,
    roofColorDay: '#A85643',
    roofColorNight: '#5B312B',
    wallColorDay: '#F1E6D2',
    wallColorNight: '#625961',
    accentColor: '#F0A202',
    style: 'classroom',
    doorX: 1195,
    signText: 'LECTURE HALL',
    windowsCols: 7,
    windowsRows: 2,
  },
  {
    id: 'bldg-lab',
    label: 'CS & Project Lab',
    locationId: 'lab',
    x: 1750,
    y: 120,
    w: 460,
    h: 210,
    facadeHeight: 70,
    roofColorDay: '#2C5C67',
    roofColorNight: '#1D3741',
    wallColorDay: '#DFE8EB',
    wallColorNight: '#495866',
    accentColor: '#2EC4B6',
    style: 'lab',
    doorX: 1980,
    signText: 'CS & AI LAB',
    windowsCols: 6,
    windowsRows: 2,
  },
  {
    id: 'bldg-cafeteria',
    label: 'Campus Cafeteria',
    locationId: 'cafeteria',
    x: 200,
    y: 1280,
    w: 440,
    h: 200,
    facadeHeight: 62,
    roofColorDay: '#C76C3C',
    roofColorNight: '#633722',
    wallColorDay: '#F5E7CE',
    wallColorNight: '#665753',
    accentColor: '#F0A202',
    style: 'cafeteria',
    doorX: 420,
    signText: 'CAFETERIA',
    windowsCols: 5,
    windowsRows: 1,
  },
  {
    id: 'bldg-hostel',
    label: 'Student Hostel',
    locationId: 'hostel',
    x: 1730,
    y: 1270,
    w: 480,
    h: 220,
    facadeHeight: 78,
    roofColorDay: '#4C6487',
    roofColorNight: '#28364E',
    wallColorDay: '#E7E2DC',
    wallColorNight: '#535666',
    accentColor: '#1F7A8C',
    style: 'hostel',
    doorX: 1970,
    signText: 'HOSTEL B',
    windowsCols: 6,
    windowsRows: 3,
    hasBalconies: true,
  },
  {
    id: 'bldg-pavilion',
    label: 'Student Info Kiosk',
    locationId: 'grounds',
    x: 1090,
    y: 1290,
    w: 220,
    h: 140,
    facadeHeight: 50,
    roofColorDay: '#2A7A70',
    roofColorNight: '#1B4946',
    wallColorDay: '#EFE8D8',
    wallColorNight: '#515A61',
    accentColor: '#E85D3F',
    style: 'pavilion',
    doorX: 1200,
    signText: 'SUBMISSION DESK',
    windowsCols: 3,
    windowsRows: 1,
  },
];

export const LOCATION_CENTERS: Record<LocationId, { x: number; y: number; label: string }> = {
  library: { x: 410, y: 440, label: 'University Library' },
  classroom: { x: 1195, y: 440, label: 'Classroom Block' },
  lab: { x: 1980, y: 440, label: 'CS & Project Lab' },
  cafeteria: { x: 420, y: 1170, label: 'Campus Cafeteria' },
  hostel: { x: 1970, y: 1170, label: 'Student Hostel' },
  quad: { x: 1200, y: 795, label: 'Main Quadrangle' },
  grounds: { x: 1200, y: 1175, label: 'Open Campus Grounds' },
};

export const FOUNTAIN_CENTER = { x: 1200, y: 795, radius: 68 };

export const LOCATION_COLLECTIBLE_SPOTS: Record<LocationId, Array<{ x: number; y: number }>> = {
  library: [
    // Spread across Library -> Main Quad -> Classroom/Cafeteria so roaming feels expansive!
    { x: 560, y: 440 },
    { x: 1195, y: 580 },
    { x: 430, y: 1080 },
    { x: 1500, y: 795 },
  ],
  hostel: [
    { x: 1800, y: 1170 },
    { x: 1450, y: 980 },
    { x: 760, y: 795 },
    { x: 1965, y: 600 },
  ],
  classroom: [
    { x: 1020, y: 440 },
    { x: 1620, y: 440 },
    { x: 860, y: 900 },
    { x: 1480, y: 1140 },
  ],
  lab: [
    { x: 1820, y: 440 },
    { x: 2100, y: 795 },
    { x: 1360, y: 960 },
    { x: 1680, y: 1140 },
  ],
  cafeteria: [
    { x: 280, y: 1170 },
    { x: 560, y: 1170 },
    { x: 430, y: 990 },
    { x: 700, y: 1010 },
  ],
  quad: [
    { x: 1040, y: 640 },
    { x: 1360, y: 640 },
    { x: 1040, y: 940 },
    { x: 1360, y: 940 },
  ],
  grounds: [
    { x: 700, y: 795 },
    { x: 1700, y: 795 },
    { x: 1020, y: 1175 },
    { x: 1380, y: 1175 },
  ],
};

export const DELIVERY_SPOTS: Record<LocationId, { x: number; y: number; label: string }> = {
  library: { x: 410, y: 470, label: 'Library Desk' },
  hostel: { x: 1970, y: 1120, label: 'Hostel Lobby' },
  classroom: { x: 1195, y: 470, label: 'Lecture Podium' },
  lab: { x: 1980, y: 470, label: 'Lab Workbench' },
  cafeteria: { x: 420, y: 1120, label: 'Cafeteria Table' },
  quad: { x: 1200, y: 960, label: 'Quad Help Desk' },
  grounds: { x: 1200, y: 1230, label: 'Submission Desk' },
};

export const SPAWN_ZONES: SpawnZone[] = [
  // Main Avenue entrances (West & East)
  { id: 'sp-main-w', x: 120, y: 795, routeId: 'main_avenue', locationId: 'grounds' },
  { id: 'sp-main-e', x: 2260, y: 795, routeId: 'main_avenue', locationId: 'grounds' },
  // Library Lane entrances
  { id: 'sp-lib-w', x: 160, y: 438, routeId: 'library_lane', locationId: 'library' },
  { id: 'sp-lib-e', x: 2220, y: 438, routeId: 'library_lane', locationId: 'lab' },
  { id: 'sp-lib-n', x: 1195, y: 375, routeId: 'library_lane', locationId: 'classroom' },
  // Hostel Road entrances
  { id: 'sp-hos-w', x: 160, y: 1175, routeId: 'hostel_road', locationId: 'cafeteria' },
  { id: 'sp-hos-e', x: 2220, y: 1175, routeId: 'hostel_road', locationId: 'hostel' },
  { id: 'sp-hos-mid', x: 900, y: 1380, routeId: 'hostel_road', locationId: 'grounds' },
  { id: 'sp-hos-mid2', x: 1500, y: 1380, routeId: 'hostel_road', locationId: 'grounds' },
  // North/South connecting alleys
  { id: 'sp-mid-nw', x: 895, y: 240, routeId: 'library_lane', locationId: 'classroom' },
  { id: 'sp-mid-ne', x: 1495, y: 240, routeId: 'library_lane', locationId: 'lab' },
];

export const PROPS: PropDef[] = [
  // Lush campus trees flanking grass islands (avoiding roads!)
  { x: 110, y: 210, kind: 'tree', variant: 0, collides: true, radius: 18 },
  { x: 730, y: 190, kind: 'tree', variant: 1, collides: true, radius: 18 },
  { x: 810, y: 290, kind: 'tree', variant: 2, collides: true, radius: 18 },
  { x: 1590, y: 200, kind: 'tree', variant: 0, collides: true, radius: 18 },
  { x: 1660, y: 290, kind: 'tree', variant: 1, collides: true, radius: 18 },
  { x: 2285, y: 230, kind: 'tree', variant: 2, collides: true, radius: 18 },

  // Central left green lawn trees
  { x: 240, y: 590, kind: 'tree', variant: 0, collides: true, radius: 18 },
  { x: 640, y: 600, kind: 'tree', variant: 1, collides: true, radius: 18 },
  { x: 250, y: 980, kind: 'tree', variant: 2, collides: true, radius: 18 },
  { x: 650, y: 990, kind: 'tree', variant: 0, collides: true, radius: 18 },

  // Central right green lawn trees
  { x: 1730, y: 590, kind: 'tree', variant: 1, collides: true, radius: 18 },
  { x: 2140, y: 595, kind: 'tree', variant: 2, collides: true, radius: 18 },
  { x: 1740, y: 990, kind: 'tree', variant: 0, collides: true, radius: 18 },
  { x: 2150, y: 995, kind: 'tree', variant: 1, collides: true, radius: 18 },

  // South lawn trees
  { x: 110, y: 1390, kind: 'tree', variant: 2, collides: true, radius: 18 },
  { x: 750, y: 1370, kind: 'tree', variant: 0, collides: true, radius: 18 },
  { x: 1630, y: 1370, kind: 'tree', variant: 1, collides: true, radius: 18 },
  { x: 2280, y: 1380, kind: 'tree', variant: 0, collides: true, radius: 18 },

  // Bushes & greenery accents
  { x: 690, y: 345, kind: 'bush', variant: 0 },
  { x: 920, y: 345, kind: 'bush', variant: 1 },
  { x: 1470, y: 345, kind: 'bush', variant: 0 },
  { x: 1700, y: 345, kind: 'bush', variant: 1 },
  { x: 1000, y: 580, kind: 'bush', variant: 0 },
  { x: 1400, y: 580, kind: 'bush', variant: 1 },
  { x: 1000, y: 995, kind: 'bush', variant: 1 },
  { x: 1400, y: 995, kind: 'bush', variant: 0 },

  // Streetlights (produce warm pools of light at night!)
  { x: 350, y: 700, kind: 'lamp' },
  { x: 650, y: 700, kind: 'lamp' },
  { x: 950, y: 700, kind: 'lamp' },
  { x: 1450, y: 700, kind: 'lamp' },
  { x: 1750, y: 700, kind: 'lamp' },
  { x: 2050, y: 700, kind: 'lamp' },

  { x: 520, y: 375, kind: 'lamp' },
  { x: 1060, y: 375, kind: 'lamp' },
  { x: 1330, y: 375, kind: 'lamp' },
  { x: 1840, y: 375, kind: 'lamp' },

  { x: 520, y: 1105, kind: 'lamp' },
  { x: 950, y: 1105, kind: 'lamp' },
  { x: 1450, y: 1105, kind: 'lamp' },
  { x: 1850, y: 1105, kind: 'lamp' },

  { x: 1030, y: 610, kind: 'lamp' },
  { x: 1370, y: 610, kind: 'lamp' },
  { x: 1030, y: 980, kind: 'lamp' },
  { x: 1370, y: 980, kind: 'lamp' },

  // Campus benches
  { x: 1085, y: 730, kind: 'bench', variant: 0 },
  { x: 1315, y: 730, kind: 'bench', variant: 0 },
  { x: 1085, y: 865, kind: 'bench', variant: 1 },
  { x: 1315, y: 865, kind: 'bench', variant: 1 },
  { x: 300, y: 365, kind: 'bench', variant: 0 },
  { x: 550, y: 1245, kind: 'bench', variant: 0 },
  { x: 1860, y: 1245, kind: 'bench', variant: 1 },

  // Notice boards & signboards
  { x: 590, y: 360, kind: 'notice_board', label: 'Library' },
  { x: 1400, y: 360, kind: 'notice_board', label: 'Exams' },
  { x: 1810, y: 1250, kind: 'notice_board', label: 'Hostel' },
  { x: 540, y: 702, kind: 'sign', label: 'MAIN AVE' },
  { x: 760, y: 375, kind: 'sign', label: 'LIBRARY LN' },
  { x: 760, y: 1105, kind: 'sign', label: 'HOSTEL RD' },

  // Flags in the Main Quad
  { x: 990, y: 680, kind: 'flag', variant: 0 },
  { x: 1410, y: 680, kind: 'flag', variant: 1 },

  // Dustbins & bike racks
  { x: 645, y: 360, kind: 'dustbin' },
  { x: 1715, y: 1250, kind: 'dustbin' },
  { x: 310, y: 1255, kind: 'dustbin' },
  { x: 1680, y: 360, kind: 'bike_rack' },
  { x: 2070, y: 1245, kind: 'bike_rack' },
];

export function getLocationAt(x: number, y: number): { locationId: LocationId; label: string } {
  if (x >= 940 && x <= 1460 && y >= 540 && y <= 1040) {
    return { locationId: 'quad', label: 'Main Quadrangle' };
  }
  if (x < 820 && y < 600) return { locationId: 'library', label: 'University Library' };
  if (x >= 820 && x <= 1580 && y < 540) return { locationId: 'classroom', label: 'Classroom Block' };
  if (x > 1580 && y < 600) return { locationId: 'lab', label: 'CS & Project Lab' };
  if (x < 820 && y > 980) return { locationId: 'cafeteria', label: 'Campus Cafeteria' };
  if (x > 1580 && y > 980) return { locationId: 'hostel', label: 'Student Hostel' };
  return { locationId: 'grounds', label: 'Open Campus Grounds' };
}

export function getRouteAt(x: number, y: number): string {
  if (y >= 710 && y <= 880) return 'Main Avenue';
  if (y >= 380 && y <= 495) return 'Library Lane';
  if (y >= 1110 && y <= 1240) return 'Hostel Road';
  if (x >= 950 && x <= 1450 && y >= 550 && y <= 1030) return 'Main Quadrangle';
  return 'Campus Walk';
}

export function isPointBlocked(x: number, y: number, radius = 14): boolean {
  if (x - radius < 60 || x + radius > WORLD_WIDTH - 60) return true;
  if (y - radius < 60 || y + radius > WORLD_HEIGHT - 60) return true;

  for (const b of BUILDINGS) {
    if (
      x + radius > b.x &&
      x - radius < b.x + b.w &&
      y + radius > b.y &&
      y - radius < b.y + b.h
    ) {
      return true;
    }
  }

  const dxF = x - FOUNTAIN_CENTER.x;
  const dyF = y - FOUNTAIN_CENTER.y;
  if (dxF * dxF + dyF * dyF < (FOUNTAIN_CENTER.radius + radius - 6) ** 2) {
    return true;
  }

  for (const p of PROPS) {
    if (p.collides && p.radius) {
      const dx = x - p.x;
      const dy = y - p.y;
      if (dx * dx + dy * dy < (p.radius + radius - 4) ** 2) {
        return true;
      }
    }
  }

  return false;
}
