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
.org { margin:3mm 0 2mm; }
.tier { border:1px solid #c9d6e6; border-radius:6px; padding:2.5mm 3mm; margin-bottom:2.5mm; background:#fbfcfe; }
.tier h3 { font-size:9.4pt; color:#12386b; margin-bottom:2mm; letter-spacing:.3px; }
.chips { display:flex; gap:2.5mm; flex-wrap:wrap; }
.chip { border:1.6px solid #12386b; border-radius:6px; padding:1.8mm 2.5mm; font-size:8.2pt; background:#fff; flex:1 1 30%; min-width:44mm; }
.chip.agent { border-style:dashed; border-color:#a9791a; background:#fffdf5; }
.chip b { display:block; font-size:8.8pt; color:#12386b; margin-bottom:0.6mm; }
.chip.agent b { color:#7a5a00; }
.chip span { color:#5c6879; font-size:7.6pt; }
.conn { text-align:center; font-size:7.8pt; color:#12386b; margin:1mm 0; }
.conn.no { color:#a03030; font-weight:700; }
.chipcol { display:flex; gap:2mm; }
.chipcol .chip { flex:1; }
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
<h1>Who does what</h1>
<div class="sub">People own the requirements and the verdict; agents do the engineering</div>

<p>The organisation is not a formality in this project: it decides who is allowed to answer which question.
Two tiers, and the boundary between them is the whole design.</p>

<div class="org">
  <div class="tier">
    <h3>THE GROUP — real people</h3>
    <div class="chips">
      <div class="chip"><b>GROUP LEADER</b><span>elected by the group · receives each round report · gives the verdict</span></div>
      <div class="chip"><b>CUSTOMER</b><span>states the requirements · judges each round · single point of contact</span></div>
      <div class="chip"><b>OTHER GROUP MEMBERS</b><span>the third-party review — a role these people take on, not a separate post</span></div>
    </div>
  </div>
  <div class="conn">Customer &#8596; technical assistant, on the customer's side &nbsp;|&nbsp; reviewer findings &#8594; Group Leader</div>
  <div class="tier">
    <h3>THE DELIVERY TEAM — agents</h3>
    <div class="chips">
      <div class="chip agent"><b>TECHNICAL ASSISTANT · ca</b><span>turns the customer's words into requirements · challenges the team · never decides</span></div>
      <div class="chip agent"><b>PROJECT MANAGER · lead</b><span>plans rounds · assigns work · runs the gate · assembles the submission</span></div>
    </div>
  </div>
  <div class="conn no">&#10005; the Group Leader and the Project Manager never communicate: everything passes through the Customer</div>
  <div class="chipcol">
    <div class="tier" style="flex:1;">
      <h3>DESIGN GROUP</h3>
      <div class="chip agent" style="margin-bottom:1.6mm;"><b>dg-req</b><span>specification · use cases · traceability</span></div>
      <div class="chip agent" style="margin-bottom:1.6mm;"><b>dg-design</b><span>architecture · data model · decision records</span></div>
      <div class="chip agent" style="margin-bottom:1.6mm;"><b>dg-ux</b><span>screens · interaction · accessibility measurement</span></div>
      <div class="chip agent"><b>reviewer</b><span>prepares the review pack · issues no verdict</span></div>
    </div>
    <div class="tier" style="flex:1;">
      <h3>DEVELOPMENT GROUP</h3>
      <div class="chip agent" style="margin-bottom:1.6mm;"><b>dv-impl</b><span>implementation · module and interface documentation</span></div>
      <div class="chip agent" style="margin-bottom:1.6mm;"><b>dv-verify</b><span>automated tests · evidence pack</span></div>
      <div class="chip agent" style="margin-bottom:1.6mm;"><b>dv-deck</b><span>slides · the 15–25 minute script</span></div>
      <div class="chip agent" style="background:#fdf4f4;border-color:#a03030;"><b style="color:#7a2020;">no agent</b><span style="color:#7a2020;">may add a feature nobody specified</span></div>
    </div>
  </div>
</div>

<h2>Four rules the chart exists to enforce</h2>

<table>
  <tr><th style="width:34%">Rule</th><th>Why</th></tr>
  <tr><td class="k">The Group Leader never deals with the Project Manager</td>
      <td>one accountable interface, and it stops the delivery team negotiating scope directly with the group</td></tr>
  <tr><td class="k">The reviewers are the group's own members</td>
      <td>the authors of the work are the agents, so an agent reviewing them would not be independent. The <i>role</i> is third-party, not the person</td></tr>
  <tr><td class="k">The technical assistant sits on the customer's side</td>
      <td>if the same side both proposes a technology and approves it, the approval is worth nothing</td></tr>
  <tr><td class="k">Only people accept a round</td>
      <td>an agent that both produces and approves its own work has not been checked by anyone</td></tr>
</table>

<div class="note"><b>Why the customer has a technical assistant at all.</b> The Customer is a member of the
group and is not a software engineer. They cannot evaluate "Express versus Fastify", but they can and must
evaluate what a technical choice means for them — cost, privacy, what the system will not do. The assistant
exists to translate, and to argue for the customer rather than for the supplier.</div>



<div class="page"></div>

<div class="eyebrow">COMP 3500SEF · GROUP PROJECT · PROCESS NOTE 3</div>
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

<div class="eyebrow">COMP 3500SEF · GROUP PROJECT · PROCESS NOTE 4</div>
<h1>The design phase iterates three times</h1>
<div class="sub">A floor set by the Customer, and a rule that stops the three passes being the same pass</div>

<p>The first page shows the round loop. This page fixes a rule about one part of it: <b>the design phase is
not one pass.</b> The Customer requires <b>at least three iterations</b> before a design is settled. The reason
is on the record: an earlier round produced a single design pass, the architecture was wrong in a way nobody
challenged, and it was accepted because it was <i>finished</i> rather than because it had survived anything.</p>

<table>
  <tr><th style="width:8%">Pass</th><th style="width:30%">What it must produce</th>
      <th style="width:34%">What sends it to the next pass</th><th style="width:28%">How a reader can tell it happened</th></tr>
  <tr><td class="k">1</td>
      <td>a structural proposal: the separation it uses, the boundaries between parts, where each invariant is enforced</td>
      <td>it must name <b>at least one alternative it rejected</b> and why that alternative lost</td>
      <td>the proposal carries a rejected alternative, not only a chosen one</td></tr>
  <tr><td class="k">2</td>
      <td>the proposal taken apart: what breaks, what the alternative would actually have cost, which boundary cannot be tested</td>
      <td>it must find <b>at least one thing wrong with pass 1</b></td>
      <td>the second document contradicts or amends the first in a named place</td></tr>
  <tr><td class="k">3</td>
      <td>the settled architecture and the decision records, with every boundary expressed as something checkable</td>
      <td>it must answer: <b>how would you know if someone broke this boundary?</b></td>
      <td>each boundary has a check, not a sentence</td></tr>
</table>

<div class="note"><b>The rule that stops theatre.</b> An iteration that produces no criticism of the previous
one has not iterated — it has re-typed. The floor is therefore not satisfied by producing three documents; it
is satisfied by each pass naming what it changed and why. Three passes with no disagreement across them are
one pass written three times.</div>

<h2>Why a floor, and not "as many as needed"</h2>

<p>"As many as needed" is satisfied by one, because the person doing it decides when it is needed. A floor is a
constraint on the deliverer rather than on their judgement, which is the only kind that survives a deadline.
The counterweight is stated too: <b>three passes cost roughly three times the design effort</b>, and that cost
is defensible only because each pass is triggered by something that already exists — a proposal, a boundary, a
test — rather than by a review meeting somebody had to schedule.</p>

<h2>What the Customer fixed, and what the design group decides</h2>

<table>
  <tr><th style="width:38%">Fixed by the Customer</th><th>Decided by the design group</th></tr>
  <tr><td>the platform: <b>Node.js with Express</b></td>
      <td>how Express is used: routing, middleware, error handling, and what sits beneath it</td></tr>
  <tr><td>that the architecture is <b>chosen, recorded and enforceable</b>, with a rejected alternative and a checkable boundary</td>
      <td>the pattern itself: MVC, or MVC with an application layer, or a layered or hexagonal arrangement</td></tr>
  <tr><td>that the design phase <b>iterates at least three times</b></td>
      <td>what each pass contains, provided each one changes something and says what</td></tr>
</table>

<div class="note" style="border-left-color:#a03030;background:#fdf4f4;color:#7a2020;"><b>Recorded because the
project got this wrong once.</b> An earlier version of the requirement named a specific pattern. That would have
made a <i>directory layout</i> into an acceptance criterion — measuring the letter of the instruction instead of
the property it was meant to buy. The requirement was corrected the same day (journal entry 014). A mandated
pattern can be satisfied without being good; a chosen-and-checkable structure cannot.</div>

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
