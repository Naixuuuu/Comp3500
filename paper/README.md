# The paper

**Title:** *An Agent-Involved Software Engineering Process: A Case Study of a Voting System Project*, broken into two lines after the colon. The break is written into `blocks.json` as a newline and both builders honour it, so the PDF and the DOCX paginate the same way. "Case study" is the method label, not a modesty phrase: it says the report studies one project rather than comparing conditions, which is what the work is.

**No subtitle.** An earlier revision carried "delivery by agents, decisions by people" in small italic type under the
title; the customer removed it. The agent collaboration is stated in the abstract and in Section I instead, where it belongs.

**`IEEE-report.pdf`** is the submitted-length draft. **`IEEE-report.docx`** is the one to edit.

## What this version is

**Objective, plain, and about the process.** Statements of fact only: what was done, in what order, and what resulted. The
actor is "the group", "the team", "the system", or the passive voice; there is no first-person plural and no sentence about
the authors.

**The abstract carries no detail.** It says what the project was, who decided and who executed, and what the report covers
and concludes. It does not list the stages, the number of design rounds, the date of acceptance, or what the observations
are - those belong in the sections that carry them. Three sentences, then the repository line.

**References are cited in the body.** All twelve appear where they belong, not as an attached list.

**The body states what the process produced:** traceability from each requirement to a use case and its tests; testing
written against acceptance criteria rather than against the code; two boundary checks broken on purpose to confirm they can
fail; and three observations at the end, including that review by a member who had not written the design found a fault the
producing role's own review had passed.

**Division of labour, stated once:** the group held the design decisions and accepted each round; AI agents carried out design
and implementation under the group's direction and wrote the tests and documentation.

**Six figures, no table.** Superscript MUIDs under the ten names; affiliation "Group 5 · Autumn 2026"; no first author.



## The related-work section and the redrawn figure

**Section II is new.** Three paragraphs, one per question a reader new to the project would ask:
the architecture pattern and framework (model-view-controller [13], Node.js [14], Express [15], SQLite, single-page client),
the process models the incremental form was chosen from (waterfall [2], spiral [3], agile [4]), and what is reported about
agents doing software engineering work (code generation and issue resolution [8]-[11], grouped by a survey [16]; whole-process
participation is reported less). Four references were added for it and every reference in the list is now cited in the body.

**Figure 1 was redrawn in the documentation's own style**: coloured boxes for people and dashed boxes for agents, the group
frames with their role chips (dg-req, dg-design, dg-ux, reviewer; dv-impl, dv-verify, dv-deck), and the working lines between
them. The small lines of prose that the documentation version carries inside each box are gone - in print they were unreadable
at any width. It stays a full-width figure because a 2.9:1 diagram cannot be read at column width.

**Sections after the new one were renumbered**: III organisation, IV requirements, V design, VI implementation, VII testing,
VIII changes and release, IX reflection, then the appendix.


**Figure 2 is new: the incremental model.** It has two panels. The upper one is a round across the roles - customer statement,
specification, design, implementation, gate, verdict - with a dashed return from a rejected round to design and a dashed loop
from the verdict to the next increment. The lower one opens the Design box: a design pass, a critique by another role, and a
dashed revise loop back to the pass, ending in a settled design. It is drawn from `_build/incremental-fig.html`.

Figure 1 is captioned as what it is - the organisational structure - so the two figures now read: who decides and who
delivers (Figure 1), then how the work repeats (Figure 2).


**Section IV starts a new page.** A `break` block in `blocks.json` closes the current column container and opens a new one
with `break-before: page`, because a page break set on a heading inside a two-column container is ignored by the renderer
(the same reason the appendix is rendered outside the columns). The DOCX builder turns the same block into a page break.


**Figure 4 was redrawn for the paper.** The documentation's use-case figure was an A4 page shrunk into a band, and its labels
came out around four points. The redrawn version keeps the same thirteen use cases and two actors but lists them as one-line
pills joined to a bus from each actor, with 21 px labels on a 1400 px canvas, so the text prints around 7.5 pt at full width.
The two extensions are stated in the caption rather than drawn, because the cross-column arrows were the least legible part.
Source: `_build/usecase-fig.html`.


**Every figure carries its kind in its top-left corner** - "Use case diagram", "Class diagram", "Sequence diagram: casting a
ballot", and so on - as a label band above the drawing, so a reader can tell at a glance what kind of model it is without
reading the caption.

**Section IV has a page to itself.** A break block sits before Section V, so Requirements and its two figures fill one page and
Design starts on the next. The Requirements paragraph was also given its full argument: where the requirements came from, what
nothing was added for convenience means, and the two constraints that carry the most weight.


**Figure captions are not counted toward the 1,000-word limit.** The customer ruled them out alongside the title, author
block, references and appendix, so the audit in `build_paper.py` reports the caption count for information but adds only prose,
headings and table text to the total; the counted total currently sits around 907 of 1,000.


## Word allocation

The later three chapters carry less weight than the earlier ones, as the customer asked, and each one now points back to the
chapter that caused it:

| Chapter | Words | Link |
|---|---|---|
| I. Introduction | 93 | sets the story |
| II. Related Work | 199 | options, comparison, gap |
| III. Process and Organisation | 139 | "no round was accepted without a verdict" |
| IV. Requirements | 99 | criteria kept "so later evolution had a baseline" |
| V. Design | 100 | separation "lets the test layers of Section VII check one part at a time" |
| VI. Implementation | 65 | refusal codes "which is what the tests in Section VII rely on" |
| VII. Testing | 49 | "followed the design's boundaries"; escaped rendering defects |
| VIII. Software Evolution | 60 | voided round "is why the gate in Section III exists" |
| IX. Reflection | 65 | escaped defects and reversed decision "are one lesson" |

## Figure inventory

Every model is in the body, because the course marks modelling and design. Thirteen figures, all redrawn for the paper at
1400 px canvas width with 19-22 px labels, so nothing prints below about 6 pt:

| # | Figure | Where | Drawn by |
|---|---|---|---|
| 1 | organisational structure | III | paper drawing |
| 2 | the loop inside the design step | III | paper drawing |
| 3 | one round | III | paper drawing |
| 4 | context | IV | paper drawing |
| 5 | use case model | IV | paper drawing |
| 6 | architecture | V | paper drawing |
| 7 | class model | V | paper drawing |
| 8 | state machine of a voting form | V | paper drawing |
| 9 | entity-relationship schema | V | paper drawing |
| 10 | activity: casting a ballot | V | paper drawing |
| 11 | sequence: casting a ballot | VI | paper drawing |
| 12 | sequence: sign-in | VI | paper drawing |
| 13 | the delivered interface | Appendix | screenshot |

The sources are `_build/figs/*.html`, rendered by `_build/figs/render.py`. That script gives Edge its own `--user-data-dir`
per render: without one, Edge reattaches to a running instance and silently keeps the previous screenshot. Figures are
full-width bands capped at 3.3 in (7.7 in for the interface screenshot, which has a `tall` flag).


## Appendix evidence

The appendix holds five figures, all reproducible rather than hand-taken:

| Figure | What it shows | Produced by |
|---|---|---|
| 13 | the voting form page, header to footer | captured earlier from the running server |
| 14 | the ballot list with each form's phase | `node tests/browser/capture-screens.mjs _build/paper-shots` |
| 15 | sign-in, second step, with the demo provider's code | same script |
| 16 | the page after casting: a choice confirmed in this browser, no receipt | same script |
| 17 | the verification suite as it ran | `node --test "tests/**/*.test.js"`, 200 tests / 200 passed |

The capture script starts the delivered server, seeds a known state through the delivered provisioning steps and drives the
delivered client in a real browser; the images are therefore evidence about the delivered build, not mock-ups. The transcript
is the reporter's own output, shortened with an ellipsis between the individual rows and the totals.

## The appendix

The report ends with **an appendix holding one full-page screenshot** of the running system's voting form - header, page
title, the three-step guide, the phase card with its countdown, the options, the ballot card and the footer. It is Figure 7.

It was tried in the introduction first, cropped to the phase card, but a 2.5:1 crop cannot be read at column width and the
full page cannot be read at any width smaller than the page. The appendix is the right place for it: the appendix starts on
its own page, the screenshot is set at 7.6 inches wide with a maximum height so that it keeps its caption on the same page,
and the section after the columns is rendered outside the two-column container - a page break inside a column container is
not honoured by the print engine, which is why the heading first appeared at the bottom of the previous page.

## The length constraint

The brief requires **no more than 1,000 words, excluding title and references**. The build prints the audit:

| counted material | words |
|---|---|
| prose — abstract and all body paragraphs | 906 |
| section headings | 25 |
| Table I (caption, headers, cells) | 19 |
| six figure captions | 76 |
| **total excluding title, author block, references, appendix** | **998 / 1000** |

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


**Figure 1 also names the model behind each agent role**, as the customer asked: the technical assistant is GPT-6.2 Astra,
the project manager is Gemini, the design group is GPT-6.2 Sol and the development group is DeepSeek V4.1 Flash. The customer
box says "(1 group member)". The names sit on a second line inside each box, at 15 px against the role name's 19 px - enough
to be read when the figure is printed without turning the diagram back into prose.

**Figure 1 carries the model choice inside the figure**, as the customer asked: the technical assistant is GPT-6.2 Astra
"strongest overall", the project manager is Gemini "best at prompts", the design group is GPT-6.2 Sol, and the development
group is DeepSeek V4.1 Flash "cheapest". The caption says what to look for - who decides, who delivers, and why each model was
chosen - and the paragraph gives the roles and models without repeating the reasons. The wide-figure height cap was raised to
3.9 inches so those label lines print legibly.

## The re-drawn Figure 1

`paper/fig-org.png` is drawn from `_build/org-fig2.html` (a 1400x860 canvas captured at twice the pixel density, then cropped
to the content). It keeps the visual language of `process/Organisation-Chart.pdf` - solid boxes for people, dashed for agents,
a purple box for the other group members, the two group frames with their role chips - and drops every line of small prose,
leaving only the names. Regenerate by editing that HTML and re-capturing.

The customer asked for the fuller introduction and abstract back, so the compression was moved to Sections IV-IX instead.
