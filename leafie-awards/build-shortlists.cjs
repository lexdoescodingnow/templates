'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { designs, samples, render } = require('./shortlist-markup.js');
const write = (name, content) => fs.writeFileSync(path.join(__dirname, name), content + '\n');

const reply = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec sed neque in arcu dictum gravida. Maecenas dictum, augue ut posuere tristique, urna enim mattis lorem, at pretium nibh nulla quis orci. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae.';
const rows = designs.map((design, index) => {
  const code = render(design.count);
  write('leafie-' + design.slug + '-thread.txt', code);
  const example = render(design.count, {
    award: 'Performance of the Year', author: 'Shane Kang', nominees: samples, reply
  });
  return '[size=4][b]' + String(index + 1).padStart(2, '0') + ' - ' + design.name + '[/b][/size]\n\n'
    + example + '\n\n[code]\n' + code + '\n[/code]';
});
write('leafie-shortlist-forum-masterpost.txt', '[align=center][H1]LEAFIE AWARDS SHORTLISTS[/H1][/align]\n\n' + rows.join('\n\n'));
