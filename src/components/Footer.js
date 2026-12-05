import React from 'react';

export default function Footer({ setView, navigateTo }) {
  const handleNav = (e, path, viewName) => {
    e.preventDefault();
    if (navigateTo) {
      navigateTo(path);
    } else if (setView) {
      setView(viewName);
    }
    window.scrollTo(0, 0);
  };

  return (
    <footer className="hv-footer">
      <div className="hv-footer-inner">
        <div className="hv-footer-col">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
            <span className="hv-brand-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
                <circle cx="12" cy="9" r="2.5" />
              </svg>
            </span>
            <span className="hv-brand-name">HomeVibes</span>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', lineHeight: 1.6, maxWidth: '30ch' }}>
            Where your lifestyle matches home. A 500m spatial urban atlas and neighborhood matching instrument.
          </p>
        </div>

        <div className="hv-footer-col">
          <h4>Explore</h4>
          <ul>
            <li><a href="/quiz" onClick={(e) => handleNav(e, '/quiz', 'quiz')}>Lifestyle Match Quiz</a></li>
            <li><a href="/results" onClick={(e) => handleNav(e, '/results', 'results')}>Interactive Map</a></li>
            <li><a href="/heatmaps" onClick={(e) => handleNav(e, '/heatmaps', 'heatmaps')}>500m Vibe Heatmaps</a></li>
            <li><a href="/compare/junction-vs-leslieville" onClick={(e) => handleNav(e, '/compare/junction-vs-leslieville', 'compare')}>Neighborhood Comparisons</a></li>
          </ul>
        </div>

        <div className="hv-footer-col">
          <h4>Editorial &amp; Guides</h4>
          <ul>
            <li><a href="/insights" onClick={(e) => handleNav(e, '/insights', 'blog')}>Insights Journal (55)</a></li>
            <li><a href="/creators-notes" onClick={(e) => handleNav(e, '/creators-notes', 'creators')}>Creators&rsquo; Notes</a></li>
            <li><a href="/guides/best-toronto-neighborhoods-for-remote-workers" onClick={(e) => handleNav(e, '/guides/best-toronto-neighborhoods-for-remote-workers', 'guide')}>Remote Workers Guide</a></li>
            <li><a href="/guides/best-toronto-neighborhoods-for-families" onClick={(e) => handleNav(e, '/guides/best-toronto-neighborhoods-for-families', 'guide')}>Families Guide</a></li>
          </ul>
        </div>

        <div className="hv-footer-col">
          <h4>Developers &amp; AI</h4>
          <ul>
            <li><a href="/connect" onClick={(e) => handleNav(e, '/connect', 'connect')}>AI Connector (MCP)</a></li>
            <li><a href="https://www.homevibes.app/api/mcp" target="_blank" rel="noopener noreferrer">MCP Endpoint</a></li>
            <li><a href="https://www.homevibes.app/openapi.json" target="_blank" rel="noopener noreferrer">OpenAPI 3.1 Schema</a></li>
          </ul>
        </div>

        <div className="hv-footer-col">
          <h4>Company</h4>
          <ul>
            <li><a href="/contact" onClick={(e) => handleNav(e, '/contact', 'contact')}>Partner With Us (B2B)</a></li>
            <li><a href="/privacy" onClick={(e) => handleNav(e, '/privacy', 'privacy')}>Privacy &amp; Data Treatment</a></li>
            <li><a href="https://www.linkedin.com/company/homevibes/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
          </ul>
        </div>
      </div>

      <div className="hv-footer-bottom">
        <span>&copy; {new Date().getFullYear()} HomeVibes. All Rights Reserved.</span>
        <span>EPSG:26917 &middot; 29,574 Squares &middot; 63,440 OSM Places</span>
      </div>
    </footer>
  );
}
