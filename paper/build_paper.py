import json, pathlib, html, subprocess, sys
B = json.loads(pathlib.Path("paper/blocks.json").read_text(encoding="utf-8"))
ROMAN = ["I","II","III","IV","V","VI","VII","VIII"]

# ---------------- HTML (IEEE two column) ----------------
tbl = fign = 0
body = []
for blk in B:
    kind = blk[0]
    if kind in ("title", "authors"): continue
    if kind == "abstract":
        body.append(f'<p class="abstract"><strong>Abstract&mdash;</strong>{html.escape(blk[1])}</p>')
    elif kind == "terms":
        body.append(f'<p class="terms">{html.escape(blk[1])}</p>')
    elif kind == "h1":
        body.append(f'<h1>{html.escape(blk[1].upper())}</h1>')
    elif kind == "h2":
        body.append(f'<h2>{html.escape(blk[1])}</h2>')
    elif kind == "p":
        body.append(f'<p>{html.escape(blk[1])}</p>')
    elif kind == "table":
        tbl += 1
        head = "".join(f"<th>{html.escape(h)}</th>" for h in blk[2])
        rows = "".join("<tr>" + "".join(f"<td>{html.escape(str(c))}</td>" for c in r) + "</tr>" for r in blk[3])
        body.append(f'<div class="block"><p class="cap">TABLE {ROMAN[tbl-1]}<br>{html.escape(blk[1])}</p>'
                    f'<table><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>')
    elif kind == "fig":
        fign += 1
        src = blk[1].replace("\\", "/")
        body.append(f'<div class="block"><img src="file:///E:/HKMU/comp3500sef/project_election/{src}" alt="">'
                    f'<p class="cap">Fig. {fign}. {html.escape(blk[2])}</p></div>')
    elif kind == "refs":
        body.append('<h1>REFERENCES</h1><ol class="refs">' + "".join(f"<li>{html.escape(r)}</li>" for r in blk[1]) + "</ol>")

title = next(b[1] for b in B if b[0] == "title")
authors = next(b[1] for b in B if b[0] == "authors")
author_html = "".join(
    f'<p class="a1">{html.escape(n)}</p>' + (f'<p class="a2">{html.escape(x)}</p>' if x else "") + (f'<p class="a3">{html.escape(y)}</p>' if y else "")
    for n, x, y in authors)

page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>{html.escape(title)}</title>
<style>
  @page {{ size: 8.5in 11in; margin: 0.75in 0.75in 0.85in; }}
  body {{ font-family: "Times New Roman", Times, serif; font-size: 10pt; line-height: 1.16; color: #000; margin: 0; }}
  .title {{ font-size: 22pt; text-align: center; margin: 0 0 10pt; line-height: 1.12; }}
  .a1 {{ text-align: center; font-size: 11pt; margin: 2pt 0 0; }}
  .a2 {{ text-align: center; font-size: 10pt; margin: 1pt 0 0; }}
  .a3 {{ text-align: center; font-size: 10pt; font-style: italic; margin: 1pt 0 10pt; }}
  .body {{ column-count: 2; column-gap: 0.25in; }}
  p {{ margin: 0; text-align: justify; text-indent: 0.2in; }}
  p.abstract {{ font-size: 9pt; font-weight: bold; text-indent: 0; margin: 0 0 6pt; }}
  p.terms {{ font-size: 9pt; font-style: italic; text-indent: 0; margin: 0 0 8pt; }}
  h1 {{ font-size: 10pt; font-variant: small-caps; text-align: center; margin: 11pt 0 4pt; font-weight: normal; break-after: avoid; }}
  h2 {{ font-size: 10pt; font-style: italic; font-weight: normal; margin: 8pt 0 2pt; break-after: avoid; }}
  .block {{ break-inside: avoid; margin: 4pt 0 8pt; }}
  p.cap {{ font-size: 8pt; text-align: center; text-indent: 0; margin: 2pt 0 4pt; }}
  table {{ border-collapse: collapse; width: 100%; font-size: 8pt; }}
  th, td {{ border: 0.5pt solid #000; padding: 1.6pt 3pt; vertical-align: top; }}
  th {{ font-weight: bold; text-align: center; }}
  img {{ width: 100%; display: block; }}
  ol.refs {{ font-size: 8pt; margin: 2pt 0 0 14pt; padding: 0; }}
  ol.refs li {{ margin: 0 0 2pt; text-align: justify; }}
</style></head><body>
<p class="title">{html.escape(title)}</p>
{author_html}
<div class="body">
{chr(10).join(body)}
</div>
</body></html>"""
pathlib.Path("paper/IEEE-report.html").write_text(page, encoding="utf-8")
print("HTML ok")

# ------------------------------- WORD AUDIT (the 1,000-word limit, excluding title and references)
def _words(value):
    return len(str(value).split())

_prose = _tables = _heads = _caps = 0
for _blk in B:
    _k = _blk[0]
    if _k in ("title", "authors", "refs"):
        continue
    if _k == "table":
        _tables += _words(_blk[1]) + sum(_words(" ".join(map(str, _r))) for _r in _blk[3]) + sum(_words(h) for h in _blk[2])
    elif _k == "fig":
        _caps += _words(_blk[2]) + 1
    elif _k in ("h1", "h2"):
        _heads += _words(_blk[1])
    else:
        _prose += _words(_blk[1])
print(f"WORD AUDIT  prose {_prose} | headings {_heads} | table {_tables} | caption {_caps}")
print(f"WORD AUDIT  total excluding title/authors/references: {_prose + _heads + _tables + _caps}  (limit 1000)")

# ---------------- DOCX via the dedicated builder ----------------
subprocess.run([sys.executable, "paper/build_docx.py"], check=True)
