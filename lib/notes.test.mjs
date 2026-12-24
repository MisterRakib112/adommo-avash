// Run after editing content/notes: node --test lib/notes.test.mjs
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import katex from "katex";
import { parseNotes } from "./parseNotes.js";

// hsc/ict.md is a book of chapters. hsc/higher-math-1st-paper/straight-line.md is one chapter in numbered parts.
const files = globSync("content/notes/**/*.md").map((file) => file.replaceAll("\\", "/"));
const isParts = (file) => file.split("/").length === 5;

// Every page address, with the places on it that a link can point to
const pages = new Map();
for (const file of files) {
  const base = file.slice("content".length, -".md".length);
  parseNotes(readFileSync(file, "utf8")).forEach(({ slug, sections }, i) => {
    const problems = sections.flatMap((s) => s.lines).flatMap((line) => line.match(/^[০-৯]+(?=\. )/) ?? []);
    pages.set(`${base}/${isParts(file) ? i + 1 : slug}`, [...sections.map((s) => s.id), ...problems.map((n) => `ম্যাথ-${n}`)]);
  });
}

test("finds the notes", () => assert.ok(files.length > 0));

test("keeps a program together with its indentation", () => {
  const [chapter] = parseNotes("# A\nIntro\n## Example\nRun this:\n```\nif x:\n\n    y()\n```\nDone.");
  assert.deepEqual(chapter.sections[0].lines, ["Run this:", "```\nif x:\n\n    y()\n```", "Done."]);
});

test("a Bangla title keeps its English address, and a type can be linked to", () => {
  const [chapter] = parseNotes("# সরলরেখা (Straight Line)\nIntro\n## টাইপ ৫: রম্বস\n- a");
  assert.equal(chapter.slug, "straight-line");
  assert.equal(chapter.sections[0].id, "টাইপ-৫");
});

test("chapters in parts have a chapter page, and the site shows them", () => {
  for (const file of files.filter(isParts)) {
    const address = file.slice("content".length, -".md".length);
    assert.ok(pages.has(address), `${file}: no chapter has the address ${address}`);
    assert.ok(readFileSync("lib/notes.js", "utf8").includes(`"${address}":`), `${file}: is not listed in lib/notes.js`);
  }
});

for (const file of files) {
  test(file, () => {
    const chapters = parseNotes(readFileSync(file, "utf8"));
    assert.equal(new Set(chapters.map((c) => (isParts(file) ? c.title : c.slug))).size, chapters.length, "two chapters share a title");

    for (const { title, intro, sections } of chapters) {
      assert.ok(intro && sections.length, `${title}: needs an introduction and a section`);
      for (const { heading, lines } of sections) {
        const at = `${title} / ${heading}`;
        assert.ok(lines.length, `${at}: is empty`);
        lines.forEach((line, i) => {
          if (!line.startsWith("| ") || !lines[i - 1]?.startsWith("| ")) return;
          const columns = (row) => row.split(" | ").length;
          assert.equal(columns(line), columns(lines[i - 1]), `${at}: a table row has the wrong number of columns: "${line}"`);
        });
        for (const [, address] of lines.join("\n").matchAll(/\]\((\/[^)]+)\)/g)) {
          const [page, place] = address.split("#");
          assert.ok(pages.has(page) && (!place || pages.get(page).includes(place)), `${at}: the link ${address} goes nowhere`);
        }
        for (const whole of lines) {
          const line = whole.replace(/^<svg .*<\/svg>/, ""); // a picture: only its caption is text
          assert.ok(!line.includes("<svg"), `${at}: a picture is not on one line of its own`);
          for (const words of line.split(/^```[^]*```$|`[^`]+`/)) { // everything around the code
            assert.ok(!words.includes("`"), `${at}: a \` is not closed in "${line}"`);
            const parts = words.split("$");
            assert.ok(parts.length % 2, `${at}: a $ is not closed in "${line}"`);
            parts.forEach((part, i) => i % 2 && katex.renderToString(part, { strict: "error" })); // throws on bad maths
            const text = parts.filter((_, i) => i % 2 === 0).join("");
            assert.equal((text.match(/\*/g) ?? []).length % 2, 0, `${at}: a * is not closed in "${line}"`);
          }
        }
      }
    }
  });
}
