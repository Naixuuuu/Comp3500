# The paper

**Title:** *An Agent-Involved Software Engineering Process in Practice: A Voting System Project*, broken into two lines
after "Process". The break is written into `blocks.json` as a newline and both builders honour it, so the PDF and the DOCX
paginate the same way; left to wrap naturally the first line ended at "in" and pushed "Practice:" onto a line of its own.

**No subtitle.** An earlier revision carried "delivery by agents, decisions by people" in small italic type under the
title; the customer removed it. The agent collaboration is stated in the abstract and in Section I instead, where it belongs.

**`IEEE-report.pdf`** is the submitted-length draft. **`IEEE-report.docx`** is the one to edit.

## What this version changed, and why

- **It covers the whole engineering process**, in the order the course assesses it, one section per required area:
  **II Requirements Engineering (a) · III Modelling and Design (b) · IV Implementation (c) · V Validation and Testing (d) ·
  VI Evolution and Release (e)**. The use cases are named and mapped (UC-1 to UC-13), the design iterations are reported,
  the tests are counted, and evolution is shown through the version history rather than asserted.
- **Seven figures and two tables.** System context, use-case diagram, organisation, ballot-cast sequence, architecture,
  entity relationship model, and class model — the same diagrams the group's presentation uses.
- **Body text is 11 pt Times New Roman** (the previous draft was 10 pt), and the title block is larger.
- **The GitHub link is in the abstract**: `https://github.com/Naixuuuu/Comp3500`. It is a real hyperlink in both the PDF and
  the DOCX, not plain text.
- **The conclusion now carries the comparative findings** against single-agent generation, as Section VIII.

## The length constraint

The brief requires **no more than 1,000 words, excluding title and references**. The build prints the audit:

| counted material | words |
|---|---|
| prose — abstract and all body paragraphs | 834 |
| section headings | 25 |
| Table I and Table II (captions, headers, cells) | 60 |
| seven figure captions | 73 |
| **total excluding title, author block, references** | **992 / 1000** |

Table and caption text is counted deliberately, so that no reading of the rule puts the paper over. **The audit is part of
`build_paper.py`**: run it and it prints the breakdown before rebuilding, so a later edit cannot quietly exceed the limit.

## Files

| file | what it is |
|---|---|
| `IEEE-report.pdf` | rendered draft: IEEE two-column, US Letter, 3 pages, one figure or table per column |
| `IEEE-report.docx` | the same content as an editable Word document, two-column body, real hyperlink, 3 pages |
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
