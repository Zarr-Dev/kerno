"use strict";
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const script = fs.readFileSync("script.js", "utf8");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
if (duplicateIds.length) throw new Error("Duplicate IDs: " + duplicateIds.join(", "));
const idSet = new Set(ids);

const unsafeCollectionCalls = script.split(/\r?\n/)
  .map((line, index) => ({ line: index + 1, text: line }))
  .filter(entry => /(?<!\$)\$\([^)]*\)\.forEach/.test(entry.text));
if (unsafeCollectionCalls.length) {
  throw new Error("Single-element selectors used with forEach: " + JSON.stringify(unsafeCollectionCalls));
}
for (const required of [
  'const links=$$("#tutorialContents a");',
  'const targets=root?$$(".landing-section,.recent-section",root):[];',
  '$$("[data-kernel-stage]").forEach'
]) {
  if (!script.includes(required)) throw new Error("Missing collection selector: " + required);
}

const buttons = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)];
if (!buttons.length) throw new Error("No buttons found in index.html.");
const failures = [];
for (let index = 0; index < buttons.length; index++) {
  const attrs = buttons[index][1];
  const body = buttons[index][2];
  const id = (attrs.match(/\bid="([^"]+)"/) || [])[1] || null;
  const attrMap = Object.fromEntries([...attrs.matchAll(/\b(data-[\w-]+)="([^"]+)"/g)].map(m => [m[1], m[2]]));
  if (!/\btype="button"/.test(attrs)) failures.push("Button " + (id || index + 1) + " is missing type=button.");
  if (/\bonclick\s*=/i.test(attrs)) failures.push("Inline onclick is not allowed on " + (id || "button " + (index + 1)) + ".");
  const visibleText = body.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  if (!visibleText && !/\b(?:aria-label|title)="[^"]+"/.test(attrs)) failures.push("Button " + (id || index + 1) + " has no accessible name.");

  if (id) {
    const selector = '$("#' + id + '")';
    const singleSelector = "$('#" + id + "')";
    const direct = [".onclick=", ".onchange=", ".oninput=", ".onkeyup=", ".onkeydown=", '.addEventListener("click"', ".addEventListener('click'"]
      .some(suffix => script.includes(selector + suffix) || script.includes(singleSelector + suffix));
    const modalAlias = id === "modalConfirmButton" &&
      script.includes('confirmButton=$("#modalConfirmButton")') && script.includes("confirmButton.onclick=");
    const classDelegation =
      (attrs.includes("settings-nav-item") && script.includes('$$(".settings-nav-item")')) ||
      (attrs.includes("workspace-nav-item") && script.includes('$$(".workspace-nav-item")'));
    if (!direct && !modalAlias && !classDelegation) failures.push("No event binding found for button #" + id + ".");
  } else {
    const delegated =
      (attrMap["data-complete-step"] !== undefined && script.includes('closest("[data-complete-step]")')) ||
      (attrMap["data-tutorial-action"] !== undefined && script.includes('closest("[data-tutorial-action]")')) ||
      (attrMap["data-category"] !== undefined && script.includes('$$(".settings-nav-item")')) ||
      (attrMap["data-workspace"] !== undefined && script.includes('$(".workspace-nav-item")')) ||
      (attrMap["data-kernel-stage"] !== undefined && script.includes('$("[data-kernel-stage]").forEach')) ||
      (attrMap["data-hero-boot-stage"] !== undefined &&
        script.includes('$("#heroBanner .hero-boot-node[data-hero-boot-stage]")') &&
        script.includes("heroBootButtons.forEach") &&
        script.includes('setAttribute("aria-pressed"'));
    if (!delegated) failures.push("No delegated click handler found for button " + (JSON.stringify(attrMap) || (index + 1)) + ".");
  }
}

for (const [, href] of html.matchAll(/\bhref="#([^"]+)"/g)) {
  if (!idSet.has(href)) failures.push("Broken in-page link: #" + href);
}
for (const [, attrs] of html.matchAll(/<a\b([^>]*)>/g)) {
  if (/\btarget="_blank"/.test(attrs) && !/\brel="[^"]*noopener/.test(attrs)) {
    failures.push("External target=_blank link is missing rel=noopener.");
  }
}
for (const stage of [3, 5, 8]) {
  if (!html.includes('data-kernel-stage="' + stage + '"')) failures.push("Missing kernel topic action for tutorial stage " + stage + ".");
  if (!html.includes('id="tutorial-stage-' + stage + '"')) failures.push("Missing tutorial target " + stage + ".");
}
if (!script.includes('$$("[data-kernel-stage]").forEach') || !script.includes("function openTutorialStage(index)")) {
  failures.push("Kernel topic cards are not wired to tutorial navigation.");
}
if (!script.includes("function landingScrollBehavior()") || !script.includes("prefers-reduced-motion: reduce")) {
  failures.push("Landing navigation must respect reduced-motion preferences.");
}

if (failures.length) {
  console.error(failures.map((failure, index) => (index + 1) + ". " + failure).join("\n"));
  process.exit(1);
}
console.log("Interaction audit passed: " + buttons.length + " buttons checked, all actions wired, all internal links resolve, and accessible labels/types are present.");
