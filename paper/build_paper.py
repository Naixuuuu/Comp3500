import json, pathlib, html, re, sys
B = json.loads(pathlib.Path("paper/blocks.json").read_text(encoding="utf-8"))
ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX","X"]

def linkify(text):
    return re.sub(r"https?://\S+", lambda m: f'<a href="{m.group(0)}">{m.group(0)}</a>', html.escape(text))

tbl = fign = 0
body = []
tail = []
in_appendix = False

# group consecutive figures so two share one full-width band (a band per figure leaves half-empty pages)
groups = []
i = 0
while i < len(B):
    if B[i][0] == "fig":
        run = []
        while i < len(B) and B[i][0] == "fig":
            run.append(B[i]); i += 1
        for j in range(0, len(run), 2):
            groups.append(("figs", run[j:j + 2]))
    else:
        groups.append(("block", B[i])); i += 1

for kind, payload in groups:
    blk = payload
    k = 'figs' if kind == 'figs' else blk[0]
    if k == "h1" and str(blk[1]).strip().lower().startswith("appendix"):
        in_appendix = True
    target = tail if in_appendix else body
    if k in ("title", "subtitle", "authors", "affiliation"): continue
    if k == "abstract":
        lines = blk[1].split(chr(10))
        target.append(f'<p class="abstract"><strong>Abstract&mdash;</strong>{linkify(lines[0])}</p>')
        for extra in lines[1:]:
            target.append(f'<p class="abstract repo">{linkify(extra)}</p>')
    elif k == "terms":
        target.append(f'<p class="terms">{html.escape(blk[1])}</p>')
    elif k == "h1":
        forced = (str(blk[1]).strip().lower().startswith("appendix")
                  or (len(blk) > 2 and str(blk[2]) == "newpage"))
        cls = ' class="newpage"' if forced else ""
        target.append(f'<h1{cls}>{html.escape(blk[1].upper())}</h1>')
    elif k == "h2":
        target.append(f'<h2>{html.escape(blk[1])}</h2>')
    elif k == "p":
        target.append(f'<p>{linkify(blk[1])}</p>')
    elif k == "table":
        tbl += 1
        head = "".join(f"<th>{html.escape(h)}</th>" for h in blk[2])
        rows = "".join("<tr>" + "".join(f"<td>{html.escape(str(c))}</td>" for c in r) + "</tr>" for r in blk[3])
        body.append(f'<div class="block"><p class="cap">TABLE {ROMAN[tbl-1]}<br>{html.escape(blk[1])}</p>'
                    f'<table><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>')
    elif kind == "figs":
        for fig in payload:
            fign += 1
            src = fig[1].replace("\\", "/")
            wide = len(fig) > 3 and fig[3] == "wide"
            tall = len(fig) > 4 and fig[4] == "tall"
            medium = len(fig) > 4 and fig[4] == "medium"
            cls = "figwide" if wide else "block"
            if tall:
                cls += " figtall"
            if medium:
                cls += " figmedium"
            target.append(f'<div class="{cls}"><img src="file:///E:/HKMU/comp3500sef/project_election/{src}" alt="">'
                        f'<p class="cap fig">Fig. {fign}. {html.escape(fig[2])}</p></div>')
    elif k == "break":
        body.append("</div>")
        body.append('<div class="body" style="break-before: page; page-break-before: always;">')
    elif k == "refs":
        target.append('<h1>REFERENCES</h1><ol class="refs">' + "".join(f"<li>{linkify(r)}</li>" for r in blk[1]) + "</ol>")

title = next(b[1] for b in B if b[0] == "title")
subtitle = next((b[1] for b in B if b[0] == "subtitle"), "")
title_html = "<br>".join(html.escape(line) for line in title.split(chr(10)))
subtitle_html = (f'<p class="titlesub">&mdash; {html.escape(subtitle)} &mdash;</p>' if subtitle else "")
authors = next(b[1] for b in B if b[0] == "authors")
def _nb(text):
    return html.escape(text).replace(" ", "&nbsp;")

author_html = '<p class="authors">' + ", ".join(
    f'{_nb(row[0])}<sup>{idx + 1}</sup>' for idx, row in enumerate(authors)) + "</p>"
muid_html = ('<p class="muids">' + " &middot; ".join(
    f'<sup>{idx + 1}</sup>{row[1]}' for idx, row in enumerate(authors)) + "</p>") if authors else ""
affiliation = next((b[1] for b in B if b[0] == "affiliation"), "")
affil_html = f'<p class="affil">{html.escape(affiliation)}</p>' if affiliation else ""

page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>{html.escape(title)}</title>
<style>
  @page {{ size: 8.5in 11in; margin: 0.75in 0.75in 0.85in; }}
  body {{ font-family: "Times New Roman", Times, serif; font-size: 11pt; line-height: 1.2; color: #000; margin: 0; }}
  .title {{ font-size: 22pt; text-align: center; margin: 0 0 10pt; line-height: 1.15; }}
  .titlesub {{ text-align: center; font-size: 10.5pt; font-style: italic; color: #3b4a5a; margin: 2pt 0 0; text-indent: 0; }}
  .authors {{ text-align: center; font-size: 11pt; margin: 9pt 0 0; text-indent: 0; line-height: 1.35; }}
  .authors sup {{ font-size: 7pt; vertical-align: super; line-height: 0; }}
  .muids {{ text-align: center; font-size: 7.5pt; margin: 3pt 0 0; text-indent: 0; }}
  .affil {{ text-align: center; font-size: 9.5pt; font-style: italic; margin: 4pt 0 8pt; text-indent: 0; }}
  .a2 {{ text-align: center; font-size: 11pt; margin: 2pt 0 0; }}
  .a3 {{ text-align: center; font-size: 11pt; font-style: italic; margin: 2pt 0 10pt; }}
  .body {{ column-count: 2; column-gap: 0.28in; }}
  p {{ margin: 0 0 2pt; text-align: justify; text-indent: 0.22in; }}
  p.abstract {{ font-size: 10pt; font-weight: bold; text-indent: 0; margin: 0 0 7pt; text-align: left; }}
  p.abstract.repo {{ text-align: left; margin-top: -3pt; }}
  p.terms {{ font-size: 10pt; font-style: italic; text-indent: 0; margin: 0 0 9pt; }}
  .newpage {{ break-before: page; page-break-before: always; margin-top: 0; }}
  h1 {{ font-size: 11pt; font-variant: small-caps; text-align: center; margin: 12pt 0 5pt; font-weight: normal; break-after: avoid; }}
  h2 {{ font-size: 11pt; font-style: italic; font-weight: normal; margin: 9pt 0 3pt; break-after: avoid; }}
  .block {{ break-inside: avoid; margin: 6pt 0 10pt; }}

  .block img {{ width: 100%; max-height: 2.1in; object-fit: contain; display: block; margin: 0 auto; }}
  .figwide {{ column-span: all; break-inside: avoid; margin: 6pt 0 8pt; text-align: center; }}
  .figwide img {{ width: auto; max-width: 100%; max-height: 3.3in; display: block; margin: 0 auto; }}
  .figwide.figtall img {{ max-height: 7.7in; }}
  .figwide.figmedium img {{ max-height: 4.3in; }}

  p.cap {{ font-size: 9pt; text-align: center; text-indent: 0; margin: 3pt 0 0; line-height: 1.15; }}
  table {{ border-collapse: collapse; width: 100%; font-size: 9pt; margin-top: 3pt; }}
  th, td {{ border: 0.5pt solid #000; padding: 2pt 3.5pt; vertical-align: top; }}
  th {{ font-weight: bold; text-align: center; }}
  img {{ width: 100%; display: block; }}
  a {{ color: #0B3D66; text-decoration: none; white-space: nowrap; }}
  ol.refs {{ font-size: 8.5pt; margin: 2pt 0 0 15pt; padding: 0; }}
  ol.refs li {{ margin: 0 0 2.5pt; text-align: justify; }}
</style></head><body>
<p class="title">{title_html}</p>
{subtitle_html}
{author_html}
{muid_html}
{affil_html}
<div class="body">
{chr(10).join(body)}
</div>
{chr(10).join(tail)}
</body></html>"""
def _words(v): return len(str(v).split())
_p = _t = _h = _c = 0
for _b in B:
    _k = _b[0]
    if _k == "break":
        continue
    if _k == "h1" and str(_b[1]).strip().lower().startswith("appendix"):
        break   # the appendix is supplementary material, excluded like the references
    _k = _b[0]
    if _k in ("title", "subtitle", "authors", "affiliation", "refs"): continue
    if _k == "table":
        _t += _words(_b[1]) + sum(_words(" ".join(map(str, _r))) for _r in _b[3]) + sum(_words(h) for h in _b[2])
    elif _k == "fig": _c += _words(_b[2]) + 2   # counted for information only; captions do not count
    elif _k in ("h1", "h2"): _h += _words(_b[1])
    else: _p += _words(_b[1])
print(f"WORD AUDIT  prose {_p} | headings {_h} | tables {_t}  (captions {_c}, not counted)")
print(f"WORD AUDIT  counted total: {_p+_h+_t}  (limit 1000; title, authors, references, figure captions and appendix excluded)")
# the affiliation line states the body word count, so it is filled only once the count is known
page = page.replace("{words}", str(_p + _h + _t))
pathlib.Path("paper/IEEE-report.html").write_text(page, encoding="utf-8")
print("HTML ok")

import subprocess
subprocess.run([sys.executable, "paper/build_docx.py"], check=True)
