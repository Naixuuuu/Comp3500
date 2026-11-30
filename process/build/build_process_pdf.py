# -*- coding: utf-8 -*-
"""Two-page explainer of the process, for the customer and the paper's methodology figure."""
import os
import subprocess
import sys

BUILD = r"E:\HKMU\comp3500sef\project_election\_build"  # html + previews only; gitignored
HTML = os.path.join(BUILD, "process.html")
PDF = r"E:\HKMU\comp3500sef\project_election\process\How-We-Build-It.pdf"

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not os.path.exists(EDGE):
    EDGE = r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"

NAVY, BLUE, GOLD, GREEN, RED, GREY = "#12386b", "#3a6ea8", "#b8860b", "#1f6b3a", "#a33", "#6b7891"
LINE = "#9fb0c7"
F = 'font-family="Segoe UI, Arial, sans-serif"'


def t(x, y, s, size=12, anchor="middle", w="400", c="#1b2430", extra=""):
    return (f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{w}" fill="{c}" {F} {extra}>{s}</text>')


def box(x, y, w, h, fill="#ffffff", stroke=BLUE, sw=1.8, rx=9, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="{sw}"{d}/>')


def flow():
    W, H = 900, 640
    s = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<defs>'
         f'<marker id="a" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{LINE}"/></marker>'
         f'<marker id="r" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{RED}"/></marker>'
         '</defs>']

    steps = [
        ("1", "CUSTOMER", "states what the system must do · judges every round", "#e7f3e9", GREEN),
        ("2", "TECHNICAL ASSISTANT", "turns it into requirements of record · challenges the team", "#fffdf5", GOLD),
        ("3", "DESIGN GROUP", "specification · use cases · design + decision records", "#eef3f9", BLUE),
        ("4", "DEVELOPMENT GROUP", "implements · tests · documents the interfaces", "#eef3f9", BLUE),
        ("5", "THE GATE", "the manager checks every artefact against the definition of done", "#f5eef7", "#7b3fa0"),
        ("6", "GROUP LEADER", "accepts or rejects the round, on the evidence presented", "#e7f3e9", GREEN),
    ]
    bw, bh, gap = 560, 66, 26
    x0 = 60
    for i, (n, title, sub, fill, stroke) in enumerate(steps):
        y = 16 + i * (bh + gap)
        s.append(box(x0, y, bw, bh, fill=fill, stroke=stroke, sw=2, rx=10))
        s.append(t(x0 + 30, y + 30, n, 17, "middle", "700", stroke))
        s.append(t(x0 + 56, y + 27, title, 12.5, "start", "700", NAVY))
        s.append(t(x0 + 56, y + 46, sub, 9.5, "start", "400", "#33415c"))
        if i < len(steps) - 1:
            s.append(f'<line x1="{x0 + bw / 2}" y1="{y + bh}" x2="{x0 + bw / 2}" '
                     f'y2="{y + bh + gap - 3}" stroke="{LINE}" stroke-width="1.8" '
                     f'marker-end="url(#a)"/>')

    # the rejection loop: from the leader back to design
    y_design = 16 + 2 * (bh + gap) + bh / 2
    y_leader = 16 + 5 * (bh + gap) + bh / 2
    s.append(f'<polyline points="{x0 + bw},{y_leader} {x0 + bw + 60},{y_leader} '
             f'{x0 + bw + 60},{y_design} {x0 + bw + 3},{y_design}" fill="none" stroke="{RED}" '
             f'stroke-width="1.8" stroke-dasharray="7,5" marker-end="url(#r)"/>')
    s.append(t(x0 + bw + 66, (y_design + y_leader) / 2 - 8, "rejected:", 9.5, "start", "700", RED))
    s.append(t(x0 + bw + 66, (y_design + y_leader) / 2 + 6, "back to the", 9.5, "start", "400", RED))
    s.append(t(x0 + bw + 66, (y_design + y_leader) / 2 + 20, "design, not", 9.5, "start", "400", RED))
    s.append(t(x0 + bw + 66, (y_design + y_leader) / 2 + 34, "to the code", 9.5, "start", "400", RED))

    s.append('</svg>')
    return "".join(s)


CSS = """
@page { size: A4 portrait; margin: 14mm 15mm; }
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:'Segoe UI',Arial,sans-serif; color:#1b2430; font-size:9.2pt; line-height:1.42; }
h1 { font-size:19pt; color:#12386b; line-height:1.2; margin-bottom:1mm; }
.eyebrow { font-size:8.2pt; color:#6b7891; letter-spacing:.9px; margin-bottom:2.5mm; }
.sub { font-size:10.5pt; color:#3c5a80; margin-bottom:5mm; }
h2 { font-size:10.8pt; color:#12386b; margin:4mm 0 1.8mm; padding-bottom:1mm;
     border-bottom:1.1px solid #c9d6e6; }
p { margin:0 0 2.2mm; text-align:justify; }
.lead { color:#33415c; }
.fig { text-align:center; margin:2mm 0; }
.fig svg { height:132mm; width:auto; }
table { width:100%; border-collapse:collapse; font-size:8.1pt; margin:1.2mm 0 2.2mm; }
th { background:#12386b; color:#fff; text-align:left; padding:1.6mm 2mm; font-weight:600; }
td { border-bottom:1px solid #dbe3ee; padding:1.1mm 1.8mm; vertical-align:top; }
td.k { font-weight:700; color:#12386b; }
ul { margin:0 0 2.5mm 4.5mm; }
li { margin-bottom:0.8mm; }
.note { border-left:3px solid #b8860b; background:#fffbf0; padding:2mm 3mm; font-size:8.8pt;
        color:#5a4a1a; margin:2.5mm 0; }
.foot { margin-top:4mm; padding-top:1.8mm; border-top:1px solid #dbe3ee; font-size:7.8pt; color:#7c8aa2; }
.page { page-break-before: always; }
"""

DOC = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>How We Build It</title><style>{CSS}</style></head><body>

<div class="eyebrow">COMP 3500SEF · GROUP PROJECT · PROCESS NOTE 1</div>
<h1>How We Build It</h1>
<div class="sub">One round, six steps, and a gate that can say no</div>

<p class="lead">The system is built in <b>increments</b>. The requirements are settled once; then
design, implementation and validation repeat. Each pass is a <b>round</b>, and a round ends at a gate
that checks the artefacts rather than the impression they give. A rejected round returns to the
<b>design</b> — never straight back to the code.</p>

<h2>The round</h2>
<div class="fig">{flow()}</div>

<p style="font-size:8.8pt;color:#6b7891;text-align:center;font-style:italic;margin-top:1mm;">
Steps 1–2 decide <i>what</i> is wanted. Steps 3–4 decide and build <i>how</i>. Steps 5–6 decide whether
it is acceptable. The three are deliberately done by different roles.</p>

<div class="page"></div>

<div class="eyebrow">COMP 3500SEF · GROUP PROJECT · PROCESS NOTE 2</div>
<h1>What a round has to produce</h1>
<div class="sub">Eight artefacts, checked one by one, before the round can close</div>

<table>
  <tr><th style="width:26%">Artefact</th><th style="width:18%">Owner</th><th>The gate asks</th></tr>
  <tr><td class="k">Requirements</td><td>customer, formalised by the assistant</td>
      <td>Is every requirement testable? Does any of them name a solution?</td></tr>
  <tr><td class="k">Specification and use cases</td><td>design group</td>
      <td>Does every requirement trace to a use case and an acceptance criterion?</td></tr>
  <tr><td class="k">Design and decisions</td><td>design group</td>
      <td>Is every significant decision recorded with the alternatives it rejected, and a checkable
      condition for revisiting it?</td></tr>
  <tr><td class="k">User-experience design</td><td>design group</td>
      <td>Does it state conformance to a named standard, with computed evidence rather than assertion?</td></tr>
  <tr><td class="k">Implementation</td><td>development group</td>
      <td>Does it build? Did it add an entry point with no test?</td></tr>
  <tr><td class="k">Tests</td><td>development group</td>
      <td>Does every acceptance criterion have a test, or a recorded admission that it does not?</td></tr>
  <tr><td class="k">Module and interface docs</td><td>development group</td>
      <td>Does every module state its purpose, why it exists, how it works and what it exposes?</td></tr>
  <tr><td class="k">Round report</td><td>project manager</td>
      <td>Does it <i>demonstrate</i>, or does it merely assert?</td></tr>
</table>

<h2>The gate, in four questions</h2>
<ul>
  <li><b>Is it traceable?</b> Every claim points to a file, a test, or a command that was run.</li>
  <li><b>Is it English and complete?</b> No placeholders. Anything unwritten is a finding, not a blank.</li>
  <li><b>Does it match the code?</b> A document that describes something the system does not do is a
      defect, whichever of the two is wrong.</li>
  <li><b>Can a cold reader follow it?</b> Someone who has not seen the code must be able to read the
      section and understand it.</li>
</ul>

<div class="note"><b>The rule that this project exists to demonstrate.</b> A check that cannot fail is
not a check. Before anything is presented as evidence, the question is: which output would prove this
wrong? If there is none, nothing has been shown.</div>

<h2>What is recorded while it happens</h2>
<table>
  <tr><th style="width:30%">Record</th><th>Contents</th></tr>
  <tr><td class="k">Prompt per role</td><td>stored verbatim; changed only by a new version. A process that cannot be reproduced cannot be criticised.</td></tr>
  <tr><td class="k">Agent log per role</td><td>what was delivered, what was measured and with which command, what was escalated, what was found, what was blocked — appended as the work happens.</td></tr>
  <tr><td class="k">Journal</td><td>one dated entry per decision, including the decisions that were
      changed later and why.</td></tr>
  <tr><td class="k">Decision records</td><td>one file per decision, immutable once accepted.</td></tr>
  <tr><td class="k">Metrics</td><td>thirteen primitive measurements and six derived, fixed <i>before</i> the work starts so the conclusion cannot be chosen afterwards.</td></tr>
</table>

<h2>The comparison this project also serves</h2>
<p>The same requirements are later given to <b>a single agent in a single request</b>, on a separate
branch, with no follow-up. That is the "wish at the agent" condition. Both are measured with the same instrument, and the paper reports what the discipline buys.</p>

<div class="foot">Process note generated from <code>process/00-charter.md</code> ·
the charter is the authority; this note is a reading aid.</div>


<div class="page"></div>

<div class="eyebrow">COMP 3500SEF · GROUP PROJECT · PROCESS NOTE 3</div>
<h1>How the design phase actually iterated</h1>
<div class="sub">Three passes, each one triggered by the work below it finding something wrong above it</div>

<p>The round diagram on the first page shows one loop. In practice the design phase looped <b>three
times</b>, and none of the three was a rework of the same thing: each pass was sent back by a
different agent, for a different reason. Recording them separately matters, because "the design was
iterated" hides the interesting fact — <b>the feedback came from below, not from the reviewer above.</b></p>

<table>
  <tr><th style="width:9%">Pass</th><th style="width:19%">Who</th><th style="width:26%">Produced</th>
      <th style="width:24%">What sent it back</th><th style="width:22%">Who reported it</th></tr>
  <tr><td class="k">1</td><td><code>dg-req</code></td>
      <td>specification, 36 functional requirements, 73 acceptance criteria, 13 use cases</td>
      <td>three document defects: the charter named files that do not exist, and the design prompt
          still required two options after the charter had been amended to one</td>
      <td><b>the agent producing the specification</b>, which read the documents it was told to obey</td></tr>
  <tr><td class="k">2</td><td><code>dg-design</code></td>
      <td>architecture, data model, 12 decision records, the CR→FR→UC→ADR→TST matrix</td>
      <td>the charter's own gate rule contradicted the amended charter: A3 still demanded two options,
          so a <i>compliant</i> design would have failed the gate. Plus seven escalations.</td>
      <td><b>the agent being measured against the gate</b></td></tr>
  <tr><td class="k">3</td><td><code>dg-design</code> again</td>
      <td>decision records 13 and 14, and an amended interface surface</td>
      <td>the implementer refused to invent two interfaces the design did not specify, and asked
          instead</td>
      <td><b>the agent consuming the design</b></td></tr>
</table>

<div class="note"><b>Why this is the most useful page of the three.</b> A process that only shows the
planned loop cannot show that the loop works. Each pass here was a genuine correction found by someone
who was forced to read someone else's work with a reason to object. None of the three was found by the
project manager.</div>

<h2>What the three passes cost, and what they bought</h2>

<table>
  <tr><th style="width:30%">Measured</th><th>Value</th></tr>
  <tr><td class="k">Design passes</td><td><b>3</b></td></tr>
  <tr><td class="k">Decision records produced</td><td>14, each with a rejected alternative and a checkable reversal condition</td></tr>
  <tr><td class="k">Cross-document defects found before any code</td><td>6 (3 in pass 1, 1 in pass 2, 2 in pass 3)</td></tr>
  <tr><td class="k">Requirements changed after the specification existed</td><td><b>0</b> — every customer decision was taken before it</td></tr>
  <tr><td class="k">Defects that would have survived to the build had the passes not happened</td><td>a correct design failing the gate; two undocumented interfaces; a prompt ordering a withdrawn rule</td></tr>
</table>

<div class="note" style="border-left-color:#12386b;background:#f4f7fb;color:#12386b;"><b>The honest
counterweight.</b> Three design passes are three times the design cost. They were affordable only
because each pass was triggered by an artefact that already existed — the specification, the gate, the
implementation — rather than by a review meeting. A design loop that has to be re-opened by a person
reading everything is a different, much more expensive thing.</div>

</body></html>"""

if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    with open(HTML, "w", encoding="utf-8") as f:
        f.write(DOC)
    if os.path.exists(PDF):
        os.remove(PDF)
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={PDF}", "file:///" + HTML.replace("\\", "/")],
                   capture_output=True, text=True)
    if not os.path.exists(PDF):
        print("FAILED")
        sys.exit(1)
    import pymupdf
    d = pymupdf.open(PDF)
    print(f"OK  {d.page_count} page(s)  {PDF}  ({os.path.getsize(PDF)/1024:.0f} KB)")
