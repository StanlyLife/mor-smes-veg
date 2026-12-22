// Run after build.js and dist.js. The sender keeps using the editor on
// loopback with the same local storage. Only share destinations change.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { randomBytes } = require('node:crypto');
const { localIP, privateIP } = require('./serve-guide');

const types = {
  html:'text/html; charset=utf-8', js:'text/javascript', css:'text/css',
  json:'application/json', svg:'image/svg+xml', jpg:'image/jpeg', png:'image/png',
  webp:'image/webp', glb:'model/gltf-binary', hdr:'application/octet-stream',
  xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  md:'text/plain; charset=utf-8', txt:'text/plain; charset=utf-8'
};
// Snapshot only the public build, never resolve a request against the checkout.
function publicFiles(dir, files = new Map(), prefix = '') {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    if (entry.name.startsWith('.') || entry.name === 'share-site.json') continue;
    const file = path.join(dir,entry.name), name = prefix + encodeURIComponent(entry.name);
    if (entry.isDirectory()) publicFiles(file,files,name+'/');
    const mime = types[path.extname(file).slice(1)];
    if (entry.isFile() && typeof mime === 'string') files.set(name,{mime,bytes:fs.readFileSync(file)});
  }
  return files;
}

function serve(ip) {
  const files = publicFiles(path.join(__dirname,'dist'));
  const port = 8778, host = ip + ':' + port;
  const prefix = '/' + randomBytes(16).toString('base64url') + '/';
  const address = 'http://' + host + prefix;
  const config = path.join(__dirname,'dist','src','share-site.json');
  const setting = JSON.stringify({address});
  if (!files.has('index.html') || !fs.existsSync(config)) throw Error('Kjør build.js og dist.js først.');
  const server = http.createServer((req,res) => {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    if (!privateIP(req.socket.remoteAddress) || req.headers.host !== host || !req.url.startsWith(prefix)) {
      return res.writeHead(404).end();
    }
    if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405,{Allow:'GET, HEAD'}).end();
    const key = req.url.slice(prefix.length).split('?')[0] || 'index.html';
    const asset = files.get(key);
    if (!asset) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':asset.mime,'Content-Length':asset.bytes.length});
    res.end(req.method === 'HEAD' ? undefined : asset.bytes);
  });
  server.listen(port,ip,() => {
    fs.writeFileSync(config,setting);
    process.on('exit',() => {
      if (fs.existsSync(config) && fs.readFileSync(config,'utf8') === setting)
        fs.copyFileSync(path.join(__dirname,'src','share-site.json'),config);
    });
    for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>process.exit(0));
    console.log('Velg Del i den lokale planleggeren. Wi-Fi-adresse',address);
  });
}

if (require.main === module) serve(localIP(process.argv[2]));
