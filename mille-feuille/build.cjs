// Run with node mille-feuille/build.cjs before rebuilding the directory.
const fs = require("node:fs");
const path = require("node:path");
const { bubbles, thread, sample, defaults, posting } = require("./editor.js");
const sections = ["[align=center][H1]MILLE-FEUILLE[/H1][/align]"];
for (const [id, kind, title] of [
  [bubbles, "COMMS", "01 · Floating Speech Bubbles"],
  [thread, "THREADS", "02 · Member Group Thread"]
]) {
  const copy = posting(id, defaults());
  fs.writeFileSync(path.join(__dirname, id + "-forum-snippet.txt"), copy + "\n");
  sections.push("[size=6][b]" + kind + "[/b][/size]", "[size=4][b]" + title + "[/b][/size]",
    posting(id, { ...defaults(), ...sample }), "[code]\n" + copy + "\n[/code]");
}
fs.writeFileSync(path.join(__dirname, "../forum-posts/mille-feuille-forum-masterpost.txt"), sections.join("\n\n") + "\n");
