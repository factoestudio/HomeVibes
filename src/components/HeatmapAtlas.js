import React, { useEffect, useRef, useState, useCallback } from 'react';
import SEOHead from './SEOHead';

const VIBE_LIST = [
  { id: 'cafes', short: 'Cafes', name: 'Cafes & Coffee Culture' },
  { id: 'libraries', short: 'Libraries', name: 'Libraries & Civic Study' },
  { id: 'grocery_stores', short: 'Groceries', name: 'Grocery & Daily Markets' },
  { id: 'gyms', short: 'Gyms', name: 'Gyms & Fitness Studios' },
  { id: 'pubs', short: 'Pubs', name: 'Pubs & Neighborhood Bars' },
  { id: 'dining_restaurants', short: 'Dining', name: 'Dining & Restaurants' },
  { id: 'parks_nature', short: 'Parks', name: 'Parks & Ravine Nature' },
  { id: 'transit_access', short: 'Transit', name: 'Transit & Rapid Rail' },
  { id: 'schools_family', short: 'Schools', name: 'Schools & Family Life' },
  { id: 'shopping_retail', short: 'Shopping', name: 'Shopping & Retail Strips' },
  { id: 'healthcare_wellness', short: 'Healthcare', name: 'Healthcare & Wellness' },
  { id: 'arts_culture', short: 'Arts', name: 'Arts & Cultural Venues' }
];

const JURISDICTIONS = ['All', 'Toronto', 'Halton', 'Peel', 'York', 'Durham'];

// Real GTA geographic anchor labels in canonical 500m (col, row) grid space
const GTA_CITY_LABELS = [
  { name: 'TORONTO', col: 126, row: 82, major: true },
  { name: 'MISSISSAUGA', col: 83, row: 69, major: true },
  { name: 'OAKVILLE', col: 78, row: 36, major: false },
  { name: 'BURLINGTON', col: 58, row: 11, major: false },
  { name: 'BRAMPTON', col: 64, row: 90, major: true },
  { name: 'VAUGHAN', col: 102, row: 115, major: false },
  { name: 'MARKHAM', col: 136, row: 131, major: true },
  { name: 'PICKERING', col: 172, row: 124, major: false },
  { name: 'OSHAWA', col: 207, row: 139, major: true },
  { name: 'LAKE ONTARIO', col: 150, row: 38, water: true }
];

// High-contrast HomeVibes brand cartographic ramp (Slate Plum -> Deep Violet -> Amethyst -> Official #B05EF1 -> Luminous Lavender)
const COLOR_STOPS = [
  [0, [29, 25, 43]],
  [25, [76, 29, 149]],
  [55, [124, 58, 237]],
  [80, [176, 94, 241]],
  [100, [233, 213, 255]]
];

function scoreToColor(score) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  if (s <= 0.01) return '#161324';
  for (let i = 1; i < COLOR_STOPS.length; i++) {
    const [s1, c1] = COLOR_STOPS[i - 1];
    const [s2, c2] = COLOR_STOPS[i];
    if (s <= s2) {
      const t = (s - s1) / (s2 - s1 || 1);
      const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
      const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
      const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
      return `rgb(${r},${g},${b})`;
    }
  }
  return '#E9D5FF';
}

export default function HeatmapAtlas({ activeVibe: initialVibe, navigateTo, compact = false }) {
  const validInitial = VIBE_LIST.some((v) => v.id === initialVibe) ? initialVibe : 'cafes';
  const [activeVibe, setActiveVibe] = useState(validInitial);
  const [activeJur, setActiveJur] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchStatus, setSearchStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedCell, setSelectedCell] = useState(null);
  const [stats, setStats] = useState(null);
  const [topCells, setTopCells] = useState([]);
  const [tooltip, setTooltip] = useState(null);

  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const dataRef = useRef(null);
  const cellsRef = useRef([]);
  const lookupRef = useRef(new Map());
  const viewRef = useRef({ scale: 2.0, offsetX: 0, offsetY: 0, maxCol: 276, maxRow: 276 });
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0 });

  useEffect(() => {
    if (initialVibe && VIBE_LIST.some((v) => v.id === initialVibe)) {
      setActiveVibe(initialVibe);
    }
  }, [initialVibe]);

  const decodeCell = useCallback((cid, vibeId) => {
    const data = dataRef.current;
    if (!data || !data.cells[cid]) return null;
    const rec = data.cells[cid];
    const d = rec.d;
    const vIdx = Math.max(0, data.vibe_keys.indexOf(vibeId));
    const personaStart = 9 + data.vibe_keys.length;
    let topPersona = data.persona_keys[0] || 'professional';
    let bestP = -1;
    for (let i = 0; i < data.persona_keys.length; i++) {
      const ps = Number(d[personaStart + i] || 0);
      if (ps > bestP) {
        bestP = ps;
        topPersona = data.persona_keys[i];
      }
    }
    return {
      cellId: cid,
      col: d[0],
      row: d[1],
      jurisdiction: data.jurisdictions[d[2]] || '',
      municipality: data.municipalities[d[3]] || '',
      lat: d[4],
      lng: d[5],
      totalPois: d[6],
      overallVibeIndex: d[7],
      archetype: (data.archetypes[d[8]] && data.archetypes[d[8]].label) || 'GTA Square',
      score: Number(rec.v[vIdx] || 0),
      poiCount: Number(d[9 + vIdx] || 0),
      topPersona
    };
  }, []);

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const data = dataRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 540;
    ctx.clearRect(0, 0, w, h);

    const { scale, offsetX, offsetY, maxRow } = viewRef.current;
    const vIdx = Math.max(0, data.vibe_keys.indexOf(activeVibe));
    const jurIdx = activeJur === 'All' ? -1 : data.jurisdictions.indexOf(activeJur);
    const cellPx = Math.max(1.3, scale);

    const list = cellsRef.current;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const d = item.rec.d;
      const x = offsetX + d[0] * scale;
      const y = offsetY + (maxRow - d[1]) * scale;
      if (x + cellPx < 0 || y + cellPx < 0 || x > w || y > h) continue;
      ctx.fillStyle =
        jurIdx >= 0 && d[2] !== jurIdx
          ? 'rgba(148, 163, 184, 0.12)'
          : scoreToColor(item.rec.v[vIdx]);
      ctx.fillRect(x, y, Math.ceil(cellPx), Math.ceil(cellPx));
    }

    // Selected square highlight
    if (selectedCell && data.cells[selectedCell.cellId]) {
      const d = data.cells[selectedCell.cellId].d;
      const x = offsetX + d[0] * scale;
      const y = offsetY + (maxRow - d[1]) * scale;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 2, y - 2, Math.max(6, cellPx + 4), Math.max(6, cellPx + 4));
    }

    // On-canvas GTA geographic city & water reference labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < GTA_CITY_LABELS.length; i++) {
      const lbl = GTA_CITY_LABELS[i];
      const lx = offsetX + lbl.col * scale;
      const ly = offsetY + (maxRow - lbl.row) * scale;
      if (lx < -40 || ly < -20 || lx > w + 40 || ly > h + 20) continue;
      if (lbl.water) {
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
        ctx.fillText(lbl.name, lx, ly);
      } else {
        ctx.font = lbl.major ? '700 11px "Plus Jakarta Sans", sans-serif' : '600 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
        const tw = ctx.measureText(lbl.name).width;
        ctx.fillRect(lx - tw / 2 - 4, ly - 8, tw + 8, 16);
        ctx.fillStyle = lbl.major ? '#F8FAFC' : '#CBD5E1';
        ctx.fillText(lbl.name, lx, ly);
      }
    }
  }, [activeVibe, activeJur, selectedCell]);

  const fitView = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 540;
    const { maxCol, maxRow } = viewRef.current;
    const pad = 18;
    const scale = Math.max(1.1, Math.min((w - pad * 2) / (maxCol + 1), (h - pad * 2) / (maxRow + 1)));
    viewRef.current.scale = scale;
    viewRef.current.offsetX = (w - (maxCol + 1) * scale) / 2;
    viewRef.current.offsetY = (h - (maxRow + 1) * scale) / 2;
  }, []);

  const recomputeStats = useCallback(() => {
    const data = dataRef.current;
    if (!data) return;
    const vIdx = Math.max(0, data.vibe_keys.indexOf(activeVibe));
    const jurIdx = activeJur === 'All' ? -1 : data.jurisdictions.indexOf(activeJur);
    let count = 0;
    let active = 0;
    let sum = 0;
    let peak = 0;
    const top = [];

    for (let i = 0; i < cellsRef.current.length; i++) {
      const item = cellsRef.current[i];
      const d = item.rec.d;
      if (jurIdx >= 0 && d[2] !== jurIdx) continue;
      const s = Number(item.rec.v[vIdx] || 0);
      count++;
      if (s > 0) active++;
      sum += s;
      if (s > peak) peak = s;
      if (top.length < 6 || s > top[top.length - 1].score) {
        top.push({ cid: item.cid, score: s, muni: data.municipalities[d[3]] });
        top.sort((a, b) => b.score - a.score);
        if (top.length > 6) top.pop();
      }
    }
    setStats({ count, active, mean: count ? (sum / count).toFixed(2) : '0.00', peak: peak.toFixed(1) });
    setTopCells(top);
  }, [activeVibe, activeJur]);

  useEffect(() => {
    let cancelled = false;
    fetch('/data/heatmap_grid.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        dataRef.current = data;
        viewRef.current.maxCol = data.max_col || 276;
        viewRef.current.maxRow = data.max_row || 276;
        const map = new Map();
        const list = Object.keys(data.cells).map((cid) => {
          const rec = data.cells[cid];
          map.set(`${rec.d[0]},${rec.d[1]}`, cid);
          return { cid, rec };
        });
        cellsRef.current = list;
        lookupRef.current = map;
        setLoading(false);
        if (data.cells['GTA_C126_R081']) {
          setSelectedCell(decodeCell('GTA_C126_R081', validInitial));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(`Could not load 500m grid data: ${err.message}`);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [decodeCell, validInitial]);

  useEffect(() => {
    if (loading || !dataRef.current) return;
    const resize = () => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) return;
      const rect = stage.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = compact ? 440 : 540;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fitView();
      renderCanvas();
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [loading, compact, fitView, renderCanvas]);

  useEffect(() => {
    if (loading || !dataRef.current) return;
    recomputeStats();
    if (selectedCell) {
      setSelectedCell(decodeCell(selectedCell.cellId, activeVibe));
    }
    renderCanvas();
  }, [activeVibe, activeJur, loading, recomputeStats, decodeCell, renderCanvas]); // eslint-disable-line react-hooks/exhaustive-deps

  const focusCell = (cid) => {
    const data = dataRef.current;
    const canvas = canvasRef.current;
    if (!data || !data.cells[cid] || !canvas) return;
    const d = data.cells[cid].d;
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 540;
    const nextScale = Math.max(viewRef.current.scale, 8);
    viewRef.current.scale = nextScale;
    viewRef.current.offsetX = w / 2 - d[0] * nextScale;
    viewRef.current.offsetY = h / 2 - (viewRef.current.maxRow - d[1]) * nextScale;
    setSelectedCell(decodeCell(cid, activeVibe));
    setTimeout(renderCanvas, 0);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    const data = dataRef.current;
    if (!q || !data) return;
    const upper = q.toUpperCase();
    if (data.cells[upper]) {
      setSearchStatus(`Focused ${upper}`);
      focusCell(upper);
      return;
    }
    const lower = q.toLowerCase();
    const vIdx = Math.max(0, data.vibe_keys.indexOf(activeVibe));
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < cellsRef.current.length; i++) {
      const item = cellsRef.current[i];
      const d = item.rec.d;
      const muni = (data.municipalities[d[3]] || '').toLowerCase();
      const jur = (data.jurisdictions[d[2]] || '').toLowerCase();
      if (muni.includes(lower) || jur.includes(lower)) {
        const s = Number(item.rec.v[vIdx] || 0);
        if (s > bestScore) {
          bestScore = s;
          best = item.cid;
        }
      }
    }
    if (best) {
      setSearchStatus(`Top square in "${q}": ${best}`);
      focusCell(best);
    } else {
      setSearchStatus(`No GTA square found for "${q}".`);
    }
  };

  const screenToCell = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const col = Math.floor((clientX - rect.left - viewRef.current.offsetX) / viewRef.current.scale);
    const row = viewRef.current.maxRow - Math.floor((clientY - rect.top - viewRef.current.offsetY) / viewRef.current.scale);
    return lookupRef.current.get(`${col},${row}`) || null;
  };

  const activeMeta = VIBE_LIST.find((v) => v.id === activeVibe) || VIBE_LIST[0];

  const selectVibe = (nextId) => {
    setActiveVibe(nextId);
    if (!compact && navigateTo) navigateTo(`/heatmaps/${nextId}`, true);
  };

  return (
    <div className={compact ? '' : 'hv-heatmap-page'}>
      {!compact && (
        <SEOHead
          title={`${activeMeta.name} — GTA 500m Vibe Heat Map | HomeVibes`}
          description={`Explore 29,574 half-kilometer GTA grid squares scored for ${activeMeta.name} across Toronto, Halton, Peel, York, and Durham.`}
          canonicalUrl={`https://www.homevibes.app/heatmaps/${activeVibe}`}
        />
      )}

      {!compact && (
        <div style={{ marginBottom: '1.5rem' }}>
          <span className="hv-eyebrow">EPSG:26917 Spatial Instrument &middot; 29,574 Half-Kilometer Squares</span>
          <h1 className="display-font" style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', marginBottom: '0.5rem' }}>
            GTA 500m Vibe Heat Map Atlas
          </h1>
          <p className="hv-lead-sm">
            Every square measures at most 500m across Toronto, Halton, Peel, York, and Durham, scored against 63,440 verified OpenStreetMap places.
          </p>
        </div>
      )}

      {/* 1-Click Vibe Pill Bar */}
      <div className="hv-vibe-pillbar" role="tablist" aria-label="Lifestyle vibe layers">
        {VIBE_LIST.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={activeVibe === v.id}
            className={`hv-vibe-pill ${activeVibe === v.id ? 'active' : ''}`}
            onClick={() => selectVibe(v.id)}
          >
            {v.short}
          </button>
        ))}
      </div>

      <div className="hv-heatmap-bar">
        <div className="hv-heatmap-controls">
          <select
            className="hv-select"
            aria-label="Filter by GTA region"
            value={activeJur}
            onChange={(e) => setActiveJur(e.target.value)}
          >
            {JURISDICTIONS.map((j) => (
              <option key={j} value={j}>{j === 'All' ? 'All 5 GTA Regions' : j}</option>
            ))}
          </select>
        </div>

        <form onSubmit={handleSearch} className="hv-heatmap-controls">
          <input
            type="search"
            className="hv-input"
            placeholder="Cell ID or city (e.g. Oakville)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" className="hv-btn hv-btn-secondary">Locate</button>
        </form>
      </div>

      {errorMsg && <p style={{ color: 'var(--color-danger)', marginBottom: '1rem' }}>{errorMsg}</p>}

      <div className="hv-heatmap-layout">
        <div className="hv-map-card">
          <div className="hv-map-stage" ref={stageRef} style={{ minBlockSize: compact ? '440px' : '540px' }}>
            <div className="hv-map-zoom">
              <button type="button" onClick={() => { viewRef.current.scale = Math.min(28, viewRef.current.scale * 1.35); renderCanvas(); }} aria-label="Zoom in">+</button>
              <button type="button" onClick={() => { viewRef.current.scale = Math.max(1, viewRef.current.scale / 1.35); renderCanvas(); }} aria-label="Zoom out">&minus;</button>
              <button type="button" onClick={() => { fitView(); renderCanvas(); }}>Reset</button>
            </div>

            <canvas
              ref={canvasRef}
              className="hv-map-canvas"
              style={{ blockSize: compact ? '440px' : '540px' }}
              onMouseDown={(e) => {
                dragRef.current = { dragging: true, startX: e.clientX - viewRef.current.offsetX, startY: e.clientY - viewRef.current.offsetY };
              }}
              onMouseUp={() => { dragRef.current.dragging = false; }}
              onMouseLeave={() => { dragRef.current.dragging = false; setTooltip(null); }}
              onMouseMove={(e) => {
                if (dragRef.current.dragging) {
                  viewRef.current.offsetX = e.clientX - dragRef.current.startX;
                  viewRef.current.offsetY = e.clientY - dragRef.current.startY;
                  renderCanvas();
                  return;
                }
                const cid = screenToCell(e.clientX, e.clientY);
                if (cid) {
                  const info = decodeCell(cid, activeVibe);
                  const rect = stageRef.current.getBoundingClientRect();
                  setTooltip({
                    info,
                    x: Math.min(rect.width - 230, Math.max(8, e.clientX - rect.left + 12)),
                    y: Math.min(rect.height - 80, Math.max(8, e.clientY - rect.top + 12))
                  });
                } else {
                  setTooltip(null);
                }
              }}
              onClick={(e) => {
                const cid = screenToCell(e.clientX, e.clientY);
                if (cid) setSelectedCell(decodeCell(cid, activeVibe));
              }}
              onWheel={(e) => {
                e.preventDefault();
                const rect = canvasRef.current.getBoundingClientRect();
                const mx = e.clientX - rect.left;
                const my = e.clientY - rect.top;
                const next = Math.max(1, Math.min(28, viewRef.current.scale * (e.deltaY < 0 ? 1.25 : 0.8)));
                viewRef.current.offsetX = mx - (mx - viewRef.current.offsetX) * (next / viewRef.current.scale);
                viewRef.current.offsetY = my - (my - viewRef.current.offsetY) * (next / viewRef.current.scale);
                viewRef.current.scale = next;
                renderCanvas();
              }}
            />

            {tooltip && (
              <div className="hv-map-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
                <div><strong>{tooltip.info.cellId}</strong> &middot; {tooltip.info.municipality}</div>
                <div>{activeMeta.name}: <strong>{tooltip.info.score.toFixed(1)}</strong>/100</div>
              </div>
            )}
          </div>

          {/* Unclipped Legend Footer */}
          <div className="hv-map-legend-footer">
            <span>{activeMeta.name}</span>
            <div className="hv-map-legend-scale">
              <span>0</span>
              <div className="hv-map-legend-bar" aria-hidden="true" />
              <span>100</span>
            </div>
          </div>
        </div>

        <aside className="hv-heatmap-panel">
          {searchStatus && (
            <div className="mono-font" style={{ fontSize: '0.78rem', color: 'var(--accent-primary)' }}>
              {searchStatus}
            </div>
          )}

          <div className="hv-paper-card">
            <h3>Selected 500m Square</h3>
            {selectedCell ? (
              <div>
                <div className="hv-kv-row"><span>Cell ID</span><strong className="mono-font">{selectedCell.cellId}</strong></div>
                <div className="hv-kv-row"><span>Municipality</span><strong>{selectedCell.municipality} ({selectedCell.jurisdiction})</strong></div>
                <div className="hv-kv-row"><span>{activeMeta.short} Score</span><strong className="mono-font">{selectedCell.score.toFixed(1)} / 100</strong></div>
                <div className="hv-kv-row"><span>Matching POIs</span><strong className="mono-font">{selectedCell.poiCount} (Total {selectedCell.totalPois})</strong></div>
                <div className="hv-kv-row"><span>Top Persona</span><strong className="mono-font">{selectedCell.topPersona}</strong></div>
                <div className="hv-kv-row"><span>Archetype</span><strong style={{ textAlign: 'end' }}>{selectedCell.archetype}</strong></div>
              </div>
            ) : (
              <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                {loading ? 'Loading 29,574 GTA squares...' : 'Click any 500m square on the map to inspect its vibe profile.'}
              </p>
            )}
          </div>

          {stats && (
            <div className="hv-paper-card">
              <h3>Layer Summary</h3>
              <div className="hv-kv-row"><span>Visible Squares</span><strong className="mono-font">{stats.count.toLocaleString()}</strong></div>
              <div className="hv-kv-row"><span>Active (&gt; 0)</span><strong className="mono-font">{stats.active.toLocaleString()}</strong></div>
              <div className="hv-kv-row"><span>Mean Score</span><strong className="mono-font">{stats.mean}</strong></div>
              <div className="hv-kv-row"><span>Peak Score</span><strong className="mono-font">{stats.peak}</strong></div>
            </div>
          )}

          {topCells.length > 0 && (
            <div className="hv-paper-card">
              <h3>Top 6 Hotspots</h3>
              {topCells.map((item) => (
                <div
                  key={item.cid}
                  className="hv-kv-row"
                  style={{ cursor: 'pointer' }}
                  onClick={() => focusCell(item.cid)}
                >
                  <span><strong className="mono-font">{item.cid}</strong> <span style={{ color: 'var(--ink-secondary)' }}>{item.muni}</span></span>
                  <strong className="mono-font" style={{ color: 'var(--accent-primary)' }}>{item.score.toFixed(1)}</strong>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
