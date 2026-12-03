# The paper

**Title:** *An Agent-Involved Software Engineering Process in Practice: A Voting System Project*, broken into two lines
after "Process". The break is written into `blocks.json` as a newline and both builders honour it, so the PDF and the DOCX
paginate the same way; left to wrap naturally the first line ended at "in" and pushed "Practice:" onto a line of its own.

**No subtitle.** An earlier revision carried "delivery by agents, decisions by people" in small italic type under the
title; the customer removed it. The agent collaboration is stated in the abstract and in Section I instead, where it belongs.

**`IEEE-report.pdf`** is the submitted-length draft. **`IEEE-report.docx`** is the one to edit.

## What this version is

- **Written plainly, by students, for a course.** Short sentences, ordinary words, no theory claims. It says what the group
  did, in what order, and what we took from it. It does not argue that the approach is better than anything.
- **Group voice.** "We are Group 5", "our group", "we designed". No first-person singular and no individual role.
- **Who did what, correctly.** Our group carried out the project; **people led the agents**. We held the design decisions and
  accepted each round; the agents did the design and implementation under our direction and wrote the tests and
  documentation. This is stated once in the abstract and once in Section II, and the four rules that kept the two sides
  apart each say why.
- **No scale claims.** No test totals, no table of executed cases, no release-candidate count. Section VI says testing ran in
  four layers and that two boundary checks were broken on purpose; it does not count cases.
- **Ends on what we learned** (Section VIII), in plain terms: requirements first gave the agents a clear target to be checked
  against; a different reviewer found a design mistake the agents' own review had missed; written reasons stayed explainable;
  tests and boundary checks showed what a change had broken. It closes with the order we would keep next time.
- **Six figures, no table**, inside the column flow. Superscript MUIDs under the ten names; affiliation line only
  "Group 5 · Autumn 2026"; no first author marked.

## The length constraint

The brief requires **no more than 1,000 words, excluding title and references**. The build prints the audit:

| counted material | words |
|---|---|
| prose — abstract and all body paragraphs | 877 |
| section headings | 25 |
| Table I (caption, headers, cells) | 19 |
| six figure captions | 76 |
| **total excluding title, author block, references** | **997 / 1000** |

Table and caption text is counted deliberately, so that no reading of the rule puts the paper over. **The audit is part of
`build_paper.py`**: run it and it prints the breakdown before rebuilding, so a later edit cannot quietly exceed the limit.

## Files

| file | what it is |
|---|---|
| `IEEE-report.pdf` | rendered draft: IEEE two-column, US Letter, 3 pages, figures and table inside the column flow |
| `IEEE-report.docx` | the same content as an editable Word document, two-column body, real hyperlink, 3 pages, checked against the PDF page by page |
| `blocks.json` | **the content**, as structured blocks — the single source for both outputs |
| `build_paper.py` | rebuilds the HTML and DOCX from `blocks.json`, prints the word audit |
| `build_docx.py` | the DOCX builder that `build_paper.py` calls |
| `IEEE-report.html` | the intermediate the PDF is printed from |

## How to change it

**Edit the `.docx` directly if you prefer Word** — nothing here overwrites it unless you run the build.

**To change content so it survives a rebuild**, edit `blocks.json` and run `python build_paper.py`, then print the HTML:

```
msedge --headless=new --disable-gpu --no-pdf-header-footer \
       --print-to-pdf=IEEE-report.pdf file:///<absolute path>/IEEE-report.html
```

## What is deliberately incomplete

**The comparison against single-agent generation has no measured data.** Section VIII states the two hypotheses and the
protocol; `process/04-control-experiment.md` froze the input before the process data was collected. The paper says the
comparison is structural, in the section where a reader would otherwise assume a measurement.

**The references need checking against the sources before submission**, and the author block needs the course's required
format. The figures are the project's own diagrams at documentation resolution; replace any that print too small with a
higher-resolution export from the same source files.

## Provenance

A group report for COMP 3500SEF (HKMU, Autumn 2026), Group 5. Every number in Sections II to VI was produced by a command
against the repository, and `docs/11-document-consistency.md` records the audit that checked the documents and the code make
the same claims.

## Authorship

**All ten members of Group 5 are listed, in one line, and no member is marked as first author.** The names and MUIDs come
from the group's presentation (`COMP3500_Group5_Presentation_v1.1.0.pptx`, slide 1).

The MUIDs are **not** in the name line: a full name plus a student number for ten people is longer than the column and reads
badly. Each name carries a superscript number, and the numbers are resolved on the line beneath, smallest type on the page:

```
LIU JIAXU¹, Jiang Haodong², Liu Jinwei³, ... Chan Chi Chung¹⁰
¹13710084 · ²13778299 · ³13756142 · ...
Group 5 · Autumn 2026
```

The affiliation line is only **Group 5 · Autumn 2026**; the course and the institution are already in the brief and in the
repository, and the title block reads cleaner without them. Spaces inside a name and between a name and its superscript are
non-breaking, so a line break can only fall between two people.

If the order or a spelling is wrong, edit the `authors` block in `blocks.json` and rebuild.
