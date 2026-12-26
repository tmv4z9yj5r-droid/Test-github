// Package the same static app for use without a server or internet connection.
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const read = (name, encoding = 'utf8') => readFileSync(join(__dirname, 'public', name), encoding);

const css = read('style.css').replace('dm-sans.woff2', `data:font/woff2;base64,${read('dm-sans.woff2', 'base64')}`);
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>/* ${read('dm-sans-LICENSE.txt')} */\n${css}</style>`)
  .replace('pilot.svg', `data:image/svg+xml;base64,${read('pilot.svg', 'base64')}`)
  .replace(/<script defer src="[^"]+"><\/script>/g, '')
  .replace('</body>', () => `<script>${read('solver.js')}\n${read('app.js')}</script></body>`);
writeFileSync(process.argv[2] || 'PegPilot.html', html);
