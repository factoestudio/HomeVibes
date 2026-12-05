import React, { useState } from 'react';
import trinityBellwoods from '../assets/trinity_bellwoods.jpg';
import { blogPosts } from '../data/blogPosts';
import { SAMPLE_REPORTS } from '../data/sampleReportsData';
import HeatmapAtlas from './HeatmapAtlas';

export default function LandingPage({ onStart, onExplore, navigateTo }) {
  const [addressQuery, setAddressQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  const recentPosts = (blogPosts || []).slice(0, 3);
  const leadPost = recentPosts[0];
  const sidePosts = recentPosts.slice(1, 3);

  const go = (path, fallback) => {
    if (navigateTo) navigateTo(path);
    else if (fallback) fallback();
  };

  const handleQuickLookup = async (e) => {
    e.preventDefault();
    const q = addressQuery.trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await fetch(`/api/mcp?tool=get_location_vibes&address=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data && data.inBounds && data.cell) {
        setLookupResult(data.cell);
      } else {
        setLookupError(data?.error || 'Could not locate that address inside the GTA 500m grid.');
      }
    } catch (err) {
      setLookupError('Live lookup unavailable right now. Try the Interactive Map or 500m Heatmaps below.');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="hv-landing">
      {/* Cartographic Dot-Grid Hero */}
      <div className="hv-hero-band">
        <section className="hv-hero">
          <div>
            <span className="hv-eyebrow">GTA 500m Spatial Intelligence &middot; 29,574 Squares</span>
            <h1 className="hv-hero-title">
              Find the street where your daily life <span className="hv-hero-accent">actually fits.</span>
            </h1>
            <p className="hv-hero-lead">
              Stop filtering by bedrooms and price caps alone. HomeVibes scores every 500-meter square across Toronto, Halton, Peel, York, and Durham against 63,440 verified cafes, parks, libraries, groceries, gyms, and transit hubs.
            </p>

            {/* Instant 500m Address Vibe Lookup */}
            <form className="hv-quick-lookup" onSubmit={handleQuickLookup} aria-label="Instant GTA address vibe lookup">
              <input
                type="search"
                placeholder="Check any GTA address or spot (e.g. Union Station, Port Credit)..."
                value={addressQuery}
                onChange={(e) => setAddressQuery(e.target.value)}
                aria-label="GTA address or landmark"
              />
              <button type="submit" className="hv-btn hv-btn-primary" disabled={lookupLoading}>
                {lookupLoading ? 'Checking...' : 'Check 500m Vibes'}
              </button>
            </form>

            {lookupError && (
              <div className="hv-lookup-result" role="status" style={{ color: 'var(--color-danger)', fontSize: '0.88rem' }}>
                {lookupError}
              </div>
            )}

            {lookupResult && (
              <div className="hv-lookup-result" role="status">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                  <strong>{lookupResult.municipality} ({lookupResult.jurisdiction})</strong>
                  <span className="hv-specimen-score">{lookupResult.cellId}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', fontSize: '0.82rem', color: 'var(--ink-secondary)' }} className="mono-font">
                  <span>Cafes: <strong>{lookupResult.vibes?.cafes}</strong></span>
                  <span>Parks: <strong>{lookupResult.vibes?.parks_nature}</strong></span>
                  <span>Transit: <strong>{lookupResult.vibes?.transit_access}</strong></span>
                  <span>Top Persona: <strong>{lookupResult.topPersona}</strong></span>
                </div>
              </div>
            )}

            <div className="hv-hero-ctas">
              <button
                type="button"
                className="hv-btn hv-btn-secondary"
                onClick={() => (onStart ? onStart() : go('/quiz'))}
              >
                Take 60-Second Match Quiz
              </button>
              <button
                type="button"
                className="hv-btn hv-btn-ghost"
                onClick={() => (onExplore ? onExplore() : go('/results'))}
              >
                Open Interactive Map &rarr;
              </button>
              <button
                type="button"
                className="hv-btn hv-btn-ghost"
                onClick={() => go('/connect')}
              >
                Connect to Claude / ChatGPT
              </button>
            </div>
          </div>

          {/* Container-Query Aware Specimen Card */}
          <aside className="hv-specimen" aria-label="Sample GTA 500m neighborhood dossier">
            <div className="hv-specimen-photo-wrap">
              <img
                src={trinityBellwoods}
                alt="Trinity Bellwoods Park and local cafes in Toronto"
                className="hv-specimen-photo"
              />
              <span className="hv-specimen-coord">43.6470&deg; N, 79.4139&deg; W &middot; GTA_C121_R081</span>
            </div>
            <div className="hv-specimen-body">
              <div className="hv-specimen-top">
                <div className="hv-specimen-name">Ossington &amp; Trinity Bellwoods</div>
                <span className="hv-specimen-score">96% Match</span>
              </div>
              <div className="hv-specimen-metrics">
                <div>
                  <span className="hv-specimen-metric-label">CAFES VIBE</span>
                  <span className="hv-specimen-metric-val">94.8 / 100</span>
                </div>
                <div>
                  <span className="hv-specimen-metric-label">WALKABILITY</span>
                  <span className="hv-specimen-metric-val">10 / 10</span>
                </div>
                <div>
                  <span className="hv-specimen-metric-label">AVG RENT</span>
                  <span className="hv-specimen-metric-val">$2,450/mo</span>
                </div>
              </div>
              <p className="hv-specimen-caption">
                Independent roasters, ravine and park access, and 15-minute streetcar connectivity to the Financial District.
              </p>
            </div>
          </aside>
        </section>
      </div>

      {/* Full-Width Proof Strip */}
      <section className="hv-proof-strip" aria-label="Verified spatial coverage">
        <div className="hv-proof-grid">
          <div className="hv-proof-cell">
            <div className="hv-proof-num">29,574</div>
            <div className="hv-proof-label">500m Grid Squares</div>
            <div className="hv-proof-sub">Zero-gap EPSG:26917 GTA lattice</div>
          </div>
          <div className="hv-proof-cell">
            <div className="hv-proof-num">63,440</div>
            <div className="hv-proof-label">Verified OpenStreetMap POIs</div>
            <div className="hv-proof-sub">Cafes, libraries, gyms, groceries &amp; pubs</div>
          </div>
          <div className="hv-proof-cell">
            <div className="hv-proof-num">12</div>
            <div className="hv-proof-label">Lifestyle Vibe Layers</div>
            <div className="hv-proof-sub">Scored across 8 distinct mover personas</div>
          </div>
          <div className="hv-proof-cell">
            <div className="hv-proof-num">5</div>
            <div className="hv-proof-label">Official GTA Regions</div>
            <div className="hv-proof-sub">Toronto, Halton, Peel, York &amp; Durham</div>
          </div>
        </div>
      </section>

      {/* Live 500m GTA Vibe Heat Map Preview */}
      <section className="hv-section">
        <div className="hv-section-head">
          <div>
            <span className="hv-eyebrow">Interactive 500m Spatial Instrument</span>
            <h2 className="hv-h2">Inspect every half-kilometer square before you book a viewing.</h2>
          </div>
          <button
            type="button"
            className="hv-btn hv-btn-secondary"
            onClick={() => go('/heatmaps')}
          >
            Open Full-Screen Atlas &rarr;
          </button>
        </div>
        <HeatmapAtlas compact navigateTo={navigateTo} />
      </section>

      {/* Bespoke Client Urban Analysis Dossiers Showcase */}
      <section className="hv-section hv-section-bordered">
        <div className="hv-section-head">
          <div>
            <span className="hv-eyebrow">Custom Pre-Investment Urban Analysis</span>
            <h2 className="hv-h2">See real 5-page dossiers delivered to GTA buyers &amp; investors.</h2>
          </div>
          <button
            type="button"
            className="hv-btn hv-btn-primary"
            onClick={() => go('/reports')}
          >
            Browse All 10 Sample Reports &rarr;
          </button>
        </div>

        <div className="hv-reports-grid">
          {SAMPLE_REPORTS.filter((r) => r.featured).map((report) => (
            <article key={report.id} className="hv-report-card">
              <a
                href={report.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hv-report-thumb-wrap"
                aria-label={`Preview ${report.client} PDF report`}
              >
                <img
                  src={report.thumbUrl}
                  alt={`${report.client} — ${report.archetype} report cover`}
                  className="hv-report-thumb"
                  loading="lazy"
                />
                <span className="hv-report-ref-badge">{report.ref}</span>
                <span className="hv-report-pages-badge">{report.pages} pages · PDF</span>
              </a>
              <div className="hv-report-body">
                <div className="hv-report-region">{report.region}</div>
                <h3 className="hv-report-title">{report.archetype}</h3>
                <div className="hv-report-match-box">
                  <span className="hv-report-match-label">#1 Vibe Match</span>
                  <span className="hv-report-match-name">{report.topMatch}</span>
                </div>
                <div className="hv-report-actions">
                  <a
                    href={report.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hv-btn hv-btn-secondary"
                    style={{ flex: 1, minBlockSize: '2.3rem', fontSize: '0.84rem' }}
                  >
                    Preview PDF
                  </a>
                  <button
                    type="button"
                    className="hv-btn hv-btn-ghost"
                    style={{ minBlockSize: '2.3rem', fontSize: '0.84rem' }}
                    onClick={() => go('/reports')}
                  >
                    All 10 &rarr;
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3-Step Methodology */}
      <section className="hv-section hv-section-bordered">
        <div className="hv-section-head">
          <div>
            <span className="hv-eyebrow">Methodology</span>
            <h2 className="hv-h2">Street-level measurement, not real estate guesswork.</h2>
          </div>
          <button
            type="button"
            className="hv-btn hv-btn-ghost"
            onClick={() => go('/creators-notes')}
          >
            Read Creators&rsquo; Notes &rarr;
          </button>
        </div>

        <div className="hv-method-grid">
          <div className="hv-method-card">
            <span className="hv-method-index">01 / SPATIAL PARTITION</span>
            <h3>Half-kilometer precision</h3>
            <p>
              Postal codes hide dramatic block-by-block shifts. We divide the entire 7,197 km&sup2; GTA into 500m squares so quiet residential pockets and vibrant retail strips are scored independently.
            </p>
          </div>
          <div className="hv-method-card">
            <span className="hv-method-index">02 / COMMUTE &amp; VIBE MATH</span>
            <h3>Sigmoidal commute &amp; cosine fit</h3>
            <p>
              Our matching engine blends realistic transit, driving, or walking commute decay with your daily priorities—coffee shops, libraries, groceries, gyms, parks, and schools.
            </p>
          </div>
          <div className="hv-method-card">
            <span className="hv-method-index">03 / OPEN AI ACCESS</span>
            <h3>Web atlas &amp; native MCP connector</h3>
            <p>
              Every 500m square and all 25 neighborhood dossiers are queryable directly inside Claude, ChatGPT, and Gemini through our read-only Model Context Protocol server.
            </p>
          </div>
        </div>
      </section>

      {/* Latest Urban Field Reports */}
      {leadPost && (
        <section className="hv-section hv-section-bordered">
          <div className="hv-section-head">
            <div>
              <span className="hv-eyebrow">HomeVibes Journal &middot; 55 Urban Reports</span>
              <h2 className="hv-h2">Latest research on GTA transit, housing &amp; neighborhoods.</h2>
            </div>
            <button
              type="button"
              className="hv-btn hv-btn-secondary"
              onClick={() => go('/insights')}
            >
              Browse All 55 Reports &rarr;
            </button>
          </div>

          <div className="hv-insights-asymmetric">
            <article
              className="hv-insight-lead"
              onClick={() => go(`/insights/${leadPost.slug}`)}
            >
              <div>
                <span className="hv-meta-line">{leadPost.category} &middot; {leadPost.date}</span>
                <h3 className="display-font" style={{ fontSize: '1.55rem', lineHeight: 1.2, marginBottom: '0.85rem' }}>
                  {leadPost.title}
                </h3>
                <p style={{ color: 'var(--ink-secondary)', lineHeight: 1.65, marginBottom: '1.5rem' }}>
                  {leadPost.excerpt}
                </p>
              </div>
              <span className="mono-font" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                Read Full Report &rarr;
              </span>
            </article>

            <div className="hv-insight-stack">
              {sidePosts.map((post) => (
                <article
                  key={post.id}
                  className="hv-insight-item"
                  onClick={() => go(`/insights/${post.slug}`)}
                >
                  <span className="hv-meta-line">{post.category} &middot; {post.date}</span>
                  <h3 className="display-font" style={{ fontSize: '1.12rem', lineHeight: 1.25, marginBottom: '0.5rem' }}>
                    {post.title}
                  </h3>
                  <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', lineHeight: 1.55 }}>
                    {post.excerpt}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
