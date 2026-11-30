# -*- coding: utf-8 -*-
"""Organisation chart for the COMP 3500SEF group project.

Solid boxes are real people; dashed boxes are agents.

Two rules the chart has to make impossible to misread:
  1. the Project Manager sits UNDER the Customer, and the Group Leader never talks to the
     Project Manager — the Customer is the single point of contact;
  2. the reviewers are the group's own members wearing a review hat, not separate officers.
"""
import os
import subprocess
import sys

BUILD = r"E:\HKMU\comp3500sef\project_election\final_project\build"
HTML = os.path.join(BUILD, "org.html")
PDF = r"E:\HKMU\comp3500sef\project_election\final_project\Org-Chart.pdf"
PNG = r"E:\HKMU\comp3500sef\project_election\final_project\Org-Chart.png"

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not os.path.exists(EDGE):
    EDGE = r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"

NAVY = "#12386b"
GOLD = "#b8860b"
GREEN = "#1f6b3a"
RED = "#a33"
LINE = "#9fb0c7"
GREY = "#6b7891"
F = 'font-family="Segoe UI, Arial, sans-serif"'


def t(x, y, s, size=12, anchor="middle", w="400", c="#1b2430", extra=""):
    return (f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{w}" fill="{c}" {F} {extra}>{s}</text>')


def human(x, y, w, h, rx=10, fill="#ffffff"):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" '
            f'stroke="{NAVY}" stroke-width="2.2"/>')


def agent(x, y, w, h, rx=9):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="#fffdf6" '
            f'stroke="{GOLD}" stroke-width="1.8" stroke-dasharray="7,5"/>')


def line(pts, color=LINE, sw=1.8, dash=""):
    p = " ".join(f"{a},{b}" for a, b in pts)
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<polyline points="{p}" fill="none" stroke="{color}" stroke-width="{sw}"{d} '
            f'stroke-linejoin="round"/>')


def chart():
    W, H = 1120, 744
    s = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<defs>'
         f'<marker id="g" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{GREEN}"/></marker>'
         f'<marker id="r" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{RED}"/></marker>'
         '</defs>']

    # ------------------------------------------------------------------ leader
    s.append(human(410, 16, 300, 68))
    s.append(t(560, 42, "GROUP LEADER", 15, "middle", "700", NAVY))
    s.append(t(560, 61, "human · the group's elected leader", 10.5, "middle", "400", GREY))
    s.append(t(560, 75, "receives the round reports · gives the verdict", 9, "middle", "400", GREY))

    s.append(line([(560, 84), (560, 104)]))
    s.append(line([(240, 104), (890, 104)]))
    s.append(line([(240, 104), (240, 130)]))
    s.append(line([(890, 104), (890, 130)]))

    # ------------------------------------------------------------------ customer
    s.append(human(90, 130, 300, 116, fill="#ffffff"))
    s.append(t(240, 155, "CUSTOMER", 14, "middle", "700", NAVY))
    s.append(t(240, 172, "human · you", 10, "middle", "700", GREEN))
    s.append(line([(116, 182), (364, 182)], color="#e2e8f1", sw=1))
    s.append(t(240, 200, "states the requirements · CR-1 … CR-6", 9.5, "middle", "400", "#22304a"))
    s.append(t(240, 215, "judges every round", 9.5, "middle", "400", "#22304a"))
    s.append(t(240, 232, "single point of contact for the team", 9, "middle", "700", GREEN))

    # ------------------------------------------------------------------ technical assistant
    s.append(agent(410, 152, 214, 76))
    s.append(t(517, 174, "TECHNICAL ASSISTANT", 10, "middle", "700", "#7a5a00"))
    s.append(t(517, 188, "agent · on the customer's side", 8.5, "middle", "400", GREY))
    s.append(t(517, 203, "settles the specification", 8.5, "middle", "400", "#5a4a1a"))
    s.append(t(517, 216, "and the contract · challenges", 8.5, "middle", "400", "#5a4a1a"))
    # two-way link: it works for the customer, not for the supplier
    s.append(f'<line x1="392" y1="186" x2="406" y2="186" stroke="{GREEN}" stroke-width="1.8" '
             f'marker-end="url(#g)"/>')
    s.append(f'<line x1="406" y1="196" x2="392" y2="196" stroke="{GREEN}" stroke-width="1.8" '
             f'marker-end="url(#g)"/>')

    # ------------------------------------------------------------------ other group members
    s.append(human(730, 130, 320, 116))
    s.append(t(890, 155, "OTHER GROUP MEMBERS", 13, "middle", "700", NAVY))
    s.append(t(890, 172, "humans · the same people who form the group", 9, "middle", "400", GREY))
    s.append(line([(756, 182), (1024, 182)], color="#e2e8f1", sw=1))
    s.append(t(890, 200, "take on the third-party review role", 9.5, "middle", "400", "#22304a"))
    s.append(t(890, 215, "a role, not a separate post", 9.5, "middle", "700", "#22304a"))
    s.append(t(890, 232, "findings go to the Group Leader", 9, "middle", "400", GREEN))

    # ------------------------------------------------------------------ project manager
    s.append(line([(240, 246), (240, 300)]))
    s.append(agent(95, 300, 290, 86))
    s.append(t(240, 326, "PROJECT MANAGER", 13.5, "middle", "700", "#7a5a00"))
    s.append(t(240, 342, "agent · reports to the Customer", 9.5, "middle", "400", GREY))
    s.append(line([(116, 352), (364, 352)], color="#efe6cf", sw=1))
    s.append(t(240, 368, "plans the rounds · assigns work", 9.5, "middle", "400", "#5a4a1a"))
    s.append(t(240, 381, "assembles the submission", 9.5, "middle", "400", "#5a4a1a"))


    # ------------------------------------------------------------------ groups
    s.append(line([(240, 386), (240, 408)]))
    s.append(line([(225, 408), (885, 408)]))
    s.append(line([(225, 408), (225, 428)]))
    s.append(line([(885, 408), (885, 428)]))

    s.append(f'<rect x="40" y="428" width="370" height="198" rx="12" fill="#f7f9fc" '
             f'stroke="{NAVY}" stroke-width="1.9" stroke-dasharray="8,5"/>')
    s.append(t(225, 452, "DESIGN GROUP", 12.5, "middle", "700", NAVY))
    s.append(t(225, 466, "agents", 9, "middle", "400", GREY))
    for i, (name, job) in enumerate([
        ("dev-req", "specification · use cases · §1–§3"),
        ("dev-design", "module design · interfaces · §4–§5"),
        ("dev-evo", "evolution · conclusion · §6–§7"),
        ("dev-ux", "UX design · standards compliance"),
    ]):
        y = 490 + i * 32
        s.append(f'<rect x="64" y="{y - 15}" width="322" height="25" rx="7" fill="#fffdf6" '
                 f'stroke="{GOLD}" stroke-width="1.2" stroke-dasharray="5,4"/>')
        s.append(t(78, y, name, 10.5, "start", "700", "#7a5a00"))
        s.append(t(372, y, job, 9, "end", "400", GREY))

    s.append(f'<rect x="700" y="428" width="370" height="198" rx="12" fill="#f7f9fc" '
             f'stroke="{NAVY}" stroke-width="1.9" stroke-dasharray="8,5"/>')
    s.append(t(885, 452, "DEVELOPMENT GROUP", 12.5, "middle", "700", NAVY))
    s.append(t(885, 466, "agents", 9, "middle", "400", GREY))
    for i, (name, job) in enumerate([
        ("dev-impl", "implementation · testing · §6–§7"),
        ("dev-deck", "slides · 15–25 minute script"),
        ("lead", "builds the PDF · owns the repository"),
    ]):
        y = 490 + i * 32
        s.append(f'<rect x="724" y="{y - 15}" width="322" height="25" rx="7" fill="#fffdf6" '
                 f'stroke="{GOLD}" stroke-width="1.2" stroke-dasharray="5,4"/>')
        s.append(t(738, y, name, 10.5, "start", "700", "#7a5a00"))
        s.append(t(1032, y, job, 9, "end", "400", GREY))

    # ------------------------------------------------------------------ legend
    s.append(f'<rect x="40" y="644" width="1030" height="86" rx="10" fill="#ffffff" '
             f'stroke="{LINE}" stroke-width="1.3"/>')
    s.append(human(62, 661, 24, 17, rx=4))
    s.append(t(96, 674, "a real person", 10, "start", "400", "#22304a"))
    s.append(agent(62, 688, 24, 17, rx=4))
    s.append(t(96, 701, "an agent", 10, "start", "400", "#22304a"))

    s.append(t(300, 674, "The Group Leader never deals with the Project Manager.", 10, "start", "700", RED))
    s.append(t(300, 691, "Everything passes through the Customer, who is the team's only point of contact.", 10, "start", "400", "#22304a"))
    s.append(t(300, 708, "Reviewers are group members wearing a review hat — the role, not the person, is third-party.", 10, "start", "400", GREEN))

    s.append('</svg>')
    return "".join(s)


CSS = """
@page { size: A4 landscape; margin: 6mm; }
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:'Segoe UI',Arial,sans-serif; color:#1b2430; }
h1 { font-size:14pt; color:#12386b; margin-bottom:0.5mm; }
.sub { font-size:8.5pt; color:#5a6b85; margin-bottom:2mm; }
.chart { text-align:center; }
svg { height:168mm; width:auto; }
.foot { margin-top:1mm; font-size:7.5pt; color:#7c8aa2; text-align:center; }
"""

DOC = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Organisation Chart</title><style>{CSS}</style></head><body>
<h1>Organisation of the Project Team</h1>
<div class="sub">COMP 3500SEF · software engineering group project · who owns what, and who may talk to whom</div>
<div class="chart">{chart()}</div>
<div class="foot">Solid boxes are real people and dashed boxes are agents. The group's members own the
requirements and the review; the agents carry out the design, the build and the documentation.</div>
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
        print("FAILED: no PDF")
        sys.exit(1)
    import pymupdf
    d = pymupdf.open(PDF)
    d[0].get_pixmap(dpi=200).save(PNG)
    print(f"OK  pages={d.page_count}  {PDF}  ({os.path.getsize(PDF)/1024:.0f} KB)")
    print(f"OK  {PNG}  ({os.path.getsize(PNG)/1024:.0f} KB)")
