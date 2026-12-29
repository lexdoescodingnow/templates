// Run from any directory with: node directory/build.cjs
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('./source.js');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const title = value => value.split(/[-\s]+/).map(word => word[0].toUpperCase() + word.slice(1).toLowerCase()).join(' ');
const slug = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const people = { maple: ['Andy', 'Kenny'], pear: ['Haneul', 'Taejoo'], ...json('ship-names.json') };
const oldFolders = json('collection-aliases.json');
const groupInfo = {
  'mocha-latte': { name: 'Mocha & Latte', aliases: ['Mocha', 'Latte'] },
  milk: { aliases: ['Oliver'] },
  bramble: { name: 'Bramble', category: 'social', aliases: ['dating app', 'swipe right', 'online dating'] },
  facetime: { name: 'FaceTime', category: 'social', aliases: ['Face Time', 'video call', 'Twig'] },
  petal: { name: 'Petal', category: 'social', aliases: ['Instagram', 'social media'] },
  imessage: { name: 'iMessage', category: 'social', aliases: ['iMessage Mini', 'text messages', 'Leafie Awards'] },
  'mille-feuille': { name: 'Mille-feuille', category: 'resource', aliases: ['Millefeuille', 'raindrops', 'Blue Hour', 'member colours', 'member colors', 'membergroup', 'Pyxis', 'Lupus', 'Orion', 'Canis Major'] },
  traitors: { name: 'Traitors', category: 'event' },
  'leafie-awards': { name: 'Leafie Awards', category: 'event', aliases: ['Leafies', 'The Hackening'] },
};
const groups = new Map();
const displayNames = {
  facetime: { Template: 'FaceTime Call' },
  petal: { 'Post Template': 'Instagram Post', 'Profile Template': 'Instagram Profile' },
  lavender: { 'Thread Snippet': 'Original Lavender Thread' },
};

function group(id) {
  if (!groups.has(id)) {
    const info = groupInfo[id] || {};
    const oldNames = Object.entries(oldFolders).filter(([, current]) => current === id).map(([old]) => title(old));
    groups.set(id, {
      id, name: info.name || title(id), people: people[id] || [],
      aliases: [...(info.aliases || []), ...oldNames],
      category: info.category || 'ship', items: [],
    });
  }
  return groups.get(id);
}

function add(id, row, type, edition, source, index, searchAliases = []) {
  if (!type) throw new Error('Missing template type for ' + row.name + ' in ' + source);
  const collection = group(id);
  const name = displayNames[id]?.[row.name] || row.name;
  const item = {
    id: slug([edition, name].filter(Boolean).join('-')),
    name, type, edition, source, index,
  };
  if (name !== row.name) item.sourceName = row.name;
  if (searchAliases.length) item.aliases = searchAliases;
  if (!item.id || collection.items.some(existing => existing.id === item.id)) {
    throw new Error('Ambiguous design ID in ' + id + ': ' + item.id);
  }
  collection.items.push(item);
}

const sections = {
  THREADS: 'Thread', COMMS: 'Comms', BUDS: 'Bud', 'EVENT TEMPLATES': 'Event', 'SOCIAL TEMPLATES': 'Social',
};
const suffix = '-forum-masterpost.txt';
const files = fs.readdirSync(path.join(root, 'forum-posts'))
  .filter(file => file.endsWith(suffix) && file !== 'all-templates' + suffix);

for (const file of files) {
  const key = file.slice(0, -suffix.length);
  const source = 'forum-posts/' + file;
  const text = read(source);
  const rows = parse(text);
  if (oldFolders[key]) {
    // Historical URLs can contain older GIF choices. Confirm the designs still match the current collection.
    const current = parse(read('forum-posts/' + oldFolders[key] + suffix));
    const names = new Set(current.map(row => row.name));
    if (rows.some(row => !names.has(row.name))) throw new Error('Uncatalogued designs in alias ' + source);
    continue;
  }
  const id = key.replace(/-legacy$/, '').replace(/^sweet-potato-afterhours$/, 'sweet-potato');
  const editionHeading = text.split(/\r?\n/, 1)[0].match(/[·]\s*([^[]+)\[\/h1\]/i);
  let edition = editionHeading ? title(editionHeading[1].trim()) : '';
  if (key === 'sweet-potato') edition = 'Original';
  if (key === 'oats-legacy') edition = 'Harvest · Legacy';
  for (const [index, row] of rows.entries()) {
    // Pear and Maple use design classes instead of section headings.
    const kind = row.code.match(/^\[dohtml\]\s*<[^>]*class="[^"]*?\b[\w]+-(thread|comms|bud)\b/i);
    const type = sections[row.section.toUpperCase()] || (kind && title(kind[1]));
    const aliases = id === 'mille-feuille' ? (type === 'Comms' ? ['speech balloons', 'dialogue', 'intro', 'opening messages'] : ['group changing', 'group colour', 'group color', 'reply']) : [];
    add(id, row, type, edition, source, index, aliases);
  }
}

const leafieDesigns = new Map(['designs', 'encore-designs']
  .flatMap(file => json('leafie-awards/' + file + '.json')).map(row => [row.name, title(row.type)]));
const eventAliases = {
  'Ceremony Time': ['timestamp', 'time marker'],
  'Interrupted Time': ['timestamp', 'time marker', 'hacked'],
  'Dead Air Descent': ['time jump', 'blackout', 'divider'],
};
for (const mode of ['normal', 'glitchy']) {
  const source = 'leafie-awards/leafie-' + mode + suffix;
  for (const [index, row] of parse(read(source)).entries()) {
    const type = leafieDesigns.get(row.name) || (eventAliases[row.name] && 'Event');
    const aliases = [...(eventAliases[row.name] || [])];
    if (mode === 'glitchy' && !aliases.includes('hacked')) aliases.push('hacked');
    add('leafie-awards', row, type, title(mode), source, index, aliases);
    leafieDesigns.delete(row.name);
  }
}
if (leafieDesigns.size) throw new Error('Missing Leafie designs: ' + [...leafieDesigns.keys()].join(', '));

for (const [id, name, type, edition, file, aliases] of [
  ['leafie-awards', 'Winner’s Envelope', 'Event', 'Normal', 'leafie-envelope-snippet', ['winner reveal', 'award envelope']],
  ['imessage', 'iMessage Mini · Transparent', 'Comms', '', 'imessage-mini-clear-snippet', ['clear', 'no background']],
  ['imessage', 'iMessage Mini · Black Panel', 'Comms', '', 'imessage-mini-snippet', ['dark', 'background']],
]) {
  const source = 'leafie-awards/' + file + '.txt';
  if (parse(read(source)).length !== 1) throw new Error('Expected a single snippet in ' + source);
  add(id, { name }, type, edition, source, 0, aliases);
}

const shortlistSource = 'leafie-awards/leafie-shortlist-forum-masterpost.txt';
for (const [index, row] of parse(read(shortlistSource)).entries()) {
  const count = (row.code.match(/<img\b/gi) || []).length;
  if (!count) throw new Error('Missing nominee portraits in ' + row.name);
  add('leafie-awards', row, 'Thread', 'Normal', shortlistSource, index,
    ['shortlist', 'award nominees', count + ' nominees', count + ' GIFs']);
}

const alphabetical = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true });
const ordered = Array.from(groups.values()).sort(alphabetical);
const catalogue = { groups: ordered };
fs.writeFileSync(path.join(__dirname, 'catalogue.json'), JSON.stringify(catalogue) + '\n');
console.log('%d templates across %d collections', ordered.reduce((n, g) => n + g.items.length, 0), ordered.length);
