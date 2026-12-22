// A received project owns its own budget and guide progress. Original designs
// continue to use the existing keys. An open guide keeps its scope until reload.
function projectPrefix(design) {
  return /^p[a-z0-9]{7,32}$/.test(design?.project) ? 'msv11c.set.' + design.project + '.' : 'msv11c.';
}

function selectedProjectPrefix() {
  try {
    const id = localStorage.getItem('msv11c.active');
    const index = JSON.parse(localStorage.getItem('msv11c.index'));
    if (id && Array.isArray(index)) return projectPrefix(index.find(d => d?.id === id));
  } catch { /* Keep standalone guides usable without browser storage. */ }
  return 'msv11c.';
}
