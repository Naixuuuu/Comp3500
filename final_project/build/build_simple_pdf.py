# -*- coding: utf-8 -*-
"""One-page, plain-language explainer. Deliberately minimal."""
import os
import subprocess
import sys

BUILD = r"E:\HKMU\comp3500sef\project_election\final_project\build"
HTML = os.path.join(BUILD, "simple.html")
PDF = r"E:\HKMU\comp3500sef\project_election\final_project\SIMPLE-How-We-Work.pdf"

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not os.path.exists(EDGE):
    EDGE = r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"

NAVY, BLUE, GOLD, GREEN, GREY = "#12386b", "#3a6ea8", "#b8860b", "#2e7d32", "#6b7891"
LINE = "#a8b6c9"
F = 'font-family="Segoe UI, Arial, sans-serif"'


def t(x, y, s, size=12, anchor="middle", w="400", c="#1b2430"):
    return (f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{w}" fill="{c}" {F}>{s}</text>')


def cycle():
    W, H = 700, 176
    s = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
         '<defs>'
         f'<marker id="b" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{BLUE}"/></marker>'
         f'<marker id="g" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
         f'<path d="M0,0 L9,4.5 L0,9 z" fill="{GOLD}"/></marker>'
         '</defs>']
    bw, gap, y, bh = 158, 22, 30, 74
    steps = [
        ("1", "You", ["say what", "you want"], GREEN),
        ("2", "Design", ["work out", "how"], BLUE),
        ("3", "Build", ["build and", "test it"], BLUE),
        ("4", "You check", ["pass or", "send back"], GREEN),
    ]
    for i, (n, title, lines, col) in enumerate(steps):
        x = 4 + i * (bw + gap)
        s.append(f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="10" fill="#fff" '
                 f'stroke="{col}" stroke-width="1.8"/>')
        s.append(t(x + 16, y + 22, n, 13, "middle", "700", col))
        s.append(t(x + 30, y + 21, title, 12, "start", "700", NAVY))
        for j, ln in enumerate(lines):
            s.append(t(x + 16, y + 40 + j * 13, ln, 9.5, "start", "400", "#33415c"))
        if i < 3:
            s.append(f'<line x1="{x+bw}" y1="{y+bh/2}" x2="{x+bw+gap-3}" y2="{y+bh/2}" '
                     f'stroke="{BLUE}" stroke-width="1.8" marker-end="url(#b)"/>')
    x4 = 4 + 3 * (bw + gap) + bw / 2
    x2 = 4 + 1 * (bw + gap) + bw / 2
    s.append(f'<polyline points="{x4},{y+bh} {x4},{y+bh+30} {x2},{y+bh+30} {x2},{y+bh+3}" '
             f'fill="none" stroke="{GOLD}" stroke-width="1.6" stroke-dasharray="6,4" '
             f'marker-end="url(#g)"/>')
    s.append(t((x4 + x2) / 2, y + bh + 24, "if it fails, we change the design and build again",
               9, "middle", "400", "#7a5a00"))
    s.append('</svg>')
    return "".join(s)


CSS = """
@page { size: A4 portrait; margin: 2.2cm 2.0cm; }
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:"Segoe UI","Microsoft YaHei",Arial,sans-serif; color:#1b2430;
       font-size:11pt; line-height:1.65; }
.eyebrow { font-size:9pt; color:#6b7891; letter-spacing:.8px; }
h1 { font-size:24pt; color:#12386b; margin:2mm 0 1mm; }
.sub { font-size:11.5pt; color:#3c5a80; margin-bottom:9mm; }
h2 { font-size:12pt; color:#12386b; margin:8mm 0 3mm; }
p { margin:0 0 3mm; }
.fig { margin:2mm 0 1mm; }
.cap { font-size:9pt; color:#6b7891; text-align:center; font-style:italic; }
ul { margin:0 0 3mm 5mm; }
li { margin-bottom:2.2mm; }
b { color:#12386b; }
"""

DOC = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>How We Work</title><style>{CSS}</style></head><body>

<div class="eyebrow">COMP 3500SEF · GROUP PROJECT</div>
<h1>How We Work</h1>
<div class="sub">One page. The short version.</div>

<h2>The loop we repeat</h2>
<div class="fig">{cycle()}</div>
<div class="cap">Every round of work goes through these four steps.</div>

<h2>Three things to remember</h2>
<ul>
  <li><b>You decide what is required, and you decide whether each round passes.</b>
      Nothing is accepted because we finished it — it is accepted because you checked it.</li>
  <li><b>We do the same four steps every round.</b> Requirements are settled first; then design,
      build and checking repeat, and a failed check sends the work back to design, not to the code.</li>
  <li><b>Every round is written down and versioned on GitHub</b> — what you asked for, what
      changed, and what was produced. So the history of the requirements is visible, not
      reconstructed at the end.</li>
</ul>

<h2>Who does what</h2>
<p><b>You</b> — requirements and verdicts. &nbsp; <b>Project manager</b> — plans the rounds and
assembles the result. &nbsp; <b>Design group</b> — turns a requirement into a design.
&nbsp; <b>Build group</b> — builds it and proves it with tests.</p>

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
    print(f"OK  {PDF}")
    print(f"    {d.page_count} page, {os.path.getsize(PDF)/1024:.0f} KB")
