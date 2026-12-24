// Run after editing content/notes: node --test lib/notes.test.mjs
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import katex from "katex";
import { parseNotes } from "./parseNotes.js";

// hsc/ict.md is a book of chapters. hsc/higher-math-1st-paper/straight-line.md is one chapter in numbered parts.
const files = globSync("content/notes/**/*.md").map((file) => file.replaceAll("\\", "/"));
const isParts = (file) => file.split("/").length === 5;

// Every page address, with the problems on it that a link can point to
const pages = new Map();
const problems = (sections) =>
  sections.flatMap((s) => s.lines).flatMap((line) => line.match(/^[০-৯]+(\.[০-৯]+)?(?=\. )/)?.[0] ?? []).map((n) => `ম্যাথ-${n}`);
for (const file of files) {
  const base = file.slice("content".length, -".md".length);
  parseNotes(readFileSync(file, "utf8")).forEach(({ slug, sections, types }, i) => {
    const address = `${base}/${isParts(file) ? i + 1 : slug}`;
    pages.set(address, problems(sections));
    for (const type of types) pages.set(`${address}/${type.number}`, problems(type.sections));
  });
}

test("finds the notes", () => assert.ok(files.length > 0));

test("keeps a program together with its indentation", () => {
  const [chapter] = parseNotes("# A\nIntro\n## Example\nRun this:\n```\nif x:\n\n    y()\n```\nDone.");
  assert.deepEqual(chapter.sections[0].lines, ["Run this:", "```\nif x:\n\n    y()\n```", "Done."]);
});

test("a Bangla title keeps its English address", () => {
  assert.equal(parseNotes("# সরলরেখা (Straight Line)\nIntro\n## Key ideas\n- a")[0].slug, "straight-line");
});

test("a type is taken out of its part and gets its own number, introduction and sections", () => {
  const [part] = parseNotes("# A\nIntro\n## মূল ধারণা\n- a\n## টাইপ ১০: রম্বস\nচেনার উপায়\n### সূত্র\n- b\n### ম্যাথ\n১. c");
  assert.deepEqual(part.sections, [{ heading: "মূল ধারণা", lines: ["- a"] }]);
  assert.deepEqual(part.types, [{
    number: "10",
    title: "টাইপ ১০: রম্বস",
    intro: "চেনার উপায়",
    sections: [{ heading: "সূত্র", lines: ["- b"] }, { heading: "ম্যাথ", lines: ["১. c"] }],
  }]);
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

    // The page numbers of a long chapter: 1, 2, 3, … through all of its parts
    if (isParts(file)) {
      const numbers = chapters.flatMap((c) => c.types.map((type) => type.number));
      assert.deepEqual(numbers, numbers.map((_, i) => String(i + 1)), "the types are not numbered in order");
    } else {
      assert.ok(chapters.every((c) => !c.types.length), "types belong in a file of parts: a chapter page does not show them");
    }

    for (const { title, intro, sections } of chapters.flatMap((c) => [c, ...c.types])) {
      assert.ok(intro && sections.length, `${title}: needs an introduction and a section`);
      for (const { heading, lines } of sections) {
        const at = `${title} / ${heading}`;
        assert.ok(lines.length, `${at}: is empty`);
        lines.map((line) => line.replace(/^> /, "")).forEach((line, i, all) => {
          if (!line.startsWith("| ") || !all[i - 1]?.startsWith("| ")) return;
          const columns = (row) => row.split(" | ").length;
          assert.equal(columns(line), columns(all[i - 1]), `${at}: a table row has the wrong number of columns: "${line}"`);
        });
        for (const [, address] of lines.join("\n").matchAll(/\]\((\/[^)]+)\)/g)) {
          const [page, place] = address.split("#");
          assert.ok(pages.has(page) && (!place || pages.get(page).includes(place)), `${at}: the link ${address} goes nowhere`);
        }
        if (heading.startsWith("কুইজ")) {
          for (let i = 0; i < lines.length; i += 5) {
            const [question, options, hint, answer] = lines.slice(i, i + 5);
            const right = answer?.match(/^উত্তর: \((.)\)/)?.[1];
            assert.ok(/^[০-৯]+\. /.test(question) && hint.startsWith("সংকেত: ") && options.split(" | ").some((o) => o.startsWith(`${right}. `)),
              `${at}: "${question}" needs its options, a hint, an answer from the options, and the reason`);
          }
        }
        for (const whole of lines) {
          const line = whole.replace(/^(> )?<svg .*?<\/svg>|(?<=\| )<svg .*?<\/svg>/g, ""); // a picture: only its caption is text
          assert.ok(!line.includes("<svg"), `${at}: a picture is not on one line of its own, or in a table cell`);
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
