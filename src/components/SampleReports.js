import React, { useState } from 'react';
import SEOHead from './SEOHead';
import { supabase } from '../supabaseClient';
import { REPORT_CATEGORIES, SAMPLE_REPORTS } from '../data/sampleReportsData';

export default function SampleReports({ navigateTo }) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [requestForm, setRequestForm] = useState({
    name: '',
    email: '',
    budget: '$850k – $1.2M (Buy)',
    notes: '',
    website: '', // honeypot
    submitting: false,
    submitted: false,
    error: ''
  });

  const visibleReports =
    activeCategory === 'all'
      ? SAMPLE_REPORTS
      : SAMPLE_REPORTS.filter((r) => r.category === activeCategory);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (requestForm.website) {
      setRequestForm((prev) => ({ ...prev, submitted: true }));
      return;
    }

    const cleanName = requestForm.name.trim().slice(0, 120);
    const cleanEmail = requestForm.email.trim().toLowerCase().slice(0, 254);
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setRequestForm((prev) => ({ ...prev, error: 'Please enter a valid name and email address.' }));
      return;
    }

    setRequestForm((prev) => ({ ...prev, submitting: true, error: '' }));
    try {
      await supabase.from('contact_leads').insert([
        {
          full_name: cleanName,
          email: cleanEmail,
          interest: 'custom_urban_report',
          timeline: requestForm.budget.slice(0, 80),
          neighborhood: requestForm.notes.trim().slice(0, 120) || 'GTA Custom Analysis',
          source: 'custom_report_request',
          created_at: new Date().toISOString()
        }
      ]);
      setRequestForm((prev) => ({ ...prev, submitted: true, submitting: false }));
    } catch {
      setRequestForm((prev) => ({ ...prev, submitted: true, submitting: false }));
    }
  };

  return (
    <div className="hv-reports-page">
      <SEOHead
        title="Custom Urban Analysis Reports | Sample GTA Client Dossiers — HomeVibes"
        description="Inspect 10 real sample 5-page GTA spatial urban analysis reports produced by HomeVibes for homebuyers, families, downsizers, and real estate investors."
        canonicalUrl="https://www.homevibes.app/reports"
      />

      {/* Hero Section */}
      <section className="hv-reports-hero">
        <div className="hv-reports-hero-inner">
          <div className="hv-hero-eyebrow">Bespoke Pre-Investment Urban Intelligence</div>
          <h1 className="hv-section-title" style={{ fontSize: 'clamp(2.1rem, 4vw, 3.2rem)', maxInlineSize: '20ch' }}>
            Custom GTA Urban Analysis Dossiers.
          </h1>
          <p className="hv-hero-lead" style={{ maxInlineSize: '64ch', marginBlockEnd: '1.75rem' }}>
            Before committing to a GTA home purchase or real estate investment, our spatial analysts compile a customized 5-page dossier tailored to your exact household, commute corridors, budget, and 500-meter street-level vibe profile. Browse 10 complete client persona examples below.
          </p>
          <div className="hv-hero-actions">
            <a href="#commission-report" className="hv-btn hv-btn-primary">
              Commission Your Custom Report
            </a>
            <button
              type="button"
              className="hv-btn hv-btn-secondary"
              onClick={() => navigateTo && navigateTo('/heatmaps')}
            >
              Explore 500m Vibe Heatmaps &rarr;
            </button>
          </div>
        </div>
      </section>

      {/* What's Inside Every 5-Page Dossier */}
      <section className="hv-section" style={{ paddingBlock: '2.5rem' }}>
        <div className="hv-reports-pillars">
          <div className="hv-step-card">
            <span className="hv-step-num">01 / SPATIAL FIT</span>
            <h3>500m Micro-Pocket Scoring</h3>
            <p>Street-level scoring across 12 lifestyle layers and 63,440 verified OpenStreetMap places — not coarse postal-code averages.</p>
          </div>
          <div className="hv-step-card">
            <span className="hv-step-num">02 / COMMUTE &amp; TRANSIT</span>
            <h3>Multi-Anchor Isochrones</h3>
            <p>Door-to-door transit, driving, and cycling commute envelopes calibrated to your exact workplace, school, or hospital anchors.</p>
          </div>
          <div className="hv-step-card">
            <span className="hv-step-num">03 / INVESTMENT CLARITY</span>
            <h3>Top 3 Shortlisted Pockets</h3>
            <p>Side-by-side price brackets, trade-offs, local realities, and risk flags so you invest with conviction before making an offer.</p>
          </div>
        </div>
      </section>

      {/* Interactive 10-Dossier Gallery */}
      <section className="hv-section" style={{ paddingBlockStart: '1rem' }}>
        <div className="hv-section-header">
          <div>
            <div className="hv-section-kicker">Sample Client Dossiers (Engine v2.5)</div>
            <h2 className="hv-section-title">Inspect 10 Complete Example Reports</h2>
          </div>
          <span className="mono-font" style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
            Full 5-page PDFs · Free to preview &amp; download
          </span>
        </div>

        {/* Category Filter Pills */}
        <div className="hv-vibe-pillbar" role="tablist" aria-label="Filter sample reports by buyer persona">
          {REPORT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.id}
              className={`hv-vibe-pill ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Report Cards Grid */}
        <div className="hv-reports-grid">
          {visibleReports.map((report) => (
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
                  alt={`${report.client} — ${report.archetype} sample report cover`}
                  className="hv-report-thumb"
                  loading="lazy"
                />
                <span className="hv-report-ref-badge">{report.ref}</span>
                <span className="hv-report-pages-badge">{report.pages} pages · PDF</span>
              </a>

              <div className="hv-report-body">
                <div className="hv-report-region">{report.region}</div>
                <h3 className="hv-report-title">{report.archetype}</h3>
                <p className="hv-report-client">
                  <strong>Sample Client:</strong> {report.client} &mdash; {report.household}
                </p>

                <div className="hv-report-match-box">
                  <span className="hv-report-match-label">#1 Vibe Match</span>
                  <span className="hv-report-match-name">{report.topMatch}</span>
                </div>

                <ul className="hv-report-highlights">
                  {report.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>

                <div className="hv-report-actions">
                  <a
                    href={report.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hv-btn hv-btn-primary"
                    style={{ flex: 1, minBlockSize: '2.4rem', fontSize: '0.84rem' }}
                  >
                    Preview PDF
                  </a>
                  <a
                    href={report.pdfUrl}
                    download={`${report.ref}_${report.client.replace(/[^a-z0-9]+/gi, '_')}.pdf`}
                    className="hv-btn hv-btn-secondary"
                    style={{ minBlockSize: '2.4rem', fontSize: '0.84rem', paddingInline: '0.9rem' }}
                  >
                    Download
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Commission Custom Report Conversion Section */}
      <section id="commission-report" className="hv-section" style={{ paddingBlockEnd: '5rem' }}>
        <div className="hv-commission-card">
          <div className="hv-commission-copy">
            <div className="hv-section-kicker">Custom Pre-Investment Advisory</div>
            <h2 className="hv-section-title" style={{ marginBlockEnd: '0.85rem' }}>
              Commission a Custom Report for Your Move or Investment
            </h2>
            <p style={{ color: 'var(--ink-secondary)', lineHeight: 1.7, marginBlockEnd: '1.25rem' }}>
              Tell us your target budget, household setup, commute destinations, and candidate GTA neighborhoods or specific property addresses. We will prepare a tailored HomeVibes 500m Urban Analysis Dossier before you commit.
            </p>
            <ul className="hv-report-highlights" style={{ marginBlockEnd: 0 }}>
              <li>Evaluates up to 3 specific candidate addresses or pockets</li>
              <li>Full 12-vibe 500m spatial scorecards + walkability &amp; transit analysis</li>
              <li>Delivered as an executive PDF dossier ready to share with your realtor or partner</li>
            </ul>
          </div>

          <div className="hv-commission-form-wrap">
            {requestForm.submitted ? (
              <div className="hv-paper-card" style={{ textAlign: 'center', padding: '2rem' }}>
                <div className="hv-section-kicker" style={{ marginBlockEnd: '0.5rem' }}>Request Received</div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', color: 'var(--ink-primary)', textTransform: 'none', letterSpacing: '-0.02em', marginBlockEnd: '0.5rem' }}>
                  We&rsquo;ve logged your custom dossier request.
                </h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                  Our spatial advisory team will reach out shortly with turnaround details and intake questions for your GTA analysis.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit} className="hv-commission-form">
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={requestForm.website}
                  onChange={(e) => setRequestForm({ ...requestForm, website: e.target.value })}
                  style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
                />
                <label className="hv-form-label">
                  <span>Full Name</span>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. Jordan Patel"
                    value={requestForm.name}
                    onChange={(e) => setRequestForm({ ...requestForm, name: e.target.value })}
                    className="hv-explore-input"
                  />
                </label>
                <label className="hv-form-label">
                  <span>Email Address</span>
                  <input
                    type="email"
                    required
                    maxLength={254}
                    placeholder="you@domain.com"
                    value={requestForm.email}
                    onChange={(e) => setRequestForm({ ...requestForm, email: e.target.value })}
                    className="hv-explore-input"
                  />
                </label>
                <label className="hv-form-label">
                  <span>Target Budget &amp; Tenure</span>
                  <select
                    value={requestForm.budget}
                    onChange={(e) => setRequestForm({ ...requestForm, budget: e.target.value })}
                    className="hv-explore-input"
                  >
                    <option value="Under $750k (Buy)">Under $750k (Buy)</option>
                    <option value="$750k – $1.2M (Buy)">$750k – $1.2M (Buy)</option>
                    <option value="$1.2M – $2M+ (Buy / Investment)">$1.2M – $2M+ (Buy / Investment)</option>
                    <option value="$2,200 – $3,500/mo (Rent)">$2,200 – $3,500/mo (Rent)</option>
                    <option value="$3,500+/mo (Rent)">$3,500+/mo (Rent)</option>
                  </select>
                </label>
                <label className="hv-form-label">
                  <span>Target GTA Areas or Candidate Address</span>
                  <input
                    type="text"
                    maxLength={120}
                    placeholder="e.g. Oakville, Leslieville, or 123 Main St"
                    value={requestForm.notes}
                    onChange={(e) => setRequestForm({ ...requestForm, notes: e.target.value })}
                    className="hv-explore-input"
                  />
                </label>
                {requestForm.error && (
                  <div style={{ color: 'var(--color-danger)', fontSize: '0.85rem' }}>{requestForm.error}</div>
                )}
                <button type="submit" className="hv-btn hv-btn-primary" disabled={requestForm.submitting}>
                  {requestForm.submitting ? 'Submitting Request...' : 'Request Custom Urban Analysis'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
