# Change requests — recorded, not yet scoped

Raised by the Customer after the round that delivered `v0.5.0-beta.1` (the round-1 prototype). They are recorded
verbatim and **deliberately not implemented**, because the Customer asked for them to be written down before they were
forgotten and wants the Group Leader's view first.

**Nothing here is in scope.** A change request becomes a requirement only when it is accepted under the contract's
change procedure (`contract/02-contract-terms.md` §5); at that point it enters `docs/01-requirements.md`, gets an
acceptance criterion, and **increments M3**.

| | |
|---|---|
| **M3 today** | **2** (`CR-14`, `CR-15`) |
| **M3 if every draft is accepted as a new requirement** | **6** |
| **Status of all drafts** | **decided on 1 December 2026** — see §Rulings |
| **One of them reverses a confirmed decision** | **CR-D4** — see the warning below |

| # | Request | Size | Reverses a decision? |
|---|---|---|---|
| **CR-D1** | back navigation on the screens that lack it | small, client only | no |
| **CR-D2** | a country-code selector instead of free-text phone entry | medium, touches the data model | **amends `ADR-011`** |
| **CR-D3** | richer interface styling, possibly Vue | medium, adds a build step | changes a delivery property |
| **CR-D4** | voters create their own accounts | **large** | **reverses a confirmed out-of-scope item** |

---

## CR-D1 — Back navigation on the screens that lack it

**The Customer's words:** *"投完票后没有返回按钮"* — after voting there is no back button; and *"很多界面都没有返回按键"* —
many screens have no back button.

**What is true today.** The client is a hash router with ten screens. Some screens offer a way onward — the confirmation
screen has **"Refresh this voting form"** — but several have no control that returns anywhere: the cast confirmation does
not return to the list, and the administrator forms (create, manage, delete, create account, re-issue) end in states
whose only exits are the header, the browser's Back button, or typing an address.

**Restatement (draft).** Every screen offers a way back to the screen a person came from, or to a clearly named parent
screen, as a single keyboard-reachable control with an accessible name.

**Acceptance criterion (draft).** For each of the ten screens, from that screen, one control — reachable by keyboard and
with an accessible name — returns to the list of voting forms or to the screen the person arrived from.

**What it touches.** The client only. No new operation, no change to `docs/08-api.md`, **no contract check affected**.

**Why it matters more than it looks.** The screen that says "there is no receipt" is also the screen where a voter is
most likely to feel stranded: it tells them the ballot cannot be checked and currently offers no way onward. A dead end
on the one screen where the person has just done the most consequential thing is a usability defect with a requirement
attached, not a matter of taste.

---

## CR-D2 — A country-code selector for the phone number

**The Customer's words:** *"+852这些可以用列表选择"* — `+852` and similar could be chosen from a list.

**What is true today.** The phone number is typed as free text and matched **exactly**, character for character, with no
format rule — `docs/05` records no format rule and `ADR-011` records the decision: *"typed by the voter and matched as
exact text with no format rule"*. The interface shows a text field with `autocomplete="tel"` and a helper sentence
telling the person to type the number exactly as it was entered when the account was created.

**Restatement (draft).** The phone number is entered with a country-code selector: the person picks a calling code and
types the national number, rather than typing the whole string.

**Acceptance criterion (draft).** The screen that captures a phone number offers a country-code selector whose chosen
code is applied to the stored and the looked-up number, and a number entered with the selector matches the account
created with it.

**What it touches — and this is not client-only.**

| What | Why |
|---|---|
| `ADR-011` | the number stops being *arbitrary text matched exactly* and becomes *a calling code plus a national number* — that is a **format rule**, which `ADR-011` explicitly does not have |
| `docs/05` data model | whether the stored value is normalised or kept as typed, and what the `UNIQUE` constraint on the number then means |
| `FR-31`, `FR-32`, `FR-33` | creation, personal-data minimality and masking all read the number |
| **`FR-34` inspection** | its evidence is a recorded inspection of every use of the phone number; a format rule adds a use |

**Why it matters.** Exact-text matching is the current design's weakest usability edge: a person who types a space
differently from the administrator is told `account_not_found` and has no way to find out why. A selector removes that
class of failure — and in doing so makes the number a **structured value**, which is the part that needs a decision.

**Open questions.** (1) Does this amend `ADR-011` or change `CR-12`? If the former, M3 does not move. (2) Is the number
stored normalised or as typed? (3) Is the selector's list a fixed short list, or a full country list — a fixed list is
honest about scope, a full list is a data dependency nobody has asked for.

---

## CR-D3 — Richer interface styling, possibly with a framework such as Vue

**The Customer's words:** *"界面样式过于简单 可以考虑开始使用vue等了"* — the interface style is too simple; consider using Vue
and the like.

**What is true today.** The client is five files of plain HTML, CSS and JavaScript with **no framework and no build
step**: `index.html`, `styles.css`, `api.js`, `messages.js`, `app.js`. It is high-contrast, keyboard-usable and
measured for accessibility (29 of 33 checks pass), and it is **plain to look at**. `docs/06` §5 of the round report says
so in as many words: *"the interface is not pretty"*.

**Restatement (draft).** The interface is restyled to a higher visual standard, and the client may adopt a framework
such as Vue.

**Two separate requests are bundled here, and they should be decided separately.**

**CR-D3a — visual design.** Restyling is **inside the current architecture** and changes nothing structural. It touches
`styles.css` and the markup, and it must not regress the measured accessibility: the contrast values (lowest text pair
5.98:1) and the focus rings are the reasons 29 checks pass. **Recommendation: accept this; it is the cheapest
improvement on the list.**

**CR-D3b — the framework.** This is a delivery decision, not a styling one, and it has costs the request does not
mention:

| Cost | Detail |
|---|---|
| **a build step** | the project currently runs from a clone with `npm install` and `npm start` — no bundler, no transpile. A framework means a build artefact that must be produced and kept in step with the source |
| **the reproducibility claim** | `README.md` promises "no build step". That promise would have to be withdrawn or the framework used without one (Vue can be used from a standalone script tag, so this is **not** automatic) |
| **a second dependency tree** | the server has exactly one runtime dependency. A client framework adds a second, in a different `package.json` |
| **a decision record** | if adopted, it belongs in a record with its rejected alternative, because "we used Vue" is a decision and the project records decisions |

**Recommendation: accept CR-D3a now, and decide CR-D3b separately** — possibly using Vue from a script tag with no build
step, which would give the styling benefit while keeping the one-command promise. If a build step is wanted, it should be
a recorded decision, not a side effect.

**Open questions.** (1) Is the goal *visual quality* or *a framework*? They are different, and only one of them requires
a build step. (2) If a framework, is a no-build usage acceptable? (3) Who reviews the resulting contrast and focus
values, since 33 accessibility checks currently describe this client?

---

## CR-D4 — Voters create their own accounts

**The Customer's words:** *"管理界面为什么需要创建voter account用户账户不应该用户自己创建吗"* — why does the administrator
interface need to create voter accounts? Should users not create their own?

**This one is different from the others, and needs the Customer's explicit attention.**

**It reverses a decision the Customer already confirmed.** `docs/01-requirements.md` §4.3 lists, under out-of-scope:

> **No self-registration** — A voter cannot create an account; an administrator creates it (`CR-12`).

and the Customer **confirmed that out-of-scope list** in journal entry 006, answer 6, with the single deliberate exception
that accessibility is excluded as a *claim* but not as a *measurement*. Item 14 of the fourteen-operation catalogue —
*create a voter account*, administrator-only — exists because of that decision.

**Restatement (draft).** A voter can create their own account. `CR-12` still holds: one account per phone number, no
personal data beyond a name and that number.

**What it touches.**

| What | Why |
|---|---|
| `docs/01` §4.3 | the out-of-scope item is withdrawn, with the reason recorded — this is a **requirement change**, so **M3 + 1** |
| `FR-31` and operation 14 | "an administrator creates voter accounts" becomes "a voter creates their own"; operation 14 is either removed or kept as an administrative power |
| `docs/03` UC-7 | the use case changes actor from Administrator to Voter, which changes its place in the use case model |
| `docs/10` S8 | the create-account screen moves from the administrator's screens to the public ones |
| the sign-in flow | a person with no account currently gets `account_not_found`; they would need a route to create one |

### The cost the request does not mention, and the Customer should weigh

**The system does not verify the phone number.** `CR-10` and the Customer's own decision in journal 005 (D-SMS) say the
code proves the code was typed, not that the number belongs to the voter. Today an administrator gates account creation:
weak, but it is a **human decision about who has an account at all**.

Remove that gate and **anyone can create any number of accounts by typing any number of phone numbers, each of which can
cast one ballot per form.** The single-ballot rule (`FR-18`) is per **account**, and `CR-6` says so deliberately — but
today the number of accounts is at least bounded by an administrator's effort, and afterwards it is bounded by nothing.

**This is not an argument against the request.** Self-registration is a normal and reasonable thing for a voting system
to have. It is an argument that the request **changes the threat model**, and that the Customer should say so knowingly
rather than discover it after the fact.

**Options, so the decision is a real one:**

1. **Accept self-registration as asked**, and record the consequence plainly in the requirements: account creation is
   open, the phone is unverified, so the count of accounts is unbounded. `CR-6` is unchanged.
2. **Accept self-registration with a gate**: the account is created but **inactive until an administrator activates it**,
   or until a release-mode text message reaches a real number. This keeps the open door and restores a barrier, at the
   cost of a status on the account and an operation to change it.
3. **Keep administrator-created accounts** and improve that path's usability instead — the request may have been
   motivated by the friction of the current flow rather than by the model.

**Open questions.** (1) Does the Customer accept that account creation becomes open and unbounded? (2) If not, is a gate
wanted, and which one? (3) Is operation 14 removed, or kept as an administrative capability alongside self-registration?

---


---

## Rulings — 1 December 2026

The Customer answered all four. **All four are accepted.** One of them changes a requirement, which is the only thing
that moves M3.

| Request | Ruling | Effect on the record |
|---|---|---|
| **CR-D1** back navigation | **accepted — this round** | client only; no M3 |
| **CR-D2** country-code selector | **accepted — this round**, and the Customer ruled it **amends the decision record, not the requirement** | `ADR-011` amended; **M3 unchanged** |
| **CR-D3** styling **and** a framework | **accepted — both this round.** The Customer's words: *"既要好看也要用框架"* | the client is rebuilt on a framework; the "no build step" delivery property is replaced, deliberately |
| **CR-D4** self-registration | **accepted — this round.** The Customer's words: *"一个手机一个账户是允许的"* — one phone, one account, is permitted | **`docs/01` §4.3's out-of-scope item is withdrawn and becomes requirement `CR-16`. M3 becomes 3.** |

### What the CR-D4 ruling means, precisely

The Customer accepted **option A**: account creation becomes open, `CR-12` is unchanged (one account per phone number, no
personal data beyond a name and that number), and **the consequence recorded above is accepted knowingly** — because
the phone number is not verified, the number of accounts is no longer bounded by an administrator's effort.

**The risk is recorded, not removed.** It stays here and in the requirements so that a later reader cannot say it was
never raised. If it ever becomes unacceptable, the gated variant (option B) is the named reversal path.

### What the CR-D2 ruling means, precisely

The Customer ruled that a country-code selector **amends `ADR-011` rather than changing `CR-12`**. That is the cheaper
and, on the argument, the more accurate reading: `CR-12` constrains *how many* phone numbers an account has and *what
else is kept*, and says nothing about the number's internal form. So `ADR-011` gains the format rule it currently
refuses, and **M3 does not move**.

**A consequence the ruling creates and which must be decided inside the amendment:** if the number becomes *code plus
national number*, is it stored **normalised** or **as typed**? Exact-text matching was only tolerable because the person
had been told to type it exactly; with a selector, normalising is what makes the match reliable and makes the `UNIQUE`
constraint mean what it looks like it means. That is a data-model decision, and it belongs in the amendment.


---

## What happens next

**All four were accepted on 1 December 2026** and are now work items for the next round, with `CR-16` written into the
requirements first. The sequence that was followed is:

1. the Group Leader gives a view (**in scope now**, **later round**, or **not accepted**);
2. the Customer decides, since only the Customer can change a requirement;
3. an accepted draft is written into `docs/01-requirements.md` with an acceptance criterion, **increments M3**, and is
   scheduled into a round;
4. a rejected draft is recorded as rejected with its reason and stays here.

**Why this file exists.** A requirement remembered in a conversation and acted on later is a requirement whose origin
nobody can date. One written down the day it was raised can be traced to the person, the words, the size, and the round
it did **not** enter — and, in the case of CR-D4, to the decision it reverses and the risk that reversal carries.
