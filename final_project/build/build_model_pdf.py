# -*- coding: utf-8 -*-
"""Build the one-page explainer: how this project is organised.

Output: final_project/build/How-We-Run-The-Project.pdf
"""
import os
import subprocess
import sys

BUILD = r"E:\HKMU\comp3500sef\final_project\build"
HTML = os.path.join(BUILD, "model.html")
PDF = os.path.join(BUILD, "How-We-Run-The-Project.pdf")

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not os.path.exists(EDGE):
    EDGE = r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"

NAVY = "#12386b"
BLUE = "#3a6ea8"
GOLD = "#b8860b"
GREEN = "#2e7d32"
RED = "#c62828"
GREY = "#6b7891"
LINE = "#a8b6c9"
FONT = 'font-family="Segoe UI, Arial, sans-serif"'

DEFS = f'''<defs>
  <marker id="a" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
    <path d="M0,0 L10,5 L0,10 z" fill="{LINE}"/></marker>
  <marker id="b" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
    <path d="M0,0 L10,5 L0,10 z" fill="{BLUE}"/></marker>
  <marker id="g" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
    <path d="M0,0 L10,5 L0,10 z" fill="{GOLD}"/></marker>
</defs>'''


def txt(x, y, s, size=12, anchor="middle", weight="400", color="#1b2430", extra=""):
    return (f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{weight}" fill="{color}" {FONT} {extra}>{s}</text>')


def box(x, y, w, h, fill="#ffffff", stroke=BLUE, sw=1.6, rx=8, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="{sw}"{d}/>')


def arrow(pts, stroke=LINE, sw=1.6, dash="", marker="a"):
    p = " ".join(f"{a},{b}" for a, b in pts)
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<polyline points="{p}" fill="none" stroke="{stroke}" stroke-width="{sw}"'
            f'{d} marker-end="url(#{marker})" stroke-linejoin="round"/>')


# ---------------------------------------------------------------- figure A: organisation
def fig_org():
    W, H = 940, 372
    s = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">', DEFS]

    # customer
    s.append(box(330, 14, 280, 62, fill="#e7f3e9", stroke=GREEN, sw=2, rx=10))
    s.append(txt(470, 40, "Customer", 15, weight="700", color="#1b5e20"))
    s.append(txt(470, 60, "writes user stories · evaluates every increment", 11, color="#2e7d32"))

    # pm
    s.append(box(355, 116, 230, 54, fill="#eef3f9", stroke=NAVY, sw=2, rx=10))
    s.append(txt(470, 138, "Project Manager", 14, weight="700", color=NAVY))
    s.append(txt(470, 157, "plans increments · accepts the merge", 10.5, color=GREY))

    # groups
    s.append(box(60, 218, 380, 136, fill="#f7f9fc", stroke=NAVY, sw=1.8, rx=10, dash="6,4"))
    s.append(txt(250, 240, "DESIGN GROUP", 11.5, weight="700", color=NAVY))
    for i, (t, d) in enumerate([
        ("requirements & process", "report §1–3"),
        ("system models & architecture", "report §4–5"),
        ("evolution & conclusion", "report §8–9"),
    ]):
        y = 256 + i * 30
        s.append(txt(84, y, "•", 13, anchor="start", color=BLUE))
        s.append(txt(98, y, t, 11, anchor="start", color="#1b2430"))
        s.append(txt(408, y, d, 9.5, anchor="end", color=GREY))

    s.append(box(500, 218, 380, 136, fill="#fffdf5", stroke=GOLD, sw=1.8, rx=10, dash="6,4"))
    s.append(txt(690, 240, "DEVELOPMENT GROUP", 11.5, weight="700", color="#7a5a00"))
    for i, (t, d) in enumerate([
        ("implementation & testing", "report §6–7"),
        ("presentation & script", "deck + 15–25 min"),
    ]):
        y = 256 + i * 30
        s.append(txt(524, y, "•", 13, anchor="start", color=GOLD))
        s.append(txt(538, y, t, 11, anchor="start", color="#1b2430"))
        s.append(txt(848, y, d, 9.5, anchor="end", color=GREY))

    # arrows
    s.append(arrow([(470, 76), (470, 116)], BLUE, 1.8, "", "b"))
    s.append(txt(482, 100, "assigns work", 9.5, anchor="start", color=GREY))
    s.append(arrow([(410, 170), (250, 170), (250, 218)], BLUE, 1.8, "", "b"))
    s.append(arrow([(530, 170), (690, 170), (690, 218)], BLUE, 1.8, "", "b"))

    # feedback: dev -> customer
    s.append(arrow([(884, 286), (906, 286), (906, 45), (612, 45)], GOLD, 1.6, "6,4", "g"))
    s.append(txt(700, 36, "increment for evaluation", 9.5, anchor="start", color="#7a5a00",
                 extra='font-style="italic"'))
    # feedback: customer -> design
    s.append(arrow([(328, 45), (40, 45), (40, 286), (58, 286)], GOLD, 1.6, "6,4", "g"))
    s.append(txt(182, 37, "rejected \u2192 the design changes", 9.5, color="#7a5a00",
                 extra='font-style="italic"'))

    s.append('</svg>')
    return "".join(s)


# ---------------------------------------------------------------- figure B: one increment
def fig_cycle():
    W, H = 940, 196
    s = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">', DEFS]
    bw, gap, y, bh = 200, 26, 42, 76
    labels = [
        ("①", "Customer", ["writes user", "stories +", "acceptance criteria"], "#e7f3e9", GREEN),
        ("②", "Design group", ["requirements,", "models,", "architecture"], "#eef3f9", BLUE),
        ("③", "Development group", ["implements,", "runs the 31", "tests"], "#fffdf5", GOLD),
        ("④", "Review", ["customer checks", "every acceptance", "criterion"], "#e7f3e9", GREEN),
    ]
    for i, (n, title, lines, fill, stroke) in enumerate(labels):
        x = 8 + i * (bw + gap)
        s.append(box(x, y, bw, bh, fill=fill, stroke=stroke, sw=1.8, rx=10))
        s.append(txt(x + 20, y + 24, n, 16, weight="700", color=stroke))
        s.append(txt(x + 40, y + 23, title, 11.5, anchor="start", weight="700", color=NAVY))
        for j, ln in enumerate(lines):
            s.append(txt(x + 20, y + 42 + j * 13, ln, 9.5, anchor="start", color="#33415c"))
        if i < 3:
            s.append(arrow([(x + bw, y + bh / 2), (x + bw + gap - 2, y + bh / 2)], BLUE, 1.8, "", "b"))

    # feedback loop: 4 -> 2
    x4 = 8 + 3 * (bw + gap) + bw / 2
    x2 = 8 + 1 * (bw + gap) + bw / 2
    s.append(arrow([(x4, y + bh), (x4, y + bh + 34), (x2, y + bh + 34), (x2, y + bh + 2)],
                   GOLD, 1.7, "6,4", "g"))
    s.append(txt((x4 + x2) / 2, y + bh + 28, "rejected — the design changes, not just the code",
                 9.5, color="#7a5a00", extra='font-style="italic"'))
    s.append('</svg>')
    return "".join(s)


CSS = """
@page { size: A4 portrait; margin: 1.7cm 1.8cm; }
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:"Segoe UI","Microsoft YaHei",Arial,sans-serif; color:#1b2430;
       font-size:10.2pt; line-height:1.55; }
h1 { font-size:20pt; color:#12386b; line-height:1.25; margin:0 0 3mm; }
.eyebrow { font-size:9pt; color:#6b7891; letter-spacing:.8px; margin-bottom:2mm; }
.sub { font-size:11pt; color:#3c5a80; margin-bottom:6mm; }
h2 { font-size:12.5pt; color:#12386b; margin:6mm 0 2.5mm; padding-bottom:1.5mm;
     border-bottom:1.2px solid #c9d6e6; }
p { margin:0 0 2.5mm; text-align:justify; }
.lead { font-size:10.6pt; color:#33415c; }
.fig { margin:3mm 0 1mm; }
.cap { font-size:8.8pt; color:#6b7891; text-align:center; margin-bottom:4mm;
       font-style:italic; }
table { width:100%; border-collapse:collapse; font-size:9.4pt; margin:2mm 0 4mm; }
th { background:#12386b; color:#fff; text-align:left; padding:2mm 2.5mm; font-weight:600; }
td { border-bottom:1px solid #dbe3ee; padding:2mm 2.5mm; vertical-align:top; }
td.k { font-weight:700; color:#12386b; width:26%; }
ol { margin:0 0 3mm 5mm; }
li { margin-bottom:1.6mm; }
.note { border-left:3px solid #b8860b; background:#fffbf0; padding:2.5mm 3.5mm;
        font-size:9.4pt; color:#5a4a1a; margin:3mm 0; }
.foot { margin-top:6mm; padding-top:2mm; border-top:1px solid #dbe3ee;
        font-size:8.4pt; color:#7c8aa2; }
code { font-family:Consolas,monospace; font-size:9pt; color:#12386b; }
"""

HTML_DOC = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>How We Run The Project</title><style>{CSS}</style></head><body>

<div class="eyebrow">COMP 3500SEF · SOFTWARE ENGINEERING · GROUP PROJECT</div>
<h1>How We Run the Project</h1>
<div class="sub">Incremental development with a functional project organisation</div>

<p class="lead">The project follows the course's <b>second</b> process model, <i>incremental
development</i>: the requirements were specified once, and design, implementation and
validation then repeat as successive increments, with the result of each validation feeding
back into the design. The team is organised <b>functionally</b> — a project manager
coordinating a separate design group and development group — with a customer sitting outside
both groups to write the stories and judge the result.</p>

<h2>1 &nbsp; Who does what</h2>
<div class="fig">{fig_org()}</div>
<div class="cap">Figure 1 — The team. The customer is not inside either group: their stories
feed the design group, and each finished increment comes back to them for judgement.</div>

<table>
  <tr><th>Role</th><th>Responsibility</th></tr>
  <tr><td class="k">Customer</td><td>Writes the user stories and their acceptance criteria.
      Evaluates every increment and either accepts it or sends it back to the design group.</td></tr>
  <tr><td class="k">Project Manager</td><td>Plans the increments, assigns each piece of work to
      one owner, accepts the consolidated result, and produces the submitted report.</td></tr>
  <tr><td class="k">Design group</td><td>Turns stories into requirements, models and
      architecture. Receives the rejection reports and changes the design.</td></tr>
  <tr><td class="k">Development group</td><td>Implements what the design specifies, validates
      it with the automated tests, and documents what was actually built.</td></tr>
</table>

<h2>2 &nbsp; What one increment looks like</h2>
<div class="fig">{fig_cycle()}</div>
<div class="cap">Figure 2 — One increment. Step ④ is what makes this iterative: a rejection
returns to step ②, the design, not to the code.</div>

<ol>
  <li><b>Stories, not tasks.</b> The customer states what they want and how it will be judged,
      before any design work starts.</li>
  <li><b>Design first.</b> The design group answers a story with requirements, models and an
      architecture decision — not with code.</li>
  <li><b>Build and validate.</b> The development group implements it and runs the automated
      suite; a section is not finished until the tests pass.</li>
  <li><b>Judge against the criteria.</b> The customer checks each acceptance criterion against
      evidence — a test, a screenshot, a recorded command — and accepts or rejects.</li>
</ol>

<div class="note"><b>Accepted does not mean "the chapter is written".</b> An increment is
accepted when a set of user stories can be demonstrated to behave as their acceptance criteria
say. The report chapters are the record of those increments, written after the fact — which is
why every claim in the report can be traced to a test or a file.</div>

<h2>3 &nbsp; Why this model, and not the other two</h2>
<p>The course gives exactly three process models. Choosing one and being able to say why the
other two do not fit is part of the argument.</p>
<table>
  <tr><th style="width:26%">Model</th><th>Why it does, or does not, fit</th></tr>
  <tr><td class="k">Incremental development <b>(chosen)</b></td>
      <td>Specification happens once; design, implementation and validation then interleave.
      Our validation really did feed back into design — three separate increments were built,
      and the third exists because of a defect the second one exposed.</td></tr>
  <tr><td class="k">Waterfall</td>
      <td>Phases are separate and distinct, with no route from validation back to design. That
      contradicts what actually happened.</td></tr>
  <tr><td class="k">Integration and configuration</td>
      <td>Requires <i>system-level</i> reuse, where the delivered system <i>is</i> an assembled
      off-the-shelf application. We reused at the object (library) level only — the web
      framework, the UI library and the two standard-library modules. All election behaviour,
      roughly 3,500 lines, is our own code.</td></tr>
</table>

<h2>4 &nbsp; How a story is accepted</h2>
<table>
  <tr><th style="width:26%">Element</th><th>Rule</th></tr>
  <tr><td class="k">Acceptance criterion</td>
      <td>Written as <i>Given / When / Then</i> and observable from outside the system, so a
      tester can decide it without reading the source.</td></tr>
  <tr><td class="k">Evidence</td>
      <td>A test id, a screenshot, or a recorded command. "It works" is not evidence.</td></tr>
  <tr><td class="k">Rejection</td>
      <td>Named back to the design group with the criterion that failed. A rejected increment
      changes the design, then the code — in that order.</td></tr>
</table>

<h2>5 &nbsp; Where the customer's own judgement applies</h2>
<p>The customer on this project is a human member of the group, not the analyst who drafts the
stories. Everything the analyst produces is a <b>draft for the customer to revise</b>, and only
the customer's version counts.</p>
<table>
  <tr><th style="width:26%">Decided by</th><th>What</th></tr>
  <tr><td class="k">Customer (human)</td><td>Which stories exist at all, what each acceptance
      criterion says, and the verdict on every increment. These are judgement calls about what
      the product should be.</td></tr>
  <tr><td class="k">Analyst (agent)</td><td>Drafting stories in the agreed format, and gathering
      the evidence for each criterion — test ids, screenshots, file paths. Evidence gathering is
      mechanical; it is offered, not imposed.</td></tr>
  <tr><td class="k">Project manager</td><td>Sequencing the increments and stopping the work when
      the customer has accepted it. The manager does not overrule the customer on scope.</td></tr>
</table>
<p>This split matters because the report will be marked on whether the requirements are
<i>defensible</i>. A requirement nobody actually decided is indefensible, however neatly it is
written down.</p>

<div class="foot">Generated for the COMP 3500SEF group project · prepared by the project
manager · the customer's own stories and verdicts take precedence over anything drafted on
their behalf.</div>

</body></html>"""

if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    with open(HTML, "w", encoding="utf-8") as f:
        f.write(HTML_DOC)
    if os.path.exists(PDF):
        os.remove(PDF)
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={PDF}", "file:///" + HTML.replace("\\", "/")],
                   capture_output=True, text=True)
    if not os.path.exists(PDF):
        print("FAILED: no PDF produced")
        sys.exit(1)
    import pymupdf
    d = pymupdf.open(PDF)
    print(f"OK  {PDF}")
    print(f"    {d.page_count} page(s), {os.path.getsize(PDF)/1024:.0f} KB")
