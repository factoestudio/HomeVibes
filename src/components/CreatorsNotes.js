import React from 'react';
import SEOHead from './SEOHead';

export default function CreatorsNotes({ navigateTo }) {
  return (
    <article className="hv-manifesto">
      <SEOHead
        title="Creators' Notes — A Manifesto | HomeVibes"
        description="Notes from the creators of HomeVibes on why we built a 500m spatial lifestyle atlas for choosing where to live."
        canonicalUrl="https://www.homevibes.app/creators-notes"
      />

      <header className="hv-manifesto-header">
        <span className="hv-eyebrow">Creators&rsquo; Notes &middot; Journal &amp; Manifesto</span>
        <h1 className="hv-manifesto-title">
          Why we built an atlas for how a neighborhood actually feels on a Tuesday morning.
        </h1>
        <p className="hv-manifesto-subtitle">
          A living journal from the founders of HomeVibes documenting the purpose, urban philosophy, and ongoing craft behind the platform.
        </p>
      </header>

      <section className="hv-manifesto-entry">
        <span className="hv-meta-line">Note 01 &middot; Inaugural Manifesto &middot; HomeVibes Founders</span>
        <h2>1. Real estate portals optimize for square footage. People live in routines.</h2>
        <p>
          Every major property site starts with the same filter bar: bedrooms, bathrooms, and maximum price. Yet two apartments with identical floorplans three kilometers apart can produce completely different lives—one where you walk five minutes to a library, a morning espresso, and a ravine trail, and another where every errand requires twenty minutes in traffic.
        </p>
        <p>
          HomeVibes exists to invert that search. Before you fall in love with a kitchen renovation, you should understand the 500-meter radius outside the front door.
        </p>
      </section>

      <section className="hv-manifesto-entry">
        <span className="hv-meta-line">Note 02 &middot; Spatial Honesty</span>
        <h2>2. Half-kilometer precision over vague neighborhood stereotypes.</h2>
        <p>
          Neighborhood labels are blunt instruments. A single postal code can contain both a quiet tree-lined school pocket and a high-decibel nightlife corridor. By partitioning the Greater Toronto Area into 29,574 cells of 500 meters and measuring 63,440 verified places across twelve distinct lifestyle vibes, we aim to replace guesswork and marketing copy with observable street-level truth.
        </p>
      </section>

      <section className="hv-manifesto-entry">
        <span className="hv-meta-line">Note 03 &middot; Open Intelligence</span>
        <h2>3. Built to meet people wherever they ask about home.</h2>
        <p>
          Whether you explore on our interactive map, take the 60-second lifestyle match, or query HomeVibes directly inside Claude, ChatGPT, or Gemini via our open MCP connector, our goal is the same: give every mover the local intuition that previously took years of living in a city to earn.
        </p>
      </section>

      <aside className="hv-manifesto-placeholder">
        <span className="hv-meta-line">Forthcoming Entries &middot; Founders&rsquo; Journal Placeholder</span>
        <h3 className="display-font" style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>
          Upcoming Dispatches from the Creators
        </h3>
        <p style={{ fontSize: '0.94rem', color: 'var(--ink-secondary)', marginBottom: '1rem' }}>
          This space is reserved for ongoing founder essays on urban livability, methodology updates as HomeVibes expands beyond the GTA, and notes on building calm, transparent real estate software.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="hv-btn hv-btn-primary"
            onClick={() => navigateTo && navigateTo('/quiz')}
          >
            Try the Lifestyle Match
          </button>
          <button
            type="button"
            className="hv-btn hv-btn-secondary"
            onClick={() => navigateTo && navigateTo('/heatmaps')}
          >
            Open the 500m Vibe Atlas
          </button>
        </div>
      </aside>
    </article>
  );
}
