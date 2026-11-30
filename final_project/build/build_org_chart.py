# -*- coding: utf-8 -*-
"""Organisation chart for the COMP 3500SEF group project.

Solid boxes are real people; dashed boxes are agents. The group's own members own the requirements
and the review; the agents do the design, the build and the documentation.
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
LINE = "#9fb0c7"
GREY = "#6b7891"
F = 'font-family="Segoe UI, Arial, sans-serif"'


def t(x, y, s, size=12, anchor="middle", w="400", c="#1b2430", extra=""):
    return (f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{w}" fill="{c}" {F} {extra}>{s}</text>')


def human(x, y, w, h, rx=10):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="#ffffff" '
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
    W, H = 1120, 700
    s = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">']

    # ------------------------------------------------------------------ leader
    s.append(human(410, 18, 300, 68))
    s.append(t(560, 44, "GROUP LEADER", 15, "middle", "700", NAVY))
    s.append(t(560, 63, "human · a member of the group", 10.5, "middle", "400", GREY))
    s.append(t(560, 77, "receives every round's report · gives the verdict", 9, "middle", "400", GREY))

    # spine down and across to the three roles below
    s.append(line([(560, 86), (560, 106)]))
    s.append(line([(180, 106), (920, 106)]))
    for x in (180, 560, 920):
        s.append(line([(x, 106), (x, 132)]))

    # ------------------------------------------------------------------ customer
    s.append(human(30, 132, 300, 152))
    s.append(t(180, 157, "CUSTOMER", 13.5, "middle", "700", NAVY))
    s.append(t(180, 174, "human · a member of the group", 9.5, "middle", "400", GREY))
    s.append(line([(56, 184), (304, 184)], color="#e2e8f1", sw=1))
    s.append(t(180, 200, "states the requirements", 10.5, "middle", "400", "#22304a"))
    s.append(t(180, 215, "judges every round", 10.5, "middle", "400", "#22304a"))
    s.append(t(180, 230, "owns CR-1 … CR-6", 10.5, "middle", "400", "#22304a"))
    # the analyst sits inside the customer's box: it assists, it does not decide
    s.append(agent(48, 240, 264, 36))
    s.append(t(180, 256, "CUSTOMER ANALYST · agent", 9.5, "middle", "700", "#7a5a00"))
    s.append(t(180, 269, "drafts · gathers evidence · never decides", 8.5, "middle", "400", GREY))

    # ------------------------------------------------------------------ project manager
    s.append(agent(440, 132, 240, 78))
    s.append(t(560, 157, "PROJECT MANAGER", 13, "middle", "700", "#7a5a00"))
    s.append(t(560, 173, "agent", 9.5, "middle", "400", GREY))
    s.append(t(560, 190, "plans rounds · assigns work", 9.5, "middle", "400", "#5a4a1a"))
    s.append(t(560, 203, "assembles the submission", 9.5, "middle", "400", "#5a4a1a"))

    # ------------------------------------------------------------------ other group leaders
    s.append(human(760, 132, 330, 152))
    s.append(t(925, 157, "OTHER GROUP LEADERS", 13.5, "middle", "700", NAVY))
    s.append(t(925, 174, "humans · other members of this group", 9.5, "middle", "400", GREY))
    s.append(line([(786, 184), (1064, 184)], color="#e2e8f1", sw=1))
    s.append(t(925, 200, "third-party review of every round", 10.5, "middle", "400", "#22304a"))
    s.append(t(925, 215, "their findings go to the Group Leader", 10.5, "middle", "400", "#22304a"))
    s.append(t(925, 236, "never to the Project Manager", 10, "middle", "700", GREEN))
    s.append(t(925, 262, "the review verdict is theirs", 9, "middle", "400", GREEN))

    # ------------------------------------------------------------------ groups
    s.append(line([(560, 210), (560, 300)]))
    s.append(line([(255, 300), (865, 300)]))
    s.append(line([(255, 300), (255, 320)]))
    s.append(line([(865, 300), (865, 320)]))

    s.append(f'<rect x="60" y="320" width="390" height="204" rx="12" fill="#f7f9fc" '
             f'stroke="{NAVY}" stroke-width="1.9" stroke-dasharray="8,5"/>')
    s.append(t(255, 344, "DESIGN GROUP", 12.5, "middle", "700", NAVY))
    s.append(t(255, 359, "agents", 9, "middle", "400", GREY))
    for i, (name, job) in enumerate([
        ("dev-req", "specification · use cases · §1–§3"),
        ("dev-design", "module design · interfaces · §4–§5"),
        ("dev-evo", "evolution · conclusion · §6–§7"),
        ("dev-ux", "UX design · standards compliance"),
    ]):
        y = 383 + i * 33
        s.append(f'<rect x="86" y="{y - 16}" width="338" height="26" rx="7" fill="#fffdf6" '
                 f'stroke="{GOLD}" stroke-width="1.2" stroke-dasharray="5,4"/>')
        s.append(t(100, y, name, 10.5, "start", "700", "#7a5a00"))
        s.append(t(410, y, job, 9.5, "end", "400", GREY))

    s.append(f'<rect x="670" y="320" width="390" height="204" rx="12" fill="#f7f9fc" '
             f'stroke="{NAVY}" stroke-width="1.9" stroke-dasharray="8,5"/>')
    s.append(t(865, 344, "DEVELOPMENT GROUP", 12.5, "middle", "700", NAVY))
    s.append(t(865, 359, "agents", 9, "middle", "400", GREY))
    for i, (name, job) in enumerate([
        ("dev-impl", "implementation · testing · §6–§7"),
        ("dev-deck", "slides · 15–25 minute script"),
        ("lead", "builds the PDF · owns the repository"),
    ]):
        y = 383 + i * 33
        s.append(f'<rect x="696" y="{y - 16}" width="338" height="26" rx="7" fill="#fffdf6" '
                 f'stroke="{GOLD}" stroke-width="1.2" stroke-dasharray="5,4"/>')
        s.append(t(710, y, name, 10.5, "start", "700", "#7a5a00"))
        s.append(t(1020, y, job, 9.5, "end", "400", GREY))

    # ------------------------------------------------------------------ legend
    s.append(f'<rect x="60" y="548" width="1000" height="132" rx="10" fill="#ffffff" '
             f'stroke="{LINE}" stroke-width="1.3"/>')
    s.append(t(84, 574, "HOW TO READ THIS", 10, "start", "700", NAVY))

    s.append(human(84, 586, 26, 20, rx=5))
    s.append(t(120, 601, "a real person — a member of the group", 10.5, "start", "400", "#22304a"))
    s.append(agent(84, 614, 26, 20, rx=5))
    s.append(t(120, 629, "an agent — does the work, decides nothing about what should be built", 10.5, "start", "400", "#22304a"))
    s.append(t(84, 655, "A reviewer who can be reassigned by the person they are reviewing is not a reviewer —", 10, "start", "400", GREEN))
    s.append(t(84, 669, "which is why the Other Group Leaders sit under the Group Leader, not under the Project Manager.", 10, "start", "400", GREEN))

    s.append(t(620, 574, "ONE ROUND", 10, "middle", "700", NAVY))
    for i, step in enumerate([
        "customer states or judges",
        "design group designs",
        "development group builds and validates",
        "prototype report to the Group Leader",
        "Other Group Leaders review → verdict",
    ]):
        s.append(t(620, 592 + i * 15, step, 9.5, "middle", "400", "#22304a"))

    s.append('</svg>')
    return "".join(s)


CSS = """
@page { size: A4 landscape; margin: 6mm; }
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:'Segoe UI',Arial,sans-serif; color:#1b2430; }
h1 { font-size:14pt; color:#12386b; margin-bottom:0.5mm; }
.sub { font-size:8.5pt; color:#5a6b85; margin-bottom:2mm; }
.chart { text-align:center; }
svg { height:170mm; width:auto; }
.foot { margin-top:1mm; font-size:7.5pt; color:#7c8aa2; text-align:center; }
"""

DOC = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Organisation Chart</title><style>{CSS}</style></head><body>
<h1>Organisation of the Project Team</h1>
<div class="sub">COMP 3500SEF · software engineering group project · who owns what, and who reports to whom</div>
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
