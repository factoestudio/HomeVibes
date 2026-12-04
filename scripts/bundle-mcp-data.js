const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadEsModuleExport(filePath, exportName) {
  const code = fs.readFileSync(filePath, 'utf8');
  // Strip any ESM import statements and convert named exports into sandbox assignments
  const transformed = code
    .replace(/^\s*import\s+.*?;?\s*$/gm, '')
    .replace(/export\s+const\s+(\w+)\s*=/g, 'sandbox.$1 =')
    .replace(/export\s+function\s+(\w+)/g, 'sandbox.$1 = function $1')
    .replace(/export\s+default\s+/g, 'sandbox.default = ');

  const sandbox = { sandbox: {} };
  vm.createContext(sandbox);
  vm.runInContext(transformed, sandbox, { filename: filePath });
  return exportName ? sandbox.sandbox[exportName] : sandbox.sandbox;
}

function stripMarkdownAndHtml(text = '') {
  return String(text)
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#>*_`~[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function syncGtaGridBundles(outDir) {
  const candidateDbDirs = [
    process.env.GTA_VIBE_DB_DIR,
    'g:\\My Drive\\_HomeVibes\\gta_vibe_pipeline\\data\\db',
    path.resolve(__dirname, '../../../_HomeVibes/gta_vibe_pipeline/data/db')
  ].filter(Boolean);

  const dbDir = candidateDbDirs.find((dir) =>
    fs.existsSync(path.join(dir, 'gta_grid_compact_export.json'))
  );

  const gridDest = path.join(outDir, 'gta-vibe-grid.json');
  const gazDest = path.join(outDir, 'gta-vibe-gazetteer.json');

  if (dbDir) {
    const gridSrc = path.join(dbDir, 'gta_grid_compact_export.json');
    const gazSrc = path.join(dbDir, 'gta_gazetteer_compact.json');

    fs.copyFileSync(gridSrc, gridDest);
    const gridStats = fs.statSync(gridDest);
    console.log(
      `✅ Synced GTA 500m grid bundle -> ${gridDest} (${(gridStats.size / (1024 * 1024)).toFixed(2)} MB)`
    );

    if (fs.existsSync(gazSrc)) {
      fs.copyFileSync(gazSrc, gazDest);
      const gazStats = fs.statSync(gazDest);
      console.log(
        `✅ Synced GTA compact gazetteer -> ${gazDest} (${(gazStats.size / (1024 * 1024)).toFixed(2)} MB)`
      );
    }
  } else if (fs.existsSync(gridDest)) {
    const gridStats = fs.statSync(gridDest);
    console.log(
      `ℹ️ Using committed GTA 500m grid bundle at ${gridDest} (${(gridStats.size / (1024 * 1024)).toFixed(2)} MB)`
    );
  } else {
    console.warn('⚠️ GTA 500m grid bundle source not found; get_location_vibes will report unavailable.');
  }
}

function bundleMcpData() {
  const rootDir = path.resolve(__dirname, '..');

  const neighborhoodsRaw = loadEsModuleExport(
    path.join(rootDir, 'src/data/neighborhoodsData.js'),
    'neighborhoodsData'
  );
  const blogPostsRaw = loadEsModuleExport(
    path.join(rootDir, 'src/data/blogPosts.js'),
    'blogPosts'
  );
  const guidesRaw = loadEsModuleExport(
    path.join(rootDir, 'src/data/guidesData.js'),
    'guidesData'
  );
  const comparisonPairs = loadEsModuleExport(
    path.join(rootDir, 'src/data/comparisonData.js'),
    'comparisonPairsList'
  );
  const marketIntelRaw = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'data/gtaMarketIntelligence.json'), 'utf8')
  );

  // Strip illustrative sample listings per approved MCP plan Decision #4
  const neighborhoods = (neighborhoodsRaw || []).map(({ listings, ...rest }) => rest);

  // Keep lightweight searchable blog metadata + snippet
  const blogPosts = (blogPostsRaw || []).map((post) => ({
    id: post.id,
    slug: post.slug,
    title: post.title,
    date: post.date,
    category: post.category || 'Market Insights',
    readTime: post.readTime || '5 min read',
    author: post.author || 'HomeVibes Urban Data Team',
    excerpt: post.excerpt || '',
    snippet: stripMarkdownAndHtml(post.content || '').slice(0, 500)
  }));

  const guides = (guidesRaw || []).map((g) => ({
    slug: g.slug,
    title: g.title,
    persona: g.persona,
    description: g.description,
    topNeighborhoodIds: g.topNeighborhoodIds,
    highlights: g.highlights,
    faqs: g.faqs
  }));

  const output = {
    generatedAt: new Date().toISOString(),
    version: '1.0.0',
    source: 'https://homevibes.app',
    neighborhoods,
    marketIntelligence: marketIntelRaw,
    blogPosts,
    guides,
    comparisonPairs: comparisonPairs || []
  };

  const outDir = path.join(rootDir, 'api', '_data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'homevibes-mcp-data.json');
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf8');

  console.log(
    `✅ HomeVibes MCP data bundle generated at ${outPath} (${neighborhoods.length} neighborhoods, ${(marketIntelRaw.neighborhoods || []).length} market intel records, ${blogPosts.length} blog posts, ${guides.length} guides)`
  );

  syncGtaGridBundles(outDir);
}

bundleMcpData();
