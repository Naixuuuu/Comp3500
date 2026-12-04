import json, pathlib, re
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

B = json.loads(pathlib.Path("paper/blocks.json").read_text(encoding="utf-8"))
ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX","X"]

doc = Document()
s1 = doc.sections[0]
s1.page_width, s1.page_height = Inches(8.5), Inches(11)
s1.left_margin = s1.right_margin = Inches(0.75)
s1.top_margin, s1.bottom_margin = Inches(0.75), Inches(0.95)

style = doc.styles["Normal"]
style.font.name = "Times New Roman"; style.font.size = Pt(11)
style.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
pf = style.paragraph_format
pf.space_before = Pt(0); pf.space_after = Pt(0); pf.line_spacing = 1.05
pf.first_line_indent = Inches(0.22); pf.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

def set_cols(section, num):
    sectPr = section._sectPr
    cols = sectPr.find(qn("w:cols"))
    if cols is None:
        cols = OxmlElement("w:cols"); sectPr.append(cols)
    cols.set(qn("w:num"), str(num)); cols.set(qn("w:space"), "400")

def para(text="", size=11, bold=False, italic=False, align=None, first=None, sb=0, sa=0):
    p = doc.add_paragraph()
    if align is not None: p.alignment = align
    p.paragraph_format.first_line_indent = Inches(0.22) if first is None else first
    p.paragraph_format.space_before = Pt(sb); p.paragraph_format.space_after = Pt(sa)
    if text:
        r = p.add_run(text); r.font.size = Pt(size); r.bold = bold; r.italic = italic; r.font.name = "Times New Roman"
    return p

def add_hyperlink(paragraph, url, size=10):
    part = paragraph.part
    r_id = part.relate_to(url, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", is_external=True)
    link = OxmlElement("w:hyperlink"); link.set(qn("r:id"), r_id)
    run = OxmlElement("w:r"); rPr = OxmlElement("w:rPr")
    rFonts = OxmlElement("w:rFonts"); rFonts.set(qn("w:ascii"), "Times New Roman"); rFonts.set(qn("w:hAnsi"), "Times New Roman")
    sz = OxmlElement("w:sz"); sz.set(qn("w:val"), str(int(size * 2)))
    color = OxmlElement("w:color"); color.set(qn("w:val"), "0B3D66")
    u = OxmlElement("w:u"); u.set(qn("w:val"), "single")
    rPr.append(rFonts); rPr.append(sz); rPr.append(color); rPr.append(u); run.append(rPr)
    t = OxmlElement("w:t"); t.text = url; run.append(t); link.append(run); paragraph._p.append(link)

def rich_paragraph(text, size=11, bold=False, first=None, sa=0, sb=0, align=None, link_size=None):
    """a paragraph whose http(s) URLs become real hyperlinks"""
    p = para("", size=size, bold=bold, align=align, first=first, sa=sa, sb=sb)
    last = 0
    for m in re.finditer(r"https?://\S+", text):
        if m.start() > last:
            r = p.add_run(text[last:m.start()]); r.font.size = Pt(size); r.bold = bold; r.font.name = "Times New Roman"
        add_hyperlink(p, m.group(0), size=link_size or size)
        last = m.end()
    if last < len(text):
        r = p.add_run(text[last:]); r.font.size = Pt(size); r.bold = bold; r.font.name = "Times New Roman"
    return p

def cap(text, size=9):
    return para(text, size=size, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=3, sa=6)

counters = {"table": 0, "fig": 0}
def add_table(title, headers, rows):
    counters["table"] += 1
    cap(f"TABLE {ROMAN[counters['table']-1]}\n{title}")
    t = doc.add_table(rows=1, cols=len(headers)); t.style = "Table Grid"
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]; c.text = ""
        cp = c.paragraphs[0]; cp.paragraph_format.first_line_indent = Inches(0); cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = cp.add_run(h); r.bold = True; r.font.size = Pt(9); r.font.name = "Times New Roman"
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""
            cp = cells[i].paragraphs[0]; cp.paragraph_format.first_line_indent = Inches(0)
            r = cp.add_run(str(v)); r.font.size = Pt(9); r.font.name = "Times New Roman"
    para("", size=4, first=Inches(0), sa=5)

def add_figure(path, text, wide=False, medium=False):
    counters["fig"] += 1
    if wide:
        # a screenshot needs the full page width to stay legible: open a single-column
        # continuous section for it, then return to two columns
        doc.add_section(WD_SECTION.CONTINUOUS)
        set_cols(doc.sections[-1], 1)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Inches(0)
    p.paragraph_format.space_before = Pt(4)
    p.add_run().add_picture(path, width=Inches(5.6) if medium else (Inches(6.4) if wide else Inches(3.25)))
    cap(f"Fig. {counters['fig']}. {text}")
    if wide:
        doc.add_section(WD_SECTION.CONTINUOUS)
        set_cols(doc.sections[-1], 2)

# ---- title block
for blk in B:
    if blk[0] == "title":
        p_title = para("", size=22, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=8, sa=8)
        title_lines = blk[1].split(chr(10))
        for idx, line in enumerate(title_lines):
            r = p_title.add_run(line); r.font.size = Pt(22); r.font.name = "Times New Roman"
            if idx < len(title_lines) - 1:
                p_title.add_run().add_break()
        break
for blk in B:
    if blk[0] == "subtitle":
        para(blk[1], size=10.5, italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sa=10)
authors = next((b[1] for b in B if b[0] == "authors"), [])
def _wc(v): return len(str(v).split())
_c = 0
for _b in B:
    _k = _b[0]
    if _k == "h1" and str(_b[1]).strip().lower().startswith("appendix"):
        break
    if _k in ("title", "subtitle", "authors", "affiliation", "refs", "fig", "break"):
        continue
    if _k in ("h1", "h2"):
        _c += _wc(_b[1])
    elif _k == "table":
        _c += _wc(_b[1]) + sum(_wc(" ".join(map(str, _r))) for _r in _b[3]) + sum(_wc(h) for h in _b[2])
    else:
        _c += _wc(_b[1])
affiliation = next((b[1] for b in B if b[0] == "affiliation"), "").replace("{words}", str(_c))
if authors:
    p_names = para("", size=11, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=9, sa=0)
    for idx, row in enumerate(authors):
        if idx:
            r = p_names.add_run(", "); r.font.size = Pt(11); r.font.name = "Times New Roman"
        r = p_names.add_run(row[0].replace(" ", "\u00a0")); r.font.size = Pt(11); r.font.name = "Times New Roman"
        r = p_names.add_run(str(idx + 1)); r.font.size = Pt(7); r.font.superscript = True; r.font.name = "Times New Roman"
    p_ids = para("", size=7.5, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=2, sa=0)
    for idx, row in enumerate(authors):
        if idx:
            r = p_ids.add_run(" \u00b7 "); r.font.size = Pt(7.5); r.font.name = "Times New Roman"
        r = p_ids.add_run(str(idx + 1)); r.font.size = Pt(7); r.font.superscript = True; r.font.name = "Times New Roman"
        r = p_ids.add_run(row[1]); r.font.size = Pt(7.5); r.font.name = "Times New Roman"
if affiliation:
    para(affiliation, size=9.5, italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=6, sa=8)

doc.add_section(WD_SECTION.CONTINUOUS)
set_cols(doc.sections[-1], 2)

for blk in B:
    k = blk[0]
    if k in ("title", "subtitle", "authors", "affiliation"): continue
    if k == "abstract":
        abstract_lines = blk[1].split(chr(10))
        body_text = abstract_lines[0]
        p = para("", size=10, bold=True, first=Inches(0), sb=4, sa=2)
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        r = p.add_run("Abstract\u2014"); r.font.size = Pt(10); r.bold = True; r.font.name = "Times New Roman"
        url_match = re.search(r"https?://\S+", body_text)
        if url_match:
            before, url, after = body_text[:url_match.start()], url_match.group(0), body_text[url_match.end():]
            if before:
                r = p.add_run(before); r.font.size = Pt(10); r.bold = True; r.font.name = "Times New Roman"
            add_hyperlink(p, url, size=10)
            if after:
                r = p.add_run(after); r.font.size = Pt(10); r.bold = True; r.font.name = "Times New Roman"
        else:
            r = p.add_run(body_text); r.font.size = Pt(10); r.bold = True; r.font.name = "Times New Roman"
        # the repository line stands alone and left-aligned, so a long URL cannot stretch a justified line
        for extra in abstract_lines[1:]:
            p_link = para("", size=10, bold=True, first=Inches(0), sa=6)
            p_link.alignment = WD_ALIGN_PARAGRAPH.LEFT
            for part in re.split(r"(https?://\S+)", extra):
                if not part:
                    continue
                if part.startswith("http"):
                    add_hyperlink(p_link, part, size=10)
                else:
                    rr = p_link.add_run(part); rr.font.size = Pt(10); rr.bold = True; rr.font.name = "Times New Roman"

    elif k == "terms": para(blk[1], size=10, italic=True, first=Inches(0), sa=9)
    elif k == "h1":
        if (str(blk[1]).strip().lower().startswith("appendix")
                or (len(blk) > 2 and str(blk[2]) == "newpage")):
            doc.add_page_break()
        para(blk[1].upper(), size=11, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=13, sa=5)
    elif k == "h2": para(blk[1], size=11, italic=True, first=Inches(0), sb=9, sa=3)
    elif k == "p": rich_paragraph(blk[1], size=11, first=Inches(0.22), sa=2)
    elif k == "break": doc.add_page_break()
    elif k == "table": add_table(blk[1], blk[2], blk[3])
    elif k == "fig": add_figure(blk[1], blk[2], wide=(len(blk) > 3 and blk[3] == "wide"), medium=(len(blk) > 4 and blk[4] == "medium"))
    elif k == "refs":
        para("REFERENCES", size=11, align=WD_ALIGN_PARAGRAPH.CENTER, first=Inches(0), sb=13, sa=5)
        for i, ref in enumerate(blk[1], start=1):
            p = para("", size=9, first=Inches(0), sa=2)
            r = p.add_run(f"[{i}] {ref}"); r.font.size = Pt(9); r.font.name = "Times New Roman"

out = pathlib.Path("paper/IEEE-report.docx")
doc.save(out)
print("DOCX ok:", round(out.stat().st_size/1024,1), "KB |", counters["table"], "tables,", counters["fig"], "figures")
