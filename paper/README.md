# The paper

**`IEEE-report.pdf`** is the readable draft. **`IEEE-report.docx`** is the one to edit.

## What is here

| file | what it is |
|---|---|
| `IEEE-report.pdf` | the rendered draft, IEEE two-column style, US Letter, Times New Roman 10 pt |
| `IEEE-report.docx` | the same content as an editable Word document, two-column body with an IEEE-style title block |
| `blocks.json` | **the content**, as structured blocks — the single source for both outputs |
| `build_paper.py` | rebuilds the HTML and the DOCX from `blocks.json` |
| `build_docx.py` | the DOCX builder `build_paper.py` calls |
| `IEEE-report.html` | the intermediate the PDF is printed from |

## How to change the paper

**Edit the `.docx` directly if you prefer Word.** Nothing here regenerates over it unless you run the build.

**If you want to change the content in a way that survives a rebuild**, edit `blocks.json` and run:

```
python build_paper.py
```

then print the HTML to PDF (Edge headless, the same way the other documents in this repository are rendered):

```
msedge --headless=new --disable-gpu --no-pdf-header-footer        --print-to-pdf=IEEE-report.pdf file:///<absolute path>/IEEE-report.html
```

## What is deliberately incomplete

**The comparison against single-agent generation has no data yet.** Section III-E states the protocol, which was frozen in
`process/04-control-experiment.md` before the process data in this paper was collected, and Section VI-A states the claim in
a form that can fail. **Section V reports the case data only.** The control run is the next piece of work, and the paper says
so in the results, in the threats to validity, and in the conclusion rather than leaving it to be inferred.

**The references need checking against the sources** before submission — they are cited from standard knowledge, and the
author of a submitted paper is responsible for the bibliography.

## Authorship and what this is

A course report for COMP 3500SEF (HKMU, Autumn 2026). **The claims about the delivery are the delivery's**: every number in
Tables I–III was produced by a command against the repository, and `docs/11-document-consistency.md` records the audit that
checked the documents make the same claims as the code.
