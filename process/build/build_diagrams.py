# -*- coding: utf-8 -*-
"""Generate the Sommerville model set for the voting system (8 figures).

Layout rules this file follows, learned from a first pass that clipped text:
  * every box is sized from its content, never guessed;
  * every figure carries a title drawn inside the canvas;
  * a label is offset from the line it labels, never on top of it;
  * a branch that leaves a decision always ends in a terminal;
  * a relationship that does not exist is shown as an absence, never as an arrow.

fig1 context · fig2 use case · fig3 sequence cast · fig4 sequence sign-in · fig5 class
fig6 state machine · fig7 activity · fig8 architecture
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "docs", "diagrams")
BUILD = os.path.join(ROOT, "_build")
HTML = os.path.join(BUILD, "diagrams.html")
PDF = os.path.join(BUILD, "diagrams.pdf")

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not os.path.exists(EDGE):
    EDGE = r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"

NAVY, BLUE, GOLD, GREEN, RED, PURPLE, GREY = (
    "#082a55", "#16497f", "#6b4200", "#0f5530", "#8a1c1c", "#4a2470", "#39445a")
LINE, INK = "#4e5a72", "#090d14"
F = 'font-family="Segoe UI, Arial, sans-serif"'


def tw(s, size):
    """Rough text width: good enough to size boxes without clipping."""
    return len(s) * size * 0.53


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def t(x, y, s, size=11, anchor="middle", w="400", c=INK, extra=""):
    size = max(size, 8.4)          # nothing below 8.4pt: it is unreadable at print size
    return (f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{w}" fill="{c}" {F} {extra}>{esc(s)}</text>')


def box(x, y, w, h, fill="#ffffff", stroke=BLUE, sw=1.6, rx=6, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="{sw}"{d}/>')


def ell(cx, cy, rx, ry, fill="#ffffff", stroke=BLUE, sw=1.5, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" '
            f'stroke="{stroke}" stroke-width="{sw}"{d}/>')


def line(pts, color=LINE, sw=1.4, dash="", head=None):
    p = " ".join(f"{a},{b}" for a, b in pts)
    d = f' stroke-dasharray="{dash}"' if dash else ""
    m = f' marker-end="url(#{head})"' if head else ""
    return f'<polyline points="{p}" fill="none" stroke="{color}" stroke-width="{sw}"{d}{m} stroke-linejoin="round"/>'


def wrap(s, width=18, maxlines=4):
    words, lines, cur = s.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 <= width:
            cur = (cur + " " + w).strip()
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines[:maxlines]


def head(w, h, title, sub=""):
    """Canvas + title + rule. Every figure gets one, so no figure can lose its title."""
    out = [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">',
           '<defs>'
           f'<marker id="arw" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
           f'<path d="M0,0 L9,4.5 L0,9 z" fill="{LINE}"/></marker>'
           f'<marker id="arwO" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">'
           f'<path d="M1,1 L9,5 L1,9" fill="none" stroke="{PURPLE}" stroke-width="1.5"/></marker>'
           f'<marker id="arwR" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
           f'<path d="M0,0 L9,4.5 L0,9 z" fill="{RED}"/></marker>'
           '</defs>',
           f'<rect x="0" y="0" width="{w}" height="{h}" fill="#ffffff"/>',
           t(30, 34, title, 14, "start", "700", NAVY)]
    if sub:
        out.append(t(30, 53, sub, 9.5, "start", "400", GREY))
    out.append(f'<line x1="30" y1="64" x2="{w-30}" y2="64" stroke="#b9c6da" stroke-width="1"/>')
    return out


def stick(x, y, label, sub=""):
    s = [f'<circle cx="{x}" cy="{y}" r="9" fill="none" stroke="{NAVY}" stroke-width="1.8"/>',
         f'<line x1="{x}" y1="{y+9}" x2="{x}" y2="{y+34}" stroke="{NAVY}" stroke-width="1.8"/>',
         f'<line x1="{x-15}" y1="{y+18}" x2="{x+15}" y2="{y+18}" stroke="{NAVY}" stroke-width="1.8"/>',
         f'<line x1="{x}" y1="{y+34}" x2="{x-13}" y2="{y+54}" stroke="{NAVY}" stroke-width="1.8"/>',
         f'<line x1="{x}" y1="{y+34}" x2="{x+13}" y2="{y+54}" stroke="{NAVY}" stroke-width="1.8"/>',
         t(x, y + 70, label, 11, "middle", "700", NAVY)]
    if sub:
        s.append(t(x, y + 85, sub, 8.8, "middle", "400", GREY))
    return "".join(s)


# ============================================================ 1 context
def fig_context():
    W, H = 900, 610
    s = head(W, H, "Figure 1 — Context model",
             "the system, the people who use it, and the one external service it reaches at release only")
    s.append(box(300, 130, 300, 230, fill="#e3eaf6", stroke=NAVY, sw=2.2, rx=10))
    s.append(t(450, 168, "Voting system", 15, "middle", "700", NAVY))
    s.append(t(450, 189, "Node.js + Express edge · one SQLite file", 9, "middle", "400", GREY))
    for i, ln in enumerate(["voting forms and options", "accounts and who-voted records",
                            "recorded ballots", "sign-in records and audit events"]):
        s.append(t(450, 226 + i * 21, ln, 10))
    s.append(t(450, 328, "one command serves the API and the client", 8.8, "middle", "400", GREY))

    s.append(stick(110, 190, "Administrator", "manages forms and accounts"))
    s.append(stick(790, 190, "Voter", "signs in, casts one ballot"))
    s.append(box(330, 470, 240, 54, fill="#faf0d8", stroke=GOLD, sw=1.8, dash="6,4"))
    s.append(t(450, 493, "Text-message service", 11, "middle", "700", "#5c4000"))
    s.append(t(450, 510, "release composition only", 8.8, "middle", "400", GREY))

    s.append(line([(152, 240), (296, 240)], LINE, 1.6, "", "arw"))
    s.append(t(224, 231, "administrator operations", 8.5, "middle", "400", GREY))
    s.append(line([(748, 240), (604, 240)], LINE, 1.6, "", "arw"))
    s.append(t(676, 231, "voter operations", 8.5, "middle", "400", GREY))
    s.append(line([(450, 360), (450, 468)], GOLD, 1.6, "6,4", "arw"))
    s.append(t(462, 420, "one delivery request per code", 8.5, "start", "400", "#5c4000"))

    s.append(t(30, H - 30, "Two people outside the system, and — at release only — one provider. "
                           "The store is inside: one file, written by the one process.", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 2 use case
def fig_usecase():
    """One column per actor, ordered from the relationships, with room for every line to be seen.

    Two constraints fought in earlier attempts: nine administrator use cases need tight vertical spacing
    to fit the boundary, and the adjacent ones in that column need a gap wide enough to route a line
    between them. The resolution is to stop routing between them: a relationship between two use cases in
    the same column leaves to the side, runs down, and comes back, so it needs no vertical gap at all.
    """
    W, H = 1340, 1060
    s = head(W, H, "Figure 2 — Use case model",
             "a column per actor, ordered so that each of the four relationships joins neighbours")

    BX, BY, BW, BH = 340, 148, 700, 826
    s.append(box(BX, BY, BW, BH, fill="#eaf0f8", stroke=NAVY, sw=2.2, rx=14))
    s.append(t(BX + 6, BY - 12, "Voting system", 13, "start", "700", NAVY))

    ADM_X, VOT_X = 478, 900
    RX, RY = 118, 38
    top, step = 282, 78

    admin = [("UC-13", "Administrator re-issues a sign-in code after a delivery failure"),
             ("UC-1", "Administrator signs in as administrator"),
             ("UC-2", "Administrator creates a voting form"),
             ("UC-4", "Administrator changes a voting form"),
             ("UC-5", "Administrator changes the countdown"),
             ("UC-3", "Administrator views voting forms"),
             ("UC-11", "View the live count"),
             ("UC-6", "Administrator deletes a voting form"),
             ("UC-7", "Administrator creates a voter account")]
    voter = [("UC-8", "Voter signs in", 282),
             ("UC-9", "View options, phase and countdown", 648),
             ("UC-10", "Cast a ballot", 762)]

    pos = {"UC-12": (690, 218)}

    def draw(uid, name, cx, cy, fill="#dde8f5", stroke=BLUE):
        s.append(ell(cx, cy, RX, RY, fill=fill, stroke=stroke, sw=1.7))
        s.append(t(cx, cy - 15, uid, 9.4, "middle", "700", PURPLE))
        for j, ln in enumerate(wrap(name, 24, 3)):
            s.append(t(cx, cy + 1 + j * 12, ln, 8.4, "middle", "400", INK))

    for i, (uid, name) in enumerate(admin):
        cy = top + i * step
        pos[uid] = (ADM_X, cy)
        draw(uid, name, ADM_X, cy)
    for uid, name, cy in voter:
        pos[uid] = (VOT_X, cy)
        draw(uid, name, VOT_X, cy)

    cx, cy = pos["UC-12"]
    draw("UC-12", "View the final count (any signed-in account)", cx, cy,
         fill="#e2f0e6", stroke=GREEN)

    ax, ay = 155, 648
    vx, vy = 1215, 700
    s.append(stick(ax, ay - 20, "Administrator"))
    s.append(stick(vx, vy - 20, "Voter"))

    for uid, _ in admin:
        tx, ty = pos[uid]
        s.append(line([(ax + 18, ay), (tx - RX * 0.92, ty + (ty - ay) * 0.05)], LINE, 1.5))

    lane1, lane2 = BY + 22, BY + 44
    s.append(line([(ax + 18, ay - 48), (ax + 18, lane1), (cx - RX, lane1), (cx - RX, cy - 8)], LINE, 1.5))
    s.append(line([(vx - 18, vy - 48), (vx - 18, lane2), (cx + RX, lane2), (cx + RX, cy - 8)], LINE, 1.5))
    s.append(f'<circle cx="{ax + 18}" cy="{lane1}" r="3.6" fill="{LINE}"/>')
    s.append(f'<circle cx="{vx - 18}" cy="{lane2}" r="3.6" fill="{LINE}"/>')
    s.append(t(ax + 30, lane1 - 8, "administrator", 8.4, "start", "400", "#39445a"))
    s.append(t(vx - 30, lane2 + 15, "voter", 8.4, "end", "400", "#39445a"))

    for uid, _, _ in voter:
        tx, ty = pos[uid]
        s.append(line([(vx - 18, vy), (tx + RX * 0.92, ty + (ty - vy) * 0.05)], LINE, 1.5))

    # ---- the four relationships
    def horiz(a, b, label):
        ax1, ay1 = pos[a]
        bx1, by1 = pos[b]
        s.append(line([(ax1 + RX, ay1), (bx1 - RX, by1)], PURPLE, 1.6, "6,4", "arwO"))
        s.append(t((ax1 + RX + bx1 - RX) / 2, ay1 - 11, label, 8.6, "middle", "700", PURPLE))

    def beside(a, b, label, side="right"):
        """A relationship between two use cases in the same column, routed outside the column."""
        ax1, ay1 = pos[a]
        bx1, by1 = pos[b]
        out = 40 if side == "right" else -40
        ey = ay1 + (RY if by1 > ay1 else -RY)
        ly = (ey + by1) / 2
        ex = ax1 + RX if side == "right" else ax1 - RX
        s.append(line([(ex, ay1), (ex + out, ay1), (ex + out, by1), (ex, by1)],
                      PURPLE, 1.6, "6,4"))
        s.append(t(ex + out + (10 if side == "right" else -10), (ay1 + by1) / 2 + 4, label, 8.6,
                   "start" if side == "right" else "end", "700", PURPLE))
        # arrowhead into the second ellipse
        if side == "right":
            s.append(f'<polygon points="{ex + 8},{by1} {ex + 20},{by1 - 5} {ex + 20},{by1 + 5}" fill="{PURPLE}"/>')
        else:
            s.append(f'<polygon points="{ex - 8},{by1} {ex - 20},{by1 - 5} {ex - 20},{by1 + 5}" fill="{PURPLE}"/>')

    horiz("UC-13", "UC-8", "«extend»")
    beside("UC-4", "UC-5", "«extend»")
    beside("UC-3", "UC-11", "«extend»")
    beside("UC-9", "UC-10", "«include»")

    ly = 1010
    s.append(t(60, ly, "LEGEND", 9.4, "start", "700", NAVY))
    items = ["stick figure — actor (two only)", "ellipse — use case", "rounded box — system boundary",
             "solid line, no head — association", "dashed + open head — «include» / «extend»"]
    for i, ln in enumerate(items):
        s.append(t(60 + i * 252, ly + 20, ln, 8.8, "start", "400", "#1c2739"))
    s.append(t(60, ly + 40, "Administrator 9 · Voter 3 · one shared = 13 use cases · 2 actors · 4 relationships",
               8.8, "start", "700", PURPLE))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 3 sequence: cast
def fig_seq_cast():
    W, H = 1120, 890
    s = head(W, H, "Figure 3 — Sequence: casting a ballot (UC-10)",
             "the sequence that decides the system: no pre-read, and the constraint is what refuses")
    parts = ["Browser\n(voter)", "HTTP edge\n(Express)", "Application\nservice", "Identity", "Domain", "Persistence\n(SQLite)"]
    xs = [100 + i * 180 for i in range(len(parts))]
    top = 96
    for p, x in zip(parts, xs):
        s.append(box(x - 74, top, 148, 42, fill="#dde8f5", stroke=BLUE, sw=1.5))
        for j, ln in enumerate(p.split("\n")):
            s.append(t(x, top + 18 + j * 13, ln, 9, "middle", "700", NAVY))
        s.append(line([(x, top + 42), (x, H - 92)], "#9aa9c0", 1.2, "4,4"))

    msgs = [
        (0, 1, "POST cast request  {option_refs}"),
        (1, 2, "validate shape · pass the sign-in reference"),
        (2, 3, "resolveRequester(opaque reference)"),
        (3, 2, "requester state (one snapshot)"),
        (2, 5, "BEGIN IMMEDIATE"),
        (2, 5, "read the voting form"),
        (5, 2, "form row (or absent)"),
        (2, 4, "phase(form, sampled instant)"),
        (4, 2, "form_not_open? form_closed?"),
        (2, 4, "validate the ballot's options"),
        (4, 2, "invalid_option? multiple_options?"),
        (2, 5, "INSERT account_right"),
        (5, 2, "duplicate → already_voted (rollback)"),
        (2, 5, "INSERT recorded_ballot"),
        (2, 5, "COMMIT"),
        (2, 1, "typed result: success or minted refusal"),
        (1, 0, "response: success or refusal code"),
    ]
    y = top + 74
    for a, b, label in msgs:
        x1, x2 = xs[a], xs[b]
        if a == b:
            s.append(line([(x1, y), (x1 + 46, y), (x1 + 46, y + 13), (x1, y + 13)], LINE, 1.2, "", "arw"))
            s.append(t(x1 + 58, y + 4, label, 8.2, "start", "400", "#1c2739"))
        else:
            s.append(line([(x1, y), (x2, y)], LINE, 1.3, "", "arw"))
            s.append(t((x1 + x2) / 2, y - 5, label, 8.2, "middle", "400", "#1c2739"))
        y += 39

    s.append(t(30, H - 58, "The deciding step is INSERT account_right (key: form + account): its uniqueness rejection IS the "
                           "already_voted path (ADR-003).", 9.2, "start", "700", RED))
    s.append(t(30, H - 40, "There is no pre-read. The form is read and the phase and option checks run inside the one "
                           "transaction; no refusal writes anything.", 9, "start", "400", GREY))
    s.append(t(30, H - 22, "The ballot insert follows the FR-36 insert in the same transaction and is never reached on a "
                           "duplicate.", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 4 sequence: sign-in
def fig_seq_signin():
    W, H = 1120, 740
    s = head(W, H, "Figure 4 — Sequence: voter sign-in (UC-8)",
             "where the honesty limit is visible in the mechanics rather than only in the prose")
    parts = ["Browser\n(voter)", "HTTP edge\n(Express)", "Identity", "Delivery\nadapter"]
    xs = [130 + i * 260 for i in range(len(parts))]
    top = 96
    for p, x in zip(parts, xs):
        s.append(box(x - 86, top, 172, 42, fill="#dde8f5", stroke=BLUE, sw=1.5))
        for j, ln in enumerate(p.split("\n")):
            s.append(t(x, top + 18 + j * 13, ln, 9, "middle", "700", NAVY))
        s.append(line([(x, top + 42), (x, H - 96)], "#9aa9c0", 1.2, "4,4"))

    msgs = [
        (0, 1, "POST sign-in start  {phone_number}"),
        (1, 2, "start voter sign-in for that number"),
        (2, 2, "look up the account · generate a code · store only a digest"),
        (2, 3, "deliver the code (simulated: returns it)"),
        (3, 2, "delivery outcome"),
        (2, 2, "record the audit event (generated / failed)"),
        (2, 1, "sign-in reference + masked phone (+ code, simulated only)"),
        (1, 0, "simulated: {masked_phone, sign_in_code}; release: {masked_phone}"),
        (0, 1, "POST sign-in complete  {code}"),
        (1, 2, "verify the code digest"),
        (2, 2, "consume the code · mark the sign-in completed"),
        (1, 0, "{signed_in: true}"),
    ]
    y = top + 72
    for a, b, label in msgs:
        x1, x2 = xs[a], xs[b]
        if a == b:
            s.append(line([(x1, y), (x1 + 52, y), (x1 + 52, y + 13), (x1, y + 13)], LINE, 1.2, "", "arw"))
            s.append(t(x1 + 64, y + 4, label, 8.2, "start", "400", "#1c2739"))
        else:
            s.append(line([(x1, y), (x2, y)], LINE, 1.3, "", "arw"))
            s.append(t((x1 + x2) / 2, y - 5, label, 8.2, "middle", "400", "#1c2739"))
        y += 39

    s.append(t(30, H - 60, "The phone is NOT verified: the code proves the code was typed correctly, not that the "
                           "number belongs to the voter (CR-10, requirements §4.2).", 9.2, "start", "700", RED))
    s.append(t(30, H - 42, "Delivery is simulated until release; the release response type has no field that could "
                           "carry a code to the screen (ADR-007).", 9, "start", "400", GREY))
    s.append(t(30, H - 24, "A delivery failure returns code_delivery_failed, records the event and can be re-issued "
                           "(FR-27); it is an error with a recorded event, not a silent success.", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 5 class
def fig_class():
    W, H = 1140, 820
    s = head(W, H, "Figure 5 — Class model: the persistent records",
             "the two privacy-critical records sit one above the other, and nothing joins them")

    def cls(x, y, w, name, attrs, note="", note_color=RED):
        top_h, row_h = 30, 16
        h = top_h + len(attrs) * row_h + 12 + (18 if note else 0)
        out = [box(x, y, w, h, fill="#ffffff", stroke=BLUE, sw=1.5, rx=4),
               f'<line x1="{x}" y1="{y+top_h}" x2="{x+w}" y2="{y+top_h}" stroke="{BLUE}" stroke-width="1.2"/>',
               t(x + w / 2, y + 20, name, 10, "middle", "700", NAVY)]
        for i, a in enumerate(attrs):
            out.append(t(x + 10, y + top_h + 15 + i * row_h, a, 8.3, "start", "400", "#1c2739"))
        if note:
            out.append(t(x + 10, y + top_h + 15 + len(attrs) * row_h, note, 7.6, "start", "400", note_color))
        return "".join(out), h

    y0 = 92
    C1X, C2X, C3X = 50, 430, 820
    CW = 270

    # row A
    _, h_vf = cls(C1X, y0, CW, "voting_form",
                  ["form_ref        (key)", "name", "opens_at  (instant)",
                   "closes_at (instant)"])
    s.append(cls(C1X, y0, CW, "voting_form",
                 ["form_ref        (key)", "name", "opens_at  (instant)",
                  "closes_at (instant)"])[0])
    _, h_rb = cls(C2X, y0, CW, "recorded_ballot",
                  ["form_ref + ballot_nonce  (key)", "option_ref → option",
                   "no account · no time · no order"],
                  note="key = form + random 128-bit nonce")
    s.append(cls(C2X, y0, CW, "recorded_ballot",
                 ["form_ref + ballot_nonce  (key)", "option_ref → option",
                  "no account · no time · no order"],
                 note="key = form + random 128-bit nonce")[0])
    s.append(cls(C3X, y0, CW, "sign_in",
                 ["sign_in_ref          (key)", "subject_kind / subject_ref",
                  "state", "code_digest · delivery_state"])[0])

    # row B — the two privacy-critical records, vertically adjacent
    yb = y0 + h_rb + 74
    s.append(cls(C1X, yb - 10, CW, "option",
                 ["option_ref          (key)", "form_ref  → voting_form",
                  "label", "position"])[0])
    _, h_ar = cls(C2X, yb, CW, "account_right   (FR-36)",
                  ["form_ref + account_ref  (key)", "no ballot · no time · no option"],
                  note="key = form + account")
    s.append(cls(C2X, yb, CW, "account_right   (FR-36)",
                 ["form_ref + account_ref  (key)", "no ballot · no time · no option"],
                 note="key = form + account")[0])
    s.append(cls(C3X, yb - 10, CW, "audit_event",
                 ["event_ref             (key)", "event_kind",
                  "sign_in_ref → sign_in", "account_ref → account",
                  "delivery_route", "code_value (simulated only)"])[0])

    # row C
    yc = yb + 150
    s.append(cls(C1X, yc, CW, "account",
                 ["account_ref      (key)", "name", "phone_number  UNIQUE"])[0])
    s.append(cls(C3X, yc, CW, "administrator_identity",
                 ["administrator_key    (key)", "credential_verifier (salted)"])[0])

    def assoc(pts, label="", lx=0, ly=0, color=LINE, anchor="middle"):
        out = line(pts, color, 1.3, "", "arw")
        if label:
            out += t(lx, ly, label, 7.8, anchor, "400", GREY)
        return out

    # voting_form 0..* option  (vertical, same column)
    s.append(assoc([(C1X + CW / 2, y0 + h_vf), (C1X + CW / 2, yb - 10)], "0..*",
                   C1X + CW / 2 + 8, (y0 + h_vf + yb - 10) / 2 + 4, anchor="start"))
    # voting_form 0..* recorded_ballot  (horizontal, same row)
    s.append(assoc([(C1X + CW, y0 + 50), (C2X, y0 + 50)], "0..*",
                   (C1X + CW + C2X) / 2, y0 + 42))
    # option 0..* recorded_ballot  (short diagonal)
    s.append(assoc([(C1X + CW, yb + 20), (C2X, y0 + h_rb - 6)], "0..*",
                   (C1X + CW + C2X) / 2 + 6, (yb + 20 + y0 + h_rb) / 2, anchor="start"))
    # sign_in 0..* audit_event  (vertical)
    s.append(assoc([(C3X + CW / 2, y0 + 118), (C3X + CW / 2, yb - 10)], "0..*",
                   C3X + CW / 2 + 8, (y0 + 118 + yb) / 2, anchor="start"))

    # ---------------- the absence, between the two privacy records
    gx = C2X + CW / 2
    gy1 = y0 + h_rb + 12
    gy2 = yb - 12
    s.append(line([(gx, gy1 + 6), (gx, gy2 - 6)], RED, 1.6, "4,5"))
    s.append(line([(gx - 14, (gy1 + gy2) / 2 - 14), (gx + 14, (gy1 + gy2) / 2 + 14)], RED, 2.6))
    s.append(line([(gx + 14, (gy1 + gy2) / 2 - 14), (gx - 14, (gy1 + gy2) / 2 + 14)], RED, 2.6))
    s.append(t(gx + 26, (gy1 + gy2) / 2 - 2, "no column joins these two", 8.2, "start", "700", RED))
    s.append(t(gx + 26, (gy1 + gy2) / 2 + 12, "records — FR-35, FR-36", 8.2, "start", "700", RED))

    # ---------------- every reference, tabulated (so no line has to cross the figure)
    ty = yc + 108
    s.append(box(50, ty, W - 100, 128, fill="#eaf0f8", stroke="#9aa9c0", sw=1.2, rx=8))
    s.append(t(64, ty + 22, "EVERY REFERENCE IN THE MODEL", 9.2, "start", "700", NAVY))
    left = [("option.form_ref", "→ voting_form.form_ref", "0..*"),
            ("recorded_ballot.form_ref", "→ voting_form.form_ref", "0..*"),
            ("recorded_ballot.(form_ref, option_ref)", "→ option.(form_ref, option_ref)", "0..*"),
            ("account_right.form_ref", "→ voting_form.form_ref", "0..*")]
    right = [("account_right.account_ref", "→ account.account_ref", "0..*"),
             ("audit_event.sign_in_ref", "→ sign_in.sign_in_ref", "0..*"),
             ("audit_event.account_ref", "→ account.account_ref", "0..*"),
             ("sign_in.subject_ref", "→ account or administrator (polymorphic, by kind)", "—")]
    for col, rows in ((60, left), (W // 2 + 10, right)):
        for i, (a, b, m) in enumerate(rows):
            yy = ty + 44 + i * 20
            s.append(t(col, yy, a, 7.9, "start", "400", "#1c2739"))
            s.append(t(col + 232, yy, b, 7.9, "start", "400", "#1c2739"))
            s.append(t(col + 470, yy, m, 7.9, "start", "700", GREY))
    s.append(t(64, ty + 118, "Drawn relationships are the ones inside a row or a column; the rest are listed above so "
                             "that no line has to cross the figure.", 7.8, "start", "400", GREY))

    for i, ln in enumerate([
            "The ballot carries no account value; the who-voted record carries no ballot value.",
            "Neither carries a time, a sequence, a counter or a transaction identifier.",
            "The two privacy-critical tables (recorded_ballot, account_right) are WITHOUT ROWID,",
            "so the engine adds no implicit ordinal to either of them."]):
        s.append(t(50, H - 66 + i * 17, ln, 8.8, "start", "700" if i == 0 else "400", RED if i == 0 else GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 6 state
def fig_state():
    W, H = 1140, 800
    s = head(W, H, "Figure 6 — State machine models",
             "one phase derived from the clock, two stored — a forbidden transition is marked, never arrowed")

    def sm(cx, cy, label, fill, stroke):
        rx = max(48, tw(label, 9) / 2 + 14)
        return ell(cx, cy, rx, 25, fill=fill, stroke=stroke) + t(cx, cy + 4, label, 9, "middle", "700", stroke)

    def forbidden(pts, label, lx, ly):
        """A transition that does not exist: dashed red, no arrowhead, a cross on the line."""
        out = line(pts, RED, 1.4, "5,4")
        mids = []
        for i in range(len(pts) - 1):
            mids.append(((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2))
        mx, my = mids[0]
        out += line([(mx - 7, my - 7), (mx + 7, my + 7)], RED, 2.4)
        out += line([(mx + 7, my - 7), (mx - 7, my + 7)], RED, 2.4)
        out += t(lx, ly, label, 8.2, "middle", "400", RED)
        return "".join(out)

    # ---------- band 1: form phase
    s.append(t(40, 108, "A voting form's phase — derived from the clock, never stored", 10.5, "start", "700", NAVY))
    s.append(f'<circle cx="60" cy="180" r="8" fill="{NAVY}"/>')
    s.append(line([(70, 180), (104, 180)], LINE, 1.4, "", "arw"))
    s.append(sm(180, 180, "not_open", "#dde8f5", BLUE))
    s.append(sm(400, 180, "open", "#dcefe2", GREEN))
    s.append(sm(610, 180, "closed", "#faedcf", "#5c4000"))
    s.append(line([(240, 180), (338, 180)], LINE, 1.4, "", "arw"))
    s.append(t(289, 170, "clock reaches opens_at", 8, "middle", "400", GREY))
    s.append(line([(454, 180), (548, 180)], LINE, 1.4, "", "arw"))
    s.append(t(501, 170, "clock reaches closes_at", 8, "middle", "400", GREY))
    s.append(forbidden([(610, 212), (400, 212), (400, 206)], "a closed form cannot be reopened (FR-22)", 505, 236))

    # ---------- band 2: sign-in record (stored)
    s.append(t(40, 310, "A sign-in record's state — stored, and forced by a CHECK", 10.5, "start", "700", NAVY))
    s.append(f'<circle cx="60" cy="402" r="8" fill="{NAVY}"/>')
    s.append(line([(70, 402), (104, 402)], LINE, 1.4, "", "arw"))
    s.append(sm(180, 402, "started", "#e3eaf6", GREY))
    s.append(sm(400, 402, "completed", "#dcefe2", GREEN))
    s.append(line([(240, 402), (338, 402)], LINE, 1.4, "", "arw"))
    s.append(t(289, 392, "correct code · code consumed", 8, "middle", "400", GREY))
    # re-issue is an ALLOWED self-transition on "started": a normal loop, not a forbidden one
    s.append(line([(188, 427), (188, 472), (252, 472), (252, 427)], BLUE, 1.4, "", "arw"))
    s.append(t(220, 488, "re-issue replaces the pending code", 8.2, "middle", "400", GREY))
    # a completed sign-in cannot go back to started
    s.append(forbidden([(400, 377), (400, 354), (188, 354), (188, 377)],
                       "a completed sign-in cannot return to started", 294, 344))

    # ---------- band 3: the FR-36 row (stored as existence, insert-only)
    s.append(t(650, 310, "An account's ballot right on one form — the FR-36 record's existence, insert-only",
               10.5, "start", "700", NAVY))
    s.append(sm(730, 402, "no row", "#dde8f5", BLUE))
    s.append(sm(930, 402, "row present", "#f7dede", RED))
    s.append(line([(790, 402), (864, 402)], LINE, 1.4, "", "arw"))
    s.append(t(827, 392, "INSERT (form, account)", 8, "middle", "400", GREY))
    s.append(forbidden([(930, 428), (930, 470), (730, 470), (730, 428)],
                       "row cannot be updated or deleted (append-only)", 830, 488))

    s.append(t(40, H - 96, "The phase is a function of the clock evaluated at the moment of every decision: there is "
                           "no stored phase to fall out of step.", 9.2, "start", "700", NAVY))
    s.append(t(40, H - 78, "The sign-in state is stored and forced by a CHECK; the FR-36 record is an insert-only "
                           "row, not an available/consumed column.", 9, "start", "400", GREY))
    s.append(t(40, H - 60, "The design explicitly forbids three transitions: closed → open (FR-22), completed → started (ADR-010), and "
                           "deleting or updating the FR-36 row.", 9, "start", "400", GREY))
    s.append(t(40, H - 42, "The cast phase refusals are form_not_open and form_closed; the FR-36 insert's unique "
                           "rejection is already_voted. A direct not_open → closed step can occur when the closing "
                           "instant is at or before the opening instant (G-6).", 8.6, "start", "400", GREY))
    s.append(t(40, H - 24, "The closed → open prohibition holds only while the release clock is monotonic; a backward "
                           "clock is accepted limitation T-17 (ADR-008 amendment).", 8.8, "start", "700", RED))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 7 activity
def fig_activity():
    W, H = 1180, 1100
    s = head(W, H, "Figure 7 — Activity model: casting a ballot",
             "the ordered refusal list of the cast operation, condition by condition; the insert's unique rejection is already_voted")
    cx = 520
    RX = 250          # half-width of a decision diamond
    LBOX = (40, 210)  # left refusal terminal (x, width)
    RBOX = (860, 210)  # right refusal terminal (x, width)

    def act(y, label, fill="#dde8f5", stroke=BLUE):
        w = max(360, tw(label, 9.5) + 70)
        return (box(cx - w / 2, y, w, 42, fill=fill, stroke=stroke, sw=1.5, rx=21)
                + t(cx, y + 26, label, 9.5, "middle", "400", INK))

    def dia(y, label):
        return (f'<polygon points="{cx},{y} {cx + RX},{y + 38} {cx},{y + 76} {cx - RX},{y + 38}" '
                f'fill="#faedcf" stroke="{GOLD}" stroke-width="1.5"/>'
                + t(cx, y + 42, label, 8.8, "middle", "400", "#3f330f"))

    def refuse(y, text, side="right", verdict=""):
        out = []
        if side == "right":
            out.append(line([(cx + RX, y), (RBOX[0], y)], LINE, 1.4, "", "arw"))
            out.append(box(RBOX[0], y - 17, RBOX[1], 34, fill="#f7dede", stroke=RED, sw=1.4, rx=6))
            out.append(t(RBOX[0] + RBOX[1] / 2, y + 4, text, 8.4, "middle", "400", RED))
            if verdict:
                out.append(t(cx + RX + 26, y - 8, verdict, 8.4, "start", "700", RED))
        else:
            out.append(line([(cx - RX, y), (LBOX[0] + LBOX[1], y)], LINE, 1.4, "", "arw"))
            out.append(box(LBOX[0], y - 17, LBOX[1], 34, fill="#f7dede", stroke=RED, sw=1.4, rx=6))
            out.append(t(LBOX[0] + LBOX[1] / 2, y + 4, text, 8.4, "middle", "400", RED))
            if verdict:
                out.append(t(cx - RX - 26, y - 8, verdict, 8.4, "end", "700", RED))
        return "".join(out)

    def down(y1, y2, label=""):
        out = line([(cx, y1), (cx, y2)], LINE, 1.4, "", "arw")
        if label:
            out += t(cx + 12, (y1 + y2) / 2 + 2, label, 8.4, "start", "700", "#1c2739")
        return out

    s.append(f'<circle cx="{cx}" cy="100" r="9" fill="{NAVY}"/>')
    s.append(down(109, 132))
    s.append(act(132, "Voter requests to cast a ballot on a form, naming an option"))
    s.append(down(174, 198))

    # The ordered rejection list of docs/04-architecture.md §3.6.
    s.append(dia(198, "a completed voter sign-in on an account?"))
    s.append(refuse(236, "not_signed_in", "right", "no"))
    s.append(down(274, 300, "yes"))
    s.append(dia(300, "the voting form exists?"))
    s.append(refuse(338, "form_not_found", "left", "no"))
    s.append(down(376, 402, "yes"))
    s.append(dia(402, "now is before the opening instant?"))
    s.append(refuse(440, "form_not_open", "right", "yes"))
    s.append(down(478, 504, "no"))
    s.append(dia(504, "now is at or after the closing instant?"))
    s.append(refuse(542, "form_closed", "right", "yes"))
    s.append(down(580, 606, "no"))
    s.append(dia(606, "the ballot names at least one option, all from this form?"))
    s.append(refuse(644, "invalid_option", "left", "no"))
    s.append(down(682, 708, "yes"))
    s.append(dia(708, "more than one option named?"))
    s.append(refuse(746, "multiple_options", "right", "yes"))
    s.append(down(784, 812, "no"))
    s.append(act(812, "One transaction: INSERT the FR-36 record (form, account) first", fill="#dcefe2", stroke=GREEN))
    s.append(down(854, 860))
    s.append(dia(860, "did the unique constraint reject the insert?"))
    s.append(refuse(898, "already_voted", "left", "yes"))
    s.append(down(936, 964, "no"))
    s.append(act(964, "INSERT recorded_ballot (form, nonce, option); COMMIT", fill="#dcefe2", stroke=GREEN))
    s.append(down(1006, 1026))
    s.append(f'<circle cx="{cx}" cy="1036" r="11" fill="none" stroke="{NAVY}" stroke-width="1.8"/>')
    s.append(f'<circle cx="{cx}" cy="1036" r="6" fill="{NAVY}"/>')

    s.append(t(40, H - 46, "The decisions are the specification's refusal order: not_signed_in → form_not_found → "
                           "form_not_open → form_closed → invalid_option → multiple_options → already_voted.", 8.8, "start", "700", RED))
    s.append(t(40, H - 28, "There is no pre-read of the FR-36 record: already_voted comes from the insert's unique "
                           "rejection, and the ballot insert follows the right insert in the same transaction.", 8.8, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 8 architecture
def fig_arch():
    """Three columns, and no part sits under a part it does not depend on.

    Earlier layouts had Domain directly under Views, which reads as nesting. Here Domain is alone in the
    middle column: Application services, Identity and Persistence can import it without a line crossing the
    figure, and the only vertical pair in that column is Ports and adapters -> Domain, which is the direction
    docs/04 §2.3 permits. Views sits alone in the third column, so nothing reads as being under it.
    """
    W, H = 1260, 880
    s = head(W, H, "Figure 8 — Architecture: the eight parts and every permitted import",
             "an arrow means 'may import'. Columns group parts; they do not nest them.")

    C1, C2, C3, CW = 80, 480, 880, 300
    r0, r1, r2, r3 = 134, 254, 394, 534

    def part(x, y, w, title, sub, fill, stroke):
        return (box(x, y, w, 76, fill=fill, stroke=stroke, sw=1.8, rx=8)
                + t(x + w / 2, y + 30, title, 11.5, "middle", "700", NAVY)
                + t(x + w / 2, y + 52, sub, 8.4, "middle", "400", "#39445a"))

    s.append(part(C1, r0, W - 2 * C1, "HTTP edge",
                  "owns Express: the application, the route table, transport middleware, the per-operation handler",
                  "#dde8f5", BLUE))
    s.append(part(C1, r1, CW, "Application services", "one transaction per write · the ordered rules", "#e3eaf6", PURPLE))
    s.append(part(C2, r1, CW, "Domain", "pure rules · phase · refusal minting · masked phone", "#dcefe2", GREEN))
    s.append(part(C3, r1, CW, "Views", "maps a result to a status and a body", "#dde8f5", BLUE))
    s.append(part(C1, r2, CW, "Identity", "sign-in state · the first refusal condition", "#e3eaf6", PURPLE))
    s.append(part(C2, r2, CW, "Ports and adapters", "clock · random · delivery · credentials", "#f7dede", RED))
    s.append(part(C1, r3, CW, "Persistence", "records · constraints · transactions", "#faedcf", GOLD))

    def arrow(pts):
        return line(pts, LINE, 1.6, "", "arw")

    # HTTP edge -> application services, -> views (straight down), -> identity (down the left margin)
    s.append(arrow([(C1 + CW / 2, r0 + 76), (C1 + CW / 2, r1)]))
    s.append(arrow([(C3 + CW / 2, r0 + 76), (C3 + CW / 2, r1)]))
    s.append(arrow([(C1 + 26, r0 + 38), (46, r0 + 38), (46, r2 + 38), (C1, r2 + 38)]))

    # application services -> identity, -> domain, -> persistence, -> ports
    s.append(arrow([(C1 + CW / 2, r1 + 76), (C1 + CW / 2, r2)]))
    s.append(arrow([(C1 + CW, r1 + 24), (C2, r1 + 24)]))
    s.append(arrow([(C1 + CW - 24, r1 + 76), (C1 + CW - 24, r3 + 24), (C1 + CW, r3 + 24)]))
    s.append(arrow([(C1 + CW, r1 + 58), (C1 + CW + 22, r1 + 58), (C1 + CW + 22, r2 + 58), (C2, r2 + 58)]))

    # identity -> domain, -> ports, -> persistence
    s.append(arrow([(C1 + CW, r2 + 20), (C2, r1 + 66)]))
    s.append(arrow([(C1 + CW, r2 + 40), (C2, r2 + 40)]))
    s.append(arrow([(C1 + CW / 2 + 50, r2 + 76), (C1 + CW / 2 + 50, r3)]))

    # persistence -> domain (domain value types, which is why the line runs up the gutter)
    s.append(arrow([(C1 + CW, r3 + 20), (C1 + CW + 46, r3 + 20), (C1 + CW + 46, r1 + 66), (C2, r1 + 66)]))

    # ports and adapters -> domain: the permitted vertical pair
    s.append(arrow([(C2 + CW / 2, r2), (C2 + CW / 2, r1 + 76)]))

    px, py, pw, ph = 30, 84, W - 60, r3 + 76 - r0 + 94
    s.append(box(px, py, pw, ph, fill="none", stroke=GREY, sw=2, rx=14, dash="10,6"))
    s.append(t(px + 18, py + 24, "COMPOSITION ROOT", 10.5, "start", "700", GREY))
    s.append(t(px + 18, py + 42, "may import every part inside this frame and nothing outside it: wiring, capability "
                                "distribution and start-up only - and not Express", 8.6, "start", "400", "#39445a"))

    py2 = 690
    s.append(box(60, py2, W - 120, 96, fill="#eaf0f8", stroke="#9aa9c0", sw=1.3, rx=8))
    s.append(t(78, py2 + 24, "THE THREE BOUNDARIES AND WHAT ENFORCES EACH", 9.4, "start", "700", NAVY))
    rowdata = [("B-1a", "data access is confined to identity, services and persistence", "TST-38 Check A"),
               ("B-1b", "every refusal in a response was minted by a rule part", "TST-38 Check B"),
               ("B-2", "Express appears only in the edge; no layer below knows HTTP", "TST-38 Check A")]
    for i, (b, text, chk) in enumerate(rowdata):
        yy = py2 + 46 + i * 18
        s.append(t(78, yy, b, 8.8, "start", "700", PURPLE))
        s.append(t(132, yy, text, 8.8, "start", "400", "#1c2739"))
        s.append(t(W - 82, yy, chk, 8.8, "end", "400", "#39445a"))

    s.append(t(60, py2 + 118, "Thirteen permitted imports, all drawn. Views and Domain have no outgoing arrow: "
                              "docs/04 §2.3 forbids both from importing anything project-specific.",
               8.8, "start", "400", "#39445a"))
    s.append(t(60, py2 + 136, "A check that cannot fail is not a check: each boundary has a recorded negative run.",
               9, "start", "700", RED))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 9 entity-relationship
def fig_er():
    W, H = 1240, 900
    s = head(W, H, "Figure 9 — Entity-relationship model of the stored database",
             "the schema as an ER diagram: entities, keys, cardinalities — and the relationships that do not exist")

    def ent(x, y, w, name, attrs, fill="#ffffff", stroke=BLUE):
        top_h, row_h = 30, 17
        h = top_h + len(attrs) * row_h + 10
        out = [box(x, y, w, h, fill=fill, stroke=stroke, sw=1.6, rx=4),
               f'<line x1="{x}" y1="{y+top_h}" x2="{x+w}" y2="{y+top_h}" stroke="{stroke}" stroke-width="1.2"/>',
               t(x + w / 2, y + 20, name, 10.5, "middle", "700", NAVY)]
        for i, a in enumerate(attrs):
            out.append(t(x + 10, y + top_h + 16 + i * row_h, a, 8.4, "start", "400", "#1c2739"))
        return "".join(out), h

    def foot(x, y, d):
        """crow's foot at the many end"""
        if d == "right":
            return (line([(x - 14, y - 9), (x, y)], LINE, 1.5) + line([(x - 14, y), (x, y)], LINE, 1.5)
                    + line([(x - 14, y + 9), (x, y)], LINE, 1.5))
        if d == "left":
            return (line([(x + 14, y - 9), (x, y)], LINE, 1.5) + line([(x + 14, y), (x, y)], LINE, 1.5)
                    + line([(x + 14, y + 9), (x, y)], LINE, 1.5))
        if d == "down":
            return (line([(x - 9, y - 14), (x, y)], LINE, 1.5) + line([(x, y - 14), (x, y)], LINE, 1.5)
                    + line([(x + 9, y - 14), (x, y)], LINE, 1.5))
        return (line([(x - 9, y + 14), (x, y)], LINE, 1.5) + line([(x, y + 14), (x, y)], LINE, 1.5)
                + line([(x + 9, y + 14), (x, y)], LINE, 1.5))

    def one(x, y, d):
        """the '1' end: a short bar"""
        if d in ("right", "left"):
            return line([(x, y - 8), (x, y + 8)], LINE, 1.8)
        return line([(x - 8, y), (x + 8, y)], LINE, 1.8)

    CW = 300
    C1, C2, C3 = 70, 460, 880
    r1, r2, r3 = 104, 290, 470

    _, h_vf = ent(C1, r1, CW, "voting_form",
                  ["form_ref        PK", "name", "opens_at  (instant)", "closes_at (instant)"])
    s.append(ent(C1, r1, CW, "voting_form",
                 ["form_ref        PK", "name", "opens_at  (instant)", "closes_at (instant)"])[0])
    _, h_opt = ent(C1, r2, CW, "option",
                   ["option_ref      PK", "form_ref   FK → voting_form", "label", "position"])
    s.append(ent(C1, r2, CW, "option",
                 ["option_ref      PK", "form_ref   FK → voting_form", "label", "position"])[0])
    s.append(ent(C1, r3, CW, "account",
                 ["account_ref     PK", "name", "phone_number  UNIQUE"])[0])

    _, h_rb = ent(C2, r1, CW, "recorded_ballot",
                  ["form_ref + ballot_nonce  PK", "option_ref  FK → option", "— no account column —",
                   "— no time · no sequence —"], fill="#e8eaf3", stroke=GOLD)
    s.append(ent(C2, r1, CW, "recorded_ballot",
                 ["form_ref + ballot_nonce  PK", "option_ref  FK → option", "— no account column —",
                  "— no time · no sequence —"], fill="#e8eaf3", stroke=GOLD)[0])
    s.append(ent(C2, r2, CW, "account_right  (FR-36)",
                 ["form_ref + account_ref  PK", "— no ballot column —",
                  "— no time · no option —"], fill="#e8eaf3", stroke=GOLD)[0])

    s.append(ent(C3, r1, CW, "sign_in",
                 ["sign_in_ref     PK", "subject_kind / subject_ref", "state", "code_digest · delivery_state"])[0])
    s.append(ent(C3, r2, CW, "audit_event",
                 ["event_ref       PK", "event_kind", "sign_in_ref  FK → sign_in",
                  "account_ref  FK → account", "delivery_route · code_value"])[0])
    s.append(ent(C3, r3, CW, "administrator_identity",
                 ["administrator_key  PK", "credential_verifier"])[0])

    # ---- cardinalities that exist
    # voting_form 1 --< option
    s.append(line([(C1 + CW / 2, r1 + h_vf), (C1 + CW / 2, r2)], LINE, 1.4))
    s.append(one(C1 + CW / 2, r1 + h_vf + 12, "down"))
    s.append(foot(C1 + CW / 2, r2, "down"))
    s.append(t(C1 + CW / 2 + 10, (r1 + h_vf + r2) / 2 + 4, "1 : 0..N", 8.2, "start", "700", GREY))
    # voting_form 1 --< recorded_ballot
    s.append(line([(C1 + CW, r1 + 46), (C2, r1 + 46)], LINE, 1.4))
    s.append(one(C1 + CW + 12, r1 + 46, "right"))
    s.append(foot(C2, r1 + 46, "right"))
    s.append(t((C1 + CW + C2) / 2, r1 + 36, "1 : 0..N", 8.2, "middle", "700", GREY))
    # option 1 --< recorded_ballot
    s.append(line([(C1 + CW, r2 + 20), (C2, r1 + h_rb - 20)], LINE, 1.4))
    s.append(one(C1 + CW + 12, r2 + 20, "right"))
    s.append(foot(C2, r1 + h_rb - 20, "right"))
    # sign_in 1 --< audit_event
    s.append(line([(C3 + CW / 2, r1 + 118), (C3 + CW / 2, r2)], LINE, 1.4))
    s.append(one(C3 + CW / 2, r1 + 130, "down"))
    s.append(foot(C3 + CW / 2, r2, "down"))
    s.append(t(C3 + CW / 2 + 10, (r1 + 130 + r2) / 2, "1 : 0..N", 8.2, "start", "700", GREY))

    # account 1 --< account_right  (local route, so the account entity is not left with no line at all)
    lane = C1 + CW + 42
    s.append(line([(C1 + CW, r3 + 18), (lane, r3 + 18), (lane, r2 + 74), (C2, r2 + 74)], LINE, 1.4))
    s.append(one(C1 + CW + 12, r3 + 18, "right"))
    s.append(foot(C2, r2 + 74, "right"))
    s.append(t(lane + 8, (r3 + 18 + r2 + 74) / 2, "1 : 0..N", 8.2, "start", "700", GREY))

    # ---- the two relationships that DO NOT exist
    gx = C2 + CW / 2
    s.append(line([(gx, r1 + h_rb + 12), (gx, r2 - 12)], RED, 1.6, "4,5"))
    s.append(line([(gx - 15, (r1 + h_rb + r2) / 2 - 15), (gx + 15, (r1 + h_rb + r2) / 2 + 15)], RED, 2.8))
    s.append(line([(gx + 15, (r1 + h_rb + r2) / 2 - 15), (gx - 15, (r1 + h_rb + r2) / 2 + 15)], RED, 2.8))
    s.append(t(gx + 28, (r1 + h_rb + r2) / 2 - 4, "no relationship —", 8.6, "start", "700", RED))
    s.append(t(gx + 28, (r1 + h_rb + r2) / 2 + 10, "ballot ↔ voter is impossible", 8.6, "start", "700", RED))

    # ---- the complete relationship table
    ty = 590
    s.append(box(70, ty, W - 140, 210, fill="#eaf0f8", stroke="#9aa9c0", sw=1.2, rx=8))
    s.append(t(86, ty + 24, "EVERY RELATIONSHIP — the six drawn above, and the two long references listed rather than routed", 9.4, "start", "700", NAVY))
    rows = [
        ("voting_form", "option", "1 : 0..N", "a form has zero or more options; an option belongs to exactly one form"),
        ("voting_form", "recorded_ballot", "1 : 0..N", "a ballot belongs to exactly one form"),
        ("option", "recorded_ballot", "1 : 0..N", "a ballot names exactly one option of its own form"),
        ("voting_form", "account_right", "1 : 0..N", "a who-voted row belongs to exactly one form"),
        ("account", "account_right", "1 : 0..N", "a who-voted row belongs to exactly one account"),
        ("account", "sign_in", "1 : 0..N", "a voter sign-in names its account by the polymorphic subject"),
        ("sign_in", "audit_event", "1 : 0..N", "an event belongs to exactly one sign-in"),
        ("account", "audit_event", "1 : 0..N", "an event names the account it concerns"),
    ]
    for i, (a, b, card, why) in enumerate(rows):
        col = i // 4
        yy = ty + 52 + (i % 4) * 22
        xx = 86 + col * 560
        s.append(t(xx, yy, a, 8.2, "start", "700", "#1c2739"))
        s.append(t(xx + 128, yy, "→", 8.2, "start", "400", GREY))
        s.append(t(xx + 146, yy, b, 8.2, "start", "700", "#1c2739"))
        s.append(t(xx + 268, yy, card, 8.2, "start", "700", PURPLE))
        s.append(t(xx, yy + 13, why, 7.4, "start", "400", GREY))
    s.append(t(86, ty + 196, "Absent by design, and this is the requirement rather than an omission: "
                             "recorded_ballot → account, recorded_ballot → account_right, recorded_ballot → sign_in.",
               8.2, "start", "700", RED))

    s.append(t(70, H - 26, "Crow's foot marks the many end; the bar marks the one end. A primary key is PK; a foreign "
                           "key is FK. Every entity is WITHOUT ROWID or an ordinary table according to its privacy role.",
               8.6, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


FIGURES = [
    ("fig1_context", fig_context),
    ("fig2_usecase", fig_usecase),
    ("fig3_seq_cast", fig_seq_cast),
    ("fig4_seq_signin", fig_seq_signin),
    ("fig5_class", fig_class),
    ("fig6_state", fig_state),
    ("fig7_activity", fig_activity),
    ("fig8_architecture", fig_arch),
    ("fig9_er", fig_er),
]

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(BUILD, exist_ok=True)
    cover = (
        '<div class="page"><div style="text-align:center;font-family:Segoe UI,Arial,sans-serif;">'
        '<div style="font-size:12px;letter-spacing:2px;color:#5c6879;">COMP 3500SEF · ELECTION MANAGEMENT AND VOTING SYSTEM</div>'
        '<div style="font-size:34px;font-weight:700;color:#12386b;margin-top:18px;">The model set</div>'
        '<div style="font-size:15px;color:#5c6879;margin-top:10px;">nine models of one system, each drawn from a '
        'document rather than from memory</div>'
        '<div style="margin-top:30px;font-size:13px;color:#33415c;line-height:2;">'
        '1 &nbsp; context model<br>2 &nbsp; use case model<br>3 &nbsp; sequence — casting a ballot<br>'
        '4 &nbsp; sequence — voter sign-in<br>5 &nbsp; class model — the persistent records<br>'
        '6 &nbsp; state machine model<br>7 &nbsp; activity model — casting a ballot<br>'
        '8 &nbsp; architecture — eight parts, one-way dependencies<br>'
        '9 &nbsp; entity-relationship model of the stored database</div>'
        '<div style="margin-top:34px;font-size:11px;color:#8a93a3;max-width:520px;margin-left:auto;margin-right:auto;line-height:1.7;">'
        'Every figure is generated by process/build/build_diagrams.py from docs/03, docs/04, docs/05 and the '
        'decision records. None was drawn by hand, so none can drift from its source without the generator changing.'
        '</div></div></div>')
    pages = [cover] + [f'<div class="page">{fn()}</div>' for _, fn in FIGURES]
    html = ("<!DOCTYPE html><html><head><meta charset='utf-8'><style>"
            "@page{size:A4 landscape;margin:0}*{margin:0;padding:0}"
            ".page{width:297mm;height:210mm;display:flex;align-items:center;justify-content:center;"
            "page-break-after:always}svg{max-width:286mm;max-height:194mm}"
            "</style></head><body>" + "".join(pages) + "</body></html>")
    open(HTML, "w", encoding="utf-8").write(html)
    if os.path.exists(PDF):
        os.remove(PDF)
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                    f"--print-to-pdf={PDF}", "file:///" + HTML.replace("\\", "/")],
                   capture_output=True, text=True)
    if not os.path.exists(PDF):
        print("FAILED: no pdf"); sys.exit(1)
    import pymupdf
    doc = pymupdf.open(PDF)
    print(f"pages: {doc.page_count}")
    combined = os.path.join(OUT, "All-Figures.pdf")
    doc.save(combined)
    print(f"  combined: {os.path.basename(combined)}  {os.path.getsize(combined)//1024} KB")
    for i, (name, _) in enumerate(FIGURES):
        png = os.path.join(OUT, f"{name}.png")
        doc[i + 1].get_pixmap(dpi=185).save(png)
        print(f"  {os.path.basename(png):26} {os.path.getsize(png)//1024:4} KB")
