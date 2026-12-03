const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const web = path.join(root, 'www');
fs.mkdirSync(web, { recursive: true });
for (const file of ['index.html', 'manifest.webmanifest', 'sw.js']) {
  fs.copyFileSync(path.join(root, file), path.join(web, file));
}
fs.cpSync(path.join(root, 'icons'), path.join(web, 'icons'), { recursive: true });
console.log('Android web assets synchronized from the canonical web app.');
