import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { neighborhoodsData } from './data/neighborhoodsData';
import VibeQuiz from './components/VibeQuiz';
import MapWidget from './components/MapWidget';
import NeighborhoodDetails from './components/NeighborhoodDetails';
import Footer from './components/Footer';
import PrivacyPolicy from './components/PrivacyPolicy';
import ContactB2B from './components/ContactB2B';
import ConnectMCP from './components/ConnectMCP';
import HeatmapAtlas from './components/HeatmapAtlas';
import CreatorsNotes from './components/CreatorsNotes';
import SampleReports from './components/SampleReports';
import LandingPage from './components/LandingPage';
import Blog from './components/Blog';
import AuthModal from './components/AuthModal';
import SEOHead from './components/SEOHead';
import ComparisonView from './components/ComparisonView';
import GuideView from './components/GuideView';
import PreferencesPanel from './components/PreferencesPanel';
import { supabase } from './supabaseClient';
import { UserPreferencesProvider } from './UserPreferencesContext';
import logoPurple from './assets/logo-purple.png';
import logoWhite from './assets/logo-white.png';
import './App.css';
import './styles/editorial.css';

import { SpeedInsights } from "@vercel/speed-insights/react";
import { generateDynamicIsochroneZones } from './utils/isochroneGenerator';

// Haversine formula to calculate distance between two lat/lng coordinates in km
const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Sigmoidal commute decay — smooth, psychologically accurate scoring
// Score drops gradually past target, not in harsh steps
const sigmoidCommuteScore = (estMinutes, targetMinutes = 30) => {
  const kappa = 0.12; // steepness of decay curve
  return 100 / (1 + Math.exp(kappa * (estMinutes - targetMinutes)));
};

// Cosine similarity between user preference vector and neighborhood feature vector
// Both vectors normalized to [0,1] before comparison
const cosineLifestyleSimilarity = (userWeights, areaAmenities, amenityKeys) => {
  let dot = 0, uMag = 0, nMag = 0;
  amenityKeys.forEach(key => {
    const u = (userWeights[key] ?? 0) / 2;          // normalize 0-2 → 0-1
    const n = (areaAmenities?.[key] ?? 5) / 10;       // normalize 0-10 → 0-1
    dot  += u * n;
    uMag += u * u;
    nMag += n * n;
  });
  const magnitude = Math.sqrt(uMag) * Math.sqrt(nMag);
  return magnitude > 0 ? (dot / magnitude) * 100 : 50;
};

// Auto-generate human-readable "Why this match?" bullets
const generateMatchExplanation = (area, userPreferences, subScores) => {
  const reasons = [];
  const lifestyle = userPreferences?.lifestyle || {};
  const transitMode = userPreferences?.transitMode || 'transit';
  const isRemote = userPreferences?.isRemote || false;

  // Commute
  if (isRemote) {
    reasons.push({ type: 'positive', text: 'Remote-work friendly — walkability prioritized over commute' });
  } else if (subScores.commute >= 80) {
    reasons.push({ type: 'positive', text: `Short ${transitMode} commute to your destination(s)` });
  } else if (subScores.commute < 45) {
    reasons.push({ type: 'warning', text: `Commute longer than ideal via ${transitMode}` });
  }

  // Amenity highlights
  if (lifestyle.cafes_restaurants > 0 && area.amenities?.cafes_restaurants >= 8)
    reasons.push({ type: 'positive', text: `Vibrant dining & café scene (${area.amenities.cafes_restaurants}/10)` });
  if (lifestyle.parks_nature > 0 && area.amenities?.parks_nature >= 7)
    reasons.push({ type: 'positive', text: `Excellent parks & green space access (${area.amenities.parks_nature}/10)` });
  if (lifestyle.dog_parks > 0 && area.amenities?.dog_parks >= 7)
    reasons.push({ type: 'positive', text: `Great dog parks & pet-friendly spaces (${area.amenities.dog_parks}/10)` });
  if (lifestyle.malls_shopping > 0 && area.amenities?.malls_shopping >= 7)
    reasons.push({ type: 'positive', text: `Strong retail & shopping corridor` });
  if (lifestyle.premium_groceries > 0 && area.amenities?.premium_groceries >= 7)
    reasons.push({ type: 'positive', text: `Organic & premium grocery access nearby` });
  if (lifestyle.libraries_civic > 0 && area.amenities?.libraries_civic >= 7)
    reasons.push({ type: 'positive', text: `Well-served community & civic amenities` });

  // Lifestyle mismatches
  if (lifestyle.parks_nature === 2 && (area.amenities?.parks_nature ?? 0) < 5)
    reasons.push({ type: 'warning', text: `Limited green space — parks are a must-have for you` });
  if (lifestyle.cafes_restaurants === 2 && (area.amenities?.cafes_restaurants ?? 0) < 5)
    reasons.push({ type: 'warning', text: `Below-average dining options for your food-focused lifestyle` });

  // Transit
  if (area.transit?.walkability >= 8)
    reasons.push({ type: 'positive', text: `Highly walkable — most errands done on foot (${area.transit.walkability}/10)` });

  // Budget
  if (userPreferences?.profile === 'student' && area.priceBracket === '$$$$')
    reasons.push({ type: 'warning', text: 'Luxury price bracket — above typical student budget' });

  return reasons.slice(0, 4); // cap at 4 bullets
};
const DEFAULT_PREFERENCES = {
  profile: 'professional',
  commuteLocations: [{ address: 'Downtown Toronto', lat: 43.6532, lng: -79.3832, frequency: 'daily' }],
  isRemote: false,
  transitMode: 'transit',
  lifestyle: { cafes_restaurants: 1, parks_nature: 1 }
};

export default function App() {
  const [view, setView] = useState('landing'); // 'landing' | 'quiz' | 'results' | 'privacy' | 'contact' | 'blog' | 'compare' | 'guide'
  const [activeBlogSlug, setActiveBlogSlug] = useState(null);
  const [activeComparePair, setActiveComparePair] = useState(null);
  const [activeGuideSlug, setActiveGuideSlug] = useState(null);
  const [activeHeatmapVibe, setActiveHeatmapVibe] = useState('cafes');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('hv_theme') || 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme);
    try {
      localStorage.setItem('hv_theme', theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const [userPreferences, setUserPreferences] = useState(null);
  const [isPremiumUnlocked, setIsPremiumUnlocked] = useState(false);
  const [selectedArea, setSelectedArea] = useState(null);
  const [cityFilter, setCityFilter] = useState('All');
  const [showPreferencesPanel, setShowPreferencesPanel] = useState(false);

  // Auth State
  const [session, setSession] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [customSearchAddress, setCustomSearchAddress] = useState('');
  const [isSearchingAnchor, setIsSearchingAnchor] = useState(false);

  const handleSetCustomAnchor = async (e) => {
    e?.preventDefault();
    if (!customSearchAddress.trim()) return;
    setIsSearchingAnchor(true);
    try {
      const cleanAddr = customSearchAddress.trim();
      const queries = [
        /gta|toronto|mississauga|brampton|markham|vaughan|oakville|pickering|richmond hill|ajax|whitby|oshawa/i.test(cleanAddr)
          ? cleanAddr
          : `${cleanAddr}, Greater Toronto Area, Ontario, Canada`,
        cleanAddr
      ];

      for (const q of queries) {
        // GTA Viewbox: -79.95,44.15,-78.85,43.35
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&viewbox=-79.95,44.15,-78.85,43.35&bounded=1&countrycodes=ca&limit=1`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'HomeVibesApp/1.0 (https://homevibes.app)' }
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.length > 0) {
            const lat = parseFloat(data[0].lat);
            const lng = parseFloat(data[0].lon);

            // Verify strict GTA bounding box
            if (lat >= 43.35 && lat <= 44.15 && lng >= -79.95 && lng <= -78.85) {
              const newLoc = {
                address: customSearchAddress,
                lat,
                lng,
                frequency: 'daily'
              };
              setUserPreferences(prev => ({
                ...(prev || DEFAULT_PREFERENCES),
                isRemote: false,
                commuteLocations: [newLoc]
              }));
              break;
            }
          }
        }
      }
    } catch (err) {
      console.error("Custom anchor search error:", err);
    } finally {
      setIsSearchingAnchor(false);
    }
  };

  const navigateTo = useCallback((path, push = true) => {
    if (push && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    const parts = path.split('/').filter(Boolean);
    if (parts[0] === 'insights' || parts[0] === 'blog') {
      setView('blog');
      setActiveBlogSlug(parts[1] || null);
    } else if (parts[0] === 'compare') {
      setView('compare');
      setActiveComparePair(parts[1] || 'junction-vs-leslieville');
    } else if (parts[0] === 'guides') {
      setView('guide');
      setActiveGuideSlug(parts[1] || 'best-toronto-neighborhoods-for-remote-workers');
    } else if (parts[0] === 'privacy') {
      setView('privacy');
    } else if (parts[0] === 'contact') {
      setView('contact');
    } else if (parts[0] === 'connect') {
      setView('connect');
    } else if (parts[0] === 'heatmaps') {
      setView('heatmaps');
      setActiveHeatmapVibe(parts[1] || 'cafes');
    } else if (parts[0] === 'creators-notes') {
      setView('creators');
    } else if (parts[0] === 'reports') {
      setView('reports');
    } else if (parts[0] === 'quiz') {
      setView('quiz');
    } else if (parts[0] === 'results') {
      setView('results');
    } else {
      if (userPreferences) setView('results');
      else setView('landing');
    }
    window.scrollTo(0, 0);
  }, [userPreferences]);

  // Synchronize state with URL location
  const handleLocationChange = useCallback(() => {
    const path = window.location.pathname;
    if (path === '/insights' || path === '/insights/' || path === '/blog' || path === '/blog/') {
      setView('blog');
      setActiveBlogSlug(null);
    } else if (path.startsWith('/insights/') || path.startsWith('/blog/')) {
      const parts = path.split('/').filter(Boolean);
      const slug = parts[1];
      setView('blog');
      setActiveBlogSlug(slug || null);
    } else if (path.startsWith('/compare/')) {
      const pair = path.replace('/compare/', '').replace(/\/$/, '');
      setView('compare');
      setActiveComparePair(pair || 'junction-vs-leslieville');
    } else if (path.startsWith('/guides/')) {
      const slug = path.replace('/guides/', '').replace(/\/$/, '');
      setView('guide');
      setActiveGuideSlug(slug || 'best-toronto-neighborhoods-for-remote-workers');
    } else if (path.startsWith('/neighborhoods/')) {
      const nid = path.replace('/neighborhoods/', '').replace(/\/$/, '');
      const area = neighborhoodsData.find(n => n.id === nid || n.id === `toronto-${nid}`);
      if (area) {
        setSelectedArea(area);
        setView('results');
      } else {
        setView('results');
      }
    } else if (path === '/privacy' || path === '/privacy/') {
      setView('privacy');
    } else if (path === '/contact' || path === '/contact/') {
      setView('contact');
    } else if (path === '/connect' || path === '/connect/') {
      setView('connect');
    } else if (path === '/heatmaps' || path === '/heatmaps/') {
      setView('heatmaps');
      setActiveHeatmapVibe('cafes');
    } else if (path.startsWith('/heatmaps/')) {
      const vibeSlug = path.replace('/heatmaps/', '').replace(/\/$/, '');
      setView('heatmaps');
      setActiveHeatmapVibe(vibeSlug || 'cafes');
    } else if (path === '/creators-notes' || path === '/creators-notes/') {
      setView('creators');
    } else if (path === '/reports' || path === '/reports/') {
      setView('reports');
    } else if (path === '/quiz' || path === '/quiz/') {
      setView('quiz');
    } else if (path === '/results' || path === '/results/') {
      setView('results');
    } else {
      if (userPreferences) {
        setView('results');
      } else {
        setView('landing');
      }
    }
  }, [userPreferences]);



  useEffect(() => {
    handleLocationChange();
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, [handleLocationChange]);

  // Initialize Auth & Fetch Preferences
  useEffect(() => {
    const fetchUserPreferences = async (userId) => {
      try {
        const { data, error } = await supabase
          .from('user_preferences')
          .select('*')
          .eq('id', userId)
          .single();
        
        if (error) {
          console.warn('Could not fetch preferences:', error.message);
          return;
        }

        if (data && data.preferences) {
          setUserPreferences(data.preferences);
          setView('results');
        }
      } catch (err) {
        console.error('Error fetching preferences:', err);
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserPreferences(session.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchUserPreferences(session.user.id);
      } else {
        setUserPreferences(null);
        // Removed setView('landing') here because it was overwriting deep links (like /insights)
        // handleLocationChange will correctly resolve the view based on the URL.
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const saveUserPreferences = async (prefs) => {
    if (!session) return;
    try {
      await supabase
        .from('user_preferences')
        .upsert({ 
          id: session.user.id, 
          role: 'resident', 
          preferences: prefs 
        });

      // Also sync to contact_leads table for unified B2B lead intelligence
      if (session.user?.email) {
        await supabase
          .from('contact_leads')
          .insert([{
            email: session.user.email,
            full_name: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
            source: 'authenticated_user_quiz_preferences',
            neighborhood: prefs?.commuteLocations?.[0]?.address || 'GTA Search',
            created_at: new Date().toISOString()
          }]);
      }
    } catch (err) {
      console.error('Error saving preferences and lead record:', err);
    }
  };

  const trackEvent = useCallback(async (eventType, eventData) => {
    try {
      await supabase.from('user_events').insert({
        user_id: session?.user?.id || null,
        event_type: eventType,
        event_data: eventData
      });
    } catch (err) {
      console.error('Analytics error:', err);
    }
  }, [session]);

  const handleCityFilter = (city) => {
    setCityFilter(city);
    trackEvent('FILTER_CITY', { city });
  };

  const handleSelectArea = (area) => {
    setSelectedArea(area);
    if (area) {
      trackEvent('VIEW_NEIGHBORHOOD', { neighborhood: area.name, city: area.city });
    }
  };


  // ─── Upgraded Matching Algorithm ───────────────────────────────────────────
  // v2: Sigmoidal commute decay + Cosine similarity + Score explainability
  const matchedNeighborhoods = useMemo(() => {
    const prefs = userPreferences || DEFAULT_PREFERENCES;

    const profile = prefs.profile || 'professional';
    const commuteLocations = prefs.commuteLocations || [];
    const isRemote = prefs.isRemote || false;
    const transitMode = prefs.transitMode || 'transit';
    const lifestyle = prefs.lifestyle || {};
    const amenityKeys = Object.keys(lifestyle).filter(k => (lifestyle[k] || 0) > 0);

    // 1. Generate dynamic spatial micro-zone candidates around ALL user anchor locations
    let dynamicIsochroneAreas = [];
    if (commuteLocations && commuteLocations.length > 0) {
      commuteLocations.forEach(loc => {
        if (loc.lat && loc.lng) {
          const zones = generateDynamicIsochroneZones(loc, prefs);
          dynamicIsochroneAreas.push(...zones);
        }
      });
    }

    // 2. Combine static curated dataset + dynamic isochrone spatial candidates
    const pool = [...neighborhoodsData, ...dynamicIsochroneAreas];

    return pool.map(area => {
      if (area.isDynamicArea) return area; // already evaluated with exact spatial metrics

      // ── 1. Life Stage Suitability (25% weight) ────────────────────────────
      const profileKey = profile === 'professional' ? 'single_professional' : profile;
      const suitabilityScore = area[`${profileKey}_suitability`] || 5;
      const lifeStageScore = suitabilityScore * 10; // 0–100

      // ── 2. Commute Score — Sigmoidal Decay (40% weight) ───────────────────
      // Uses smooth S-curve instead of hard step-thresholds.
      // Score decays gradually past the user's ideal commute target.
      let commuteScore = 50;
      const idealMinutes = prefs.idealCommuteMinutes || 30;

      let minEstTime = Infinity;
      let minDistKm = Infinity;

      if (isRemote) {
        commuteScore = 80 + ((area.transit?.walkability ?? 0) * 2);
      } else if (commuteLocations && commuteLocations.length > 0) {
        let totalScore = 0;
        let totalWeight = 0;

        commuteLocations.forEach(loc => {
          if (loc.lat && loc.lng && area.lat && area.lng) {
            const distKm = getDistanceFromLatLonInKm(loc.lat, loc.lng, area.lat, area.lng);
            if (distKm < minDistKm) minDistKm = distKm;

            let estTime = 60;
            if (transitMode === 'driving') estTime = (distKm * 2.2) + 4;
            if (transitMode === 'transit') estTime = (distKm * 4.2) + 8;
            if (transitMode === 'walking') estTime = distKm * 12;

            if (estTime < minEstTime) minEstTime = estTime;

            // Sigmoidal decay — smooth psychological accuracy
            const locScore = sigmoidCommuteScore(estTime, idealMinutes);

            let weight = 1;
            if (loc.frequency === 'daily')    weight = 5;
            if (loc.frequency === 'frequent') weight = 3;

            totalScore  += locScore * weight;
            totalWeight += weight;
          }
        });

        commuteScore = totalWeight > 0
          ? totalScore / totalWeight
          : (area.transit?.walkability ?? 0) * 8;
      } else if (transitMode === 'walking') {
        commuteScore = (area.transit?.walkability ?? 0) * 10;
      } else {
        commuteScore = (area.transit?.walkability ?? 0) * 8;
      }

      const closestEstTime = minEstTime !== Infinity ? Math.round(minEstTime) : null;
      const isWithinIsochroneBuffer = closestEstTime !== null ? closestEstTime <= idealMinutes : false;
      const isochroneBufferBadge = (commuteLocations && commuteLocations.length > 0 && !isRemote && closestEstTime !== null)
        ? (isWithinIsochroneBuffer 
            ? `🎯 Within ${closestEstTime}-min Commute Isochrone Buffer` 
            : `⏱️ ${closestEstTime}-min Commute (${closestEstTime - idealMinutes}m over target)`)
        : null;

      // ── 3. Lifestyle Match — Cosine Similarity (25% weight) ───────────────
      // Treats user preferences and neighborhood attributes as vectors.
      let amenitiesScore = 50;
      if (amenityKeys.length > 0) {
        // Blend cosine similarity (holistic) with must-have penalty (hard constraints)
        const cosineSim = cosineLifestyleSimilarity(lifestyle, area.amenities, amenityKeys);

        // Apply hard penalty for unmet must-haves
        let mustHavePenalty = 0;
        amenityKeys.forEach(key => {
          if (lifestyle[key] === 2 && (area.amenities?.[key] ?? 5) < 5) {
            mustHavePenalty += 15; // unmet must-have — deduct 15pts each
          }
        });
        amenitiesScore = Math.max(0, cosineSim - mustHavePenalty);
      } else {
        amenitiesScore = 75; // no preferences set — neutral
      }

      // ── 4. Budget & Affordability Penalty (10% weight) ───────────────────
      let budgetPenalty = 0;
      if (profile === 'student' && area.priceBracket === '$$$$') budgetPenalty = 25;
      else if (profile === 'student' && area.priceBracket === '$$$')  budgetPenalty = 12;

      // ── 5. Total Compatibility Score & Geodesic Distance Penalty ─────────
      const hasCommuteLocs = commuteLocations && commuteLocations.length > 0 && !isRemote;
      const wCommute   = hasCommuteLocs ? 0.60 : 0.35;
      const wLifeStage = hasCommuteLocs ? 0.15 : 0.25;
      const wAmenities = hasCommuteLocs ? 0.20 : 0.30;
      const wWalk      = hasCommuteLocs ? 0.05 : 0.10;

      const rawScore =
        (lifeStageScore * wLifeStage) +
        (commuteScore   * wCommute) +
        (amenitiesScore * wAmenities) +
        ((area.transit?.walkability ?? 0) * 10 * wWalk) -
        budgetPenalty;

      // Strict out-of-corridor distance multiplier
      let distanceMultiplier = 1.0;
      if (hasCommuteLocs && minDistKm !== Infinity) {
        if (minDistKm > 45)      distanceMultiplier = 0.15; // 85% penalty for areas >45km away
        else if (minDistKm > 30) distanceMultiplier = 0.40; // 60% penalty for areas >30km away
        else if (minDistKm > 18) distanceMultiplier = 0.75; // 25% penalty for areas >18km away
      }

      const finalScore = Math.min(99, Math.max(15, Math.round(rawScore * distanceMultiplier)));

      const subScores = {
        lifeStage:  Math.round(lifeStageScore),
        commute:    Math.min(100, Math.round(commuteScore)),
        amenities:  Math.round(amenitiesScore),
        walkability: (area.transit?.walkability ?? 0) * 10,
      };

      // ── 6. Score Explainability Bullets ──────────────────────────────────
      const matchReasons = generateMatchExplanation(area, prefs, subScores);

      return {
        ...area,
        subScores,
        matchScore: finalScore,
        matchReasons,
        closestEstTime,
        isWithinIsochroneBuffer,
        isochroneBufferBadge
      };
    }).sort((a, b) => b.matchScore - a.matchScore);
  }, [userPreferences]);

  const handleQuizComplete = (prefs) => {
    setUserPreferences(prefs);
    navigateTo('/results');
    // Persist to Supabase if logged in
    if (session) {
      saveUserPreferences(prefs);
    }
  };

  // Pre-select best match when view changes to results
  useEffect(() => {
    if (view === 'results' && matchedNeighborhoods.length > 0 && !selectedArea) {
      setSelectedArea(matchedNeighborhoods[0]);
    }
  }, [view, matchedNeighborhoods, selectedArea, setSelectedArea]);

  // Get distinct cities for filter tabs
  const cities = useMemo(() => {
    const list = new Set(neighborhoodsData.map(area => area.city.split(' ')[0])); // Get base city name e.g. "Toronto"
    return ['All', ...Array.from(list)];
  }, []);

  // Filtered Neighborhood List
  const filteredAreas = useMemo(() => {
    if (!cityFilter || cityFilter.toUpperCase() === 'ALL') return matchedNeighborhoods;
    return matchedNeighborhoods.filter(area => area.city && area.city.toUpperCase().includes(cityFilter.toUpperCase()));
  }, [matchedNeighborhoods, cityFilter]);

  const handleRetakeQuiz = () => {
    setUserPreferences(null);
    setSelectedArea(null);
    setCityFilter('All');
    navigateTo('/');
  };

  return (
    <UserPreferencesProvider initialPreferences={userPreferences}>
      <div className="app-container">
      <SEOHead
        title={selectedArea ? `${selectedArea.name} | Toronto Neighborhood Vibe Profile & Real Estate Insights` : 'HomeVibes | Where Your Lifestyle Matches Home'}
        description={selectedArea ? `Explore ${selectedArea.name} in Toronto: lifestyle vibe match, average rent/buy prices, commute access, and neighborhood amenities.` : 'Discover Toronto neighborhoods tailored to your unique vibe, commute, budget, and lifestyle preferences.'}
        canonicalUrl={`https://homevibes.app${window.location.pathname}`}
      />
      {/* Modern Sticky Navigation */}
      <header className="hv-header">
        <div className="hv-header-inner">
          <a href="/" className="hv-brand" onClick={(e) => { e.preventDefault(); navigateTo('/'); }}>
            <img
              src={theme === 'dark' ? logoWhite : logoPurple}
              alt="HomeVibes"
              className="hv-brand-logo"
            />
            <span className="hv-brand-pill">500m Atlas</span>
          </a>

          <nav className="hv-nav" aria-label="Primary">
            <a href="/results" className={`hv-nav-link ${view === 'results' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); navigateTo('/results'); }}>Explore Map</a>
            <a href="/heatmaps" className={`hv-nav-link ${view === 'heatmaps' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); navigateTo('/heatmaps'); }}>Vibe Heatmaps</a>
            <a href="/reports" className={`hv-nav-link ${view === 'reports' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); navigateTo('/reports'); }}>Sample Reports</a>
            <a href="/insights" className={`hv-nav-link ${view === 'blog' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); navigateTo('/insights'); }}>Insights</a>
            <a href="/creators-notes" className={`hv-nav-link ${view === 'creators' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); navigateTo('/creators-notes'); }}>Creators&rsquo; Notes</a>
            <a href="/connect" className={`hv-nav-link ${view === 'connect' ? 'active' : ''}`} onClick={(e) => { e.preventDefault(); navigateTo('/connect'); }}>AI Connector</a>
          </nav>

          <div className="hv-header-actions">
            <button
              type="button"
              className="hv-theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
              )}
            </button>
            {session ? (
              <button type="button" className="hv-btn hv-btn-ghost" onClick={() => supabase.auth.signOut()}>
                Sign Out
              </button>
            ) : (
              <button type="button" className="hv-btn hv-btn-ghost" onClick={() => setShowAuthModal(true)}>
                Sign In
              </button>
            )}
            <button type="button" className="hv-btn hv-btn-primary" onClick={() => navigateTo('/quiz')}>
              Match Quiz
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={`app-main-content ${view === 'landing' ? 'landing-view-main' : ''}`}>
        {view === 'landing' ? (
          <LandingPage onStart={() => navigateTo('/quiz')} onExplore={() => navigateTo('/results')} navigateTo={navigateTo} />
        ) : view === 'quiz' ? (
          <div className="quiz-container animate-fade-in">
            <VibeQuiz onComplete={handleQuizComplete} />
          </div>
        ) : view === 'blog' ? (
          <Blog activeSlug={activeBlogSlug} navigateTo={navigateTo} />
        ) : view === 'compare' ? (
          <ComparisonView pairSlug={activeComparePair} navigateTo={navigateTo} onStartQuiz={() => navigateTo('/quiz')} />
        ) : view === 'guide' ? (
          <GuideView guideSlug={activeGuideSlug} navigateTo={navigateTo} onStartQuiz={() => navigateTo('/quiz')} />
        ) : view === 'privacy' ? (
            <PrivacyPolicy setView={setView} navigateTo={navigateTo} />
        ) : view === 'contact' ? (
            <ContactB2B setView={setView} navigateTo={navigateTo} />
        ) : view === 'connect' ? (
            <ConnectMCP setView={setView} navigateTo={navigateTo} />
        ) : view === 'heatmaps' ? (
            <HeatmapAtlas activeVibe={activeHeatmapVibe} navigateTo={navigateTo} />
        ) : view === 'creators' ? (
            <CreatorsNotes navigateTo={navigateTo} />
        ) : view === 'reports' ? (
            <SampleReports navigateTo={navigateTo} />
          ) : (
            <div className="results-dashboard-wrapper">
              <div className="results-layout animate-fade-in">
              {/* Left Column: List of Matches */}
              <div className="results-list-column">
                <div className="list-column-header">
                  <h3 className="display-font">Neighborhood Matches</h3>
                  <p className="list-subtitle">Sorted by computed lifestyle compatibility index</p>

                  {/* Dynamic Location Isochrone Search Bar */}
                  <form onSubmit={handleSetCustomAnchor} className="hv-explore-search-form">
                    <input
                      type="text"
                      placeholder="Search any GTA address (e.g. Bayview, Unionville, High Park)..."
                      value={customSearchAddress}
                      onChange={(e) => setCustomSearchAddress(e.target.value)}
                      className="hv-explore-input"
                    />
                    <div className="hv-explore-search-actions">
                      <button
                        type="submit"
                        className="hv-btn hv-btn-primary"
                        disabled={isSearchingAnchor || !customSearchAddress.trim()}
                        style={{ flex: 1, minBlockSize: '2.25rem', padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                      >
                        {isSearchingAnchor ? 'Searching...' : 'Evaluate Location'}
                      </button>
                      <button
                        type="button"
                        className="hv-btn hv-btn-secondary"
                        onClick={() => setShowPreferencesPanel(!showPreferencesPanel)}
                        style={{ minBlockSize: '2.25rem', padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                        title="Refine Preferences"
                      >
                        Filters
                      </button>
                    </div>
                  </form>
                  
                  {showPreferencesPanel && (
                    <PreferencesPanel 
                      currentPreferences={userPreferences || DEFAULT_PREFERENCES} 
                      onSave={(newPrefs) => {
                        setUserPreferences(newPrefs);
                        if (session) saveUserPreferences(newPrefs);
                        setShowPreferencesPanel(false);
                      }}
                      onClose={() => setShowPreferencesPanel(false)}
                    />
                  )}
                </div>

                {/* City Filters */}
                <div className="city-filters-scroll">
                  {cities.map(city => (
                    <button
                      key={city}
                      className={`filter-tab luxury-filter-tab ${cityFilter === city ? 'active' : ''}`}
                      onClick={() => handleCityFilter(city)}
                    >
                      {city}
                    </button>
                  ))}
                </div>

                {/* Matches List */}
                <div className="matches-list luxury-scroll">
                  {filteredAreas.length > 0 ? (
                    filteredAreas.map(area => {
                      const isSelected = selectedArea?.id === area.id;
                      const scoreColor =
                        area.matchScore >= 90 ? 'var(--accent-primary)' :
                        area.matchScore >= 75 ? 'var(--ink-primary)' :
                        'var(--ink-secondary)';

                      return (
                        <div
                          key={area.id}
                          className={`match-list-card luxury-match-card ${isSelected ? 'active' : ''}`}
                          onClick={() => handleSelectArea(area)}
                        >
                          <div className="match-card-header">
                            <div className="match-card-title-wrap">
                              <span className="match-card-city uppercase">{area.city}</span>
                              <h4 className="match-card-name display-font">{area.name}</h4>
                            </div>
                            <span className="match-card-score display-font" style={{ color: scoreColor, borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-strong)' }}>
                              {area.matchScore}%
                            </span>
                          </div>
                          {area.isochroneBufferBadge && (
                            <div className={`hv-commute-badge ${area.isWithinIsochroneBuffer ? 'is-within' : 'is-outside'}`}>
                              {area.isochroneBufferBadge.replace(/^[^\w]+/, '')}
                            </div>
                          )}
                          <p className="match-card-desc">{area.description.substring(0, 100)}...</p>
                          <div className="match-card-meta">
                            <span className="platinum-text">Class: {area.priceBracket}</span>
                            <span>Walkability: {area.transit?.walkability ?? 0}/10</span>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="no-matches-msg card-subglass luxury-subcard">
                      No neighborhoods found matching this city filter. Try selecting 'All' or adjusting your quiz parameters.
                    </div>
                  )}
                </div>
              </div>

              {/* Middle Column: Leaflet Map */}
              <div className="results-map-column" style={{ position: 'relative' }}>
                  <MapWidget
                    neighborhoods={filteredAreas}
                    selectedNeighborhood={selectedArea}
                    onSelectNeighborhood={(area) => setSelectedArea(area)}
                    userPreferences={userPreferences}
                    theme={theme}
                  />
              </div>

              {/* Right Column: Details Panel */}
              <div className="results-details-column">
                <NeighborhoodDetails
                  selectedArea={selectedArea || filteredAreas[0]}
                  userPreferences={userPreferences}
                  isPremiumUnlocked={isPremiumUnlocked}
                  setIsPremiumUnlocked={setIsPremiumUnlocked}
                  onClose={() => setSelectedArea(null)}
                />
              </div>
            </div>

            {/* Premium Insights & Custom Dossier Banner */}
            <div className="premium-insights-banner animate-fade-in card-subglass">
              <div className="insights-content">
                <h3 className="display-font">Want a Bespoke Pre-Investment Urban Analysis?</h3>
                <p>Inspect 10 real client persona dossiers or commission a custom 5-page GTA spatial report before buying or investing.</p>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="hv-btn hv-btn-primary"
                  onClick={() => navigateTo('/reports')}
                >
                  View Sample Reports &rarr;
                </button>
                <button
                  type="button"
                  className="hv-btn hv-btn-secondary"
                  onClick={() => navigateTo('/insights')}
                >
                  Market Insights
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
      {/* Footer */}
      <Footer setView={setView} navigateTo={navigateTo} theme={theme} />
      <SpeedInsights />
    </div>
    </UserPreferencesProvider>
  );
}





