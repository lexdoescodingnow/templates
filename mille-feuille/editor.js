(() => {
  "use strict";
  const bubbles = "floating-speech-bubbles";
  const thread = "member-group-thread";
  const gif = "https://aescripts.com/media/author/author_media/WAINE/products/hacker-moire2.gif";
  const sheet = '<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/lexdoescodingnow/templates@main/mille-feuille/mille-feuille-standalone-v1.css">';
  const colours = {
    pyxis: ["Pyxis", "122,159,162", "94,112,166", "130,163,208", 19],
    lupus: ["Lupus", "177,48,69", "45,90,184", "115,40,168", 14],
    orion: ["Orion", "195,20,50", "136,31,141", "76,41,231", 9],
    canismajor: ["Canis Major", "199,107,49", "193,73,42", "187,40,36", 10]
  };
  const sample = {
    messages: "Can you see the lights?\nWait.\nThere they go again.\nThree short flashes.",
    title: "After midnight", subtitle: "On the night shift", names: "Alex\nRobin",
    tags: "Control room\n02:17\nRain", gif, icon: "show",
    reply: "Lorem ipsum dolor sit amet, [b]consectetur adipiscing elit[/b], sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation [i]ullamco laboris[/i] nisi ut aliquip ex ea commodo consequat.\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. [u]Excepteur sint occaecat[/u] cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum."
  };
  function defaults() {
    return { group: "", custom: "", messages: "", title: "Thread title", subtitle: "Reply subtitle",
      names: "Character name", tags: "Location\nTime\nWeather", gif, icon: "show", reply: "" };
  }
  const escape = value => value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const lines = text => text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  function formatted(text) {
    return escape(text).replace(/\[(\/?)(b|i|u)\]/gi, "<$1$2>").replace(/\r?\n/g, "<br>");
  }
  function image(value) {
    if (!value.trim()) return "";
    try {
      const url = new URL(value.trim());
      if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return '<img src="'+escape(url.href)+'" alt="">';
    } catch {}
    return "";
  }
  function groupClass(data) {
    const value = data.group === "custom" ? data.custom : data.group;
    return value.toLowerCase().replace(/[^a-z0-9_-]/g, "");
  }
  function posting(id, data) {
    const group = groupClass(data);
    const wrap = type => '<div class="mf1-'+type+(group ? " "+group : "")+'">';
    const tags = (name, value) => {
      const items = lines(value).map(v => "<span>"+escape(v)+"</span>");
      return items.length ? '<div class="mf1-'+name+'">'+items.join("")+'</div>' : "";
    };
    const content = id === bubbles ? [
      wrap("drops"),
      ...lines(data.messages.trim() || Array(4).fill("[MESSAGE GOES HERE]").join("\n")).map(v => "<p>"+formatted(v)+"</p>"),
      "</div>"
    ] : [
      wrap("thread"), '<div class="mf1-card">',
      '<div class="mf1-head">',
      "<div>"+escape(data.title || "Thread title")+(data.subtitle ? "<small>"+escape(data.subtitle)+"</small>" : "")+"</div>",
      tags("names", data.names), "</div>",
      image(data.gif),
      data.icon === "show" ? '<div class="mf1-icon"></div>' : "",
      '<div class="mf1-body">',
      tags("tags", data.tags),
      '<div class="mf1-reply">',
      ...(data.reply.trim() || "[TEXT GOES HERE]").split(/\r?\n\s*\r?\n/).map(p => "<p>"+formatted(p)+"</p>"),
      "</div></div>", "</div></div>"
    ];
    return ["[dohtml]", ...content.filter(Boolean), sheet, "[/dohtml]"].join("\n");
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { bubbles, thread, sample, defaults, posting };
    return;
  }

  const drafts = new Map();
  function output(id, original) {
    const draft = drafts.get(id);
    const values = draft?.data || defaults();
    const group = groupClass(values);
    const palette = Object.hasOwn(colours, group) ? colours[group] : colours.pyxis;
    // Only the preview simulates a forum palette. The posted class uses the live skin.
    const icon = "url(https://files.jcink.net/uploads2/bluehour/groupicons/mg"+palette[4]+".png)";
    const previewStyle = '<style>.mf1-thread,.mf1-drops{--mgrgb1:'+palette[1]+';--mgrgb2:'+palette[2]+';--mgrgb3:'+palette[3]+';--icon:'+icon+'}</style>';
    const code = draft?.dirty ? posting(id, values) : original.code;
    const preview = draft?.edited ? posting(id, {...values, messages:values.messages || sample.messages, reply:values.reply || sample.reply}) : original.preview;
    return {code, preview: preview.replace("[dohtml]", "[dohtml]\n"+previewStyle)};
  }
  function editor(id, original, onUpdate) {
    if (!drafts.has(id)) drafts.set(id, { data: defaults(), expanded: false });
    const draft = drafts.get(id), data = draft.data;
    const details = document.createElement("details");
    details.className = "bramble-edit mf-edit";
    details.open = draft.expanded;
    details.ontoggle = () => { draft.expanded = details.open; };
    const summary = document.createElement("summary");
    summary.textContent = id === bubbles ? "Edit member group and bubbles" : "Edit member group, GIF and reply";
    const form = document.createElement("div");
    form.className = "bramble-fields";
    details.append(summary, form);
    function field(key, label, options, placeholder) {
      const wrap = document.createElement("label");
      wrap.textContent = label;
      const input = document.createElement(typeof options === "number" ? "textarea" : options ? "select" : "input");
      if (input.tagName === "SELECT") {
        for (const [value, text] of options) input.add(new Option(text, value));
      } else if (input.tagName === "TEXTAREA") input.rows = options;
      else if (key === "gif") input.type = "url";
      if (placeholder) input.placeholder = placeholder;
      input.value = data[key];
      input.oninput = () => {
        draft.dirty = true;
        if (key !== "group" && key !== "custom") draft.edited = true;
        data[key] = input.value.trim() ? input.value : "";
        if (key === "group") custom.hidden = data.group !== "custom";
        onUpdate(output(id, original).preview);
      };
      wrap.append(input);
      form.append(wrap);
      return wrap;
    }
    field("group", "Member group", [["", "Inherit from post"], ...Object.entries(colours).map(([key,c]) => [key,c[0]]), ["custom","Other Blue Hour group"]]);
    const custom = field("custom", "Group class", null, "e.g. capricornus");
    custom.hidden = data.group !== "custom";
    const note = document.createElement("small");
    note.className = "mf-wide";
    note.textContent = "Inherited and custom groups preview in Pyxis colours. Blue Hour supplies the actual colours and icon when you post.";
    form.append(note);
    if (id === bubbles) {
      field("messages", "Speech bubbles · one per line", 4, sample.messages).className = "mf-wide";
    } else {
      field("title", "Thread title");
      field("subtitle", "Reply subtitle");
      field("names", "Characters · one per line", 3);
      field("tags", "Scene details · one per line", 3);
      field("gif", "GIF or image URL", null, "Leave blank for no image");
      field("icon", "Group icon", [["show","Show"], ["hide","Hide"]]);
      field("reply", "Reply · supports [b], [i] and [u]", 5, "[TEXT GOES HERE]").className = "mf-wide";
    }
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "bramble-reset";
    reset.textContent = "Reset template";
    reset.onclick = () => {
      drafts.delete(id);
      const fresh = editor(id, original, onUpdate);
      details.replaceWith(fresh);
      fresh.querySelector("summary").focus();
      onUpdate(output(id, original).preview);
    };
    form.append(reset);
    return details;
  }
  window.MilleFeuille = { output, editor };
})();
