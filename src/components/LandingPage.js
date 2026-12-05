import React from 'react';
import trinityBellwoods from '../assets/trinity_bellwoods.jpg';
import { blogPosts } from '../data/blogPosts';
import HeatmapAtlas from './HeatmapAtlas';

export default function LandingPage({ onStart, onExplore, navigateTo }) {
  const recentPosts = (blogPosts || []).slice(0, 3);
  const leadPost = recentPosts[0];
  const sidePosts = recentPosts.slice(1, 3);

  const go = (path, fallback) => {
    if (navigateTo) navigateTo(path);
    else if (fallback) fallback();
  };

  return (
    <div className="hv-landing">
      {/* Split Asymmetric Editorial Hero */}
      <section className="hv-hero">
        <div>
          <span className="hv-eyebrow">Greater Toronto Area &middot; 500m Spatial Atlas</span>
          <h1 className="hv-hero-title">
            Find the street where your daily life <em>actually fits.</em>
          </h1>
          <p className="hv-hero-lead">
            Most property sites reduce your move to bedrooms and price caps. HomeVibes maps 29,574 half-kilometer squares across Toronto, Halton, Peel, York, and Durham against 63,440 real cafes, libraries, parks, transit hubs, grocery stores, and gyms.
          </p>
          <div className="hv-hero-ctas">
            <button
              type="button"
              className="hv-btn hv-btn-primary"
              onClick={() => (onStart ? onStart() : go('/quiz'))}
            >
              Start 60-Second Match
            </button>
            <button
              type="button"
              className="hv-btn hv-btn-secondary"
              onClick={() => (onExplore ? onExplore() : go('/results'))}
            >
              Explore Interactive Map
            </button>
            <button
              type="button"
              className="hv-btn hv-btn-ghost"
              onClick={() => go('/heatmaps')}
            >
              500m Vibe Heatmaps &rarr;
            </button>
          </div>
          <div className="hv-hero-note">
            Also available inside Claude, ChatGPT &amp; Gemini via our open MCP connector.
          </div>
        </div>

        {/* Grounded Cartographic Specimen Card */}
        <aside className="hv-specimen" aria-label="Sample GTA 500m neighborhood dossier">
          <div className="hv-specimen-photo-wrap">
            <img
              src={trinityBellwoods}
              alt="Trinity Bellwoods Park in Toronto West"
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
                <span className="hv-specimen-metric-label">Cafes Vibe</span>
                <span className="hv-specimen-metric-val">94.8 / 100</span>
              </div>
              <div>
                <span className="hv-specimen-metric-label">Walkability</span>
                <span className="hv-specimen-metric-val">10 / 10</span>
              </div>
              <div>
                <span className="hv-specimen-metric-label">Avg Rent</span>
                <span className="hv-specimen-metric-val">$2,450/mo</span>
              </div>
            </div>
            <p className="hv-specimen-caption">
              Independent roasters, ravine &amp; park access, and 15-minute streetcar connectivity to the Financial District.
            </p>
          </div>
        </aside>
      </section>

      {/* Architectural 4-Column Data Proof Strip */}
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
            <span className="hv-eyebrow">Interactive Spatial Instrument</span>
            <h2 className="hv-h2">Inspect every 500-meter square before you book a viewing.</h2>
          </div>
          <button
            type="button"
            className="hv-btn hv-btn-secondary"
            onClick={() => go('/heatmaps')}
          >
            Open Full-Screen Vibe Atlas &rarr;
          </button>
        </div>
        <HeatmapAtlas compact navigateTo={navigateTo} />
      </section>

      {/* Methodology — 3 Crisp Editorial Pillars */}
      <section className="hv-section hv-section-bordered">
        <div className="hv-section-head">
          <div>
            <span className="hv-eyebrow">How HomeVibes Works</span>
            <h2 className="hv-h2">Built on street-level measurement, not real estate clichés.</h2>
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
            <span className="hv-method-index">01 &middot; SPATIAL PARTITION</span>
            <h3>Half-kilometer precision</h3>
            <p>
              Postal codes hide dramatic block-by-block shifts. We divide the entire 7,197 km&sup2; GTA into 500m squares so quiet residential pockets and vibrant retail strips are scored independently.
            </p>
          </div>
          <div className="hv-method-card">
            <span className="hv-method-index">02 &middot; COMMUTE &amp; ROUTINE MATH</span>
            <h3>Sigmoidal commute &amp; cosine vibe fit</h3>
            <p>
              Our matching engine blends realistic transit, driving, or walking commute decay with your daily priorities—coffee shops, libraries, groceries, gyms, parks, and schools.
            </p>
          </div>
          <div className="hv-method-card">
            <span className="hv-method-index">03 &middot; OPEN AI ACCESS</span>
            <h3>Use on the web or inside your AI</h3>
            <p>
              Every 500m square and all 25 neighborhood dossiers are queryable directly from Claude, ChatGPT, and Gemini through our read-only Model Context Protocol (MCP) server.
            </p>
          </div>
        </div>
      </section>

      {/* Asymmetric Magazine Insights Strip */}
      {leadPost && (
        <section className="hv-section hv-section-bordered">
          <div className="hv-section-head">
            <div>
              <span className="hv-eyebrow">HomeVibes Journal &middot; 55 Urban Reports</span>
              <h2 className="hv-h2">Latest field notes on GTA transit, housing &amp; neighborhoods.</h2>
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
                <h3 className="display-font" style={{ fontSize: '1.75rem', lineHeight: 1.18, marginBottom: '0.85rem' }}>
                  {leadPost.title}
                </h3>
                <p style={{ color: 'var(--ink-secondary)', lineHeight: 1.65, marginBottom: '1.5rem' }}>
                  {leadPost.excerpt}
                </p>
              </div>
              <span className="mono-font" style={{ fontSize: '0.8rem', color: 'var(--accent-brick)', fontWeight: 600 }}>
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
                  <h3 className="display-font" style={{ fontSize: '1.2rem', lineHeight: 1.25, marginBottom: '0.5rem' }}>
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
