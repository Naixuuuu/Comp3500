# The paper

**`IEEE-report.pdf`** is the submitted-length draft. **`IEEE-report.docx`** is the one to edit.

## The length constraint, and how it is met

The brief requires **no more than 1,000 words, excluding the title and the references**. The draft is **987 words** on the
strictest counting convention and **894** if the table and figure caption are not counted, so it is inside the limit either
way.

| counted material | words |
|---|---|
| prose — abstract and all body paragraphs | 894 |
| section headings | 21 |
| Table I (caption, headers, cells) | 64 |
| figure caption | 8 |
| **total, excluding title / author block / references** | **987** |

Not counted because the brief excludes them: the paper title, the author block, and the references. Also not counted: the
table's and figure's *images* — but the table's text **is** counted above, deliberately, so no reading of the rule puts the
paper over.

**If you shorten or lengthen the text, re-count.** The counting script is the `word audit` section at the bottom of
`build_paper.py`; run `python build_paper.py` and it prints the breakdown before rebuilding.

## Files

| file | what it is |
|---|---|
| `IEEE-report.pdf` | rendered draft: IEEE two-column, US Letter, Times New Roman 10 pt, 2 pages |
| `IEEE-report.docx` | the same content as an editable Word document, two-column body with an IEEE-style title block |
| `blocks.json` | **the content**, as structured blocks — the single source for both outputs |
| `build_paper.py` | rebuilds the HTML and the DOCX from `blocks.json`, and prints the word audit |
| `build_docx.py` | the DOCX builder that `build_paper.py` calls |
| `IEEE-report.html` | the intermediate the PDF is printed from |

## How to change it

**Edit the `.docx` directly if you prefer Word** — nothing here overwrites it unless you run the build.

**If you want a change to survive a rebuild**, edit `blocks.json` and run `python build_paper.py`, then print the HTML:

```
msedge --headless=new --disable-gpu --no-pdf-header-footer \
       --print-to-pdf=IEEE-report.pdf file:///<absolute path>/IEEE-report.html
```

## What is deliberately incomplete

**The comparison against single-agent generation has no data.** Section III states the protocol, which was frozen in
`process/04-control-experiment.md` before the process data was collected; Section VI states the claim in a form that can fail;
Section VII says the comparison is structural. **Section V reports the case data only.** The control run is the next piece of
work, and the paper says so rather than letting it be inferred.

**The references need checking against the sources before submission**, and the author block needs the course's required
format.

## Authorship and provenance

A course report for COMP 3500SEF (HKMU, Autumn 2026). Every number in Table I and every claim in Section V was produced by a
command against the repository, and `docs/11-document-consistency.md` records the audit that checked the documents and the
code make the same claims.
