const fs = require('fs');
const path = require('path');

const TARGET_FILES = [
  'src/index.css',
  'src/styles/editorial.css',
  'src/components/LandingPage.js',
  'src/components/Footer.js',
  'src/components/ConnectMCP.js',
  'src/components/CreatorsNotes.js',
  'src/components/HeatmapAtlas.js',
  'src/components/Blog.js'
];

const FORBIDDEN_PATTERNS = [
  { name: 'Neon AI purple hex', regex: /#B05EF1|#D08DF6|#CAA6FB|#7928CA|#FF0080|#8B5CF6/i },
  { name: 'Floating orb markup', regex: /className=["'][^"']*\borb\b/i },
  { name: 'Pulse or float cliché animation', regex: /pulse-glow|float-animation/i },
  { name: 'Hardcoded dark text on light theme', regex: /#F8FAFC|#CBD5E1/i },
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
