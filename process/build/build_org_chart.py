# -*- coding: utf-8 -*-
"""Organisation chart — detailed version.

Layers: the group (people) / the delivery team (agents) / the round and its gate.
Every box says what that role hands over, because a chart that only names roles is a wall decoration.
"""
import os
import subprocess
import sys

BUILD = r"E:\HKMU\comp3500sef\project_election\_build"
HTML = os.path.join(BUILD, "org2.html")
PDF = r"E:\HKMU\comp3500sef\project_election\process\Organisation-Chart.pdf"
PNG = r"E:\HKMU\comp3500sef\project_election\process\Organisation-Chart.png"

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not os.path.exists(EDGE):
    EDGE = r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"

NAVY, BLUE, GOLD, GREEN, RED, PURPLE, GREY = (
    "#12386b", "#3a6ea8", "#a9791a", "#1f6b3a", "#a03030", "#6b3f8f", "#5c6879")
LINE = "#9fb0c7"
F = 'font-family="Segoe UI, Arial, sans-serif"'


def t(x, y, s, size=11, anchor="middle", w="400", c="#1b2430", extra=""):
    return (f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{w}" fill="{c}" {F} {extra}>{s}</text>')


def rect(x, y, w, h, fill="#fff", stroke=NAVY, sw=1.8, rx=9, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="{sw}"{d}/>')


def two_way(pts, color=LINE, sw=1.6, dash=""):
    """A working channel: information flows in both directions.

    Authority is one-directional, communication almost never is. Drawing only the authority
    direction would say that a group never reports back, which is false and would make a bad
    process look deliberate.
    """
    p = " ".join(f"{a},{b}" for a, b in pts)
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<polyline points="{p}" fill="none" stroke="{color}" stroke-width="{sw}"{d} '
            f'marker-start="url(#arrS)" marker-end="url(#arr)" stroke-linejoin="round"/>')


def path(pts, color=LINE, sw=1.6, dash="", marker="arr"):
    p = " ".join(f"{a},{b}" for a, b in pts)
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<polyline points="{p}" fill="none" stroke="{color}" stroke-width="{sw}"{d} '
            f'marker-end="url(#{marker})" stroke-linejoin="round"/>')


def person(x, y, w, h, title, role, lines, stroke=NAVY, fill="#ffffff", title_color=None):
    """A human box: solid border."""
    s = [rect(x, y, w, h, fill=fill, stroke=stroke, sw=2.2)]
    s.append(t(x + w / 2, y + 22, title, 13, "middle", "700", title_color or stroke))
    s.append(t(x + w / 2, y + 37, role, 9, "middle", "400", GREY))
    for i, ln in enumerate(lines):
        s.append(t(x + w / 2, y + 55 + i * 14, ln, 9, "middle", "400", "#33415c"))
    return "".join(s)


def agent_box(x, y, w, h, title, role, lines, stroke=GOLD, fill="#fffdf5"):
    """An agent box: dashed border."""
    s = [rect(x, y, w, h, fill=fill, stroke=stroke, sw=1.8, dash="7,5")]
    s.append(t(x + w / 2, y + 22, title, 12.5, "middle", "700", "#7a5a00"))
    s.append(t(x + w / 2, y + 37, role, 8.8, "middle", "400", GREY))
    for i, ln in enumerate(lines):
        s.append(t(x + w / 2, y + 54 + i * 13, ln, 8.6, "middle", "400", "#4a3d1a"))
    return "".join(s)


def leaf(x, y, w, h, code, name, job, stroke=GOLD):
    """One agent inside a group: role, artefact code, one-line job."""
    s = [rect(x, y, w, h, fill="#fffdf5", stroke=stroke, sw=1.3, dash="5,4", rx=7)]
    s.append(t(x + 9, y + 15, code, 8.4, "start", "700", PURPLE))
    s.append(t(x + 30, y + 15, name, 9.8, "start", "700", "#7a5a00"))
    s.append(t(x + 9, y + 27, job, 8.2, "start", "400", "#4a3d1a"))
    return "".join(s)


def chart():
    W, H = 1400, 1010
    s = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<defs>'
         f'<marker id="arr" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{LINE}"/></marker>'
         f'<marker id="red" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{RED}"/></marker>'
         f'<marker id="grn" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{GREEN}"/></marker>'
         f'<marker id="arrS" markerWidth="9" markerHeight="9" refX="1" refY="4.5" orient="auto-start-reverse">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{LINE}"/></marker>'
         '</defs>']

    # ---------------------------------------------------------------- band labels
    s.append(t(20, 22, "THE GROUP — people. They own what is required and whether it is acceptable.",
               9.5, "start", "700", NAVY))
    s.append(f'<line x1="20" y1="30" x2="{W-20}" y2="30" stroke="#dbe3ee" stroke-width="1"/>')

    # ---------------------------------------------------------------- group leader
    s.append(person(560, 44, 280, 86, "GROUP LEADER", "human · elected by the group",
                    ["receives the round report", "gives the verdict on the round"],
                    stroke=NAVY, fill="#ffffff"))

    s.append(two_way([(700, 130), (700, 152)]))
    s.append(f'<line x1="240" y1="152" x2="1130" y2="152" stroke="{LINE}" stroke-width="1.6"/>')
    s.append(two_way([(240, 152), (240, 178)]))
    s.append(two_way([(1130, 152), (1130, 178)]))

    # ---------------------------------------------------------------- customer
    s.append(person(60, 178, 360, 132, "CUSTOMER", "human · a member of the group",
                    ["states the requirements:", "CR-1 … CR-n", "judges every round",
                     "single point of contact"], stroke=GREEN, fill="#f4fbf5", title_color=GREEN))
    s.append(t(240, 322, "owns WHAT, never HOW", 8.6, "middle", "700", GREEN))

    # ---------------------------------------------------------------- technical assistant
    s.append(agent_box(470, 186, 250, 112, "TECHNICAL ASSISTANT", "agent · on the customer's side",
                       ["turns the statement into", "requirements of record", "challenges the team's",
                        "technical proposals", "A1  requirements"]))
    s.append(f'<line x1="422" y1="228" x2="466" y2="228" stroke="{GREEN}" stroke-width="1.7" '
             f'marker-end="url(#grn)"/>')
    s.append(f'<line x1="466" y1="240" x2="422" y2="240" stroke="{GREEN}" stroke-width="1.7" '
             f'marker-end="url(#grn)"/>')
    s.append(t(444, 216, "advises", 7.6, "middle", "400", GREEN))

    # ---------------------------------------------------------------- other group members
    s.append(person(900, 178, 440, 132, "OTHER GROUP MEMBERS",
                    "humans · the same people who form the group",
                    ["wear the review hat for every round",
                     "read the artefact cold",
                     "report findings to the Group Leader",
                     "the verdict is theirs, not the agents'"],
                    stroke=PURPLE, fill="#faf6fd", title_color=PURPLE))
    s.append(t(1120, 322, "a role, not a separate post", 8.6, "middle", "700", PURPLE))

    # review findings path back to the leader
    s.append(path([(1120, 178), (1120, 160), (1000, 160), (1000, 66), (846, 66)],
                  GREEN, 1.5, "6,4", "grn"))
    s.append(t(1010, 56, "findings", 8.4, "start", "400", GREEN, 'font-style="italic"'))

    # ---------------------------------------------------------------- project manager
    s.append(two_way([(240, 310), (240, 344)]))
    s.append(agent_box(60, 344, 360, 118, "PROJECT MANAGER", "agent · reports to the customer",
                       ["plans the rounds · assigns work",
                        "runs the GATE on every artefact",
                        "assembles the submission",
                        "A8  round report"]))
    s.append(t(240, 476, "cannot overrule the customer on scope", 8.4, "middle", "700", RED))
    # the one relationship that is deliberately one-directional to the point of not existing
    s.append(t(444, 396, "✕", 15, "middle", "700", RED))
    s.append(t(462, 392, "no channel to the Group Leader:", 8.6, "start", "700", RED))
    s.append(t(462, 405, "the customer is the only route between them", 8.6, "start", "400", RED))

    # ---------------------------------------------------------------- band 2 label
    s.append(t(20, 512, "THE DELIVERY TEAM — agents. They design, build and verify, and decide nothing about what should be built.",
               9.5, "start", "700", "#7a5a00"))
    s.append(f'<line x1="20" y1="520" x2="{W-20}" y2="520" stroke="#e8dcc0" stroke-width="1"/>')

    # ---------------------------------------------------------------- groups
    s.append(two_way([(240, 462), (240, 540)]))
    s.append(f'<line x1="240" y1="540" x2="1070" y2="540" stroke="{LINE}" stroke-width="1.6"/>')
    s.append(two_way([(240, 540), (240, 560)]))
    s.append(two_way([(1070, 540), (1070, 560)]))

    s.append(rect(60, 560, 500, 300, fill="#f7f9fc", stroke=NAVY, sw=1.9, dash="9,5", rx=12))
    s.append(t(310, 584, "DESIGN GROUP", 12.5, "middle", "700", NAVY))
    s.append(t(310, 599, "agents · decide how the system is built", 8.8, "middle", "400", GREY))
    for i, (code, name, job) in enumerate([
        ("A2", "dg-req", "specification · use cases · traceability"),
        ("A3", "dg-design", "architecture · data model · ADRs"),
        ("A4", "dg-ux", "screens · interaction · conformance evidence"),
        ("—", "reviewer", "prepares the review pack; issues no verdict"),
    ]):
        s.append(leaf(84, 612 + i * 58, 452, 44, code, name, job))

    s.append(rect(840, 560, 500, 300, fill="#f7f9fc", stroke=NAVY, sw=1.9, dash="9,5", rx=12))
    s.append(t(1090, 584, "DEVELOPMENT GROUP", 12.5, "middle", "700", NAVY))
    s.append(t(1090, 599, "agents · build what the design specifies", 8.8, "middle", "400", GREY))
    for i, (code, name, job) in enumerate([
        ("A5", "dv-impl", "implementation · module and interface docs"),
        ("A6", "dv-verify", "automated tests · evidence pack"),
        ("A7", "dv-deck", "slides · 15–25 minute script"),
        ("—", "—", "no agent may add a feature nobody specified"),
    ]):
        s.append(leaf(864, 612 + i * 58, 452, 44, code, name, job))

    # ---------------------------------------------------------------- the round strip
    s.append(rect(60, 878, 1280, 114, fill="#ffffff", stroke=LINE, sw=1.3, rx=10))
    s.append(t(84, 900, "ONE ROUND", 9.5, "start", "700", NAVY))
    s.append(t(1330, 900, "double-headed lines are working channels: information flows both ways",
               8.2, "end", "400", GREY))
    steps = [
        ("1", "customer states or judges"),
        ("2", "assistant formalises"),
        ("3", "design group designs"),
        ("4", "development group builds"),
        ("5", "manager runs the gate"),
        ("6", "leader gives the verdict"),
    ]
    for i, (n, label) in enumerate(steps):
        x = 84 + i * 205
        s.append(f'<circle cx="{x + 10}" cy="930" r="10" fill="{NAVY}"/>')
        s.append(t(x + 10, 934, n, 9.5, "middle", "700", "#fff"))
        s.append(t(x + 28, 934, label, 9.2, "start", "400", "#33415c"))
        if i < len(steps) - 1:
            s.append(f'<line x1="{x + 168}" y1="930" x2="{x + 196}" y2="930" stroke="{LINE}" '
                     f'stroke-width="1.5" marker-end="url(#arr)"/>')
    s.append(t(84, 962, "A rejected round returns to step 3 — the design — never straight back to the code.",
               9, "start", "700", RED))
    s.append(t(84, 980, "Every artefact is checked at the gate one at a time: traceable, complete, matching the code, understandable cold.",
               9, "start", "400", GREY))

    # ---------------------------------------------------------------- legend
    s.append(rect(60, 340, 0, 0))  # no-op keeps numbering stable
    s.append(t(470, 340, "", 8))

    s.append('</svg>')
    return "".join(s)


CSS = """
@page { size: A3 landscape; margin: 6mm; }
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:'Segoe UI',Arial,sans-serif; color:#1b2430; }
h1 { font-size:15pt; color:#12386b; margin-bottom:0.5mm; }
.sub { font-size:8.8pt; color:#5a6b85; margin-bottom:2mm; }
.chart { text-align:center; }
svg { height:250mm; width:auto; }
.foot { margin-top:1mm; font-size:7.6pt; color:#7c8aa2; text-align:center; }
"""

DOC = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Organisation Chart</title><style>{CSS}</style></head><body>
<h1>Organisation of the Project Team</h1>
<div class="sub">COMP 3500SEF · software engineering group project · who owns what, who decides, who reports to whom,
and which artefact each role hands over (A1–A8)</div>
<div class="chart">{chart()}</div>
<div class="foot">Solid boxes are people; dashed boxes are agents. People own the requirements and the verdict; agents own the engineering.
&nbsp;&nbsp;<b style="color:#a03030">The hierarchy shows <b>who is accountable for what</b>, not who may speak to whom, which is why every joining line is two-way. <b style="color:#a03030">The one exception is the Group Leader and the Project Manager: between them there is no channel at all.</b></div>
</body></html>"""

if __name__ == "__main__":
    os.makedirs(BUILD, exist_ok=True)
    with open(HTML, "w", encoding="utf-8") as f:
        f.write(DOC)
    for p in (PDF, PNG):
        if os.path.exists(p):
            os.remove(p)
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={PDF}", "file:///" + HTML.replace("\\", "/")],
                   capture_output=True, text=True)
    if not os.path.exists(PDF):
        print("FAILED")
        sys.exit(1)
    import pymupdf
    d = pymupdf.open(PDF)
    d[0].get_pixmap(dpi=170).save(PNG)
    print(f"OK  pages={d.page_count}  {PDF}  ({os.path.getsize(PDF)/1024:.0f} KB)")
    print(f"OK  {PNG}  ({os.path.getsize(PNG)/1024:.0f} KB)")
