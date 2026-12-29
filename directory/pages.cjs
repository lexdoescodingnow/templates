// Print the Pages file list, or copy it into an existing Pages checkout:
// node directory/pages.cjs [path-to-pages-checkout]
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('./source.js');
const { groups } = require('./catalogue.json');
const root = path.resolve(__dirname, '..');
const files = new Set([
  'directory/index.html', 'directory/style.css', 'directory/app.js',
  'directory/source.js', 'directory/botanical.svg', 'directory/catalogue.json',
  'bramble/editor.js', 'mille-feuille/editor.js',
  'leafie-awards/leafie-shortlist-editor.html', 'leafie-awards/shortlist-markup.js',
  'forum-posts/characters/character-directory-v2-preview.html',
  'forum-posts/directory/template-directory-preview.html',
]);

const cdn = 'https://cdn.jsdelivr.net/gh/lexdoescodingnow/templates@main/';
const cdnPattern = /https:\/\/cdn\.jsdelivr\.net\/gh\/lexdoescodingnow\/templates@main\/([^"'()<>\s\\]+)/gi;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const sources = new Set(groups.flatMap(group => group.items.map(item => item.source)));
for (const source of sources) {
  files.add(source);
  for (const row of parse(read(source))) {
    for (const match of row.preview.matchAll(cdnPattern)) {
      files.add(decodeURIComponent(match[1].split(/[?#]/)[0]));
    }
  }
}

// Resolve relative font, image and @import URLs against their owning stylesheet.
// Set iteration also visits newly discovered nested stylesheets.
for (const file of files) {
  if (!file.endsWith('.css')) continue;
  const css = read(file);
  for (const match of css.matchAll(/url\(\s*["']?([^'")\s]+)["']?\s*\)|@import\s+["']([^"']+)["']/gi)) {
    const ref = match[1] || match[2];
    if (ref.startsWith('#')) continue;
    const resolved = new URL(ref, cdn + file);
    if (resolved.href.startsWith(cdn)) {
      files.add(decodeURIComponent(resolved.href.slice(cdn.length).split(/[?#]/)[0]));
    }
  }
}

const paths = [...files].sort();
for (const file of paths) {
  if (file.includes('\\') || file.includes(':') || file.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error('Expected a repository-relative asset path: ' + file);
  }
}
if (process.argv.length === 2) {
  console.log(JSON.stringify(paths));
} else {
  if (process.argv.length !== 3) throw new Error('Usage: node directory/pages.cjs [pages-checkout]');
  const destination = path.resolve(process.argv[2]);
  if (destination === root || !fs.statSync(destination).isDirectory()) {
    throw new Error('Choose a separate Pages checkout directory.');
  }
  for (const file of paths) {
    if (!fs.statSync(path.join(root, file)).isFile()) throw new Error('Missing source: ' + file);
  }
  for (const file of paths) {
    const target = path.join(destination, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(root, file), target);
  }
  console.log('Copied ' + paths.length + ' template directory files.');
}
