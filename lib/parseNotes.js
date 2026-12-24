// Turns a notes file (content/notes/**/*.md) into chapters. The format:
//   # Chapter title
//   One or two lines of introduction.
//   ## Section heading     "Example" and headings with "Formulas" or "Reactions" get their own box
//   - a point              a section is either all points or all plain lines
// Inside a line: **bold**, *italic* and $maths$ (KaTeX).
export function parseNotes(text) {
  return text.split(/^# /m).slice(1).map((chapter) => {
    const [head, ...sections] = chapter.split(/^## /m);
    const [title, ...intro] = lines(head);
    return {
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), // the page address: renaming a chapter changes its link
      intro: intro.join(" "),
      sections: sections.map((section) => {
        const [heading, ...body] = lines(section);
        const points = body.every((l) => l.startsWith("- "));
        return { heading, points, lines: points ? body.map((l) => l.slice(2)) : body };
      }),
    };
  });
}

const lines = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);
