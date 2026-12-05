const fs = require('fs');
const path = require('path');

const TARGET_FILES = [
  'src/index.css',
  'src/styles/editorial.css',
  'src/components/LandingPage.js',
  'src/components/Footer.js',
  'src/components/MapWidget.js',
  'src/components/NeighborhoodDetails.js',
  'src/components/ConnectMCP.js',
  'src/components/CreatorsNotes.js',
  'src/components/HeatmapAtlas.js',
  'src/components/Blog.js'
];

const FORBIDDEN_PATTERNS = [
  { name: 'Off-brand clashing hex (hot pink / neon cyan / gold)', regex: /#FF0080|#00DFD8|#007CF0|#D4AF37|#C5A880/i },
  { name: 'Floating orb markup', regex: /className=["'][^"']*\borb\b/i },
  { name: 'Pulse or float cliché animation', regex: /pulse-glow|float-animation/i },
  { name: 'Vendor webkit scrollbar', regex: /::-webkit-scrollbar/i },
  { name: 'Buzzword revolution badge', regex: /THE REAL ESTATE REVOLUTION/i }
];

const rootDir = path.resolve(__dirname, '..');
const violations = [];

for (const rel of TARGET_FILES) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) {
    violations.push(`${rel}: file missing`);
    continue;
  }
  const content = fs.readFileSync(full, 'utf8');
  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.regex.test(content)) {
      violations.push(`${rel}: matched forbidden pattern "${rule.name}"`);
    }
  }
}

if (violations.length > 0) {
  console.error('❌ Anti-AI-Slop check FAILED:');
  violations.forEach((v) => console.error('  -', v));
  process.exit(1);
}

console.log(`✅ Anti-AI-Slop check PASSED across ${TARGET_FILES.length} core editorial files (0 violations).`);
