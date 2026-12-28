(() => {
  const sample = {
    first: {name: 'Dominic', photo: 'https://b.l3n.co/i/HeivTi.png', crop: 5},
    second: {name: 'Taein', photo: 'https://i.pinimg.com/736x/eb/04/bd/eb04bd06db91b8c25d5279e82c0f50f4.jpg', crop: 5},
    headline: 'It’s a match!',
    caption: 'You both swiped right.',
    contact: 'second',
    status: 'Online now',
    matched: 'You matched today',
    time: '9:41 PM',
    receipt: 'Read 9:44 PM',
    messages: [
      {side:'in', text:'So we’re both on here 👀'},
      {side:'out', text:'I was going to say the same thing.'},
      {side:'in', text:'Can I buy you a coffee and we’ll call it a coincidence?'},
      {side:'out', text:'Make it two. Tomorrow at ten?'}
    ]
  };

  const placeholder = '[MESSAGE GOES HERE]';
  const escapeText = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;');
  function formatted(value) {
    return escapeText(value).replace(/\r?\n/g,'<br>')
      .replace(/\[(b|i|u)\]([\s\S]*?)\[\/\1\]/gi, (_,tag,body) => '<'+tag+'>'+body+'</'+tag+'>');
  }
  function photoURL(value) {
    if (!value.trim()) return '';
    try {
      const url = new URL(value.trim());
      if (['https:', 'http:'].includes(url.protocol)) return url.href;
    } catch {}
    return '';
  }
  function portrait(person) {
    const url = photoURL(person.photo);
    if (!url) return '';
    return '<img src="'+escapeText(url)+'" alt="" style="object-position:50% '+Number(person.crop)+'%">';
  }
  function messageGroups(messages) {
    const groups = [];
    for (const m of messages) {
      const side = m.side === 'in' ? 'in' : 'out';
      if (groups.at(-1)?.side !== side) groups.push({side, lines:[]});
      groups.at(-1).lines.push('<p>'+formatted(m.text.trim() || placeholder)+'</p>');
    }
    return groups.map(g => '<div class="bb1-messages bb1-'+g.side+'">\n'+g.lines.join('\n')+'\n</div>').join('\n');
  }
  function card(kind, data) {
    const match = kind === 'match';
    const contact = data[data.contact];
    const text = (cls, value) => {
      const online = cls === 'status' && /^(online|active)( now)?$/i.test(value.trim());
      return value.trim() ? '<div class="bb1-'+cls+'"'+(online ? ' data-online' : '')+'>'+escapeText(value.trim())+'</div>' : '';
    };
    const person = p => '<div class="bb1-person">'+portrait(p)+'<span>'+escapeText(p.name.trim())+'</span></div>';
    const content = match ? [
      '<div class="bb1-pair">',
      person(data.first),
      person(data.second),
      '<span class="bb1-link" aria-hidden="true"></span>',
      '</div>',
      text('headline', data.headline),
      text('caption', data.caption),
      '<div class="bb1-action">Send a message</div>',
      '<div class="bb1-again">Keep browsing</div>'
    ] : [
      '<div class="bb1-contact">',
      portrait(contact),
      '<div>'+text('name', contact.name)+text('status', data.status)+'</div>',
      '<span class="bb1-video" aria-hidden="true"></span>',
      '</div>',
      text('matched',data.matched),
      text('time',data.time),
      '<div class="bb1-flow">',
      messageGroups(data.messages),
      '</div>',
      text('read',data.receipt),
      '<div class="bb1-compose" aria-hidden="true"><span>Message…</span></div>'
    ];
    return [
      '<div class="bramble-v1 bb1-'+(match ? 'match' : 'comms')+'">',
      ...content,
      '<div class="bb1-bar"><span>Bramble</span></div>',
      '</div>'
    ].filter(Boolean).join('\n');
  }
  function posting(kind, data, styles) {
    return '[dohtml]\n'+card(kind, data)+'\n'+styles+'\n[/dohtml]';
  }

  const drafts = new Map();

  function draft(id, code) {
    if (!drafts.has(id)) {
      const data = structuredClone(sample);
      data.first.name = "Your name";
      data.second.name = "Their name";
      for (const message of data.messages) message.text = "";
      drafts.set(id, {
        kind: id === "bramble-match" ? "match" : "chat",
        data, sheet: code.match(/<link\b[^>]*>/i)[0], dirty: false, expanded: false,
      });
    }
    return drafts.get(id);
  }

  function output(id, original) {
    const state = drafts.get(id);
    if (!state?.dirty) return original;
    const code = posting(state.kind, state.data, state.sheet);
    return { code, preview: code };
  }

  function editor(id, original, onUpdate) {
    const state = draft(id, original.code);
    const data = state.data;
    const details = document.createElement("details");
    details.className = "bramble-edit";
    details.open = state.expanded;
    details.ontoggle = () => { state.expanded = details.open; };
    const summary = document.createElement("summary");
    summary.textContent = state.kind === "match" ? "Edit names, portraits and match text" : "Edit contact and messages";
    const form = document.createElement("div");
    form.className = "bramble-fields";
    details.append(summary, form);

    function refresh() {
      state.dirty = true;
      onUpdate(output(id, original).preview);
    }
    function field(parent, label, obj, key, type = "text") {
      const wrap = document.createElement("label");
      wrap.textContent = label;
      const input = document.createElement(type === "message" ? "textarea" : "input");
      if (type === "message") {
        input.rows = 2;
        input.placeholder = placeholder;
      } else {
        input.type = type;
        if (type === "url") input.placeholder = "Image or GIF URL";
      }
      input.value = obj[key];
      input.oninput = () => {
        obj[key] = input.value;
        refresh();
      };
      wrap.append(input);
      parent.append(wrap);
      return input;
    }
    function action(label, fn) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.onclick = fn;
      return button;
    }

    if (state.kind === "match") {
      field(form, "Your name", data.first, "name");
      field(form, "Your portrait", data.first, "photo", "url");
      field(form, "Their name", data.second, "name");
      field(form, "Their portrait", data.second, "photo", "url");
      field(form, "Headline", data, "headline");
      field(form, "Caption", data, "caption");
    } else {
      field(form, "Contact name", data.second, "name");
      field(form, "Contact portrait", data.second, "photo", "url");
      field(form, "Status", data, "status");
      field(form, "Match note", data, "matched");
      field(form, "Time", data, "time");
      field(form, "Read receipt", data, "receipt");
      const messages = document.createElement("div");
      messages.className = "bramble-messages";
      const add = action("Add message", () => {
        const last = data.messages.at(-1);
        data.messages.push({side: last.side === "in" ? "out" : "in", text: ""});
        drawMessages();
        messages.lastElementChild.querySelector("textarea").focus();
        refresh();
      });
      function drawMessages() {
        messages.replaceChildren();
        data.messages.forEach((item, i) => {
          const row = document.createElement("div");
          const who = document.createElement("select");
          who.setAttribute("aria-label", "Sender of message " + (i + 1));
          who.add(new Option("Received", "in"));
          who.add(new Option("Sent", "out"));
          who.value = item.side;
          who.onchange = () => { item.side = who.value; refresh(); };
          row.append(who);
          field(row, "Message " + (i + 1), item, "text", "message");
          const remove = action("Remove", () => {
            data.messages.splice(i, 1);
            drawMessages();
            messages.children[Math.min(i, data.messages.length - 1)].querySelector("textarea").focus();
            refresh();
          });
          remove.disabled = data.messages.length === 1;
          remove.setAttribute("aria-label", "Remove message " + (i + 1));
          row.append(remove);
          messages.append(row);
        });
      }
      drawMessages();
      form.append(messages, add);
    }

    const reset = action("Reset template", () => {
      drafts.delete(id);
      const fresh = editor(id, original, onUpdate);
      details.replaceWith(fresh);
      fresh.querySelector("summary").focus();
      onUpdate(original.preview);
    });
    reset.className = "bramble-reset";
    form.append(reset);
    return details;
  }
  window.Bramble = { output, editor };
})();
