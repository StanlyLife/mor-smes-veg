// Builds planner.html (the page fragment published as an Artifact) and index.html (open locally / Vercel) from src/.
// Usage: node apartment-3d/build.js
const fs = require('fs'), path = require('path');
const src = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
const jsFiles = ['01-core.js', '02-items.js', '02b-decor.js', '02c-nordic.js', '02d-shapes.js', '03-state.js', '03b-renovated.js', '04-scene.js', '05-interact.js', '07-film.js', '06-ui.js', '06b-info.js', '08-tools.js'];
const js = jsFiles.map(src).join('\n');
const importmap = '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>';
const baseFragment = `${src('head.html')}\n${importmap}\n<script type="module">\n${js}\n</script>\n`;

// Claude Artifact fragment embeds budget/costs.json so clicking Kostnader opens an in-app summary instead of a dead relative link.
const budgetPath = path.join(__dirname, 'budget', 'costs.json');
const embeddedBudget = fs.existsSync(budgetPath)
  ? `<script>window.__EMBEDDED_BUDGET=${fs.readFileSync(budgetPath, 'utf8').trim().replace(/<\//g, '<\\/')};</script>\n`
  : '';
const artifactFragment = embeddedBudget + baseFragment;

fs.writeFileSync(path.join(__dirname, 'planner.html'), artifactFragment);
const page = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>\n${baseFragment}</body></html>\n`;
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
fs.copyFileSync(path.join(__dirname, 'src', 'costs.html'), path.join(__dirname, 'kostnader.html'));
fs.copyFileSync(path.join(__dirname, 'src', 'byggeguide.html'), path.join(__dirname, 'byggeguide.html'));
console.log('built planner.html:', (artifactFragment.length / 1024).toFixed(0) + ' KB, index.html:', (page.length / 1024).toFixed(0) + ' KB');
