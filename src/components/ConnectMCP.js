import React, { useState } from 'react';
import '../App.css';

const MCP_ENDPOINT = 'https://homevibes.app/api/mcp';

const DESKTOP_CONFIG_SNIPPET = `{
  "mcpServers": {
    "homevibes": {
      "url": "https://homevibes.app/api/mcp"
    }
  }
}`;

const TOOLS_LIST = [
  {
    name: 'match_neighborhoods',
    badge: 'Read-Only',
    desc: 'Ranks 25+ Toronto & GTA neighborhoods by life stage, sigmoidal commute decay, cosine amenity similarity, and monthly rent/buy budget.'
  },
  {
    name: 'get_neighborhood',
    badge: 'Read-Only',
    desc: 'Retrieves full neighborhood profile: average rent/buy prices, $/sq ft, 10 amenity scores, transit & walkability ratings, commute times, pros/cons, and local spots.'
  },
  {
    name: 'compare_neighborhoods',
    badge: 'Read-Only',
    desc: 'Compares 2–3 GTA neighborhoods head-to-head and crowns category winners for affordability, walkability, family fit, dining, and parks.'
  },
  {
    name: 'get_market_stats',
    badge: 'Read-Only',
    desc: 'Returns 2026 GTA micro-market intelligence: $/sq ft benchmarks, demand velocity (days on market), active development applications, and resident sentiment.'
  },
  {
    name: 'search_insights',
    badge: 'Read-Only',
    desc: 'Searches 55+ HomeVibes urban data reports and 20 curated persona guides (Ontario Line, GO Expansion, school districts, and neighborhood spotlights).'
  }
];

const SAMPLE_PROMPTS = [
  'Use HomeVibes to match me with the top 5 Toronto neighborhoods for a young professional commuting to Union Station under $2,500/mo rent with great coffee shops and parks.',
  'Compare The Junction vs. Leslieville vs. Roncesvalles using HomeVibes — which has the best family suitability, walkability, and $/sq ft value in 2026?',
  'Check HomeVibes 2026 market stats: which GTA micro-markets have the highest resident sentiment and fastest days-on-market right now?',
  'Get the full HomeVibes neighborhood profile for Port Credit and search HomeVibes insights for waterfront transit trends.'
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
    <div className="legal-page-wrapper">
      <div className="legal-page-container glass-panel luxury-border" style={{ maxWidth: '940px' }}>
        <a
          href="/"
          className="back-btn"
          onClick={(e) => {
            e.preventDefault();
            handleBack();
          }}
          style={{ display: 'inline-block' }}
        >
          &larr; Back to HomeVibes
        </a>

        <div style={{ marginTop: '0.5rem', marginBottom: '1.75rem' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              background: 'rgba(139, 92, 246, 0.18)',
              border: '1px solid rgba(139, 92, 246, 0.45)',
              color: '#C4B5FD',
              marginBottom: '0.75rem'
            }}
          >
            Official MCP Connector • Authless &amp; Read-Only
          </span>
          <h1 className="legal-title" style={{ marginBottom: '0.5rem' }}>
            Connect HomeVibes to Claude &amp; ChatGPT
          </h1>
          <p style={{ color: '#94A3B8', fontSize: '1.02rem', lineHeight: 1.6 }}>
            Bring HomeVibes&apos; GTA lifestyle matching engine, 2026 micro-market price benchmarks, and 55+ urban planning reports directly into Claude, ChatGPT, Cursor, or any Model Context Protocol (MCP) assistant.
          </p>
        </div>

        {/* Endpoint Box */}
        <div
          className="card-subglass luxury-subcard"
          style={{
            padding: '1.25rem 1.5rem',
            borderRadius: '14px',
            marginBottom: '2rem',
            border: '1px solid rgba(139, 92, 246, 0.4)',
            background: 'rgba(15, 23, 42, 0.75)'
          }}
        >
          <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94A3B8', marginBottom: '0.5rem', fontWeight: 600 }}>
            Remote MCP Server Endpoint (Streamable HTTP)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <code
              style={{
                flex: 1,
                minWidth: '240px',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                background: 'rgba(2, 6, 23, 0.85)',
                color: '#E2E8F0',
                fontSize: '0.95rem',
                fontFamily: 'monospace',
                border: '1px solid rgba(148, 163, 184, 0.2)'
              }}
            >
              {MCP_ENDPOINT}
            </code>
            <button
              type="button"
              className="btn-header-action luxury-btn-header"
              onClick={() => copyText(MCP_ENDPOINT, 'url')}
              style={{ padding: '0.75rem 1.25rem', fontWeight: 600, cursor: 'pointer' }}
            >
              {copiedUrl ? '✓ Copied Endpoint!' : 'Copy MCP URL'}
            </button>
          </div>
        </div>

        {/* Platform Setup Cards */}
        <h2 style={{ fontSize: '1.25rem', color: '#F8FAFC', marginBottom: '1rem' }}>
          How to Connect in 30 Seconds
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1rem',
            marginBottom: '2.25rem'
          }}
        >
          <div
            className="card-subglass luxury-subcard"
            style={{ padding: '1.25rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <h3 style={{ fontSize: '1.05rem', color: '#F8FAFC', marginBottom: '0.5rem' }}>
              1. Claude.ai &amp; Claude Desktop
            </h3>
            <ol style={{ paddingLeft: '1.2rem', color: '#CBD5E1', fontSize: '0.9rem', lineHeight: 1.65 }}>
              <li>Open <strong>Settings &rarr; Connectors</strong> (or Integrations).</li>
              <li>Click <strong>Add Custom Connector</strong>.</li>
              <li>Name it <strong>HomeVibes</strong> and paste <code>{MCP_ENDPOINT}</code>.</li>
              <li>No authentication key is required — start asking Claude about Toronto neighborhoods!</li>
            </ol>
          </div>

          <div
            className="card-subglass luxury-subcard"
            style={{ padding: '1.25rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <h3 style={{ fontSize: '1.05rem', color: '#F8FAFC', marginBottom: '0.5rem' }}>
              2. ChatGPT (Connectors / Apps)
            </h3>
            <ol style={{ paddingLeft: '1.2rem', color: '#CBD5E1', fontSize: '0.9rem', lineHeight: 1.65 }}>
              <li>Open <strong>Settings &rarr; Connectors</strong> in ChatGPT.</li>
              <li>Select <strong>Create / Add Custom MCP Connector</strong>.</li>
              <li>Enter URL: <code>{MCP_ENDPOINT}</code> with Authentication set to <strong>None</strong>.</li>
              <li>Save and enable HomeVibes in your chat composer tools.</li>
            </ol>
          </div>

          <div
            className="card-subglass luxury-subcard"
            style={{ padding: '1.25rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', color: '#F8FAFC', margin: 0 }}>
                3. Cursor / Windsurf / JSON
              </h3>
              <button
                type="button"
                className="btn-header-action luxury-btn-header"
                onClick={() => copyText(DESKTOP_CONFIG_SNIPPET, 'config')}
                style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem', cursor: 'pointer' }}
              >
                {copiedConfig ? '✓ Copied' : 'Copy JSON'}
              </button>
            </div>
            <pre
              style={{
                background: 'rgba(2, 6, 23, 0.85)',
                padding: '0.75rem',
                borderRadius: '8px',
                fontSize: '0.78rem',
                color: '#A5B4FC',
                overflowX: 'auto',
                margin: 0
              }}
            >
              {DESKTOP_CONFIG_SNIPPET}
            </pre>
          </div>
        </div>

        {/* Example Prompts */}
        <h2 style={{ fontSize: '1.25rem', color: '#F8FAFC', marginBottom: '0.85rem' }}>
          Try Asking Your AI Assistant
        </h2>
        <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '2.25rem' }}>
          {SAMPLE_PROMPTS.map((prompt, idx) => (
            <div
              key={idx}
              className="card-subglass luxury-subcard"
              style={{
                padding: '0.9rem 1.15rem',
                borderRadius: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                border: '1px solid rgba(255,255,255,0.07)'
              }}
            >
              <span style={{ color: '#E2E8F0', fontSize: '0.92rem', lineHeight: 1.5 }}>
                &ldquo;{prompt}&rdquo;
              </span>
              <button
                type="button"
                className="btn-header-action luxury-btn-header"
                onClick={() => copyText(prompt, 'prompt', idx)}
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.78rem', whiteSpace: 'nowrap', cursor: 'pointer' }}
              >
                {copiedPromptIdx === idx ? '✓ Copied' : 'Copy Prompt'}
              </button>
            </div>
          ))}
        </div>

        {/* Available Tools */}
        <h2 style={{ fontSize: '1.25rem', color: '#F8FAFC', marginBottom: '0.85rem' }}>
          Included Read-Only Tools (v1.0)
        </h2>
        <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1.5rem' }}>
          {TOOLS_LIST.map((tool) => (
            <div
              key={tool.name}
              style={{
                padding: '0.9rem 1.15rem',
                borderRadius: '10px',
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(148, 163, 184, 0.14)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                <code style={{ color: '#C4B5FD', fontWeight: 700, fontSize: '0.92rem' }}>{tool.name}</code>
                <span
                  style={{
                    fontSize: '0.7rem',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: 'rgba(74, 222, 128, 0.12)',
                    color: '#4ADE80',
                    border: '1px solid rgba(74, 222, 128, 0.3)'
                  }}
                >
                  {tool.badge}
                </span>
              </div>
              <p style={{ margin: 0, color: '#94A3B8', fontSize: '0.88rem', lineHeight: 1.5 }}>{tool.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
