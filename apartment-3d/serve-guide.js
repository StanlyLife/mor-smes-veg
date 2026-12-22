// node apartment-3d/build.js && node apartment-3d/serve-guide.js [192.168.1.20]
// Temporary read-only copy for Safari on the same trusted Wi-Fi. Stop with Ctrl+C.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { isIPv4 } = require('node:net');
const { randomBytes } = require('node:crypto');

function privateIP(ip) {
  return isIPv4(ip) && /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(ip);
}
function localIP(requested) {
  const addresses = Object.entries(os.networkInterfaces())
    .sort(([a],[b]) => Number(!/^en\d+$/.test(a)) - Number(!/^en\d+$/.test(b)))
    .flatMap(([,entries]) => entries.filter(x => !x.internal && privateIP(x.address)).map(x => x.address));
  if (!addresses.length) throw new Error('Fant ingen privat IPv4-adresse. Koble Macen til Wi-Fi først.');
  if (requested !== undefined && !addresses.includes(requested)) {
    throw new Error('Oppgi en privat IPv4-adresse som tilhører Macen.');
  }
  return requested ?? addresses[0];
}

// Embed all assets once. No request path ever reaches the filesystem.
function standaloneGuide() {
  const read = name => fs.readFileSync(path.join(__dirname, name));
  const three = 'guides/vendor/three-r160.module.min.js';
  const oak = 'guides/images/eik-frise.jpg';
  const license = 'guides/vendor/three-LICENSE.txt';
  let page = read('gulvguide.html').toString('utf8')
    .replace(/<link\b[^>]*href="https:\/\/fonts\.(?:gstatic|googleapis)\.com[^"]*"[^>]*>/g, '')
    .replace(/<nav aria-label="Prosjekt">[\s\S]*?<\/nav>/, '')
    .replace('class="brand" href="./"', 'class="brand" href="#spisestue-1-akse"')
    .replace('</head>', () => '<!-- Three.js\n' + read(license) + '-->\n</head>')
    .replace('<body>', '<body data-start="maal">');
  // Lazy rendering and drawing the oak swatch must work even after losing Wi-Fi.
  for (const [name,mime] of [[three,'text/javascript'],[oak,'image/jpeg']]) {
    const bytes=read(name);
    const ref = './' + name;
    if (!page.includes(ref)) throw new Error('Mangler ' + ref + '. Kjør node apartment-3d/build.js først.');
    page = page.replaceAll(ref, 'data:' + mime + ';base64,' + bytes.toString('base64'));
  }
  return Buffer.from(page);
}

function serve(ip) {
  const port = 8777;
  const host = ip + ':' + port;
  const prefix = '/' + randomBytes(16).toString('base64url') + '/';
  const bytes = standaloneGuide();
  const server = http.createServer((req,res) => {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    if (!privateIP(req.socket.remoteAddress) || req.headers.host !== host || req.url !== prefix) {
      return res.writeHead(404).end();
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    }
    res.writeHead(200, { 'Content-Type':'text/html; charset=utf-8', 'Content-Length':bytes.length });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  });
  server.listen(port,ip,() => console.log('http://' + host + prefix + '#maal'));
}

if (require.main === module) serve(localIP(process.argv[2]));
module.exports = { standaloneGuide, localIP, privateIP };
