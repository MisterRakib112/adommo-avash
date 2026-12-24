// Run after editing content/notes: node --test lib/notes.test.mjs
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import katex from "katex";
import { parseNotes } from "./parseNotes.js";

const files = globSync("content/notes/*/*.md");

test("finds the notes", () => assert.ok(files.length > 0));

test("keeps a program together with its indentation", () => {
  const [chapter] = parseNotes("# A\nIntro\n## Example\nRun this:\n```\nif x:\n\n    y()\n```\nDone.");
  assert.deepEqual(chapter.sections[0].lines, ["Run this:", "```\nif x:\n\n    y()\n```", "Done."]);
});

for (const file of files) {
  test(file, () => {
    const chapters = parseNotes(readFileSync(file, "utf8"));
    assert.equal(new Set(chapters.map((c) => c.slug)).size, chapters.length, "two chapters share a title");

    for (const { title, intro, sections } of chapters) {
      assert.ok(intro && sections.length, `${title}: needs an introduction and a section`);
      for (const { heading, points, lines } of sections) {
        const at = `${title} / ${heading}`;
        assert.ok(lines.length, `${at}: is empty`);
        assert.ok(points || lines.every((l) => !l.startsWith("- ")), `${at}: mixes points and plain lines`);
        for (const line of lines) {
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
