# -*- coding: utf-8 -*-
"""Generate the Sommerville model set for the voting system (8 figures).

fig1 context · fig2 use case · fig3 sequence cast · fig4 sequence sign-in · fig5 class
fig6 state machine · fig7 activity · fig8 architecture

The use case figure follows docs/03-use-cases.md §6. The others are derived from
docs/03-use-cases.md, docs/04-architecture.md and docs/05-data-model.md.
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
    "#12386b", "#3a6ea8", "#a9791a", "#1f6b3a", "#a03030", "#6b3f8f", "#5c6879")
LINE = "#8fa0b8"
F = 'font-family="Segoe UI, Arial, sans-serif"'


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def t(x, y, s, size=11, anchor="middle", w="400", c="#1b2430", extra=""):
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


def wrap(name, width=18, maxlines=4):
    words, lines, cur = name.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 <= width:
            cur = (cur + " " + w).strip()
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines[:maxlines]


def svg_open(w, h, title):
    return [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">',
            '<defs>'
            f'<marker id="arw" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
            f'<path d="M0,0 L9,4.5 L0,9 z" fill="{LINE}"/></marker>'
            f'<marker id="arwO" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">'
            f'<path d="M1,1 L9,5 L1,9" fill="none" stroke="{LINE}" stroke-width="1.4"/></marker>'
            f'<marker id="arwP" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">'
            f'<path d="M0,0 L9,4.5 L0,9 z" fill="{PURPLE}"/></marker>'
            '</defs>']
    return s if False else s + [t(20, 26, title, 12, "start", "700", NAVY)]


def stick(x, y, label, sub=""):
    s = [f'<circle cx="{x}" cy="{y}" r="9" fill="none" stroke="{NAVY}" stroke-width="1.8"/>',
         f'<line x1="{x}" y1="{y+9}" x2="{x}" y2="{y+34}" stroke="{NAVY}" stroke-width="1.8"/>',
         f'<line x1="{x-15}" y1="{y+18}" x2="{x+15}" y2="{y+18}" stroke="{NAVY}" stroke-width="1.8"/>',
         f'<line x1="{x}" y1="{y+34}" x2="{x-13}" y2="{y+54}" stroke="{NAVY}" stroke-width="1.8"/>',
         f'<line x1="{x}" y1="{y+34}" x2="{x+13}" y2="{y+54}" stroke="{NAVY}" stroke-width="1.8"/>',
         t(x, y + 70, label, 11, "middle", "700", NAVY)]
    if sub:
        s.append(t(x, y + 84, sub, 9, "middle", "400", GREY))
    return "".join(s)


# ============================================================ 1 context
def fig_context():
    W, H = 900, 600
    s = svg_open(W, H, "Figure 1 — Context model")
    s.append(box(300, 130, 300, 240, fill="#f4f7fc", stroke=NAVY, sw=2.2, rx=10))
    s.append(t(450, 162, "Voting system", 15, "middle", "700", NAVY))
    s.append(t(450, 182, "Node.js + Express edge · one SQLite file", 9, "middle", "400", GREY))
    for i, ln in enumerate(["voting forms and options", "accounts and voting rights",
                            "recorded ballots", "sign-in records and audit events"]):
        s.append(t(450, 218 + i * 20, ln, 10))
    s.append(t(450, 322, "one command serves the API", 9, "middle", "400", GREY))
    s.append(t(450, 338, "and the browser client", 9, "middle", "400", GREY))

    s.append(stick(110, 190, "Administrator", "manages forms and accounts"))
    s.append(stick(790, 190, "Voter", "signs in, casts one ballot"))
    s.append(box(330, 470, 240, 56, fill="#fffdf5", stroke=GOLD, sw=1.8, dash="6,4"))
    s.append(t(450, 494, "Text-message service", 11, "middle", "700", "#7a5a00"))
    s.append(t(450, 512, "release composition only", 9, "middle", "400", GREY))

    s.append(line([(150, 240), (296, 240)], LINE, 1.6, "", "arw"))
    s.append(t(223, 232, "administrator operations", 8.5, "middle", "400", GREY))
    s.append(line([(750, 240), (604, 240)], LINE, 1.6, "", "arw"))
    s.append(t(677, 232, "voter operations", 8.5, "middle", "400", GREY))
    s.append(line([(450, 370), (450, 468)], GOLD, 1.6, "6,4", "arw"))
    s.append(t(462, 430, "one delivery request per code", 8.5, "start", "400", "#7a5a00"))
    s.append(t(20, 570, "Two people outside the system, and — at release only — one provider. "
                        "The store is inside: one file written by the one process.", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 2 use case
def fig_usecase():
    W, H = 1180, 780
    s = svg_open(W, H, "Figure 2 — Use case model")
    bx, by = int(0.24 * W), int(0.10 * H)
    bw, bh = int(0.56 * W), int(0.80 * H)
    s.append(box(bx, by, bw, bh, fill="#fbfcfe", stroke=NAVY, sw=2, rx=14))
    s.append(t(bx + bw / 2, by + 26, "Voting system", 13, "middle", "700", NAVY))

    nodes = [
        ("UC-1", "Administrator signs in as administrator", 30, 18),
        ("UC-2", "Administrator creates a voting form", 42, 18),
        ("UC-4", "Administrator changes a voting form", 54, 18),
        ("UC-5", "Administrator changes the countdown", 66, 18),
        ("UC-3", "Administrator views voting forms", 30, 38),
        ("UC-11", "View the live count", 42, 38),
        ("UC-6", "Administrator deletes a voting form", 54, 38),
        ("UC-7", "Administrator creates a voter account", 66, 38),
        ("UC-13", "Administrator re-issues a sign-in code after a delivery failure", 30, 60),
        ("UC-8", "Voter signs in", 58, 60),
        ("UC-12", "View the final count", 72, 60),
        ("UC-9", "View a voting form's options, phase and countdown", 58, 80),
        ("UC-10", "Cast a ballot", 72, 80),
    ]
    pos = {}
    for uid, name, px, py in nodes:
        cx, cy = px / 100 * W, py / 100 * H
        long = len(name) > 26
        rx, ry = (98, 38) if long else (76, 28)
        pos[uid] = (cx, cy, rx, ry)
        s.append(ell(cx, cy, rx, ry, fill="#eef3f9", stroke=BLUE, sw=1.5))
        ls = wrap(name, 17, 4)
        y0 = cy - (len(ls) - 1) * 5
        s.append(t(cx, y0 - 5, uid, 8.6, "middle", "700", PURPLE))
        for i, ln in enumerate(ls):
            s.append(t(cx, y0 + 8 + i * 11, ln, 7.2, "middle", "400", "#1b2430"))

    ax, ay = int(0.07 * W), int(0.52 * H)
    vx, vy = int(0.93 * W), int(0.52 * H)
    s.append(stick(ax, ay - 20, "Administrator"))
    s.append(stick(vx, vy - 20, "Voter"))

    for uid in ["UC-1", "UC-2", "UC-3", "UC-4", "UC-5", "UC-6", "UC-7", "UC-11", "UC-13"]:
        cx, cy, rx, ry = pos[uid]
        s.append(line([(ax + 18, ay), (cx - rx * 0.82, cy - ry * 0.35)], LINE, 1.2))

    # Administrator -> UC-12: routed around the OUTSIDE of the boundary, so it reads as a route
    c12 = pos["UC-12"]
    route_y = by - 26
    gutter = bx + bw + 22
    s.append(line([(ax + 18, ay - 40), (ax + 18, route_y), (gutter, route_y),
                   (gutter, c12[1]), (c12[0] + c12[2] + 2, c12[1])], LINE, 1.2))
    # Voter -> UC-12: straight
    s.append(line([(vx - 18, vy - 30), (c12[0] + c12[2], c12[1] + 4)], LINE, 1.2))

    for uid in ["UC-8", "UC-9", "UC-10"]:
        cx, cy, rx, ry = pos[uid]
        s.append(line([(vx - 18, vy), (cx + rx * 0.82, cy - ry * 0.35)], LINE, 1.2))

    def stereo(a, b, label, dy=-10):
        ax1, ay1, arx, ary = pos[a]
        bx1, by1, brx, bry = pos[b]
        sx = ax1 + arx if bx1 > ax1 else ax1 - arx
        ex = bx1 - brx if bx1 > ax1 else bx1 + brx
        s.append(line([(sx, ay1), (ex, by1)], PURPLE, 1.3, "5,4", "arwO"))
        s.append(t((sx + ex) / 2, ay1 + dy, label, 8, "middle", "700", PURPLE))

    stereo("UC-10", "UC-9", "«include»", 14)
    stereo("UC-5", "UC-4", "«extend»")
    stereo("UC-11", "UC-3", "«extend»", 16)
    stereo("UC-13", "UC-8", "«extend»", -12)

    lx, ly = 930, 560
    s.append(box(lx, ly, 238, 168, fill="#ffffff", stroke="#c9d6e6", sw=1.2, rx=6))
    s.append(t(lx + 10, ly + 18, "LEGEND", 9, "start", "700", NAVY))
    for i, ln in enumerate(["stick figure — actor (two only)", "ellipse — use case",
                            "rounded box — system boundary",
                            "solid line, no head — association",
                            "dashed + open head — «include» / «extend»"]):
        s.append(t(lx + 10, ly + 36 + i * 15, ln, 8.3, "start", "400", "#33415c"))
    s.append(t(lx + 10, ly + 128, "13 use cases · 2 actors · 4 relationships", 8.3, "start", "700", PURPLE))
    s.append(t(lx + 10, ly + 146, "No other actor, use case or symbol.", 8.3, "start", "400", GREY))
    s.append(t(20, H - 12, "Drawn to docs/03-use-cases.md §6.", 8.5, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 3 sequence: cast a ballot
def fig_seq_cast():
    W, H = 1100, 720
    s = svg_open(W, H, "Figure 3 — Sequence: cast a ballot (UC-10)")
    parts = ["Browser\n(voter)", "HTTP edge\n(Express)", "Application\nservice", "Identity", "Domain", "Persistence\n(SQLite)"]
    xs = [90 + i * 175 for i in range(len(parts))]
    for i, (p, x) in enumerate(zip(parts, xs)):
        ls = p.split("\n")
        s.append(box(x - 72, 44, 144, 42, fill="#eef3f9", stroke=BLUE, sw=1.5))
        for j, ln in enumerate(ls):
            s.append(t(x, 62 + j * 13, ln, 9, "middle", "700", NAVY))
        s.append(line([(x, 86), (x, H - 60)], "#c9d6e6", 1.2, "4,4"))

    msgs = [
        (0, 1, "POST /api/forms/{form}/ballots  {option_refs}"),
        (1, 2, "validate shape · pass sign-in reference"),
        (2, 3, "resolveRequester(opaque reference)"),
        (3, 2, "requester state (one snapshot)"),
        (2, 4, "canAcceptVotes(form, clock now)"),
        (4, 2, "phase open · inside the window"),
        (2, 5, "BEGIN IMMEDIATE"),
        (2, 5, "INSERT recorded_ballot (form, nonce, option)"),
        (2, 5, "INSERT account_right (form, account)"),
        (5, 2, "unique violation → this IS already_voted"),
        (2, 5, "COMMIT"),
        (2, 1, "typed result: accepted, or a minted refusal"),
        (1, 0, "200 recorded / 409 refusal code"),
    ]
    y = 120
    for i, (a, b, label) in enumerate(msgs):
        x1, x2 = xs[a], xs[b]
        if a == b:
            s.append(line([(x1, y), (x1 + 46, y), (x1 + 46, y + 14), (x1, y + 14)], LINE, 1.2, "", "arw"))
            s.append(t(x1 + 60, y + 4, label, 8.2, "start", "400", "#33415c"))
        else:
            s.append(line([(x1, y), (x2, y)], LINE, 1.3, "", "arw"))
            s.append(t((x1 + x2) / 2, y - 4, label, 8.2, "middle", "400", "#33415c"))
        y += 40

    s.append(t(20, H - 34, "The deciding step is the insert of the FR-36 record: its uniqueness rejection IS the "
                           "already_voted path (ADR-003).", 9, "start", "700", RED))
    s.append(t(20, H - 16, "There is no pre-read. Under serialisation, two open transactions, or contention "
                           "retries, no read can decide before the constraint is consulted.", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 4 sequence: voter sign-in
def fig_seq_signin():
    W, H = 1100, 640
    s = svg_open(W, H, "Figure 4 — Sequence: voter sign-in (UC-8)")
    parts = ["Browser\n(voter)", "HTTP edge\n(Express)", "Identity", "Application\nservice", "Delivery\nadapter"]
    xs = [110 + i * 210 for i in range(len(parts))]
    for p, x in zip(parts, xs):
        s.append(box(x - 84, 44, 168, 42, fill="#eef3f9", stroke=BLUE, sw=1.5))
        for j, ln in enumerate(p.split("\n")):
            s.append(t(x, 62 + j * 13, ln, 9, "middle", "700", NAVY))
        s.append(line([(x, 86), (x, H - 70)], "#c9d6e6", 1.2, "4,4"))

    msgs = [
        (0, 1, "POST /api/voter/sign-in/start  {phone_number}"),
        (1, 2, "start voter sign-in for that number"),
        (2, 2, "look up the account · generate a code · store only a digest"),
        (2, 4, "deliver the code (simulated: returns it; release: sends)"),
        (4, 2, "delivery outcome recorded"),
        (2, 1, "sign-in reference + masked phone (+ code, simulated only)"),
        (1, 0, "200 {masked_phone, sign_in_code?}"),
        (0, 1, "POST /api/voter/sign-in/complete  {code}"),
        (1, 2, "verify the code digest"),
        (2, 2, "consume the code · mark sign-in completed"),
        (1, 0, "200 {signed_in: true}"),
    ]
    y = 116
    for a, b, label in msgs:
        x1, x2 = xs[a], xs[b]
        if a == b:
            s.append(line([(x1, y), (x1 + 52, y), (x1 + 52, y + 12), (x1, y + 12)], LINE, 1.2, "", "arw"))
            s.append(t(x1 + 68, y + 4, label, 8.2, "start", "400", "#33415c"))
        else:
            s.append(line([(x1, y), (x2, y)], LINE, 1.3, "", "arw"))
            s.append(t((x1 + x2) / 2, y - 4, label, 8.2, "middle", "400", "#33415c"))
        y += 40

    s.append(t(20, H - 34, "The phone is NOT verified: the code proves the code was typed correctly, not that the "
                           "number belongs to the voter (CR-10, requirements §4.2).", 9, "start", "700", RED))
    s.append(t(20, H - 16, "Delivery is simulated until release; the release composition has no field that could "
                           "carry a code to the screen (ADR-007).", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 5 class
def fig_class():
    W, H = 1080, 700
    s = svg_open(W, H, "Figure 5 — Class model: the persistent records")

    def cls(x, y, w, name, attrs, note=""):
        h = 26 + len(attrs) * 15 + (16 if note else 0)
        out = [box(x, y, w, h, fill="#ffffff", stroke=BLUE, sw=1.5, rx=4),
               f'<line x1="{x}" y1="{y+26}" x2="{x+w}" y2="{y+26}" stroke="{BLUE}" stroke-width="1.2"/>',
               t(x + w / 2, y + 18, name, 10, "middle", "700", NAVY)]
        for i, a in enumerate(attrs):
            out.append(t(x + 8, y + 42 + i * 15, a, 8.2, "start", "400", "#33415c"))
        if note:
            out.append(t(x + 8, y + 42 + len(attrs) * 15, note, 7.6, "start", "400", RED))
        return "".join(out)

    s.append(cls(40, 60, 220, "voting_form", ["form_ref  ⟵ key", "name", "opens_at  (instant)",
                                              "closes_at (instant)"]))
    s.append(cls(40, 250, 220, "option", ["option_ref ⟵ key", "form_ref → voting_form",
                                          "label", "position"]))
    s.append(cls(40, 440, 220, "account", ["account_ref ⟵ key", "name",
                                           "phone_number  UNIQUE"]))
    s.append(cls(420, 60, 250, "recorded_ballot", ["form_ref + ballot_nonce ⟵ key",
                                                   "option_ref → option",
                                                   "NO account · NO time · NO sequence"],
                 note="key = form + random nonce"))
    s.append(cls(420, 260, 250, "account_right  (FR-36)", ["form_ref + account_ref ⟵ key",
                                                           "NO ballot · NO time · NO option"],
                 note="key = form + account"))
    s.append(cls(420, 440, 250, "administrator_identity", ["administrator_key ⟵ key",
                                                           "credential_verifier (salted)"]))
    s.append(cls(790, 60, 250, "sign_in", ["sign_in_ref ⟵ key", "subject_kind / subject_ref",
                                           "state", "code_digest · delivery_state"]))
    s.append(cls(790, 280, 250, "audit_event", ["event_ref ⟵ key", "event_kind",
                                                "sign_in_ref → sign_in",
                                                "account_ref → account"]))

    def rel(pts, label, dash="", color=LINE, head="arw", lx=0, ly=-6):
        s.append(line(pts, color, 1.3, dash, head))
        s.append(t(lx, ly, label, 8, "middle", "400", GREY))

    rel([(260, 290), (418, 150)], "1..* options per form", "", LINE, "arw", 340, 220)
    rel([(260, 470), (418, 120)], "", "", LINE, "arw", 320, 250)
    rel([(670, 110), (788, 100)], "none — this is the design", "5,4", RED, "arw", 730, 82)
    rel([(670, 300), (788, 130)], "none — this is the design", "5,4", RED, "arw", 730, 250)
    rel([(260, 480), (418, 300)], "who voted", "", LINE, "arw", 330, 400)

    s.append(t(20, H - 52, "Two records, and no line between them. The ballot carries no account value; the who-voted "
                           "record carries no ballot value.", 9, "start", "700", RED))
    s.append(t(20, H - 34, "FR-35 and FR-36 are properties of this structure, not of a query that could be forgotten. "
                           "Every table is WITHOUT ROWID.", 9, "start", "400", GREY))
    s.append(t(20, H - 16, "Derived values — phase, countdown, counts, masked phone — are shown in figure 7 and are "
                           "not stored anywhere.", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 6 state machine
def fig_state():
    W, H = 1080, 620
    s = svg_open(W, H, "Figure 6 — State machine models")

    # form phase (derived from the clock)
    s.append(t(60, 80, "a voting form's phase — derived from the clock, never stored", 10, "start", "700", NAVY))
    s.append(ell(150, 170, 54, 26, fill="#eef3f9", stroke=BLUE))
    s.append(t(150, 174, "not_open", 9, "middle", "700", NAVY))
    s.append(ell(390, 170, 46, 26, fill="#eaf5ea", stroke=GREEN))
    s.append(t(390, 174, "open", 9, "middle", "700", GREEN))
    s.append(ell(630, 170, 50, 26, fill="#fff8e6", stroke=GOLD))
    s.append(t(630, 174, "closed", 9, "middle", "700", "#7a5a00"))
    s.append(f'<circle cx="60" cy="170" r="8" fill="{NAVY}"/>')
    s.append(line([(70, 170), (94, 170)], LINE, 1.4, "", "arw"))
    s.append(line([(204, 170), (342, 170)], LINE, 1.4, "", "arw"))
    s.append(t(273, 162, "clock reaches opens_at", 8, "middle", "400", GREY))
    s.append(line([(436, 170), (578, 170)], LINE, 1.4, "", "arw"))
    s.append(t(507, 162, "clock reaches closes_at", 8, "middle", "400", GREY))
    s.append(line([(630, 200), (390, 200)], RED, 1.4, "5,4", "arw"))
    s.append(t(510, 218, "no transition back — the form cannot be reopened (FR-22)", 8, "middle", "400", RED))

    # sign-in state
    s.append(t(60, 300, "a sign-in record's state — stored, and forced by a CHECK", 10, "start", "700", NAVY))
    s.append(ell(150, 380, 50, 24, fill="#f4f7fc", stroke=GREY))
    s.append(t(150, 384, "started", 9, "middle", "700", GREY))
    s.append(ell(390, 380, 60, 24, fill="#eaf5ea", stroke=GREEN))
    s.append(t(390, 384, "completed", 9, "middle", "700", GREEN))
    s.append(line([(204, 380), (326, 380)], LINE, 1.4, "", "arw"))
    s.append(t(265, 372, "correct code · code consumed", 8, "middle", "400", GREY))
    s.append(line([(150, 404), (150, 440), (330, 440), (330, 404)], RED, 1.3, "5,4", "arw"))
    s.append(t(240, 458, "re-issue replaces the pending code (still started)", 8, "middle", "400", RED))

    # ballot right
    s.append(t(560, 300, "an account's ballot right on one form — stored, keyed by (form, account)", 10, "start", "700", NAVY))
    s.append(ell(660, 380, 78, 24, fill="#eef3f9", stroke=BLUE))
    s.append(t(660, 384, "available", 9, "middle", "700", NAVY))
    s.append(ell(900, 380, 78, 24, fill="#fdf4f4", stroke=RED))
    s.append(t(900, 384, "consumed", 9, "middle", "700", RED))
    s.append(line([(740, 380), (818, 380)], LINE, 1.4, "", "arw"))
    s.append(t(779, 372, "insert", 8, "middle", "400", GREY))
    s.append(line([(900, 404), (900, 440), (740, 440), (740, 404)], RED, 1.3, "5,4", "arw"))
    s.append(t(820, 458, "never — no transition back", 8, "middle", "400", RED))

    s.append(t(20, H - 30, "The form's phase is a function of the clock, evaluated at the moment of each decision: "
                           "there is no stored phase to fall out of step.", 9, "start", "700", NAVY))
    s.append(t(20, H - 12, "The ballot right and the sign-in state are stored, and their transitions are what the "
                           "schema's keys and constraints enforce.", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 7 activity
def fig_activity():
    W, H = 980, 760
    s = svg_open(W, H, "Figure 7 — Activity model: casting a ballot")
    cx = 330

    def act(y, label, fill="#eef3f9", stroke=BLUE, w=340):
        return (box(cx - w / 2, y, w, 40, fill=fill, stroke=stroke, sw=1.5, rx=18)
                + t(cx, y + 25, label, 9.5, "middle", "400", "#1b2430"))

    def dia(y, label, w=300):
        return (f'<polygon points="{cx},{y} {cx + w / 2},{y + 32} {cx},{y + 64} {cx - w / 2},{y + 32}" '
                f'fill="#fff8e6" stroke="{GOLD}" stroke-width="1.5"/>'
                + t(cx, y + 36, label, 8.8, "middle", "400", "#5a4a1a"))

    def down(y1, y2, label=""):
        out = line([(cx, y1), (cx, y2)], LINE, 1.4, "", "arw")
        if label:
            out += t(cx + 8, (y1 + y2) / 2 + 4, label, 8, "start", "400", GREY)
        return out

    s.append(f'<circle cx="{cx}" cy="70" r="9" fill="{NAVY}"/>')
    s.append(down(79, 100))
    s.append(box(cx - 170, 100, 340, 40, fill="#f4f7fc", stroke=PURPLE, sw=1.6, rx=6))
    s.append(t(cx, 125, "Administrator has opened the form and set its options", 9.2, "middle", "400", "#33415c"))
    s.append(down(140, 162))
    s.append(act(162, "Voter signs in with a code for the account's number"))
    s.append(down(202, 224))
    s.append(act(224, "Voter opens the form: phase, countdown, options"))
    s.append(down(264, 286))
    s.append(dia(286, "phase is open and now is inside the window?"))
    s.append(line([(cx + 150, 318), (cx + 230, 318)], LINE, 1.4, "", "arw"))
    s.append(t(cx + 190, 310, "no", 8.5, "middle", "700", RED))
    s.append(t(cx + 190, 332, "refuse: voting_not_started / voting_ended", 7.6, "middle", "400", RED))
    s.append(down(350, 372, "yes"))
    s.append(dia(372, "the account already holds a ballot right on this form?"))
    s.append(line([(cx + 150, 404), (cx + 230, 404)], LINE, 1.4, "", "arw"))
    s.append(t(cx + 190, 396, "yes", 8.5, "middle", "700", RED))
    s.append(t(cx + 190, 418, "refuse: already_voted", 7.6, "middle", "400", RED))
    s.append(down(436, 458, "no"))
    s.append(act(458, "One transaction: insert the ballot, insert the right", fill="#eaf5ea", stroke=GREEN))
    s.append(down(498, 520))
    s.append(dia(520, "did the insert succeed?"))
    s.append(line([(cx - 150, 552), (cx - 230, 552)], LINE, 1.4, "", "arw"))
    s.append(t(cx - 190, 544, "no — unique violation", 8, "middle", "700", RED))
    s.append(t(cx - 190, 566, "refuse: already_voted", 7.6, "middle", "400", RED))
    s.append(down(584, 606, "yes"))
    s.append(act(606, "Commit; the interface shows that the ballot was recorded",
                 fill="#eaf5ea", stroke=GREEN))
    s.append(down(646, 668))
    s.append(f'<circle cx="{cx}" cy="682" r="11" fill="none" stroke="{NAVY}" stroke-width="1.8"/>')
    s.append(f'<circle cx="{cx}" cy="682" r="6" fill="{NAVY}"/>')

    s.append(t(20, H - 40, "The activity model is the same shape as the specification's ordered refusal list "
                           "(architecture §3.6): each diamond is a refusal condition, in order.", 9, "start", "700", NAVY))
    s.append(t(20, H - 22, "The two paths that refuse already_voted are both real: the second insert of the right is "
                           "the constraint doing the refusing.", 9, "start", "400", GREY))
    s.append('</svg>')
    return "".join(s)


# ============================================================ 8 architecture dependency
def fig_arch():
    W, H = 1080, 660
    s = svg_open(W, H, "Figure 8 — Architecture: the eight parts and the one-way dependency rule")
    parts = [
        ("HTTP edge", "owns Express · route table · transport middleware", 60, 80, "#eef3f9", BLUE),
        ("Views", "the only place a result becomes a status and a body", 600, 80, "#eef3f9", BLUE),
        ("Identity", "sign-in state · the first refusal condition", 60, 200, "#f4f7fc", PURPLE),
        ("Application services", "one transaction per operation · the ordered rules", 380, 200, "#f4f7fc", PURPLE),
        ("Domain", "pure rules · phase · refusal minting · masked phone", 380, 320, "#eaf5ea", GREEN),
        ("Persistence", "records · constraints · transaction boundary", 700, 320, "#fff8e6", GOLD),
        ("Ports and adapters", "clock · random · delivery · credential verifier", 700, 200, "#fdf4f4", RED),
        ("Composition root", "builds and binds everything", 60, 460, "#ffffff", GREY),
    ]
    pos = {}
    for name, sub, x, y, fill, stroke in parts:
        w, h = 300, 66
        pos[name] = (x, y, w, h)
        s.append(box(x, y, w, h, fill=fill, stroke=stroke, sw=1.8, rx=8))
        s.append(t(x + w / 2, y + 26, name, 11, "middle", "700", NAVY))
        s.append(t(x + w / 2, y + 44, sub, 8, "middle", "400", GREY))

    def dep(a, b, label=""):
        ax, ay, aw, ah = pos[a]
        bx, by, bw, bh = pos[b]
        x1, y1 = ax + aw / 2, ay + ah
        x2, y2 = bx + bw / 2, by
        if by < ay:
            x1, y1 = ax + aw / 2, ay
            x2, y2 = bx + bw / 2, by + bh
        s.append(line([(x1, y1), (x2, y2)], LINE, 1.4, "", "arw"))
        if label:
            s.append(t((x1 + x2) / 2 + 6, (y1 + y2) / 2 + 4, label, 8, "start", "400", GREY))

    dep("HTTP edge", "Identity")
    dep("HTTP edge", "Application services")
    dep("Views", "Domain")
    dep("Identity", "Persistence")
    dep("Application services", "Domain")
    dep("Application services", "Persistence")
    dep("Persistence", "Ports and adapters", "")
    dep("Composition root", "HTTP edge", "binds")
    s.append(t(20, H - 58, "The rule: a part may depend only on parts below it. Earlier parts may not reach the "
                           "stored records directly, and Express is imported only by the edge.", 9, "start", "700", NAVY))
    s.append(t(20, H - 40, "B-1a — data access is confined to identity, services and persistence.", 8.8, "start", "400", GREY))
    s.append(t(20, H - 24, "B-2 — Express appears only in the edge; no layer below knows an HTTP request exists.", 8.8, "start", "400", GREY))
    s.append(t(20, H - 8, "Both boundaries are checked by TST-38, which must be shown failing when broken.", 8.8, "start", "700", RED))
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
]

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(BUILD, exist_ok=True)
    pages = [f'<div class="page">{fn()}</div>' for _, fn in FIGURES]
    html = ("<!DOCTYPE html><html><head><meta charset='utf-8'><style>"
            "@page{size:A4 landscape;margin:0}*{margin:0;padding:0}"
            ".page{width:297mm;height:210mm;display:flex;align-items:center;justify-content:center;"
            "page-break-after:always}svg{max-width:288mm;max-height:196mm}"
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
    for i, (name, _) in enumerate(FIGURES):
        png = os.path.join(OUT, f"{name}.png")
        doc[i].get_pixmap(dpi=185).save(png)
        print(f"  {os.path.basename(png):26} {os.path.getsize(png)//1024:4} KB")
