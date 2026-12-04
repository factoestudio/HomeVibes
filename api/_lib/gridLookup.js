const fs = require('fs');
const path = require('path');

const DOMAIN = 'https://homevibes.app';
const UTM = '?utm_source=mcp&utm_medium=connector';

let cachedGrid = null;
let cachedGazetteer = null;

function loadGridBundle() {
  if (cachedGrid) return cachedGrid;
  const gridPath = path.join(__dirname, '..', '_data', 'gta-vibe-grid.json');
  cachedGrid = JSON.parse(fs.readFileSync(gridPath, 'utf8'));
  return cachedGrid;
}

function loadGazetteerBundle() {
  if (cachedGazetteer) return cachedGazetteer;
  const gazPath = path.join(__dirname, '..', '_data', 'gta-vibe-gazetteer.json');
  if (!fs.existsSync(gazPath)) {
    cachedGazetteer = { entries: [], municipalities: [], jurisdictions: [] };
    return cachedGazetteer;
  }
  cachedGazetteer = JSON.parse(fs.readFileSync(gazPath, 'utf8'));
  return cachedGazetteer;
}

// Exact WGS84 / NAD83 (GRS80) to UTM Zone 17N (EPSG:26917) Transverse Mercator projection
// Accurate to < 1 mm across Ontario.
function wgs84ToUtm17N(latDeg, lngDeg) {
  const a = 6378137.0;
  const f = 1 / 298.257223563;
  const k0 = 0.9996;
  const e2 = f * (2 - f);
  const ep2 = e2 / (1 - e2);

  const phi = (latDeg * Math.PI) / 180;
  const lam = (lngDeg * Math.PI) / 180;
  const lam0 = (-81.0 * Math.PI) / 180;

  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);
  const tanPhi = Math.tan(phi);

  const N = a / Math.sqrt(1 - e2 * sinPhi * sinPhi);
  const T = tanPhi * tanPhi;
  const C = ep2 * cosPhi * cosPhi;
  const A = cosPhi * (lam - lam0);

  const e4 = e2 * e2;
  const e6 = e4 * e2;
  const M =
    a *
    ((1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * phi -
      ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * phi) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * phi) -
      ((35 * e6) / 3072) * Math.sin(6 * phi));

  const A2 = A * A;
  const A3 = A2 * A;
  const A4 = A2 * A2;
  const A5 = A4 * A;
  const A6 = A3 * A3;

  const easting =
    500000.0 +
    k0 *
      N *
      (A +
        ((1 - T + C) * A3) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * A5) / 120);

  const northing =
    k0 *
    (M +
      N *
        tanPhi *
        (A2 / 2 +
          ((5 - T + 9 * C + 4 * C * C) * A4) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * A6) / 720));

  return { x: easting, y: northing };
}

function formatCellId(col, row) {
  if (!Number.isInteger(col) || !Number.isInteger(row) || col < 0 || row < 0) {
    return null;
  }
  return `GTA_C${String(col).padStart(3, '0')}_R${String(row).padStart(3, '0')}`;
}

function coordsToCellId(lat, lng, grid) {
  const { x, y } = wgs84ToUtm17N(lat, lng);
  const col = Math.floor((x - grid.origin_x) / grid.cell_size_m);
  const row = Math.floor((y - grid.origin_y) / grid.cell_size_m);
  return { cellId: formatCellId(col, row), col, row, utm: { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 } };
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findNearestHomeVibesNeighborhood(lat, lng, neighborhoods) {
  if (!Array.isArray(neighborhoods) || neighborhoods.length === 0) {
    return { id: 'downtown-toronto', name: 'Downtown Toronto Core', distanceKm: null };
  }
  let best = neighborhoods[0];
  let bestDist = Infinity;
  for (const n of neighborhoods) {
    if (typeof n.lat !== 'number' || typeof n.lng !== 'number') continue;
    const dist = haversineKm(lat, lng, n.lat, n.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = n;
    }
  }
  return {
    id: best.id,
    name: best.name,
    distanceKm: Math.round(bestDist * 100) / 100
  };
}

function decodeCell(cellId, rawCell, grid, neighborhoods) {
  const vibeKeys = grid.vibe_keys || [];
  const personaKeys = grid.persona_keys || [];
  const v = rawCell.v || [];
  const d = rawCell.d || [];

  const col = d[0];
  const row = d[1];
  const jurisdiction = grid.jurisdictions[d[2]] || '';
  const municipality = grid.municipalities[d[3]] || '';
  const centroidLat = d[4];
  const centroidLng = d[5];
  const totalPois = d[6];
  const overallVibeIndex = d[7];
  const archetype = grid.archetypes[d[8]] || null;

  const poiStart = 9;
  const personaStart = poiStart + vibeKeys.length;

  const vibes = {};
  const poiCounts = {};
  let topVibe = vibeKeys[0] || 'cafes';
  let topVibeVal = -1;

  for (let i = 0; i < vibeKeys.length; i++) {
    const key = vibeKeys[i];
    const score = Number(v[i] ?? 0);
    vibes[key] = score;
    poiCounts[key] = Number(d[poiStart + i] ?? 0);
    if (score > topVibeVal) {
      topVibeVal = score;
      topVibe = key;
    }
  }

  const personas = {};
  let topPersona = personaKeys[0] || 'professional';
  let topPersonaVal = -1;

  for (let i = 0; i < personaKeys.length; i++) {
    const key = personaKeys[i];
    const score = Number(d[personaStart + i] ?? 0);
    personas[key] = score;
    if (score > topPersonaVal) {
      topPersonaVal = score;
      topPersona = key;
    }
  }

  const nearest = findNearestHomeVibesNeighborhood(centroidLat, centroidLng, neighborhoods);

  return {
    cellId,
    col,
    row,
    jurisdiction,
    municipality,
    centroid: { lat: centroidLat, lng: centroidLng },
    totalPois,
    overallVibeIndex,
    vibes,
    poiCounts,
    personas,
    topVibe,
    topPersona,
    archetype,
    nearestHomeVibesNeighborhood: nearest.id,
    nearestHomeVibesNeighborhoodName: nearest.name,
    nearestNeighborhoodDistanceKm: nearest.distanceKm,
    deepLink: `${DOMAIN}/neighborhoods/${nearest.id}${UTM}`
  };
}

function normalizeQueryText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\b(ontario|on|canada)\b/g, ' ')
    .replace(/\b[a-z]\d[a-z]\s*\d[a-z]\d\b/g, ' ')
    .replace(/[.,;#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STREET_ABBREV = {
  st: 'street',
  ave: 'avenue',
  rd: 'road',
  dr: 'drive',
  blvd: 'boulevard',
  cir: 'circle',
  cres: 'crescent',
  ct: 'court',
  ln: 'lane',
  pl: 'place',
  pkwy: 'parkway',
  hwy: 'highway',
  sq: 'square',
  ter: 'terrace',
  trl: 'trail',
  n: 'north',
  s: 'south',
  e: 'east',
  w: 'west'
};

function expandStreetName(str) {
  return str
    .split(/\s+/)
    .map((tok) => STREET_ABBREV[tok] || tok)
    .join(' ')
    .trim();
}

// Well-known GTA landmark fallbacks for instant address resolution
const LANDMARK_FALLBACKS = {
  'union station': { lat: 43.6453, lng: -79.3806, label: 'Union Station, Toronto' },
  'cn tower': { lat: 43.6426, lng: -79.3871, label: 'CN Tower, Toronto' },
  'square one': { lat: 43.5933, lng: -79.6441, label: 'Square One, Mississauga' },
  'pearson airport': { lat: 43.6777, lng: -79.6248, label: 'Toronto Pearson International Airport' },
  'university of toronto': { lat: 43.6629, lng: -79.3957, label: 'University of Toronto St. George' },
  'york university': { lat: 43.7735, lng: -79.5019, label: 'York University, Toronto' },
  'vaughan metropolitan centre': { lat: 43.7942, lng: -79.527, label: 'Vaughan Metropolitan Centre' },
  'eaton centre': { lat: 43.6544, lng: -79.3807, label: 'CF Toronto Eaton Centre' }
};

function resolveAddressInGazetteer(address) {
  const raw = String(address || '').trim();
  if (!raw) return null;

  // Check if user passed a cellId in the address field
  const cellIdMatch = raw.toUpperCase().match(/^GTA_C\d{3}_R\d{3}$/);
  if (cellIdMatch) {
    return { cellId: cellIdMatch[0], matchedName: cellIdMatch[0], matchSource: 'cell_id' };
  }

  const gaz = loadGazetteerBundle();
  const entries = gaz.entries || [];
  const municipalities = (gaz.municipalities || []).map((m) => m.toLowerCase());
  const jurisdictions = (gaz.jurisdictions || []).map((j) => j.toLowerCase());

  const parts = raw.split(',').map((p) => normalizeQueryText(p)).filter(Boolean);
  const fullNorm = normalizeQueryText(raw);

  // Detect optional municipality or jurisdiction hint from trailing comma parts
  let muniIdxFilter = null;
  let jurIdxFilter = null;
  const searchParts = [];

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const mIdx = municipalities.indexOf(p);
    const jIdx = jurisdictions.indexOf(p);
    if (i > 0 && mIdx >= 0) {
      muniIdxFilter = mIdx;
    } else if (i > 0 && jIdx >= 0) {
      jurIdxFilter = jIdx;
    } else if (i > 0) {
      // Explicit trailing city/region token that is NOT a GTA municipality or jurisdiction
      // (e.g. "Hamilton", "Ottawa", "Atlantis") -> reject rather than falsely matching street name inside GTA
      return null;
    } else {
      searchParts.push(p);
    }
  }

  const primary = searchParts[0] || fullNorm;
  // Strip leading house number (e.g. "65 front st w" -> "front st w")
  const primaryNoNum = primary.replace(/^\d+[a-z]?(?:-\d+)?\s+/, '').trim();
  const primaryExpanded = expandStreetName(primaryNoNum);
  const primaryNoNumClean = primaryNoNum.replace(/\s+(?:north|south|east|west|n|s|e|w)$/, '').trim();
  const primaryExpandedNoDir = expandStreetName(primaryNoNumClean);

  // Check well-known landmarks first if exact or prefix match
  for (const [key, info] of Object.entries(LANDMARK_FALLBACKS)) {
    if (primary === key || primaryNoNum === key || fullNorm.startsWith(key)) {
      return { lat: info.lat, lng: info.lng, matchedName: info.label, matchSource: 'landmark' };
    }
  }

  const candidates = new Set([primary, primaryNoNum, primaryExpanded, primaryExpandedNoDir].filter(Boolean));

  let bestEntry = null;
  let bestScore = -1;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    // entry layout: [name, kind, muniIdx, jurIdx, lat, lng, cellId, priority]
    const name = e[0];
    const muniIdx = e[2];
    const jurIdx = e[3];
    const priority = e[7] || 0;

    if (muniIdxFilter !== null && muniIdx !== muniIdxFilter) continue;
    if (jurIdxFilter !== null && jurIdx !== jurIdxFilter) continue;

    let score = -1;
    if (candidates.has(name)) {
      score = 1000 + priority * 10;
    } else if (primaryExpanded.length >= 4 && name.includes(primaryExpanded)) {
      score = 500 + priority * 10 - Math.abs(name.length - primaryExpanded.length);
    } else if (primaryNoNum.length >= 4 && name.includes(primaryNoNum)) {
      score = 450 + priority * 10 - Math.abs(name.length - primaryNoNum.length);
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = e;
    }
  }

  if (bestEntry) {
    return {
      cellId: bestEntry[6],
      lat: bestEntry[4],
      lng: bestEntry[5],
      matchedName: bestEntry[0],
      municipality: gaz.municipalities[bestEntry[2]],
      jurisdiction: gaz.jurisdictions[bestEntry[3]],
      matchSource: 'gazetteer'
    };
  }

  // If the entire query itself is a GTA municipality name
  const wholeMuniIdx = municipalities.indexOf(primary);
  if (wholeMuniIdx >= 0) {
    const muniEntry = entries.find((e) => e[2] === wholeMuniIdx && e[1] === 'p');
    if (muniEntry) {
      return {
        cellId: muniEntry[6],
        lat: muniEntry[4],
        lng: muniEntry[5],
        matchedName: muniEntry[0],
        matchSource: 'municipality'
      };
    }
  }

  return null;
}

function getLocationVibes(args = {}, neighborhoods = []) {
  const grid = loadGridBundle();
  const hasCellId = typeof args.cellId === 'string' && args.cellId.trim().length > 0;
  const hasAddress = typeof args.address === 'string' && args.address.trim().length > 0;

  const latNum = args.lat !== undefined && args.lat !== null && args.lat !== '' ? Number(args.lat) : NaN;
  const lngNum = args.lng !== undefined && args.lng !== null && args.lng !== '' ? Number(args.lng) : NaN;
  const hasLat = args.lat !== undefined && args.lat !== null && args.lat !== '';
  const hasLng = args.lng !== undefined && args.lng !== null && args.lng !== '';
  const hasValidCoords = Number.isFinite(latNum) && Number.isFinite(lngNum);

  if (!hasCellId && !hasAddress && !hasValidCoords) {
    return {
      isError: true,
      inBounds: false,
      cell: null,
      error:
        hasLat || hasLng
          ? 'Both numeric lat and lng must be provided together.'
          : 'Provide either { lat, lng }, { cellId }, or { address } to query GTA 500m grid vibes.'
    };
  }

  // 1. Direct cellId lookup
  if (hasCellId) {
    const cid = args.cellId.trim().toUpperCase();
    const raw = grid.cells[cid];
    if (!raw) {
      return {
        inBounds: false,
        cell: null,
        query: { cellId: cid },
        error: `Cell ID "${cid}" is outside the Greater Toronto Area (GTA) 500m grid.`
      };
    }
    return {
      inBounds: true,
      query: { cellId: cid },
      cell: decodeCell(cid, raw, grid, neighborhoods)
    };
  }

  // 2. Coordinate lookup (exact EPSG:26917 500m lattice)
  if (hasValidCoords) {
    if (latNum < 42.5 || latNum > 45.5 || lngNum < -81.5 || lngNum > -77.5) {
      return {
        inBounds: false,
        cell: null,
        query: { lat: latNum, lng: lngNum },
        error: 'Coordinates are outside the Greater Toronto Area (GTA) boundary.'
      };
    }

    const { cellId, col, row } = coordsToCellId(latNum, lngNum, grid);
    const raw = cellId ? grid.cells[cellId] : null;
    if (!raw) {
      return {
        inBounds: false,
        cell: null,
        query: { lat: latNum, lng: lngNum, col, row },
        error: 'Coordinates fall outside the official GTA 500m grid (e.g., Lake Ontario or outside GTA).'
      };
    }

    return {
      inBounds: true,
      query: { lat: latNum, lng: lngNum },
      cell: decodeCell(cellId, raw, grid, neighborhoods)
    };
  }

  // 3. Offline GTA gazetteer address lookup
  const resolved = resolveAddressInGazetteer(args.address);
  if (!resolved) {
    return {
      inBounds: false,
      cell: null,
      query: { address: args.address },
      error: `Address "${args.address}" is outside the Greater Toronto Area (GTA) or could not be matched.`
    };
  }

  let cid = resolved.cellId;
  if (!cid && Number.isFinite(resolved.lat) && Number.isFinite(resolved.lng)) {
    cid = coordsToCellId(resolved.lat, resolved.lng, grid).cellId;
  }

  const raw = cid ? grid.cells[cid] : null;
  if (!raw) {
    return {
      inBounds: false,
      cell: null,
      query: { address: args.address },
      error: `Resolved location for "${args.address}" falls outside the GTA 500m grid.`
    };
  }

  return {
    inBounds: true,
    query: {
      address: args.address,
      matchedName: resolved.matchedName,
      matchSource: resolved.matchSource
    },
    cell: decodeCell(cid, raw, grid, neighborhoods)
  };
}

module.exports = {
  wgs84ToUtm17N,
  coordsToCellId,
  getLocationVibes,
  loadGridBundle
};
