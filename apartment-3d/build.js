// Builds planner.html (the page fragment published as an Artifact) and index.html (open locally / Vercel) from src/.
// Usage: node apartment-3d/build.js
const fs = require('fs'), path = require('path');
const src = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
const survey = require('./src/survey.js');
const surveyText = text => text.replace(/\{\{([a-zA-Z0-9_.]+)\}\}/g, (_, key) => {
  const parts = key.split('.');
  const unit = ['m','cm','mm'].includes(parts[0]) ? parts.shift() : '';
  const value = parts.reduce((obj,k) => obj?.[k],survey);
  if (!Number.isFinite(value)) throw new Error('Unknown survey measure ' + key);
  if (unit==='m') return (value/1000).toLocaleString('nb-NO',{minimumFractionDigits:2,maximumFractionDigits:3});
  return unit ? String(value/(unit==='cm'?10:1)).replace('.',',') : String(value);
});
const jsFiles = ['01-core.js', '02-items.js', '02b-decor.js', '02c-nordic.js', '02d-shapes.js', '03-state.js', '03b-renovated.js', '04-quality.js', '04-scene.js', 'walk-pad.js', '05-interact.js', '07-film.js', 'project-storage.js', '06-ui.js', '06b-info.js', 'budget-scenario.js', 'share-data.js', 'share-project.js', '08-tools.js', 'navigation.js', '09-editor.js', 'controls-guide.js', '10-benchmark.js'];
const js = [src('survey.js'), ...jsFiles.map(src)].join('\n');
const importmap = '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>';
const editorHead = src('head.html').replace('</style>', `${src('editor.css')}
${src('walk-pad.css')}\n</style>`);
const baseFragment = `${editorHead}\n${importmap}\n<script type="module">\n${js}\n</script>\n`;

// Claude Artifact fragment embeds budget/costs.json so clicking Kostnader opens an in-app summary instead of a dead relative link.
const budgetPath = path.join(__dirname, 'budget', 'costs.json');
const budgetJson = fs.readFileSync(budgetPath, 'utf8').trim();
const budgetData = JSON.parse(budgetJson);
require('./budget/validate-survey.js')(budgetData, survey);
const embeddedBudget = `<script>window.__EMBEDDED_BUDGET=${budgetJson.replace(/<\//g, '<\\/')};</script>\n`;
const artifactFragment = embeddedBudget + baseFragment;

fs.writeFileSync(path.join(__dirname, 'planner.html'), artifactFragment);
const standalone = baseFragment.replace('</style>', '</style></head><body>');
const page = `<!doctype html>\n<html lang="nb"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n${standalone}</body></html>\n`;
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
fs.writeFileSync(path.join(__dirname, 'kostnader.html'), src('costs.html').replace('<!-- PROJECT_STORAGE -->', () => src('project-storage.js')));
fs.writeFileSync(path.join(__dirname, 'byggeguide.html'), surveyText(src('byggeguide.html')).replace('<!-- PROJECT_STORAGE -->', () => src('project-storage.js')));
fs.writeFileSync(path.join(__dirname, 'innkjop.html'), require('./src/innkjop.js')(src));
// A stand-alone guide works at the job site without the 3D bundle or a data fetch.
const rooms = budgetData.rooms.map(({id, name}) => ({id, name, floorArea:survey.budget[id].area}));
const floorJS = ['project-storage.js', 'survey.js', 'gulv-felt.js', 'gulv-deler.js', 'gulv-kapp.js', 'gulv-prove.js', 'gulv-spisestue.js', 'gulv-sok.js', 'gulv-rom.js', 'gulv-ekstra.js', 'gulv-plan.js', 'gulv-start.js', 'gulv-benk.js',
  'gulv-kitchen.js', 'gulv-detaljer.js', 'gulv-scener.js', 'gulv-viewer.js', 'gulv-lidar.js', 'gulv-rute.js', 'gulv-foto.js', 'gulv-maal.js', 'gulv-steg.js', 'gulvguide.js'].map(src).join('\n');
const floorGuide = surveyText(src('gulvguide.html'))
  .replace('<!-- ROOM_PLAN -->', () => require('./src/room-plan.js')(src('gulvplan.svg'),survey))
  .replace('<!-- GUIDE_STYLES -->', () => '<style>\n' + src('gulvguide.css') + src('gulv-3d.css') + src('gulv-lidar.css') + src('gulv-maal.css') + src('gulv-foto.css') + '</style>')
  .replace('<!-- GUIDE_SCRIPT -->', () => '<script>\nconst rooms = ' + JSON.stringify(rooms).replace(/</g, '\\u003c') + ';\n' + floorJS + '</script>');
fs.writeFileSync(path.join(__dirname, 'gulvguide.html'), floorGuide);
console.log('built planner.html:', (artifactFragment.length / 1024).toFixed(0) + ' KB, index.html:', (page.length / 1024).toFixed(0) + ' KB');
