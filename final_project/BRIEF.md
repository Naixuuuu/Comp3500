# COMP 3500SEF — Final Project Brief (single source of truth)

> Everything below was read from the HKMU OLE course site
> (`https://ole.hkmu.edu.hk/course2604/COMP3500SEF.nsf`) on 2026-11-29.
> Any agent working on the final project must treat this file as authoritative.

## Course

| | |
|---|---|
| Course | COMP 3500SEF / COMP 8500SEF / S350F — Software Engineering |
| Term | Autumn Term 2026 |
| Lecture | L01, Tue 09:00, D0309 (JCC) |
| Tutorial | T01, Tue 11:00, D0309 (JCC) |
| Textbook | Sommerville, *Software Engineering*, 10th edition |
| Assessment | Assignments 30% · Test 20% · **Group Project 50%** |

## Group project

| | |
|---|---|
| Topic chosen by the group | **Election Management and Voting System** |
| Implementation | `E:\HKMU\comp3500sef\project_election` (Node.js + Vue 3) |
| Public repository | https://github.com/Naixuuuu/Comp3500 |
| Student | LIU JIAXU · MUID 13710084 · Team B · role B3 — Security Analyst |

## Final submission — Assignment 7

> OLE title: *Project Report, Presentation and Logbook Submission (Assignment 7)*
> **Due: 8 December 2026, 23:59**

Constraints printed on the OLE assignment page:

- **Multiple submission is NOT allowed.**
- Turnitin is enabled; **one file** may be uploaded.
- Every student uploads a copy of the **group project report** and clicks Submit in OLE.
- Every student completes the **individual logbook via MS Form**
  (`https://forms.cloud.microsoft/r/R6bL1J9ghHU`).

### What the report must contain

From `Project_Topics.pdf` (the course's own project slide), the report is expected to
demonstrate "some or all" of the following activities:

| | Activity |
|---|---|
| **a** | Software specification / requirement engineering |
| **b** | Software design |
| **c** | Software implementation |
| **d** | Software validation / testing |
| **e** | Software evolution |

The same five headings are used verbatim by the course's own progress-review brief
(`Group Project Progress Review_L01`, opened from OLE Week 1 → MORE):

> "Presentation should cover the following: Requirement engineering · System modelling/design ·
> System implementation · Software validation/testing · Software evolution."

So the five headings a–e are the course's own expected structure, not an interpretation.

## Also found on OLE

| Item | What it is | Status |
|---|---|---|
| `Course Syllabus` (Week 1) | The course guide | already have (`_extract/Course_Guide_*.txt`) |
| `Course Introduction` (Week 1) | Lecturer's intro deck | already have |
| `Project Topic Selection` (Week 1) | The 5 candidate topics | already have (`Project_Topics.pdf`) |
| `Group Project Member List (COMP 3500SEF_L01)_v02` | The group/member numbering used by logbook fields 1 and 2 | **not yet read — contains the group number and member number** |
| `Group Project Progress Review_L01` (Week 1 → MORE) | 10-minute in-class progress review, held 3/10/17 Nov; slides due to an MS Form 24 h before | already past |
| `Test - Instructions`, `Test - Find Your Seat No._L01` (Week 1 → MORE) | The 20% test logistics | not needed for the project |
| Weblogs 01–04 | Interim logbooks; each is an MS Form link, no attachment | already submitted |
| Weeks 10–14 | Week 13 panel is empty; later weeks carry no project-specific documents | — |

## How the three supplied sample reports are organised

`SAMPLE_PROJECT/sample_1.pdf` (13 pp) and `sample_3.pdf` (25 pp) are **slide decks exported
to PDF**. Both follow the same arc:

1. Topic, target and aims
2. Requirement engineering — functional and non-functional requirements
3. System modelling — use case diagram, sequence diagrams, "important use cases"
4. System implementation — technologies used, code/file structure
5. System validation — system testing, user testing, defects found
6. Software evolution — what would change next
7. Thank you / Q&A

So a report that walks a → b → c → d → e, with diagrams and screenshots, matches what the
cohort is shown as an example.

## What the individual logbook form asks for (MS Form)

Extracted verbatim from `Software Engineering Logbook Submission.pdf` (the attached sample).

| # | Field | Limit |
|---|---|---|
| 1 | Project Group Number | ≤ 70 |
| 2 | Member Number (as assigned in the OLE week-1 group list) | ≤ 10 |
| 3 | Briefly describe your individual/personal contribution | ≤ 400 characters |
| 4 | Describe the main challenges you encountered, with example(s) | ≤ 400 characters |
| 5 | Describe your feelings, beliefs and experience about Software Engineering | ≤ 400 characters |
| 6 | Upload Personal Project Logbook | PDF, 1 file, ≤ 10 MB |
| 7 | Submit Group Project Report | PDF, 1 file, ≤ 10 MB |
| 8 | URL of accessible project repository | URL |
| 9 | **URL of accessible Group Recorded Video Presentation (15–25 minutes)** | URL |
| 10 | Rank every member: Below Average / Average / Above Average / Excellent (Members 1–10) | — |
| 11 | Briefly describe your experience of working with the group | ≤ 400 characters |
| 12 | Did you use AI? List platforms, explain how, give examples | free text |
| 13 | Confirm the submitted project is the group's own output and sources are credited | Yes |
| 14 | Are you the group leader? | Yes / No |
| 15 | **[Leader only]** Summarise each member's contribution | free text |
| 16 | Type `212` to submit | — |

## Deliverables to produce in this workspace

| # | Deliverable | Expected location |
|---|---|---|
| 1 | **Group project report** (English, PDF, single file for Turnitin) | `final_project/report/` |
| 2 | **Presentation deck + 15–25 minute speaker script** | `final_project/presentation/` |
| 3 | **Individual logbook answers** (the ≤400-character fields) | `final_project/logbook/` |
| 4 | **QA review** of the above against this brief | `final_project/review/` |

## Source material already in the workspace

| Path | What it is |
|---|---|
| `project_election/docs/01-requirements.md` | Requirement engineering (a) — F1–F14, NF1–NF6, D1–D5, validation, traceability |
| `project_election/docs/02-system-modeling.md` | System modelling (b) — context, use case, 2 sequence, class, state, activity |
| `project_election/docs/03-architecture.md` | Architecture / design (b) — layered architecture, data model, transaction, trade-offs |
| `project_election/docs/04-testing.md` | Validation and testing (d) — strategy, 31 tests, inspections, acceptance script |
| `project_election/docs/05-evolution.md` | Evolution (e) — increments shipped, limitations, maintenance, change process |
| `project_election/docs/diagrams/*.png` | 8 figures, 3000 px wide |
| `project_election/docs/screenshots/*.png` | 8 real UI screenshots produced by `server/scripts/ui-check.js` |
| `project_election/server/`, `web/` | Implementation (c) — 31 passing tests, 63 tracked files |
| `COMP3500SEF_Course_Summary.pdf` | Revision summary of Lectures 1–9 |
| `lecture_note/Lecture_1..9*.pdf` | The lecture slides |
| `SAMPLE_PROJECT/sample_1..3.pdf` | Previous cohorts' reports (format reference only — **do not copy**) |

## Hard rules for every agent

1. **English only** for anything a marker will read (report, slides, logbook answers). The
   course medium of instruction is English.
2. **Do not copy text from the sample reports, the lecture slides, or the textbook.** Describe
   the group's own system in the group's own words. Paraphrasing a slide sentence-for-sentence
   is still plagiarism for Turnitin purposes.
3. **Every factual claim must be true of the code in this repository.** If a section says the
   system does something, that behaviour must exist in `project_election/` and, where
   applicable, be covered by a passing test. Do not invent features.
4. **Figures and tables must be referenced** in the text ("Figure 3 shows …") and must exist
   as files.
5. Where a fact is unknown (e.g. other group members' names, group number, member number),
   insert a clearly-marked placeholder such as `[[GROUP NUMBER]]` rather than inventing it.

## Still to be obtained from the student

These cannot be discovered from OLE or the code; they must be asked for:

| Needed for | Item |
|---|---|
| Report cover page | Group number, member number, and the names/IDs of the other members |
| Logbook field 1, 2 | The student's own group and member number from the OLE week-1 group list |
| Logbook field 10 | Ranking of members 1–10 (depends on the group list) |
| Logbook field 14, 15 | Whether the student is the group leader |
| Repository + video URL | Where the group will host the 15–25 minute recording |
