import json, pathlib
from docx import Document
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

B = json.loads(pathlib.Path("paper/blocks.json").read_text(encoding="utf-8"))
ROMAN = ["I","II","III","IV","V","VI","VII","VIII"]
doc = Document()
s1 = doc.sections[0]
s1.page_width, s1.page_height = Inches(8.5), Inches(11)
s1.left_margin = s1.right_margin = Inches(0.75)
s1.top_margin, s1.bottom_margin = Inches(0.75), Inches(1.0)
style = doc.styles["Normal"]
style.font.name = "Times New Roman"; style.font.size = Pt(10)
style.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
pf = style.paragraph_format
pf.space_before = Pt(0); pf.space_after = Pt(0); pf.line_spacing = 1.0
pf.first_line_indent = Inches(0.2); pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

def set_cols(section, num):
    sectPr = section._sectPr
    cols = sectPr.find(qn("w:cols"))
    if cols is None:
        cols = OxmlElement("w:cols"); sectPr.append(cols)
    cols.set(qn("w:num"), str(num)); cols.set(qn("w:space"), "360")

def para(text="", size=10, bold=False, italic=False, align=None, first=None, sb=0, sa=0):
    p = doc.add_paragraph()
    if align is not None: p.alignment = align
    p.paragraph_format.first_line_indent = Inches(0.2) if first is None else first
    p.paragraph_format.space_before = Pt(sb); p.paragraph_format.space_after = Pt(sa)
    r = p.add_run(text); r.font.size = Pt(size); r.bold = bold; r.italic = italic; r.font.name = "Times New Roman"
    return p

def cap(text, size=8):
    return para(text, size=size, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=2, sa=5)

counters = {"table": 0, "fig": 0}
def add_table(title, headers, rows):
    counters["table"] += 1
    cap(f"TABLE {ROMAN[counters['table']-1]}\n{title}")
    t = doc.add_table(rows=1, cols=len(headers)); t.style = "Table Grid"
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]; c.text = ""
        cp = c.paragraphs[0]; cp.paragraph_format.first_line_indent = Inches(0); cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = cp.add_run(h); r.bold = True; r.font.size = Pt(8); r.font.name = "Times New Roman"
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""
            cp = cells[i].paragraphs[0]; cp.paragraph_format.first_line_indent = Inches(0)
            r = cp.add_run(str(v)); r.font.size = Pt(8); r.font.name = "Times New Roman"
    para("", size=4, first=Inches(0), sa=4)

def add_figure(path, text):
    counters["fig"] += 1
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Inches(0)
    p.add_run().add_picture(path, width=Inches(3.35))
    cap(f"Fig. {counters['fig']}. {text}")

for blk in B:
    if blk[0] == "title":
        para(blk[1], size=22, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=8, sa=10); break
for blk in B:
    if blk[0] == "authors":
        for n, l2, l3 in blk[1]:
            para(n, size=11, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=2)
            if l2: para(l2, size=10, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0))
            if l3: para(l3, size=10, italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0))
        break

doc.add_section(WD_SECTION.CONTINUOUS)
set_cols(doc.sections[-1], 2)

for blk in B:
    k = blk[0]
    if k in ("title", "authors"): continue
    if k == "abstract": para("Abstract\u2014" + blk[1], size=9, bold=True, first=Inches(0), sb=4, sa=4)
    elif k == "terms": para(blk[1], size=9, italic=True, first=Inches(0), sa=8)
    elif k == "h1": para(blk[1].upper(), size=10, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=12, sa=4)
    elif k == "h2": para(blk[1], size=10, italic=True, first=Inches(0), sb=8, sa=2)
    elif k == "p": para(blk[1])
    elif k == "table": add_table(blk[1], blk[2], blk[3])
    elif k == "fig": add_figure(blk[1], blk[2])
    elif k == "refs":
        para("REFERENCES", size=10, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=12, sa=4)
        for i, ref in enumerate(blk[1], start=1):
            p = para("", size=8, first=Inches(0), sa=2)
            r = p.add_run(f"[{i}] {ref}"); r.font.size = Pt(8); r.font.name = "Times New Roman"

out = pathlib.Path("paper/IEEE-report.docx")
doc.save(out)
print("DOCX ok:", round(out.stat().st_size/1024,1), "KB")
