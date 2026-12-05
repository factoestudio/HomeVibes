import React, { useState } from 'react';
import SEOHead from './SEOHead';

const MCP_ENDPOINT = 'https://www.homevibes.app/api/mcp';

const DESKTOP_CONFIG_SNIPPET = `{
  "mcpServers": {
    "homevibes": {
      "url": "https://www.homevibes.app/api/mcp"
    }
  }
}`;

const TOOLS_LIST = [
  {
    name: 'get_location_vibes',
    badge: 'Read-Only',
    desc: 'Resolves any GTA street address, lat/lng coordinate pair, or 500m cell ID (e.g., GTA_C126_R081) to its pre-computed 12-vibe profile, POI counts, 8 persona scores, and archetype.'
  },
  {
    name: 'match_neighborhoods',
    badge: 'Read-Only',
    desc: 'Ranks neighborhoods by life stage, sigmoidal commute decay, cosine amenity similarity, and monthly rent/buy budget.'
  },
  {
    name: 'get_neighborhood',
    badge: 'Read-Only',
    desc: 'Retrieves full neighborhood dossier: average rent/buy prices, $/sq ft, 10 amenity scores, transit & walkability ratings, commute times, pros/cons, and local spots.'
  },
  {
    name: 'compare_neighborhoods',
    badge: 'Read-Only',
    desc: 'Compares 2–3 neighborhoods head-to-head and crowns category winners for affordability, walkability, family fit, dining, and parks.'
  },
  {
    name: 'get_market_stats',
    badge: 'Read-Only',
    desc: 'Returns micro-market intelligence: $/sq ft benchmarks, demand velocity (days on market), active development applications, and resident sentiment.'
  },
  {
    name: 'search_insights',
    badge: 'Read-Only',
    desc: 'Searches 55+ HomeVibes urban data reports and 20 curated persona guides (transit expansion, school districts, and neighborhood spotlights).'
  }
];

const SAMPLE_PROMPTS = [
  'Use HomeVibes get_location_vibes for 65 Front St W, Toronto and tell me its top lifestyle vibes and 500m cell ID.',
  'Use HomeVibes to match me with the top 5 neighborhoods for a young professional commuting under 30 minutes under $2,500/mo rent with great coffee shops and parks.',
  'Compare The Junction vs. Leslieville vs. Roncesvalles using HomeVibes — which has the best family suitability, walkability, and $/sq ft value?',
  'Check HomeVibes market stats: which micro-markets have the highest resident sentiment and fastest days-on-market right now?'
];

export default function ConnectMCP({ setView, navigateTo }) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);
  const [copiedPromptIdx, setCopiedPromptIdx] = useState(null);

  const handleBack = () => {
    if (navigateTo) navigateTo('/');
    else if (setView) setView('landing');
  };

  const copyText = (text, type, idx = null) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    }
    if (type === 'url') {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } else if (type === 'config') {
      setCopiedConfig(true);
      setTimeout(() => setCopiedConfig(false), 2200);
    } else if (type === 'prompt') {
      setCopiedPromptIdx(idx);
      setTimeout(() => setCopiedPromptIdx(null), 2200);
    }
  };

  return (
    <div className="hv-section" style={{ maxWidth: '960px' }}>
      <SEOHead
        title="AI Connector (MCP) — Connect HomeVibes to Claude, ChatGPT & Gemini"
        description="Connect HomeVibes' 500m GTA spatial vibe grid, neighborhood matcher, and market intelligence directly into Claude, ChatGPT, Gemini, or Cursor."
        canonicalUrl="https://www.homevibes.app/connect"
      />

      <button
        type="button"
        className="hv-btn hv-btn-ghost"
        onClick={handleBack}
        style={{ marginBottom: '1.25rem', paddingLeft: 0 }}
      >
        &larr; Back to HomeVibes
      </button>

      <header style={{ marginBottom: '2rem', borderBottom: '1px solid var(--border-hairline)', paddingBottom: '1.5rem' }}>
        <span className="hv-eyebrow">Official MCP Connector &middot; Authless &amp; Read-Only</span>
        <h1 className="display-font" style={{ fontSize: 'clamp(2rem, 3.8vw, 3rem)', marginBottom: '0.75rem' }}>
          Connect HomeVibes to Claude, ChatGPT &amp; Gemini
        </h1>
        <p className="hv-lead-sm" style={{ maxWidth: '64ch' }}>
          Query our 29,574-cell 500m GTA vibe grid, neighborhood lifestyle matching engine, micro-market price benchmarks, and 55+ urban planning reports directly inside your AI assistant.
        </p>
      </header>

      <div className="hv-paper-card" style={{ marginBottom: '2rem', background: 'var(--surface-subtle)' }}>
        <h3>Remote MCP Server Endpoint (Streamable HTTP)</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <code
            style={{
              flex: 1,
              minWidth: '240px',
              padding: '0.75rem 1rem',
              borderRadius: '4px',
              background: 'var(--surface)',
              color: 'var(--ink-primary)',
              border: '1px solid var(--border-strong)',
              fontSize: '0.92rem'
            }}
          >
            {MCP_ENDPOINT}
          </code>
          <button
            type="button"
            className="hv-btn hv-btn-primary"
            onClick={() => copyText(MCP_ENDPOINT, 'url')}
          >
            {copiedUrl ? 'Copied Endpoint' : 'Copy MCP URL'}
          </button>
        </div>
      </div>

      <h2 className="display-font" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>
        Setup in 30 Seconds
      </h2>
      <div className="hv-method-grid" style={{ marginBottom: '2.5rem' }}>
        <div className="hv-paper-card">
          <h3>01 &middot; Claude.ai &amp; Desktop</h3>
          <ol style={{ paddingLeft: '1.15rem', color: 'var(--ink-secondary)', fontSize: '0.9rem', lineHeight: 1.7 }}>
            <li>Open <strong>Settings &rarr; Connectors</strong>.</li>
            <li>Click <strong>Add Custom Connector</strong>.</li>
            <li>Paste <code>{MCP_ENDPOINT}</code> with <strong>No sign-in</strong>.</li>
          </ol>
        </div>

        <div className="hv-paper-card">
          <h3>02 &middot; ChatGPT (MCP / Actions)</h3>
          <ol style={{ paddingLeft: '1.15rem', color: 'var(--ink-secondary)', fontSize: '0.9rem', lineHeight: 1.7 }}>
            <li>Open <strong>Settings &rarr; Connectors</strong>.</li>
            <li>Create custom MCP connector pointing to <code>{MCP_ENDPOINT}</code>.</li>
            <li>Or import OpenAPI 3.1 from <code>/openapi.json</code>.</li>
          </ol>
        </div>

        <div className="hv-paper-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>03 &middot; Gemini / Cursor / JSON</h3>
            <button
              type="button"
              className="hv-btn hv-btn-secondary"
              style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
              onClick={() => copyText(DESKTOP_CONFIG_SNIPPET, 'config')}
            >
              {copiedConfig ? 'Copied' : 'Copy JSON'}
            </button>
          </div>
          <pre
            style={{
              background: 'var(--map-frame)',
              color: '#F6F3EC',
              padding: '0.75rem',
              borderRadius: '4px',
              fontSize: '0.76rem',
              overflowX: 'auto',
              margin: 0
            }}
          >
            {DESKTOP_CONFIG_SNIPPET}
          </pre>
        </div>
      </div>

      <h2 className="display-font" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>
        Example Prompts
      </h2>
      <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '2.5rem' }}>
        {SAMPLE_PROMPTS.map((prompt, idx) => (
          <div
            key={idx}
            className="hv-paper-card"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}
          >
            <span style={{ color: 'var(--ink-primary)', fontSize: '0.93rem', flex: 1 }}>
              &ldquo;{prompt}&rdquo;
            </span>
            <button
              type="button"
              className="hv-btn hv-btn-secondary"
              onClick={() => copyText(prompt, 'prompt', idx)}
            >
              {copiedPromptIdx === idx ? 'Copied' : 'Copy Prompt'}
            </button>
          </div>
        ))}
      </div>

      <h2 className="display-font" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>
        Included Read-Only Tools (6)
      </h2>
      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {TOOLS_LIST.map((tool) => (
          <div key={tool.name} className="hv-paper-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
              <code style={{ fontWeight: 600, color: 'var(--accent-brick)', fontSize: '0.92rem' }}>{tool.name}</code>
              <span
                className="mono-font"
                style={{
                  fontSize: '0.7rem',
                  padding: '2px 8px',
                  borderRadius: '3px',
                  background: 'var(--accent-forest-soft)',
                  color: 'var(--accent-forest)'
                }}
              >
                {tool.badge}
              </span>
            </div>
            <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>{tool.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
