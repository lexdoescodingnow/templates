(() => {
  'use strict';

  const designs = [
    { count: 4, name: 'Velvet Split Screen', modifier: 'ls-four', slug: 'velvet-split-screen' },
    { count: 5, name: 'Gilded Cameos', modifier: 'ls-five', slug: 'gilded-cameos' },
    { count: 7, name: 'Call Sheet Seven', modifier: 'ls-seven', slug: 'call-sheet-seven' },
    { count: 9, name: 'Festival Contact Sheet', modifier: 'ls-nine', slug: 'festival-contact-sheet' }
  ];
  const stylesheet = 'https://cdn.jsdelivr.net/gh/lexdoescodingnow/templates@main/leafie-awards/leafie-shortlist-standalone-v1.css';
  const media = 'https://64.media.tumblr.com/';
  const samples = [
    ['Jung Minseo', '8b352aa76474f884a87d1ebd46d960e4/35b9ad32ad9eacb3-99/s540x810/2be71f25a601c62aed4d35dc391a40d3e7011a51.gifv'],
    ['Stella Jung', '7ff3ff7dd121817696986b97f1f01d06/ce2b8810a20d785c-0d/s250x400/1638e5a922a9f17561436e22f5a9b04809d0ac35.gifv'],
    ['Kobayashi Yuki', 'b3063a6710db259f21e67b2440352d6e/2c3f3ed675b0fff7-a9/s400x600/94eec80e599be69afc4f5b592278b7e80c86a58a.gifv'],
    ['Kang Hajun', 'b1a451e3fc18051d12aec2f2fd3bf052/1efdea23dbcf4db8-22/s540x810/abd62b9d8e94e859027178700500d347bb6c3588.gifv'],
    ['Song Dongwoon', '1916505f1766610916180bca61555db3/6b93d3f143988a23-18/s540x810/ef929885eaae9b43fd23c8d74a2789d09a75515d.gifv'],
    ['Park Soomin', 'ff34011b94ae68fbee9449c5876f8d71/c15811940c61ba92-db/s400x600/c9899244063f67bf31e24e5f62476f0cef9763de.gifv'],
    ['Han Seoyeon', '2ec0b2d78b203b088e2204577471ebc4/564b53ebd247a5cd-fb/s400x600/8fca9022125f1ce4a9ddcdd7ba20b262ed3e34bf.gifv'],
    ['Jian Cheng', '76162d51c49f4f3213abee3af67492ee/d5ea5937b301658c-93/s400x600/8c3bba4435a7e668b2bf98fd99214d8340e25a19.gifv'],
    ['Ryu Hyemi', '29ad470ab47e05de14c79011fb596e09/32f9e44bd7ca8ddc-ab/s640x960/a3336b45cad76056efc1885d15f54718a243ad7b.gifv']
  ].map(([name, path]) => ({ name, gif: media + path }));

  const sampleReply = 'Shane waited until every name was on the screen. The applause started at the back of the theatre and reached the stage just as he lifted the envelope.';
  const escape = value => String(value).replace(/[&<>"\[\]]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '[': '&#91;', ']': '&#93;'
  })[char]);

  function safeUrl(value, profile = false) {
    const raw = (value || '').trim();
    if (!raw) return '';
    if (profile && /^(?:\?showuser=\d+|(?:\/|index\.php\?)(?![\/\\]))/i.test(raw) && !/[\\\s]/.test(raw)) return escape(raw);
    try {
      const url = new URL(raw);
      return /^https?:$/.test(url.protocol) ? escape(url.href) : '';
    } catch {
      return '';
    }
  }

  function paragraphs(value) {
    return value.trim().split(/\n\s*\n/).map(paragraph => {
      const formatted = escape(paragraph)
        .replace(/&#91;(\/?)(b|i|u)&#93;/gi, (_, slash, tag) => '<' + slash + tag.toLowerCase() + '>')
        .replace(/\r?\n/g, '<br>');
      return '<p>' + formatted + '</p>';
    }).join('\n');
  }

  function render(count, values = {}, preview = false) {
    const design = designs.find(item => item.count === Number(count));
    if (!design) throw new RangeError('Choose a 4, 5, 7 or 9 nominee shortlist.');
    const award = escape((values.award || '').trim()) || (preview ? 'Performance of the Year' : '[AWARD CATEGORY]');
    const author = escape((values.author || '').trim()) || (preview ? 'Shane Kang' : '[CHARACTER NAME]');
    const profile = safeUrl(values.profile, true);
    const href = profile || (!preview && !(values.author || '').trim() ? '[url]' : '');
    const authorTag = href ? '<a class="ls-author" href="' + href + '">' + author + '</a>'
      : '<span class="ls-author">' + author + '</span>';
    const figures = Array.from({ length: design.count }, (_, index) => {
      const row = (values.nominees || [])[index] || {};
      const showSample = preview && !(row.name || '').trim() && !(row.gif || '').trim();
      const name = escape((row.name || '').trim()) || (showSample ? samples[index].name : (preview ? 'Nominee ' + (index + 1) : '[NOMINEE ' + (index + 1) + ']'));
      const gif = safeUrl(row.gif) || (showSample ? samples[index].gif : (preview ? '' : '[GIF URL ' + (index + 1) + ']'));
      const src = gif ? ' src="' + gif + '"' : '';
      return '<figure><img' + src + ' alt=""><figcaption>' + name + '</figcaption></figure>';
    });
    const body = (values.reply || '').trim() ? paragraphs(values.reply) : (preview ? paragraphs(sampleReply) : '<p>[TEXT GOES HERE]</p>');
    const article = [
      '<article class="leafie-shortlist1 ' + design.modifier + '">',
      '<header class="ls-heading"><span class="ls-brand">The Leafie Awards</span><h2>' + award + '</h2><span class="ls-subtitle">The shortlist</span></header>',
      '<div class="ls-nominees">', ...figures, '</div>',
      '<div class="ls-reply">' + authorTag + '<div class="ls-copy">',
      body, '</div></div>', '</article>'
    ].join('\n');
    return preview ? article : '[dohtml]\n' + article + '\n<link rel="stylesheet" href="' + stylesheet + '">\n[/dohtml]';
  }

  const shortlist = { designs, samples, render };
  if (typeof module !== 'undefined' && module.exports) module.exports = shortlist;
  if (typeof window !== 'undefined') window.LeafieShortlist = shortlist;
})();
