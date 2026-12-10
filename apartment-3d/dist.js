// Collects the public pages, budget download/data and mood renders in dist/ for Vercel.
// Usage: node apartment-3d/dist.js (after build.js)
const fs = require('fs'), path = require('path'), out = path.join(__dirname, 'dist');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(__dirname, 'index.html'), path.join(out, 'index.html'));
fs.copyFileSync(path.join(__dirname, 'kostnader.html'), path.join(out, 'kostnader.html'));
fs.mkdirSync(path.join(out, 'src'), { recursive: true });
for (const name of ['costs.css', 'costs.js']) {
  fs.copyFileSync(path.join(__dirname, 'src', name), path.join(out, 'src', name));
}
fs.mkdirSync(path.join(out, 'budget'), { recursive: true });
for (const name of ['Oppussingsbudsjett.xlsx', 'costs.json']) {
  fs.copyFileSync(path.join(__dirname, 'budget', name), path.join(out, 'budget', name));
}
fs.cpSync(path.join(__dirname, 'renders'), path.join(out, 'renders'), { recursive: true });
console.log('dist ready:', fs.readdirSync(out).join(', '));
