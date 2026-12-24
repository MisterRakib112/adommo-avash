// Turns a notes file (content/notes/**/*.md) into chapters. The format:
//   # Chapter title
//   One or two lines of introduction.
//   ## Section heading     "Example" and headings with "Formulas" or "Reactions" get their own box
//   ### Smaller heading    splits a long section
//   - a point              lines that start with nothing special are plain paragraphs
//   | a | b |              a table; its first line is the header, and there is no |---| line
//   ১. a problem           numbered in Bangla, with its options on the next line: A. … | B. … | C. …
//   <svg …>…</svg> text    a picture, all on one line, with an optional caption after it
// Inside a line: **bold**, *italic*, $maths$ (KaTeX), `code` and [link text](/page#place).
// A program goes between two ``` lines. No line of it may start with "# ".
export function parseNotes(text) {
  return text.replaceAll("\r", "").split(/^# /m).slice(1).map((chapter) => {
    const [head, ...sections] = chapter.split(/^## /m);
    const [title, ...intro] = lines(head);
    return {
      title,
      // The page address: renaming a chapter changes its link. Only a-z and 0-9 count, so "সরলরেখা (Straight Line)" is straight-line.
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      intro: intro.join(" "),
      sections: sections.map((section) => {
        const [heading, ...body] = lines(section);
        // "টাইপ ৫: …" can be linked to as #টাইপ-৫
        return { heading, id: heading.match(/^টাইপ [০-৯]+/)?.[0].replace(" ", "-"), lines: body };
      }),
    };
  });
}

// One entry per line, but a whole program stays together with its indentation
const lines = (text) => (text.match(/^```[\s\S]*?^```|.+/gm) ?? []).map((l) => l.trim()).filter(Boolean);
