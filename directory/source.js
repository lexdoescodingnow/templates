/* Shared by the index builder and by the live directory. */
(function () {
  "use strict";

  function parse(source) {
    const text = source.replace(/^\uFEFF/, "");
    const trimmed = text.trim();
    if (/^\[dohtml\]/i.test(trimmed) && /\[\/dohtml\]$/i.test(trimmed)) {
      return [{ name: "", section: "", code: trimmed, preview: trimmed }];
    }

    const heading = /^\[size=(4|6)\]\[b\]([^\r\n]+?)\[\/b\]\[\/size\][ \t]*\r?$/gim;
    const headings = Array.from(text.matchAll(heading));
    const rows = [];
    let section = "";
    for (let i = 0; i < headings.length; i++) {
      const match = headings[i];
      if (match[1] === "6") {
        section = match[2].trim();
        continue;
      }
      const name = match[2].replace(/^\d+\s*[-·–—.]\s*/, "").trim();
      const body = text.slice(match.index + match[0].length, headings[i + 1]?.index);
      const copies = Array.from(body.matchAll(/\[code\]([\s\S]*?)\[\/code\]/gi));
      if (copies.length !== 1) throw new Error("Missing or ambiguous copy box for " + name);
      const code = copies[0][1].trim();
      if (!/^\[dohtml\][\s\S]*\[\/dohtml\]$/i.test(code)) {
        throw new Error("Incomplete posting code for " + name);
      }
      const example = body.slice(0, copies[0].index).match(/\[dohtml\][\s\S]*?\[\/dohtml\]/i);
      rows.push({ name, section, code, preview: example ? example[0] : code });
    }
    if (!rows.length || rows.length !== (text.match(/\[code\]/gi) || []).length) {
      throw new Error("Unrecognised forum masterpost format");
    }
    return rows;
  }

  const api = { parse };
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.CatalogueSource = api;
})();
