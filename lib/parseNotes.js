// Turns a notes file (content/notes/**/*.md) into chapters. The format:
//   # Chapter title
//   One or two lines of introduction.
//   ## Section heading     "Example" and headings with "Formulas" or "Reactions" get their own box
//   ### Smaller heading    splits a long section
//   ## টাইপ ৫: Title       a type: a page of its own, laid out like a chapter, with ### for its sections
//   - a point              lines that start with nothing special are plain paragraphs
//   | a | b |              a table; its first line is the header, and there is no |---| line
//   ১. a problem           numbered in Bangla (or ৫.৩.), with its options on the next line: A. … | B. … | C. …
//                          (or ক. … | খ. …, or the smaller questions of the problem: (i) … | (ii) …)
//   > a line               a line of the solution, which opens with a button. All of these can be used inside it
//   উত্তর: text            a coloured box. Also সূত্র, পরীক্ষা, বাড়তি, দ্রুত পথ, সাবধান and কেন ভাগ?. A " | " starts a new line in it
//   <svg …>…</svg> text    a picture, all on one line, with an optional caption after it. It can also fill a table cell
//   ## কুইজ…               a quiz. Five lines each: ১. question, ক. … | খ. …, সংকেত: hint, উত্তর: (খ) …, the reason
// Inside a line: **bold**, *italic*, $maths$ (KaTeX), `code` and [link text](/page#place).
// A program goes between two ``` lines. No line of it may start with "# ".
export function parseNotes(text) {
  return text.replaceAll("\r", "").split(/^# /m).slice(1).map((chapter) => {
    const { title, intro, rest } = split(chapter, /^## /m);
    const isType = (section) => /^টাইপ [০-৯]+/.test(section);
    return {
      title,
      // The page address: renaming a chapter changes its link. Only a-z and 0-9 count, so "সরলরেখা (Straight Line)" is straight-line.
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      intro,
      sections: rest.filter((s) => !isType(s)).map(toSection),
      types: rest.filter(isType).map((type) => {
        const { title, intro, rest } = split(type, /^### /m);
        const number = title.match(/[০-৯]+/)[0].replace(/./g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit)); // "5", for the address
        return { number, title, intro, sections: rest.map(toSection) };
      }),
    };
  });
}

// A title, an introduction, then everything after each `mark`
function split(text, mark) {
  const [head, ...rest] = text.split(mark);
  const [title, ...intro] = lines(head);
  return { title, intro: intro.join(" "), rest };
}

function toSection(text) {
  const [heading, ...body] = lines(text);
  return { heading, lines: body };
}

// One entry per line, but a whole program stays together with its indentation
const lines = (text) => (text.match(/^```[\s\S]*?^```|.+/gm) ?? []).map((l) => l.trim()).filter(Boolean);
