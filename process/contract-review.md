# Contract review — the Project Manager's pass before signature

**Reviewer:** `pm` · **Date:** 30 November 2026 · **Documents reviewed:**
`contract/01-specification-negotiation.md` (23 KB), `contract/02-contract-terms.md` (44 KB)

A contract written only by the customer's side and never read by the delivering side is not a contract,
it is a shopping list. This is the delivering party's review, and it is recorded because the review — not
just the document — is what makes the terms agreed.

**Verdict: approved to sign, with one blocking defect fixed and three conditions noted.**

---

## What was checked

| # | Check | Result |
|---|---|---|
| 1 | Does the scope match the frozen requirements, one row per CR? | **Pass** — 13 rows covering CR-1…CR-13, each citing the journal entry that settles any customer decision |
| 2 | Is any placeholder left? | **Pass** — zero `[[…]]` in both contract documents and in `docs/` |
| 3 | Does it name a design anywhere in the scope section? | **Pass** — §3 states explicitly that it says what must be true, not how |
| 4 | Does the acceptance procedure match the charter's gate? | **Pass**, with a naming difference noted below |
| 5 | Does it commit the team to anything undeliverable? | **Pass**, see condition C1 |
| 6 | Does it omit anything the customer is entitled to? | **Pass** — §3 records scope additions as changes, and §5 prices them |
| 7 | Are the procedural windows filled and symmetrical? | **Pass** — same working day to present evidence, 24 hours to decide, and the symmetry is stated in §4.4 |
| 8 | Does the customer stay able to raise changes after acceptance? | **Pass** — the paragraph added at the customer's request is in §5.6 |
| 9 | Are the documents it cites real? | **FAIL — fixed** |
| 10 | Are the customer's obligations stated and achievable? | **Pass**, with condition C2 |

---

## F1 (BLOCKING, fixed) — the contract cited a file that did not exist

`BRIEF.md` is cited **eight times** in `02-contract-terms.md` (lines 245, 251, 344, 371, 439, 464, 473,
544) and is the authority for the deadline, the report's five areas and the submission rules. It lived
inside the deleted `final_project/` directory, so after the restart it was gone.

Every one of those citations was therefore dangling, including the final-acceptance clause that fixes
8 December 2026 as the deadline.

**Fixed:** `BRIEF.md` restored at the repository root from the course's own requirements. It contains no
project work — the deadline, the one-file rule, the 15–25 minute video, the logbook field limits and the
unresolved group facts. The group facts remain `[[…]]` placeholders because they are the customer's to
supply, not the team's to invent.

**Lesson for the paper:** the clean-slate restart deleted a file that another artefact depended on, and
the dependency was invisible until someone read the contract. This is documentation drift in the exact
form the archive demonstrated, caught only by the review step.

---

## F2 (advisory) — the charter's gate and the contract's artefact list are not identical

The charter lists eight artefacts A1–A8. The contract (§4.2) lists eight items, but merges A5 and A6 into
"the working build and its automated tests" and adds "the round's measurements" as its own item.

The substance matches; the numbering does not. A reviewer cross-checking the two documents will notice.
**Recommendation:** when the charter is next revised, align the numbering, or add a line to the contract
saying that its list is the charter's list with implementation and tests scored together. Not worth a
rewrite now.

---

## F3 (advisory) — §6.1 item 5 is a real commitment, not a formality

> "Browser evidence for client behaviours … produced by a script that asserts the effect happened"

This is the discipline learned from the archive, where a walkthrough captured two byte-identical
screenshots and called it evidence. Keeping it in the contract is right. It is also **work**: a browser
automation script has to be written and maintained. Accepted, and budgeted in the round plan.

---

## C1 — condition: the deadline is the binding constraint, not the scope

The contract commits the team to the full 12 requirements *and* the course deliverables — report,
presentation, video, logbook material — by 8 December. Eight days remain.

The contract's own §5.3 gives the honest mechanism: if the schedule is endangered, the customer chooses
between accepting the risk, deferring the item to future work, or narrowing another in-scope item. That
mechanism must actually be used rather than discovered on 7 December. **Condition of signing: the
schedule is reviewed at every round gate and the customer is told the moment the deadline is at risk.**

## C2 — condition: four facts are owed by the customer and are needed early

`BRIEF.md` and contract §6.2 item 6 both require: group number, member number, member names, group
leader status, and the video URL. The report cover, the logbook fields and the submission form all need
them.

The contract says "no later than 8 December 2026, 23:59". That is too late to be useful — the report is
being assembled before then. **Condition of signing: these are supplied before the report assembly
starts, not at the deadline.**

## C3 — condition: the Project Manager signs as the delivering party, not as the customer

The signature block must show two distinct parties. The Project Manager cannot sign on behalf of the
customer, and the customer cannot sign on behalf of the delivery team. If the customer's assistant has
already filled in both, that is a defect: it would make the contract a monologue.

---

## What the review did not cover

- **`contract/01-specification-negotiation.md`** was read for consistency with the frozen requirements
  but not line by line; its 23 KB of negotiation history is the customer's record, not the team's
  commitment.
- **Legal sufficiency** is not assessed. There is no money, no liability and no exclusivity in this
  contract, and §6.3 says so.
- **The course's marking scheme beyond `BRIEF.md`** was not re-read for this review.

---

## Sign-off recommendation

**Sign**, once the three conditions above are accepted. The blocking defect is fixed; the two advisories
do not affect the terms. The contract is unusually good: it states the limitations as plainly as the
promises, which is the property that makes it worth signing.
