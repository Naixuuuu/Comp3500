# Change requests — recorded, not yet scoped

The Customer raised two new requirements on 1 December 2026, **after** the round that delivered `v0.5.0-beta.1`.
They are recorded here immediately and **deliberately not implemented**, because the Customer asked for them to be
written down before they were forgotten and wants the Group Leader's view first.

**Nothing here is in scope.** A change request becomes a requirement only when it is accepted under the contract's
change procedure (`contract/02-contract-terms.md` §5); at that point it enters `docs/01-requirements.md`, gets an
acceptance criterion, and **increments M3**.

| | |
|---|---|
| **M3 today** | **2** (`CR-14`, `CR-15`, both from 30 November) |
| **M3 if both drafts are accepted** | **4** |
| **Status of both drafts** | recorded · **not scoped · not built · not counted in M3** |

---

## CR-D1 — After casting a ballot, a way back to the list of voting forms

**The Customer's words:** *"vote 完没有按钮返回 vote 选择"* — after voting there is no button to go back to the choice of
votes.

**What is true today.** After a ballot is recorded, the voting form screen shows the confirmation — *"Your ballot was
recorded."*, the no-receipt statement, and a **"Refresh this voting form"** button. There is no control that returns to
the list of voting forms. The only routes back are the header's title link, the browser's Back button, or typing the
address.

**Restatement (draft).** After a ballot is recorded, the interface offers a way to return to the list of voting forms.

**Acceptance criterion (draft).** From the state that shows a ballot was recorded, a single control — reachable by
keyboard and with an accessible name — returns the person to the voting-forms list.

**What it touches.** The client only. No new operation, no change to `docs/08-api.md`, no server change, so **no
contract check is affected**.

**Why it matters more than it looks.** The screen that says "there is no receipt" is also the screen where a voter is
most likely to feel stranded: it tells them the ballot cannot be checked and it offers no way onward. A dead end on the
one screen where the person has just done the most consequential thing is a usability defect with a requirement
attached, not a matter of taste.

**Open question for the Group Leader.** Whether the control should return to the **list** (this draft), or to the
**form the person just voted on** in a fresh state (which would distinguish it from "Refresh"). The Customer's words
say "back to the choice of votes", which reads as the list.

---

## CR-D2 — A country-code selector for the phone number

**The Customer's words:** *"+852 不应该有个选择列表吗"* — should `+852` not have a selection list?

**What is true today.** The phone number is typed as free text and matched **exactly**, character for character, with
no format rule — `docs/05` records no format rule and `ADR-011` records the decision: *"typed by the voter and matched
as exact text with no format rule"*. The interface shows a text field with `autocomplete="tel"` and a helper sentence
telling the person to type the number exactly as it was entered when the account was created.

**Restatement (draft).** The phone number is entered with a country-code selector: the person picks a calling code and
types the national number, rather than typing the whole string.

**Acceptance criterion (draft).** The account-creation screen and the voter sign-in screen both offer a country-code
selector whose chosen code is applied to the stored and the looked-up number, and a number entered with the selector
matches the account created with it.

**This is the larger of the two, and it is not a client-only change.** It touches at least four things:

| What | Why |
|---|---|
| `CR-12` / `ADR-011` | the phone number stops being *arbitrary text matched exactly* and becomes *a calling code plus a national number* — that is a **format rule**, which `ADR-011` explicitly does not have today |
| `docs/05` data model | whether the stored value is normalised (E.164-style) or kept as typed, and what the `UNIQUE` constraint on the number then means |
| `FR-31`, `FR-32`, `FR-33` | creation, personal-data minimality, and masking all read the number |
| the delivered client | two screens, plus whatever the selector does to the "type it exactly" helper sentence |
| **`FR-34` inspection** | its evidence is a recorded inspection of every use of the phone number; a format rule adds a use |

**Why it matters.** Exact-text matching is the current design's weakest usability edge: a person who types a space
differently from the administrator is told `account_not_found` and has no way to find out why. A selector removes that
class of failure — and in doing so makes the number a **structured value**, which is the part that needs a decision,
not just a control.

**Open questions for the Group Leader.**

1. **Does it change the requirement, or does it satisfy `CR-12` as written?** `CR-12` says one phone number per
   account; it does not say the number is free text. If the Group Leader reads a selector as *within* `CR-12`, this is
   a design change (`ADR-011` amended, data model revised) and **not** an M3 event. If it is read as a new
   requirement, it is a change request and **M3 becomes 3 or 4**.
2. **What is stored?** The number as typed, or a normalised form? Normalising makes matching reliable and makes the
   `UNIQUE` constraint mean what it looks like it means; it also changes what `FR-33`'s masking has to handle.
3. **What is the selector's list?** A fixed short list (for a Hong Kong university vote, a handful of codes), or a full
   country list? A fixed list is honest about scope; a full list is a data dependency nobody has asked for.

---

## What happens next

Neither draft is implemented, and **neither is in the round that is under review**. The sequence is:

1. the Group Leader gives a view on each (**in scope now**, **later round**, or **not accepted**);
2. the Customer decides, since only the Customer can change a requirement;
3. an accepted draft is written into `docs/01-requirements.md` with an acceptance criterion, **increments M3**, and is
   scheduled into a round;
4. a rejected draft is recorded as rejected with its reason, and stays here.

**Why this file exists.** The Customer asked for the two items to be written down before they were forgotten. A
requirement remembered in a conversation and acted on later is a requirement whose origin nobody can date; one written
down the day it was raised can be traced to the person, the words, and the round it did **not** enter.
