(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const icon = name => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const use = document.createElementNS(svg.namespaceURI, "use");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#" + name);
    svg.append(use);
    return svg;
  };
  const button = (cls, label, symbol) => {
    const node = el("button", cls);
    node.type = "button";
    if (symbol) node.append(icon(symbol));
    node.append(el("span", "", label));
    return node;
  };
  const formats = [
    ["", "All formats", ""], ["Thread", "Threads", "thread"],
    ["Comms", "Comms", "comms"], ["Bud", "Buds", "bud"], ["Other", "Other", "star"]
  ];
  const typeTitles = {Thread: "Threads", Comms: "Comms", Bud: "Buds", Event: "Event templates", Social: "Social templates", Resource: "Resources"};
  const categoryTitles = {ship: "Ship collection", event: "Event collection", social: "Social collection", resource: "Resource collection"};
  const fields = ["q", "scope", "type", "group", "design", "view"];
  const compare = new Intl.Collator("en", {sensitivity: "base", numeric: true}).compare;
  const normal = str => String(str || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const countLabel = n => n.toLocaleString("en-GB") + (n === 1 ? " design" : " designs");
  const sourceURL = path => new URL("../" + path.split("/").map(encodeURIComponent).join("/"), location.href);
  const cache = new Map();
  const pending = new Map();
  let groups = [], listed = [], activeGroup = null, activeDetail = null;
  let route = {}, renderToken = 0, searchLimit = 60, toastTimer, focusAfterClose = null;
  let manual = false;
  const root = document.documentElement;
  let darkPreview = root.dataset.theme === "dark";
  $("site-theme").onclick = () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    darkPreview = theme === "dark";
    document.querySelector('meta[name="theme-color"]').content = darkPreview ? "#121b19" : "#f8f6ef";
    try { localStorage.setItem("leaf-archive-theme", theme); } catch {}
  };
  const dialog = $("viewer");

  function readRoute() {
    const params = new URLSearchParams(location.hash.slice(1));
    return Object.fromEntries(fields.map(key => [key, params.get(key) || ""]));
  }
  function urlFor(changes) {
    const next = {...route, ...changes}, params = new URLSearchParams();
    for (const key of fields) if (next[key]) params.set(key, next[key]);
    return params.size ? "#" + params : location.pathname + location.search;
  }
  function navigate(changes, replace = false, state = replace ? history.state : null) {
    const url = urlFor(changes);
    if (new URL(url, location.href).href !== location.href) {
      history[replace ? "replaceState" : "pushState"](state, "", url);
    }
    render();
  }
  function announce(message) {
    clearTimeout(toastTimer);
    $("notice").textContent = message;
    toastTimer = setTimeout(() => { $("notice").textContent = ""; }, 3200);
  }
  function getSource(path) {
    if (cache.has(path)) return Promise.resolve(cache.get(path));
    if (!pending.has(path)) {
      const task = fetch(sourceURL(path)).then(response => {
        if (!response.ok) throw Error("Source unavailable");
        return response.text();
      }).then(text => {
        const parsed = CatalogueSource.parse(text);
        if (!parsed.length) throw Error("Empty source");
        cache.set(path, parsed);
        return parsed;
      }).finally(() => pending.delete(path));
      pending.set(path, task);
    }
    return pending.get(path);
  }
  function snippet(parsed, item) {
    const block = parsed[item.index];
    if (!block || !block.code || (block.name && block.name !== (item.sourceName || item.name))) throw Error("The source has changed");
    return block;
  }
  function warm(items) {
    for (const path of new Set(items.map(i => i.source))) getSource(path).catch(() => {});
  }
  function matches(group, item, terms) {
    const type = route.type;
    if (type === "Other") {
      if (["Thread", "Comms", "Bud"].includes(item.type)) return false;
    } else if (type && item.type !== type) return false;
    return terms.every(t => item.search.includes(t) || group.search.includes(t));
  }
  function updateControls() {
    if ($("query").value !== route.q) $("query").value = route.q || "";
    $("clear-query").hidden = !route.q;
    $("shortcut").hidden = !!route.q;
    for (const b of $("filters").children) b.setAttribute("aria-pressed", String(b.dataset.type === route.type));
    for (const b of document.querySelectorAll("[data-scope]")) b.setAttribute("aria-pressed", String(b.dataset.scope === (route.scope || "all")));
  }
  function selectGroup(id) {
    searchLimit = 60;
    navigate({group: id, design: "", view: ""});
  }
  function renderSidebar(selected) {
    const nav = $("groups"), select = $("mobile-group"), lastScroll = nav.scrollTop;
    const navFrag = new DocumentFragment(), options = new DocumentFragment();
    let letter = "";
    if (route.q && !selected) {
      const option = el("option", "", "All matching collections");
      option.value = "";
      options.append(option);
    }
    for (const {group, items} of listed) {
      const initial = group.name[0].toUpperCase();
      if (initial !== letter) { navFrag.append(el("p", "letter", initial)); letter = initial; }
      const link = el("a");
      link.href = urlFor({group:group.id, design:"", view:""});
      link.dataset.group = group.id;
      if (group === selected) link.setAttribute("aria-current", "true");
      link.append(el("span", "", group.name), el("span", "num", String(items.length)));
      navFrag.append(link);
      const option = el("option", "", group.name + " · " + items.length);
      option.value = group.id;
      options.append(option);
    }
    if (!listed.length) options.append(el("option", "", "No matching collections"));
    nav.replaceChildren(navFrag); nav.scrollTop = lastScroll;
    select.replaceChildren(options); select.disabled = !listed.length;
    select.value = selected?.id || "";
    $("group-count").textContent = listed.length;
  }
  function clearFilters() { searchLimit = 60; navigate({type:"", scope:"", group:"", q:"", design:"", view:""}); }
  function openDesign(group, item, view, opener) {
    manual = false;
    focusAfterClose = {group:group.id, item:item.id, control:opener?.dataset.action || "preview"};
    navigate({group:group.id, design:item.id, view:view === "code" ? "code" : ""}, false, {directoryModal:true, returnGroup:route.group});
  }
  function makeRow(group, item, showContext = false) {
    const row = el("li", "design-row"), name = button("design-name", item.name);
    const actions = el("div", "actions");
    const preview = button("preview-button", "Preview", "eye");
    const copy = button("copy-button", "Copy code", "copy");
    for (const [b, action] of [[name, "name"], [preview, "preview"], [copy, "copy"]]) {
      b.dataset.action = action; b.dataset.g = group.id; b.dataset.i = item.id;
      if (action !== "name") b.setAttribute("aria-label", (action === "copy" ? "Copy code for " : "Preview ") + item.name);
    }
    name.addEventListener("click", () => openDesign(group, item, "", name));
    preview.addEventListener("click", () => openDesign(group, item, "", preview));
    copy.addEventListener("click", () => copyItem(group, item, copy));
    row.addEventListener("pointerenter", () => warm([item]), {once:true});
    row.addEventListener("focusin", () => warm([item]), {once:true});
    const label = el("div", "item-text"); label.append(name);
    if (showContext) label.append(el("p", "item-context", [item.edition, item.type].filter(Boolean).join(" · ")));
    actions.append(preview, copy); row.append(label, actions);
    return row;
  }
  function rowSection(title, entries, showContext = false) {
    const section = el("section"), heading = el("div", "section-title"), list = el("ul", "design-list");
    heading.append(el("h3", "", title), el("span", "", String(entries.length)));
    for (const {group, item} of entries) list.append(makeRow(group, item, showContext));
    section.append(heading, list);
    return section;
  }
  function showEmpty() {
    const box = el("div", "empty");
    const title = el("h2", "", "No matching designs"); title.id = "collection-title";
    const reset = button("copy-button", "Clear filters"); reset.onclick = clearFilters;
    box.append(title, el("p", "", "Try a shorter search or choose another format."), reset);
    $("collection-header").replaceChildren(box);
    $("designs").replaceChildren();
  }
  function heading(label, titleText, subtitle, count) {
    const head = el("div", "collection-head"), left = el("div"), title = el("h2", "", titleText);
    title.id = "collection-title";
    left.append(el("p", "eyebrow", label), title);
    if (subtitle) left.append(el("p", "people", subtitle));
    head.append(left, el("span", "result-count", countLabel(count)));
    $("collection-header").replaceChildren(head);
  }
  function renderResults() {
    if (!listed.length) return showEmpty();
    const content = new DocumentFragment();
    if (route.q && !activeGroup) {
      const total = listed.reduce((n, e) => n + e.items.length, 0);
      heading("Across the archive", "Search results", "Matches for “" + route.q + "”", total);
      let left = searchLimit;
      for (const {group, items} of listed) {
        if (left <= 0) break;
        const slice = items.slice(0, left);
        const section = rowSection(group.name, slice.map(item => ({group, item})), true);
        content.append(section); left -= slice.length;
      }
      if (total > searchLimit) {
        const more = button("copy-button more-results", "Show more results");
        more.onclick = () => { searchLimit += 60; renderResults(); };
        content.append(more);
      }
    } else {
      const group = activeGroup, items = listed.find(e => e.group === group).items;
      heading(categoryTitles[group.category] || "Collection", group.name, group.people.join(" & "), items.length);
      if (route.q) {
        const all = button("back-results", "← All search results");
        all.onclick = () => navigate({group:"", design:"", view:""});
        content.append(all);
      }
      const sections = new Map();
      for (const item of items) {
        const type = typeTitles[item.type] || item.type;
        const title = item.edition ? item.edition + " · " + type : type;
        if (!sections.has(title)) sections.set(title, []);
        sections.get(title).push({group, item});
      }
      for (const [title, entries] of sections) {
        entries.sort((a,b) => compare(a.item.name,b.item.name));
        content.append(rowSection(title, entries));
      }
      warm(items);
    }
    $("designs").replaceChildren(content);
  }

  function copied(b, item) {
    const old = b.textContent;
    b.replaceChildren(icon("check"), el("span", "", "Copied"));
    b.disabled = true;
    announce(item.name + " copied.");
    setTimeout(() => {
      b.disabled = false;
      if (b.isConnected && b.textContent === "Copied") b.replaceChildren(icon("copy"), el("span", "", old));
    }, 1700);
  }
  function legacyCopy(text) {
    const area = el("textarea", "clipboard-helper");
    area.value = text;
    (dialog.open ? dialog : document.body).append(area);
    const focused = document.activeElement;
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch {}
    area.remove();
    focused?.focus({preventScroll:true});
    return ok;
  }
  function editorFor(id) {
    if (id === "bramble") return window.Bramble;
    if (id === "mille-feuille") return window.MilleFeuille;
  }
  function currentSnippet(group, item, parsed) {
    const original = snippet(parsed, item);
    return editorFor(group.id)?.output(item.id, original) || original;
  }
  async function copyItem(group, item, b) {
    const already = cache.get(item.source);
    let code;
    try {
      if (already) {
        code = currentSnippet(group, item, already).code;
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
        else if (!legacyCopy(code)) throw Error("Manual copy");
      } else if (window.ClipboardItem && navigator.clipboard?.write) {
        const data = getSource(item.source).then(parsed => {
          code = currentSnippet(group, item, parsed).code;
          return new Blob([code], {type:"text/plain"});
        });
        await navigator.clipboard.write([new ClipboardItem({"text/plain":data})]);
      } else {
        code = currentSnippet(group, item, await getSource(item.source)).code;
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
        else if (!legacyCopy(code)) throw Error("Manual copy");
      }
      copied(b, item);
    } catch {
      if (code && legacyCopy(code)) return copied(b, item);
      manual = true;
      if (!dialog.open) focusAfterClose = {group:group.id, item:item.id, control:"copy"};
      navigate({group:group.id, design:item.id, view:"code"}, dialog.open, dialog.open ? history.state : {directoryModal:true, returnGroup:route.group});
    }
  }
  function previewHTML(markup) {
    const body = markup.replace(/^\s*\[dohtml\]\s*|\s*\[\/dohtml\]\s*$/gi, "");
    const assetRoot = new URL("../", location.href).href;
    const local = body.replace(/https:\/\/cdn\.jsdelivr\.net\/gh\/lexdoescodingnow\/templates@main\//gi, () => assetRoot);
    const theme = darkPreview ? "dark" : "light";
    const bg = darkPreview ? "#232723" : "#f3f2ed", fg = darkPreview ? "#f0efe8" : "#343832";
    return '<!doctype html><html lang="en" color-mode="' + theme + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><style>:root{--mgrgb1:126,141,111;--mgrgb2:166,111,130;--mgrgb3:119,140,165;color-scheme:' + theme + '}body{margin:0;padding:16px 8px;background:' + bg + ';color:' + fg + ';font:15px/1.55 Georgia,serif;overflow-wrap:break-word}</style></head><body>' + local + '</body></html>';
  }
  function closeViewer() {
    manual = false;
    if (editorFor(route.group) && route.design) {
      // Close immediately even when the embedded preview has its own history.
      const group = history.state?.returnGroup ?? route.group;
      navigate({group, design:"", view:""}, true, null);
    } else if (route.design && history.state?.directoryModal) history.back();
    else if (route.design) navigate({design:"", view:""}, true);
    else if (dialog.open) dialog.close();
  }
  function restoreFocus() {
    if (!focusAfterClose) return;
    const match = [...$("designs").querySelectorAll("[data-action]")].find(b =>
      b.dataset.g === focusAfterClose.group && b.dataset.i === focusAfterClose.item && b.dataset.action === focusAfterClose.control);
    (match || $("collection")).focus({preventScroll:true});
    focusAfterClose = null;
  }
  async function renderViewer(group, item, token) {
    const codeMode = route.view === "code";
    $("preview-theme").hidden = codeMode;
    $("preview-theme").setAttribute("aria-pressed", String(darkPreview));
    $("preview-theme").onclick = () => { darkPreview = !darkPreview; renderViewer(group, item, ++renderToken); };
    $("viewer-group").textContent = [group.name, item.edition, item.type].filter(Boolean).join(" · ");
    $("viewer-name").textContent = item.name;
    $("show-code").setAttribute("aria-pressed", String(codeMode));
    $("show-preview").setAttribute("aria-pressed", String(!codeMode));
    const copy = $("viewer-copy");
    copy.replaceChildren(icon("copy"), el("span", "", "Copy code"));
    copy.disabled = false; copy.onclick = () => copyItem(group, item, copy);
    const output = $("viewer-content");
    output.replaceChildren(el("p", "", "Opening template…"));
    if (!dialog.open) dialog.showModal();
    try {
      const parsed = await getSource(item.source);
      const data = currentSnippet(group, item, parsed);
      if (token !== renderToken || !dialog.open) return;
      if (codeMode) {
        const area = el("textarea");
        area.readOnly = true; area.value = data.code; area.spellcheck = false;
        area.setAttribute("aria-label", "Forum-ready code for " + item.name);
        const note = manual ? "Select and copy the code below to paste into JCink." : "Paste this code straight into your JCink post.";
        output.replaceChildren(el("p", "", note), area);
        if (manual) { area.focus(); area.select(); }
      } else {
        let frame = el("iframe");
        frame.title = item.name + " template preview";
        frame.setAttribute("sandbox", "allow-scripts");
        frame.referrerPolicy = "no-referrer";
        frame.srcdoc = previewHTML(data.preview || data.code);
        output.replaceChildren(frame);
        const editor = editorFor(group.id);
        if (editor) {
          let previewTimer;
          const fields = editor.editor(item.id, snippet(parsed, item), markup => {
            clearTimeout(previewTimer);
            previewTimer = setTimeout(() => {
              if (!frame.isConnected) return;
              // Replacing the frame avoids adding a history entry for each edit.
              const refreshed = frame.cloneNode(false);
              refreshed.srcdoc = previewHTML(markup);
              frame.replaceWith(refreshed);
              frame = refreshed;
            }, 180);
          });
          output.prepend(fields);
        }
      }
    } catch {
      if (token !== renderToken) return;
      const p = el("p", "", "The template source could not be opened. ");
      const retry = button("copy-button", "Retry"); retry.onclick = render;
      const link = el("a", "", "Open source on GitHub");
      link.href = "https://github.com/lexdoescodingnow/templates/blob/main/" + item.source.split("/").map(encodeURIComponent).join("/");
      p.append(link); output.replaceChildren(p, retry);
      copy.disabled = true;
    }
  }
  function render() {
    const token = ++renderToken;
    route = readRoute();
    updateControls();
    const formatTerms = {threads:"thread", buds:"bud", conversations:"comms", communications:"comms"};
    const terms = normal(route.q).replace(/\bnon\s*glitchy\b/g, "normal").split(/\s+/).filter(Boolean).map(t => formatTerms[t] || t);
    listed = groups.filter(g => route.scope === "ship" ? g.category === "ship" : route.scope === "special" ? g.category !== "ship" : true)
      .map(group => ({group, items:group.items.filter(i => matches(group, i, terms))})).filter(e => e.items.length);
    activeGroup = listed.find(e => e.group.id === route.group)?.group || (route.q ? null : listed[0]?.group);
    renderSidebar(activeGroup); renderResults();
    const matchCount = listed.reduce((n, entry) => n + entry.items.length, 0);
    $("search-status").textContent = countLabel(matchCount) + " in " + listed.length + (listed.length === 1 ? " collection." : " collections.");
    const detailGroup = groups.find(g => g.id === route.group);
    activeDetail = detailGroup?.items.find(i => i.id === route.design);
    if (activeDetail) renderViewer(detailGroup, activeDetail, token);
    else if (dialog.open) {
      dialog.close(); $("viewer-content").replaceChildren(); restoreFocus();
    }
    document.title = (activeDetail?.name || (route.group && activeGroup?.name) || "Template directory") + " · The Leaf Archive";
  }
  for (const [type, title, glyph] of formats) {
    const b = button("", title, glyph);
    b.dataset.type = type; b.onclick = () => { searchLimit = 60; navigate({type, design:"", view:""}); };
    $("filters").append(b);
  }
  for (const b of document.querySelectorAll("[data-scope]")) b.onclick = () => {
    searchLimit = 60; navigate({scope:b.dataset.scope === "all" ? "" : b.dataset.scope, group:"", design:"", view:""});
  };
  $("query").addEventListener("input", e => {
    searchLimit = 60; navigate({q:e.target.value, group:"", design:"", view:""}, true);
  });
  $("clear-query").onclick = () => { navigate({q:"", group:"", design:"", view:""}, true); $("query").focus(); };
  $("groups").addEventListener("click", e => {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); selectGroup(a.dataset.group);
    const next = $("groups").querySelector("[aria-current=true]");
    if (next && e.detail === 0) next.focus({preventScroll:true});
  });
  $("mobile-group").onchange = e => selectGroup(e.target.value);
  $("close-viewer").onclick = closeViewer;
  dialog.addEventListener("cancel", e => { e.preventDefault(); closeViewer(); });
  dialog.addEventListener("click", e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeViewer();
  });
  for (const mode of ["code", "preview"]) $("show-" + mode).onclick = () => {
    manual = false; navigate({view:mode === "code" ? "code" : ""}, true);
  };
  document.addEventListener("keydown", e => {
    if (dialog.open || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      e.preventDefault(); $("query").focus();
    }
    if (e.key === "Escape" && document.activeElement === $("query") && route.q) {
      e.preventDefault(); $("clear-query").click();
    }
  });
  for (const link of document.querySelectorAll('.skip, #back-to-top')) link.addEventListener("click", e => {
    e.preventDefault(); const target = document.querySelector(link.getAttribute("href"));
    target.setAttribute("tabindex","-1"); target.focus({preventScroll:true}); target.scrollIntoView({block:"start"});
  });
  window.addEventListener("hashchange", () => { searchLimit = 60; manual = false; if (groups.length) render(); });
  async function init() {
    try {
      const response = await fetch("catalogue.json?v=3");
      if (!response.ok) throw Error("Catalogue unavailable");
      groups = (await response.json()).groups.sort((a,b) => compare(a.name,b.name));
      for (const g of groups) {
        g.search = normal([g.name, ...g.people, ...(g.aliases || [])].join(" "));
        for (const item of g.items) item.search = normal([item.name,item.edition,item.type,...(item.aliases || [])].join(" "));
      }
      const total = groups.reduce((sum, group) => sum + group.items.length, 0);
      $("archive-stat").textContent = countLabel(total) + " · " + groups.length + " collections";
      render();
    } catch {
      const p = el("p", "load-error", "The directory could not load. ");
      const retry = button("copy-button", "Try again"); retry.onclick = init;
      const link = el("a", "", "Browse the forum-post files on GitHub.");
      link.href = "https://github.com/lexdoescodingnow/templates/tree/main/forum-posts";
      p.append(link);
      $("collection-header").replaceChildren(p, retry);
    }
  }
  init();
})();
