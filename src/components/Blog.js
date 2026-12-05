import React, { useState, useMemo } from 'react';
import BlogPost from './BlogPost';
import { blogPosts } from '../data/blogPosts';
import MicroMapTile from './MicroMapTile';

export default function Blog({ activeSlug, navigateTo }) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = new Set(blogPosts.map((p) => p.category || 'Insights'));
    return ['All', ...Array.from(unique)];
  }, []);

  const filteredPosts = useMemo(() => {
    if (selectedCategory === 'All') return blogPosts;
    return blogPosts.filter((p) => (p.category || 'Insights') === selectedCategory);
  }, [selectedCategory]);

  const cleanSlug = activeSlug ? decodeURIComponent(activeSlug).replace(/\/$/, '') : null;
  const selectedPost = cleanSlug
    ? blogPosts.find((p) => p.slug === cleanSlug || String(p.id) === String(cleanSlug))
    : null;

  if (activeSlug && !selectedPost) {
    return (
      <div className="hv-section" style={{ textAlign: 'center', maxWidth: '720px' }}>
        <h2 className="display-font" style={{ fontSize: '2rem', marginBottom: '1rem' }}>Article not found</h2>
        <button
          type="button"
          className="hv-btn hv-btn-secondary"
          onClick={() => navigateTo && navigateTo('/insights')}
        >
          &larr; Back to Insights Journal
        </button>
      </div>
    );
  }

  if (selectedPost) {
    return (
      <BlogPost
        post={selectedPost}
        onBack={() => (navigateTo ? navigateTo('/insights') : null)}
        onSelectNeighborhood={() => (navigateTo ? navigateTo('/quiz') : null)}
      />
    );
  }

  return (
    <div className="hv-section">
      <header style={{ borderBottom: '1px solid var(--border-hairline)', paddingBottom: '1.75rem', marginBottom: '2rem' }}>
        <span className="hv-eyebrow">HomeVibes Editorial Journal &middot; {blogPosts.length} Field Reports</span>
        <h1 className="display-font" style={{ fontSize: 'clamp(2rem, 3.8vw, 3rem)', marginBottom: '0.6rem' }}>
          Urban Data &amp; Neighborhood Insights
        </h1>
        <p className="hv-lead-sm">
          Long-form market analysis, transit corridor audits, and neighborhood comparisons across the Greater Toronto Area.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1.25rem' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`hv-btn ${selectedCategory === cat ? 'hv-btn-primary' : 'hv-btn-secondary'}`}
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))' }}>
        {filteredPosts.map((post) => (
          <article
            key={post.id}
            className="hv-paper-card"
            style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
            onClick={() => navigateTo && navigateTo(`/insights/${post.slug}`)}
          >
            <MicroMapTile post={post} />
            <div style={{ padding: '1.35rem 1.5rem', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
              <span className="hv-meta-line">{post.category} &middot; {post.date}</span>
              <h2 className="display-font" style={{ fontSize: '1.25rem', lineHeight: 1.25, marginBottom: '0.65rem' }}>
                {post.title}
              </h2>
              <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', lineHeight: 1.55, marginBottom: '1.25rem', flexGrow: 1 }}>
                {post.excerpt}
              </p>
              <a
                href={`/insights/${post.slug}`}
                className="mono-font"
                style={{ fontSize: '0.78rem', color: 'var(--accent-brick)', fontWeight: 600, textDecoration: 'none' }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (navigateTo) navigateTo(`/insights/${post.slug}`);
                }}
              >
                Read Article &rarr;
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
