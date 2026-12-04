const fs = require('fs');
const path = require('path');
const { getLocationVibes } = require('./gridLookup');

const DOMAIN = 'https://homevibes.app';
const UTM = '?utm_source=mcp&utm_medium=connector';

let cachedBundle = null;

function loadBundle() {
  if (cachedBundle) return cachedBundle;
  const bundlePath = path.join(__dirname, '..', '_data', 'homevibes-mcp-data.json');
  cachedBundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
  return cachedBundle;
}

// Cross-walk between neighborhoodsData IDs and gtaMarketIntelligence IDs
const MARKET_INTEL_CROSSWALK = {
  'downtown-toronto': 'waterfront-financial',
  'cityplace': 'waterfront-financial',
  'leslieville': 'leslieville',
  'willowdale': 'north-york-centre',
  'port-credit': 'port-credit',
  'unionville': 'markham-unionville',
  'cornell': 'markham-unionville',
  'downtown-brampton': 'brampton-downtown',
  'old-oakville': 'oakville-downtown',
  'bronte-harbour': 'oakville-downtown',
  'scarborough-bluffs': 'scarborough-town',
  'ossington-trinity': 'the-junction',
  'roncesvalles': 'roncesvalles-highpark',
  'high-park': 'roncesvalles-highpark',
  'yorkville': 'yorkville-annex',
  'liberty-village': 'king-west',
  'king-west': 'king-west',
  'the-beaches': 'the-beaches',
  'mimico-waterfront': 'etobicoke-centre',
  'square-one': 'mississauga-city-centre',
  'streetsville': 'streetsville',
  'vaughan-vmc': 'vaughan-metropolitan',
  'richmond-hill-heritage': 'north-york-centre',
  'the-danforth': 'danforth-greektown',
  'etobicoke-centre': 'etobicoke-centre'
};

// Known aliases so queries like "The Junction", "Annex", "Yonge & Eglinton" resolve seamlessly
const NEIGHBORHOOD_ALIASES = {
  'junction': 'ossington-trinity',
  'the-junction': 'ossington-trinity',
  'dupont': 'ossington-trinity',
  'trinity-bellwoods': 'ossington-trinity',
  'annex': 'yorkville',
  'the-annex': 'yorkville',
  'danforth': 'the-danforth',
  'greektown': 'the-danforth',
  'waterfront': 'cityplace',
  'harbourfront': 'cityplace',
  'north-york': 'willowdale',
  'north-york-centre': 'willowdale',
  'markham': 'unionville',
  'oakville': 'old-oakville',
  'mississauga': 'square-one',
  'brampton': 'downtown-brampton',
  'vaughan': 'vaughan-vmc',
  'vmc': 'vaughan-vmc',
  'mimico': 'mimico-waterfront',
  'humber-bay': 'mimico-waterfront',
  'bluffs': 'scarborough-bluffs',
  'scarborough': 'scarborough-bluffs',
  'swansea': 'high-park'
};

// Known GTA anchor coordinates for text destinations
const GTA_ANCHORS = {
  'downtown': { name: 'Downtown Toronto (Union / Financial Core)', lat: 43.6532, lng: -79.3832 },
  'downtown toronto': { name: 'Downtown Toronto (Union / Financial Core)', lat: 43.6532, lng: -79.3832 },
  'union station': { name: 'Union Station, Toronto', lat: 43.6453, lng: -79.3806 },
  'financial district': { name: 'Financial District, Toronto', lat: 43.6487, lng: -79.3817 },
  'north york': { name: 'North York Centre / Sheppard-Yonge', lat: 43.7615, lng: -79.4111 },
  'north-york': { name: 'North York Centre / Sheppard-Yonge', lat: 43.7615, lng: -79.4111 },
  'mississauga': { name: 'Mississauga City Centre / Square One', lat: 43.5933, lng: -79.6441 },
  'square one': { name: 'Square One, Mississauga', lat: 43.5933, lng: -79.6441 },
  'markham': { name: 'Markham / Unionville Tech Corridor', lat: 43.8561, lng: -79.3370 },
  'unionville': { name: 'Unionville, Markham', lat: 43.8668, lng: -79.3120 },
  'vaughan': { name: 'Vaughan Metropolitan Centre (VMC)', lat: 43.7942, lng: -79.5270 },
  'etobicoke': { name: 'Etobicoke Centre / Kipling Hub', lat: 43.6460, lng: -79.5360 },
  'scarborough': { name: 'Scarborough Town Centre', lat: 43.7764, lng: -79.2578 },
  'oakville': { name: 'Oakville GO / Old Oakville', lat: 43.4475, lng: -79.6667 },
  'brampton': { name: 'Downtown Brampton GO', lat: 43.6860, lng: -79.7600 },
  'richmond hill': { name: 'Richmond Hill Centre', lat: 43.8710, lng: -79.4370 },
  'pickering': { name: 'Pickering Town Centre / GO', lat: 43.8354, lng: -79.0868 },
  'yorkville': { name: 'Yorkville / Bloor-Yonge', lat: 43.6708, lng: -79.3899 },
  'uoft': { name: 'University of Toronto (St. George)', lat: 43.6629, lng: -79.3957 },
  'tmu': { name: 'Toronto Metropolitan University', lat: 43.6577, lng: -79.3788 },
  'york university': { name: 'York University (Keele Campus)', lat: 43.7735, lng: -79.5019 }
};

const AMENITY_KEYS = [
  'cafes_restaurants',
  'gyms',
  'malls_shopping',
  'parks_nature',
  'peace_quiet',
  'family_friendly',
  'libraries_civic',
  'premium_groceries',
  'budget_groceries',
  'dog_parks'
];

function getMarketRecordForArea(areaId, marketNeighborhoods = []) {
  const mappedId = MARKET_INTEL_CROSSWALK[areaId] || areaId;
  return (
    marketNeighborhoods.find((m) => m.id === areaId) ||
    marketNeighborhoods.find((m) => m.id === mappedId) ||
    null
  );
}

// Haversine distance in km (exact formula from src/App.js)
function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Sigmoidal commute decay (exact formula from src/App.js)
function sigmoidCommuteScore(estMinutes, targetMinutes = 30) {
  const kappa = 0.12;
  return 100 / (1 + Math.exp(kappa * (estMinutes - targetMinutes)));
}

// Cosine lifestyle similarity (exact formula from src/App.js)
function cosineLifestyleSimilarity(userWeights, areaAmenities, amenityKeys) {
  let dot = 0;
  let uMag = 0;
  let nMag = 0;
  amenityKeys.forEach((key) => {
    const u = (userWeights[key] ?? 0) / 2;
    const n = (areaAmenities?.[key] ?? 5) / 10;
    dot += u * n;
    uMag += u * u;
    nMag += n * n;
  });
  const magnitude = Math.sqrt(uMag) * Math.sqrt(nMag);
  return magnitude > 0 ? (dot / magnitude) * 100 : 50;
}

function generateMatchExplanation(area, prefs, subScores) {
  const reasons = [];
  const lifestyle = prefs.lifestyle || {};
  const transitMode = prefs.transitMode || 'transit';
  const isRemote = prefs.isRemote || false;

  if (isRemote) {
    reasons.push('Remote-work friendly — walkability prioritized over commute');
  } else if (subScores.commute >= 80) {
    reasons.push(`Short ${transitMode} commute to your destination (${area.closestEstTime} min est.)`);
  } else if (subScores.commute < 45) {
    reasons.push(`Commute longer than ideal via ${transitMode} (${area.closestEstTime} min est.)`);
  }

  if (lifestyle.cafes_restaurants > 0 && area.amenities?.cafes_restaurants >= 8)
    reasons.push(`Vibrant dining & café scene (${area.amenities.cafes_restaurants}/10)`);
  if (lifestyle.parks_nature > 0 && area.amenities?.parks_nature >= 7)
    reasons.push(`Excellent parks & green space access (${area.amenities.parks_nature}/10)`);
  if (lifestyle.dog_parks > 0 && area.amenities?.dog_parks >= 7)
    reasons.push(`Great dog parks & pet-friendly spaces (${area.amenities.dog_parks}/10)`);
  if (lifestyle.malls_shopping > 0 && area.amenities?.malls_shopping >= 7)
    reasons.push(`Strong retail & shopping corridor (${area.amenities.malls_shopping}/10)`);
  if (lifestyle.premium_groceries > 0 && area.amenities?.premium_groceries >= 7)
    reasons.push(`Organic & premium grocery access nearby (${area.amenities.premium_groceries}/10)`);
  if (lifestyle.libraries_civic > 0 && area.amenities?.libraries_civic >= 7)
    reasons.push(`Well-served community & civic amenities (${area.amenities.libraries_civic}/10)`);
  if (lifestyle.peace_quiet > 0 && area.amenities?.peace_quiet >= 7)
    reasons.push(`Peaceful & quiet residential streets (${area.amenities.peace_quiet}/10)`);
  if (lifestyle.family_friendly > 0 && area.amenities?.family_friendly >= 8)
    reasons.push(`Top family-friendly environment & schools (${area.amenities.family_friendly}/10)`);

  if (area.transit?.walkability >= 8)
    reasons.push(`Highly walkable — most errands done on foot (${area.transit.walkability}/10)`);

  return reasons.slice(0, 4);
}

function resolveAnchorCoordinates(destination, neighborhoods) {
  if (!destination) return null;
  const key = String(destination).trim().toLowerCase();
  if (!key || key === 'remote' || key === 'work from home' || key === 'wfh') {
    return { isRemote: true };
  }
  if (GTA_ANCHORS[key]) {
    return GTA_ANCHORS[key];
  }
  for (const [anchorKey, coords] of Object.entries(GTA_ANCHORS)) {
    if (key.includes(anchorKey) || anchorKey.includes(key)) {
      return coords;
    }
  }
  const matchedNeighborhood = findNeighborhoodByQuery(destination, neighborhoods);
  if (matchedNeighborhood) {
    return {
      name: `${matchedNeighborhood.name} (${matchedNeighborhood.city})`,
      lat: matchedNeighborhood.lat,
      lng: matchedNeighborhood.lng
    };
  }
  return GTA_ANCHORS['downtown'];
}

function findNeighborhoodByQuery(query, neighborhoods) {
  if (!query) return null;
  const q = String(query).trim().toLowerCase();
  const slug = q.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const exactOrPartial =
    neighborhoods.find((n) => n.id.toLowerCase() === q || n.id.toLowerCase() === slug) ||
    neighborhoods.find((n) => n.name.toLowerCase() === q) ||
    neighborhoods.find((n) => n.id.toLowerCase().includes(slug) || slug.includes(n.id.toLowerCase())) ||
    neighborhoods.find((n) => n.name.toLowerCase().includes(q));

  if (exactOrPartial) return exactOrPartial;

  const aliasId = NEIGHBORHOOD_ALIASES[slug] || NEIGHBORHOOD_ALIASES[q];
  if (aliasId) {
    const aliased = neighborhoods.find((n) => n.id === aliasId);
    if (aliased) return aliased;
  }

  return neighborhoods.find((n) => n.city.toLowerCase().includes(q)) || null;
}

// ─── Tool 1: match_neighborhoods ─────────────────────────────────────────────
function matchNeighborhoods(args = {}) {
  const { neighborhoods, marketIntelligence } = loadBundle();
  const profile = ['student', 'professional', 'family', 'senior'].includes(args.profile)
    ? args.profile
    : 'professional';
  const transitMode = ['transit', 'driving', 'walking'].includes(args.transitMode)
    ? args.transitMode
    : 'transit';
  const idealCommuteMinutes = Number(args.idealCommuteMinutes) || 30;
  const maxRentMonthly = args.maxRentMonthly ? Number(args.maxRentMonthly) : null;
  const maxBuyPrice = args.maxBuyPrice ? Number(args.maxBuyPrice) : null;
  const cityFilter = args.city ? String(args.city).trim().toLowerCase() : null;
  const limit = Math.min(10, Math.max(1, Number(args.limit) || 5));

  const resolvedAnchor = resolveAnchorCoordinates(args.commuteDestination, neighborhoods);
  const isRemote = Boolean(args.isRemote) || Boolean(resolvedAnchor?.isRemote);

  // Build lifestyle weight map (0 = ignore, 1 = nice-to-have, 2 = must-have)
  const lifestyle = {};
  if (Array.isArray(args.mustHaveAmenities)) {
    args.mustHaveAmenities.forEach((k) => {
      if (AMENITY_KEYS.includes(k)) lifestyle[k] = 2;
    });
  }
  if (Array.isArray(args.niceToHaveAmenities)) {
    args.niceToHaveAmenities.forEach((k) => {
      if (AMENITY_KEYS.includes(k) && !lifestyle[k]) lifestyle[k] = 1;
    });
  }
  if (args.lifestyle && typeof args.lifestyle === 'object') {
    for (const [k, v] of Object.entries(args.lifestyle)) {
      if (AMENITY_KEYS.includes(k)) lifestyle[k] = Number(v) || 0;
    }
  }
  if (Object.keys(lifestyle).length === 0) {
    lifestyle.cafes_restaurants = 1;
    lifestyle.parks_nature = 1;
  }

  const amenityKeys = Object.keys(lifestyle).filter((k) => (lifestyle[k] || 0) > 0);
  const hasCommuteLocs = Boolean(resolvedAnchor && resolvedAnchor.lat && !isRemote);

  let pool = neighborhoods;
  if (cityFilter && cityFilter !== 'all') {
    const filtered = pool.filter((n) => n.city.toLowerCase().includes(cityFilter));
    if (filtered.length > 0) pool = filtered;
  }

  const scored = pool.map((area) => {
    const profileKey = profile === 'professional' ? 'single_professional' : profile;
    const suitabilityScore = area[`${profileKey}_suitability`] || 5;
    const lifeStageScore = suitabilityScore * 10;

    let commuteScore = 50;
    let closestEstTime = null;
    let distKm = null;

    if (isRemote) {
      commuteScore = 80 + (area.transit?.walkability ?? 0) * 2;
    } else if (hasCommuteLocs) {
      distKm = getDistanceFromLatLonInKm(resolvedAnchor.lat, resolvedAnchor.lng, area.lat, area.lng);
      let estTime = 60;
      if (transitMode === 'driving') estTime = distKm * 2.2 + 4;
      if (transitMode === 'transit') estTime = distKm * 4.2 + 8;
      if (transitMode === 'walking') estTime = distKm * 12;
      closestEstTime = Math.round(estTime);
      commuteScore = sigmoidCommuteScore(estTime, idealCommuteMinutes);
    } else {
      commuteScore = (area.transit?.walkability ?? 0) * 8;
    }

    let amenitiesScore = 75;
    if (amenityKeys.length > 0) {
      const cosineSim = cosineLifestyleSimilarity(lifestyle, area.amenities, amenityKeys);
      let mustHavePenalty = 0;
      amenityKeys.forEach((key) => {
        if (lifestyle[key] === 2 && (area.amenities?.[key] ?? 5) < 5) {
          mustHavePenalty += 15;
        }
      });
      amenitiesScore = Math.max(0, cosineSim - mustHavePenalty);
    }

    let budgetPenalty = 0;
    if (profile === 'student' && area.priceBracket.startsWith('$$$$')) budgetPenalty += 25;
    else if (profile === 'student' && area.priceBracket.startsWith('$$$')) budgetPenalty += 12;
    if (maxRentMonthly && area.avgRentNum > maxRentMonthly) {
      budgetPenalty += Math.min(30, Math.round(((area.avgRentNum - maxRentMonthly) / maxRentMonthly) * 50));
    }
    if (maxBuyPrice && area.avgBuyNum > maxBuyPrice) {
      budgetPenalty += Math.min(30, Math.round(((area.avgBuyNum - maxBuyPrice) / maxBuyPrice) * 50));
    }

    const wCommute = hasCommuteLocs ? 0.60 : 0.35;
    const wLifeStage = hasCommuteLocs ? 0.15 : 0.25;
    const wAmenities = hasCommuteLocs ? 0.20 : 0.30;
    const wWalk = hasCommuteLocs ? 0.05 : 0.10;

    const rawScore =
      lifeStageScore * wLifeStage +
      commuteScore * wCommute +
      amenitiesScore * wAmenities +
      (area.transit?.walkability ?? 0) * 10 * wWalk -
      budgetPenalty;

    let distanceMultiplier = 1.0;
    if (hasCommuteLocs && distKm !== null) {
      if (distKm > 45) distanceMultiplier = 0.15;
      else if (distKm > 30) distanceMultiplier = 0.40;
      else if (distKm > 18) distanceMultiplier = 0.75;
    }

    const matchScore = Math.min(99, Math.max(15, Math.round(rawScore * distanceMultiplier)));
    const subScores = {
      lifeStage: Math.round(lifeStageScore),
      commute: Math.min(100, Math.round(commuteScore)),
      amenities: Math.round(amenitiesScore),
      walkability: (area.transit?.walkability ?? 0) * 10
    };

    const marketRecord = getMarketRecordForArea(area.id, marketIntelligence.neighborhoods);
    const enrichedArea = { ...area, closestEstTime };
    const matchReasons = generateMatchExplanation(
      enrichedArea,
      { profile, lifestyle, transitMode, isRemote },
      subScores
    );

    return {
      rank: 0,
      id: area.id,
      name: area.name,
      city: area.city,
      matchScore,
      subScores,
      priceBracket: area.priceBracket,
      avgRent: area.avgRent,
      avgBuy: area.avgBuy,
      priceSqFtBuy: marketRecord?.priceSqFtBuy || null,
      demandVelocityDays: marketRecord?.demandVelocityDays || null,
      estimatedCommuteMinutes: closestEstTime,
      walkability: `${area.transit?.walkability ?? 0}/10`,
      transitQuality: `${area.transit?.transit_quality ?? 0}/10`,
      vibeTags: area.tags,
      whyThisMatches: matchReasons,
      pros: area.pros,
      cons: area.cons,
      deepLink: `${DOMAIN}/neighborhoods/${area.id}${UTM}`
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  const topMatches = scored.slice(0, limit).map((item, idx) => ({ ...item, rank: idx + 1 }));

  return {
    criteriaUsed: {
      profile,
      commuteDestination: isRemote ? 'Remote / Work From Home' : resolvedAnchor?.name || 'Downtown Toronto',
      transitMode,
      idealCommuteMinutes,
      maxRentMonthly,
      maxBuyPrice,
      lifestylePriorities: lifestyle
    },
    matches: topMatches,
    interactiveMapUrl: `${DOMAIN}/results${UTM}`,
    quizUrl: `${DOMAIN}/quiz${UTM}`
  };
}

// ─── Tool 2: get_neighborhood ────────────────────────────────────────────────
function getNeighborhood(args = {}) {
  const { neighborhoods, marketIntelligence } = loadBundle();
  const query = args.neighborhood || args.id || args.name;
  const area = findNeighborhoodByQuery(query, neighborhoods);

  if (!area) {
    return {
      error: `Could not find a GTA neighborhood matching "${query}".`,
      availableNeighborhoods: neighborhoods.map((n) => ({ id: n.id, name: n.name, city: n.city }))
    };
  }

  const qSlug = String(query || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const directMarketMatch = (marketIntelligence.neighborhoods || []).find(
    (m) => m.id === qSlug || m.name.toLowerCase().includes(String(query || '').trim().toLowerCase())
  );
  const marketRecord = directMarketMatch || getMarketRecordForArea(area.id, marketIntelligence.neighborhoods);

  return {
    id: area.id,
    name: area.name,
    city: area.city,
    coordinates: { lat: area.lat, lng: area.lng },
    priceBracket: area.priceBracket,
    avgRent: area.avgRent,
    avgBuy: area.avgBuy,
    description: area.description,
    vibeTags: area.tags,
    suitabilityScoresOutOf10: {
      student: area.student_suitability,
      singleProfessional: area.single_professional_suitability,
      family: area.family_suitability,
      senior: area.senior_suitability
    },
    amenitiesOutOf10: area.amenities,
    transitOutOf10: area.transit,
    commutesMinutes: area.commutes,
    localSpots: area.localSpots,
    pros: area.pros,
    cons: area.cons,
    marketIntelligence2026: marketRecord
      ? {
          microMarketId: marketRecord.id,
          microMarketName: marketRecord.name,
          priceSqFtBuy: marketRecord.priceSqFtBuy,
          avgRentMonthly: marketRecord.avgRentMonthly,
          demandVelocityDays: marketRecord.demandVelocityDays,
          devApplicationsActive: marketRecord.devApplicationsActive,
          sentimentScore: marketRecord.sentimentScore,
          sentimentLabel: marketRecord.sentimentLabel,
          sentimentSummary: marketRecord.sentimentSummary,
          topThemes: marketRecord.topThemes,
          concerns: marketRecord.concerns
        }
      : null,
    links: {
      homevibesProfile: `${DOMAIN}/neighborhoods/${area.id}${UTM}`,
      interactiveMap: `${DOMAIN}/results${UTM}`
    }
  };
}

// ─── Tool 3: compare_neighborhoods ───────────────────────────────────────────
function compareNeighborhoods(args = {}) {
  const { neighborhoods, marketIntelligence } = loadBundle();
  const rawList = Array.isArray(args.neighborhoods)
    ? args.neighborhoods
    : [args.neighborhoodA, args.neighborhoodB, args.neighborhoodC].filter(Boolean);

  const resolved = [];
  for (const q of rawList) {
    const found = findNeighborhoodByQuery(q, neighborhoods);
    if (found && !resolved.some((r) => r.id === found.id)) {
      resolved.push(found);
    }
  }

  if (resolved.length < 2) {
    return {
      error: 'Please provide at least two valid GTA neighborhoods to compare (e.g. ["leslieville", "roncesvalles"]).',
      availableNeighborhoods: neighborhoods.map((n) => ({ id: n.id, name: n.name, city: n.city }))
    };
  }

  const compared = resolved.slice(0, 3).map((area) => {
    const mkt = getMarketRecordForArea(area.id, marketIntelligence.neighborhoods);
    return {
      id: area.id,
      name: area.name,
      city: area.city,
      priceBracket: area.priceBracket,
      avgRent: area.avgRent,
      avgRentNum: area.avgRentNum,
      avgBuy: area.avgBuy,
      avgBuyNum: area.avgBuyNum,
      priceSqFtBuy: mkt?.priceSqFtBuy || null,
      demandVelocityDays: mkt?.demandVelocityDays || null,
      sentimentScore: mkt?.sentimentScore || null,
      suitability: {
        student: area.student_suitability,
        professional: area.single_professional_suitability,
        family: area.family_suitability,
        senior: area.senior_suitability
      },
      walkability: area.transit?.walkability,
      transitQuality: area.transit?.transit_quality,
      highwayAccess: area.transit?.highway_access,
      amenities: area.amenities,
      commutes: area.commutes,
      vibeTags: area.tags,
      pros: area.pros,
      cons: area.cons,
      deepLink: `${DOMAIN}/neighborhoods/${area.id}${UTM}`
    };
  });

  const cheapestRent = [...compared].sort((a, b) => a.avgRentNum - b.avgRentNum)[0];
  const cheapestBuy = [...compared].sort((a, b) => a.avgBuyNum - b.avgBuyNum)[0];
  const mostWalkable = [...compared].sort((a, b) => (b.walkability || 0) - (a.walkability || 0))[0];
  const bestForFamilies = [...compared].sort((a, b) => (b.suitability.family || 0) - (a.suitability.family || 0))[0];
  const bestDining = [...compared].sort(
    (a, b) => (b.amenities?.cafes_restaurants || 0) - (a.amenities?.cafes_restaurants || 0)
  )[0];
  const bestParks = [...compared].sort(
    (a, b) => (b.amenities?.parks_nature || 0) - (a.amenities?.parks_nature || 0)
  )[0];

  const pairSlug = `${compared[0].id}-vs-${compared[1].id}`;

  return {
    comparedNeighborhoods: compared,
    categoryWinners: {
      mostAffordableRent: `${cheapestRent.name} (${cheapestRent.avgRent})`,
      mostAffordableBuy: `${cheapestBuy.name} (${cheapestBuy.avgBuy})`,
      mostWalkable: `${mostWalkable.name} (${mostWalkable.walkability}/10)`,
      bestForFamilies: `${bestForFamilies.name} (${bestForFamilies.suitability.family}/10)`,
      bestDiningAndCafes: `${bestDining.name} (${bestDining.amenities?.cafes_restaurants}/10)`,
      bestParksAndNature: `${bestParks.name} (${bestParks.amenities?.parks_nature}/10)`
    },
    comparisonPageUrl: `${DOMAIN}/compare/${pairSlug}${UTM}`
  };
}

// ─── Tool 4: get_market_stats ────────────────────────────────────────────────
function getMarketStats(args = {}) {
  const { marketIntelligence, neighborhoods } = loadBundle();
  const records = marketIntelligence.neighborhoods || [];
  const query = args.neighborhood || args.city || args.region || '';
  const sortBy = args.sortBy || 'sentimentScore';

  let filtered = records;
  if (query && String(query).trim().toLowerCase() !== 'all') {
    const q = String(query).trim().toLowerCase();
    filtered = records.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        (r.region && r.region.toLowerCase().includes(q))
    );
    if (filtered.length === 0) {
      const staticArea = findNeighborhoodByQuery(query, neighborhoods);
      if (staticArea) {
        const mappedMkt = getMarketRecordForArea(staticArea.id, records);
        if (mappedMkt) {
          filtered = [mappedMkt];
        }
      }
    }
  }

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'priceSqFtAsc') return a.priceSqFtBuy - b.priceSqFtBuy;
    if (sortBy === 'priceSqFtDesc') return b.priceSqFtBuy - a.priceSqFtBuy;
    if (sortBy === 'rentAsc') return a.avgRentMonthly - b.avgRentMonthly;
    if (sortBy === 'fastestSelling') return a.demandVelocityDays - b.demandVelocityDays;
    if (sortBy === 'mostDevelopment') return b.devApplicationsActive - a.devApplicationsActive;
    return (b.sentimentScore || 0) - (a.sentimentScore || 0);
  });

  return {
    meta: marketIntelligence.meta,
    count: sorted.length,
    microMarkets: sorted.map((m) => ({
      id: m.id,
      name: m.name,
      city: m.city,
      region: m.region,
      priceSqFtBuyCad: m.priceSqFtBuy,
      avgRentMonthlyCad: m.avgRentMonthly,
      demandVelocityDaysOnMarket: m.demandVelocityDays,
      activeDevelopmentApplications: m.devApplicationsActive,
      topDevelopmentProjects: m.devApplicationsTop3,
      residentSentimentScore: m.sentimentScore,
      residentSentimentLabel: m.sentimentLabel,
      residentSentimentSummary: m.sentimentSummary,
      topThemes: m.topThemes,
      residentConcerns: m.concerns,
      deepLink: `${DOMAIN}/neighborhoods/${m.id}${UTM}`
    })),
    insightsHubUrl: `${DOMAIN}/insights${UTM}`
  };
}

// ─── Tool 5: search_insights ─────────────────────────────────────────────────
function searchInsights(args = {}) {
  const { blogPosts, guides } = loadBundle();
  const query = String(args.query || '').trim().toLowerCase();
  const category = args.category ? String(args.category).trim().toLowerCase() : null;
  const limit = Math.min(10, Math.max(1, Number(args.limit) || 5));

  const terms = query.split(/\s+/).filter(Boolean);

  const scoredPosts = blogPosts.map((post) => {
    let score = 0;
    const titleLower = (post.title || '').toLowerCase();
    const excerptLower = (post.excerpt || '').toLowerCase();
    const snippetLower = (post.snippet || '').toLowerCase();
    const catLower = (post.category || '').toLowerCase();

    if (category && catLower.includes(category)) score += 10;

    if (terms.length === 0) {
      score += 1;
    } else {
      for (const term of terms) {
        if (titleLower.includes(term)) score += 8;
        if (excerptLower.includes(term)) score += 4;
        if (catLower.includes(term)) score += 3;
        if (snippetLower.includes(term)) score += 2;
      }
    }

    return {
      type: 'article',
      title: post.title,
      slug: post.slug,
      date: post.date,
      category: post.category,
      readTime: post.readTime,
      excerpt: post.excerpt,
      url: `${DOMAIN}/insights/${post.slug}${UTM}`,
      _score: score
    };
  });

  const scoredGuides = guides.map((guide) => {
    let score = 0;
    const titleLower = (guide.title || '').toLowerCase();
    const descLower = (guide.description || '').toLowerCase();
    const personaLower = (guide.persona || '').toLowerCase();

    if (terms.length > 0) {
      for (const term of terms) {
        if (titleLower.includes(term)) score += 7;
        if (personaLower.includes(term)) score += 5;
        if (descLower.includes(term)) score += 3;
      }
    }

    return {
      type: 'curated_guide',
      title: guide.title,
      slug: guide.slug,
      persona: guide.persona,
      description: guide.description,
      topNeighborhoodIds: guide.topNeighborhoodIds,
      highlights: guide.highlights,
      url: `${DOMAIN}/guides/${guide.slug}${UTM}`,
      _score: score
    };
  });

  const matchedArticles = scoredPosts
    .filter((p) => p._score > 0)
    .sort((a, b) => b._score - a._score)
    .slice(0, limit)
    .map(({ _score, ...rest }) => rest);

  const matchedGuides = scoredGuides
    .filter((g) => g._score > 0)
    .sort((a, b) => b._score - a._score)
    .slice(0, 3)
    .map(({ _score, ...rest }) => rest);

  return {
    query: args.query || 'Latest GTA Real Estate Insights',
    articles: matchedArticles.length > 0 ? matchedArticles : scoredPosts.slice(0, limit).map(({ _score, ...r }) => r),
    curatedGuides: matchedGuides,
    allInsightsUrl: `${DOMAIN}/insights${UTM}`
  };
}

// ─── MCP Tool Definitions (JSON Schema + Safety Annotations) ─────────────────
const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
};

const MCP_TOOLS = [
  {
    name: 'match_neighborhoods',
    title: 'Match Neighborhoods by Lifestyle, Commute & Budget',
    description:
      'Ranks neighborhoods using the HomeVibes v2 lifestyle matching algorithm (sigmoidal commute decay + cosine amenity similarity + life-stage suitability). Use when a user asks where to live based on commute destination, budget, life stage, or daily vibe preferences.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        profile: {
          type: 'string',
          enum: ['student', 'professional', 'family', 'senior'],
          description: 'User life stage profile (default: "professional").'
        },
        commuteDestination: {
          type: 'string',
          description:
            'Work or study commute destination (e.g., "Downtown", "Union Station", "North York", "Mississauga", "Markham", or "remote").'
        },
        isRemote: {
          type: 'boolean',
          description: 'Set true if the user works remotely and prioritizes neighborhood walkability over commute.'
        },
        transitMode: {
          type: 'string',
          enum: ['transit', 'driving', 'walking'],
          description: 'Primary commute mode (default: "transit").'
        },
        idealCommuteMinutes: {
          type: 'number',
          description: 'Target maximum one-way commute time in minutes (default: 30).'
        },
        maxRentMonthly: {
          type: 'number',
          description: 'Optional monthly rent budget (e.g., 2500).'
        },
        maxBuyPrice: {
          type: 'number',
          description: 'Optional home purchase budget (e.g., 950000).'
        },
        city: {
          type: 'string',
          description: 'Optional city or municipality filter.'
        },
        mustHaveAmenities: {
          type: 'array',
          items: {
            type: 'string',
            enum: AMENITY_KEYS
          },
          description:
            'High-priority amenities (0-10 scored categories): cafes_restaurants, gyms, malls_shopping, parks_nature, peace_quiet, family_friendly, libraries_civic, premium_groceries, budget_groceries, dog_parks.'
        },
        niceToHaveAmenities: {
          type: 'array',
          items: {
            type: 'string',
            enum: AMENITY_KEYS
          },
          description: 'Secondary nice-to-have amenity keys.'
        },
        limit: {
          type: 'number',
          description: 'Number of top neighborhood matches to return (1-10, default: 5).'
        }
      }
    }
  },
  {
    name: 'get_neighborhood',
    title: 'Get Neighborhood Vibe & Real Estate Profile',
    description:
      'Returns the complete HomeVibes profile for a specific neighborhood, including average rent, home buying price, $/sq ft, suitability scores, 10 amenity ratings, transit & walkability scores, commute times, local spots, pros/cons, and resident sentiment.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        neighborhood: {
          type: 'string',
          description:
            'Neighborhood name or slug (e.g., "Leslieville", "ossington-trinity", "king-west", "port-credit", "unionville", "yorkville", "the-beaches", "high-park", "roncesvalles").'
        }
      },
      required: ['neighborhood']
    }
  },
  {
    name: 'compare_neighborhoods',
    title: 'Compare 2–3 Neighborhoods Side-by-Side',
    description:
      'Compares 2 or 3 neighborhoods head-to-head across rent, purchase prices, $/sq ft, walkability, transit, family suitability, dining, parks, pros/cons, and declares category winners.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        neighborhoods: {
          type: 'array',
          items: { type: 'string' },
          minItems: 2,
          maxItems: 3,
          description: 'Array of 2 or 3 neighborhood names or IDs to compare (e.g. ["Leslieville", "Roncesvalles"]).'
        }
      },
      required: ['neighborhoods']
    }
  },
  {
    name: 'get_market_stats',
    title: 'Get Real Estate Market Intelligence & Resident Sentiment',
    description:
      'Retrieves micro-market real estate metrics ($/sq ft buy benchmarks, average monthly rent, days-on-market demand velocity, active development applications, and AI-analyzed resident sentiment + concerns).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        neighborhood: {
          type: 'string',
          description:
            'Optional neighborhood, city, or region filter (or "all").'
        },
        sortBy: {
          type: 'string',
          enum: ['sentimentScore', 'priceSqFtAsc', 'priceSqFtDesc', 'rentAsc', 'fastestSelling', 'mostDevelopment'],
          description: 'How to sort the returned micro-markets (default: "sentimentScore").'
        }
      }
    }
  },
  {
    name: 'search_insights',
    title: 'Search HomeVibes Real Estate Articles & Neighborhood Guides',
    description:
      'Searches HomeVibes urban data blog posts and curated persona guides for market trends, transit corridors, school districts, and neighborhood vibe analysis.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search keywords, neighborhood name, or lifestyle topic (e.g., "remote workers", "families", "transit", "condo").'
        },
        category: {
          type: 'string',
          description: 'Optional article category filter (e.g., "Market Trends", "Neighborhood Spotlights", "Urban Planning").'
        },
        limit: {
          type: 'number',
          description: 'Maximum number of articles to return (default: 5).'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'get_location_vibes',
    title: 'Get 500m Grid Square Vibes for Any GTA Address, Coordinates, or Cell ID',
    description:
      'Resolves any Greater Toronto Area (GTA) street address, latitude/longitude coordinate pair, or 500m grid cell ID (e.g. GTA_C126_R081) to its pre-computed 500m spatial square with all 12 lifestyle vibe scores (cafes, libraries, grocery_stores, gyms, pubs, dining, parks, transit, schools, shopping, healthcare, arts), POI counts, 8 persona fit scores, local archetype, and nearest HomeVibes neighborhood.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        lat: {
          type: 'number',
          description: 'WGS84 latitude (e.g., 43.6453). Must be paired with lng.'
        },
        lng: {
          type: 'number',
          description: 'WGS84 longitude (e.g., -79.3806). Must be paired with lat.'
        },
        address: {
          type: 'string',
          description: 'GTA street address or landmark (e.g., "Union Station, Toronto", "100 City Centre Dr, Mississauga").'
        },
        cellId: {
          type: 'string',
          description: 'Canonical 500m GTA grid cell ID (e.g., "GTA_C126_R081").'
        }
      }
    }
  }
];

function executeTool(name, args = {}) {
  switch (name) {
    case 'match_neighborhoods':
      return matchNeighborhoods(args);
    case 'get_neighborhood':
      return getNeighborhood(args);
    case 'compare_neighborhoods':
      return compareNeighborhoods(args);
    case 'get_market_stats':
      return getMarketStats(args);
    case 'search_insights':
      return searchInsights(args);
    case 'get_location_vibes':
      return getLocationVibes(args, loadBundle().neighborhoods);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

module.exports = {
  MCP_TOOLS,
  executeTool,
  loadBundle
};
