# Log — `ca`, the customer's technical assistant

One entry per session. Append-only.

---

## 001 — 30 November 2026 — specification negotiation and contract terms (draft)

**Session context.** The repository was restarted from an empty tree during this session
(`process/01-journal.md` entry 000). The working tree at the end of the session contains the process
documents and this contract record; `docs/`, `src/` and `tests/` do not exist yet. The two contract
documents were first prepared against the archived first attempt, then re-issued under the new
structure after the restart, because the lead's brief arrived before the restart and the working
tree it referred to (`app/`, `final_project/`) no longer exists.

**Produced.**

- `contract/01-specification-negotiation.md` — the customer's CR-1…CR-6 (from the archived
  `final_project/rounds/round-01.md`), the 13 open points, what the archived prototype did about
  each, the evidence I checked (E1–E5), and the counting: 1 open point settled by a customer
  decision, 12 running on team defaults. All customer decisions are left as
  `[[CUSTOMER TO DECIDE: …]]`.
- `contract/02-contract-terms.md` — scope per requirement, acceptance procedure against the
  charter's artefact gate and the fixed metrics, change procedure, what each side owes, carried
  risks (including the process risks that caused the restart), open decisions blocking signature,
  termination/abandonment, sign-off with placeholders.

**Could not decide (escalated to the customer, not answered here).** The 13 open decisions in
document 1 section 9 / document 2 section 8. The most consequential: deterministic voter
fingerprints (ballot linkability), simulated phone delivery and who pays for real delivery,
entitlement per account versus per person, permanent lockout with no recovery, and the audit trail's
evidentiary strength.

**Asked of the customer.** To answer those 13 decisions by `[[CUSTOMER DECISION DEADLINE]]`, to
confirm the out-of-scope list, and to confirm the contract model (specification-based fixed scope if
the open points are answered at signature; otherwise the time-boxed incremental fallback).

**Findings recorded for the delivery team.**

1. The only customer-authored decision in the record is the withdrawal of CR-7; every other
   "customer rule" in the archived code comments is a team decision presented as a customer rule.
2. `docs/01-requirements.md` and `docs/00-glossary.md` — my other named deliverables — do not exist
   in the new tree, so M1 = 6 (CR-1…CR-6) and M2 = 0 at the time of writing. The requirements of
   record currently exist only in the archive (`attempt-1-baseline:final_project/rounds/round-01.md`)
   and must be re-recorded verbatim before the specification is written, because both measurement
   conditions must receive the same input text.
3. The contract record cannot be signed until the open decisions are answered or explicitly
   defaulted by the customer.

---

## 002 — 30 November 2026 — both contract documents revised against the frozen statement

**Context.** Round 0 froze the customer's statement in `docs/00-customer-statement.md` (two batches;
hash in `process/logs/pm/log.md`) and amended charter section 8 to single-option design. This entry
records the revision of both contract documents against that frozen input.

**Produced (revised in place).**

- `contract/01-specification-negotiation.md` — records batch 1 (CR-1…CR-6) and batch 2 (CR-7…CR-11),
  marks CR-7 as the customer's withdrawal, and classifies the open points: **5 settled by the
  customer's batch-2 decisions, 11 remaining team defaults**. The archive-era count of one customer
  decision and twelve team defaults is superseded and is flagged as not quotable.
- `contract/02-contract-terms.md` — scope per requirement from the frozen statement, acceptance
  against the charter gate and the fixed metrics, change procedure, obligations, carried risks,
  the 11 open decisions, termination and sign-off. The archive is recorded as out-of-contract and
  reusable as design knowledge only (journal entry 004).

**Measured for the record.** M1 = 6 statements in batch 1 + 5 in batch 2 (one a withdrawal) = 10
effective requirements of record. M2 = 0 at the time of writing, because `docs/01-requirements.md`
does not exist yet.

**Could not decide (escalated).** The 11 open decisions in document 1 section 9 / document 2
section 8. The five batch-2 decisions are the customer's and are not re-opened.

**Asked of the customer.** Decide the 11 defaults by `[[CUSTOMER DECISION DEADLINE]]`; confirm the
out-of-scope boundaries; confirm the contract model (specification-based fixed scope if the defaults
are answered at signature, otherwise the time-boxed incremental fallback).

---

## 003 — 30 November 2026 — requirements of record (v2) and glossary; the four customer decisions folded in

**Context.** The frozen statement (`docs/00-customer-statement.md`, SHA-256 verified this session:
`14E8999AB834D2415B41A58553E9B91DF2498755B4456D72DD8453040F67B99B`, matching the project manager's
record) and the Customer's decisions in `process/01-journal.md` entry 005 are the inputs. This session
produced my two named deliverables for the first time and folded the four decisions in as requirements,
not open questions. Entry 002's running figures are superseded (see Measured).

**Delivered.**
- `docs/01-requirements.md` — v2, 179 lines, 6,029 words (counted from the file with
  `(Get-Content ... | Measure-Object -Line).Lines` and a whitespace split). Fixed shape: context
  and purpose; 12 requirements, the Customer's words quoted once each, a plain restatement and a
  testable acceptance criterion; the 2 actors; out of scope (the CR-7 withdrawal in full, and the
  limitations the Customer accepted in the four decisions); 7 open questions.
- `docs/00-glossary.md` — v2, 88 lines, 3,286 words. Canonical terms counted by table: 19 actor/product
  terms and 13 document/verification terms, each with a binding "Never write" column; reserved words
  for concepts the Customer has not required; and the terminology debt in the documents written before
  the glossary.

**Measured (commands recorded).**
- **M1 = 12** requirements of record: CR-1…CR-6, CR-8…CR-11, CR-12, CR-13.
  `(Select-String -Path docs/01-requirements.md -Pattern '^### CR-\d+ —').Count` → 12.
- **M2 = 12** requirements with a testable acceptance criterion.
  `(Select-String -Path docs/01-requirements.md -Pattern '^\*\*How we will check it works\.\*\*').Count` → 12.
- **Withdrawn = 1** (CR-7, interface simplicity), recorded in §4.1 and not counted in M1.
- **Open questions = 7**; `(Select-String -Path docs/01-requirements.md -Pattern '^### OQ-\d+ —').Count`
  → 7; `CUSTOMER TO DECIDE` markers → 7.
- A first draft from the frozen statement alone recorded M1 = 10 / M2 = 10. The four decisions in journal
  entry 005 added CR-12 and CR-13 and refined CR-5, CR-6 and CR-10, giving v2's 12 / 12. They are
  clarifications supplied before the first specification exists, not post-specification changes; M3 is
  the project manager's call.

**Decided under delegation (recorded, not implicit).** The Customer delegated the ballot-linkability
trade-off (journal entry 005, D-SECRECY). I decided that **a recorded ballot must not be connectable to
the account that cast it** (CR-13). Reason in one sentence: a voter's choice should not be recoverable
from the system's records by whoever runs the system, and the one-ballot rule can still be enforced
without keeping a link between account and ballot. Cost recorded: the stored records can no longer
refuse a second ballot on their own, so the duplicate guard rests on the single step that records the
ballot and marks the account as having voted, and that step must be directly tested. Reversal condition
recorded: if a second ballot from the same account is ever accepted in testing or at acceptance, the
alternative — a stored link between ballot and account — becomes necessary. The journal requires this in
an ADR; the requirements document carries the decision text, and the design group must raise the ADR
before design starts.

**Escalated.** Seven open questions remain, all in `docs/01-requirements.md` §5: whether voting may
resume after the closing time; who pays for paid delivery at release and what happens when a real
message cannot be delivered; one option or several per ballot; changing or deleting a form that already
holds ballots; who may see a final count after voting stops; confirmation of the proposed out-of-scope
list; and what may be kept of voters' phone numbers. The Customer must also read and confirm the
requirements before they are frozen.

**Found (requirements phase).**
1. **F-1 — source defect.** The frozen statement's batch-1 quotation lists six items but does not
   contain the interface-simplicity item that batch 2 withdraws, so the withdrawal has no referent
   inside the frozen text. The archived record supplies the wording (`界面尽可能保持简洁`), and the archive
   is a reconstruction, so the fact and subject are firm and the exact characters are not. Not repaired:
   the frozen file is evidence and both measurement conditions receive the same text. Recorded in §4.1.
2. **F-2 — typographical defect.** Frozen batch-1 item 2 reads `对项`, which is not a word; the archived
   record has `选项` ("option"). Read as "option"; the meaning is not changed.
3. **F-3 — the CR-7 numbering is a recording convention, not the Customer's words.** The Customer made
   six first-batch items and five second-batch statements; the journal numbers the second batch CR-7…
   CR-11 with CR-7 given to the withdrawal (the withdrawn item's old number) and CR-8…CR-11 to the four
   substantive statements. The requirements document explains the gap at CR-7 rather than renumbering
   silently.
4. **F-4 — design dictating requirements in `contract/02-contract-terms.md` §3.** Its per-requirement
   scope rows state as scope what the Customer has not decided or did not say: one ballot records
   exactly one option (OQ-3 is open), a receipt, immutability of ballots, a "second factor", "server"
   and "client", a "window", and a real text message before release (journal entry 005 decides
   simulated delivery until release). This is the failure mode the ca role exists to catch; the contract
   rows must be aligned with `docs/01-requirements.md`. Also recorded in the glossary's debt table.
5. **F-5 — the four decided points were still listed as open** in `contract/01-specification-negotiation.md`
   §3 and §9 and in its counts; superseded by journal entry 005 and by this session's documents.
6. **F-6 — process drift.** `README.md` and `process/03-metrics.md` still describe the design method as
   "two options" / "two competing options", contradicting charter §8 as amended (one option plus a
   mandatory alternatives section). Reported, not edited: not my artefact.
7. **F-7 — the glossary now defines "audit trail"** because the D-SMS decision records the demonstration
   code there. It is a team-provided record, not a customer requirement in itself, it is not
   tamper-evident, and the glossary forbids any claim that the phone was verified.

**Not done / blocked.** Nothing blocked. The requirements document is a draft for the Customer to read
and confirm; it is not frozen until they do. The ADR for CR-13 and the alignment of both contract
documents with journal entry 005 are for the design group and the project manager respectively.

---

## 004 — 30 November 2026 — the last seven answers folded in; requirements frozen; contract record aligned

**Written after the fact, in the same working session.** Journal entry 006 arrived while the contract
alignment was in progress; the requirements freeze and the alignment are recorded together here.

**Produced.**
- `docs/01-requirements.md` v3 — **FROZEN**: 202 lines / 6,647 words at the final count. All seven
  journal-006 answers are folded in: no resumption (CR-4, CR-8, CR-9); release delivery paid by the
  project, with failures reported, recorded and re-issued and never silently blocking a voter (CR-10);
  exactly one option per ballot (CR-2); form protections — never delete a form holding ballots, not
  editable once closed, options freeze at opening (CR-3, CR-4); final count visible to any signed-in
  account (CR-11); the out-of-scope list confirmed with the accessibility exception stated explicitly
  (no conformance claim, but measurement and reporting required, §4.3); phone number only, used only
  for the sign-in code, masked everywhere, no other personal data beyond name and number (CR-12).
  M1 = 12, M2 = 12, open questions 0, placeholders 0, M3 = 0.
- `contract/01-specification-negotiation.md` and `contract/02-contract-terms.md` aligned to journal
  entries 005/006 and the frozen requirements: each settled point names its journal entry; scope rows
  state agreed outcomes only, with team proposals moved to a separate list; the eleven decisions are
  tabulated; the out-of-scope list is confirmed; the accessibility exception is in both.
- `docs/00-glossary.md` v3: new terms Final count, Delivery failure, Masked phone number, Personal
  data, Accessibility measurement and Frozen requirements; **Proposal** replaces **Team default**;
  the placeholder markers are described without leaving bracket tokens in the text.

**Measured.** M1 = 12 (`Select-String -Path docs/01-requirements.md -Pattern '^### CR-\d+ —'` → 12);
M2 = 12 (`'^\*\*How we will check it works\.\*\*'` → 12); open-question headings 0; `CUSTOMER TO
DECIDE` markers 0; `[[...]]` placeholder tokens: requirements 0, glossary 0, contract/01 0,
contract/02 18 at the moment of freezing (all contract facts: process windows, names, group data).
Contract/02 then grew again in entry 005, where the token count reached 0.

**Found.** (1) The contract record was stale on 30 November: contract/01 still listed the eleven
decided points as open defaults, and contract/02 §3 stated design choices (one option per ballot, a
receipt, ballot immutability, "second factor", "server"/"client", "window", a real text message before
release) as agreed scope. Fixed; the drift is the finding recorded as F-4 in entry 003. (2) The
precedence orderings differ: contract/02 §1 ranks the contract first and the frozen statement second,
while `docs/01-requirements.md` §1 says the frozen statement and the journal govern if the requirements
document disagrees. No substantive conflict was found in the documents' content; recorded for the gate
(F-10, still open at entry 005). (3) Source defects F-1 and F-2 are unchanged and remain recorded.

**Escalated.** Nothing new: all eleven decisions were in the journal, and the requirements were frozen
with none open.

**Not done / blocked.** The contract model and the procedural windows were the last open terms. They
were settled in journal entry 007 and applied in entry 005.

---

## 005 — 30 November 2026 — contract finalised: model confirmed, windows set, zero placeholders

**Context.** Journal entry 007: the Customer confirmed the specification-based fixed-scope contract
model (the time-boxed incremental alternative was rejected) and set every procedural window; the
signature date is 30 November 2026.

**Delivered (final).**
- `contract/02-contract-terms.md` v3 FINAL, 437 lines / 7,236 words / 45,476 bytes: §2 records the
  journal-007 model decision, with the Lecture 3 tension paragraph kept and sharpened (incrementality
  confined to implementation below the frozen specification); §4.4 carries the windows (round evidence
  pack and round report on the same working day, acceptance verdict within 24 hours) and states that
  **the windows bind both sides equally**; §5.1, §5.3 and §5.5 updated (change assessment on the same
  working day; a proposal that adds customer-visible capability is also a change); §5.6 adds "the
  customer is not locked out"; §6.1 rows 7 and 12 and §6.2 rows 3 and 6 carry the values, the group
  facts row is rewritten without tokens and the data deadline set to the submission date; §9.1 notice
  period 24 hours; §9.1/§9.4 no longer refer to unsigned terms; §10 records the signature date
  30 November 2026 with signatories identified by role (names written on the signed copy); Appendix C
  records journal entry 007.
- `contract/01-specification-negotiation.md` FINAL, 230 lines: status FINAL; §9 rewritten — no
  requirement- or contract-level decisions remain, M3 = 0, customer not locked out.
- `docs/00-glossary.md` v4, 93 lines: rule 6 routes new questions through the change procedure; the
  proposal rule aligned with the contract; §5 debt table updated (contracts, metrics and README now
  aligned; one stale M5 phrase recorded for the project manager).

**Measured (commands recorded).**
- `[[...]]` placeholder tokens, final: `contract/` = **0** (contract/01 0, contract/02 0); `docs/` =
  **0**. Command: `(Select-String -Path 'contract\*.md' -Pattern '\[\[[^\]]*\]\]' -AllMatches).Matches.Count`
  → 0; the same command over `docs\*.md` → 0.
- Requirement measures are unchanged by journal 007 (it changes no requirement): M1 = 12, M2 = 12,
  M3 = 0, open questions 0, placeholders 0 in `docs/01-requirements.md`.
- The 18 contract placeholders from entry 004 were resolved: six procedural windows filled with the
  journal-007 values, the signature date filled, and the remaining group/name tokens removed rather
  than invented — the sign-off block identifies signatories by role and states that names are written
  on the signed copy; the group-facts row states that the Customer supplies those facts by the
  submission deadline (8 December 2026, 23:59).

**Found.** Remaining cross-document items, reported and not silently fixed:
- **F-8** `process/00-charter.md` §4 artefact A4 still says the UX design "states conformance against
  a named standard, with computed evidence". That contradicts the journal-006 decision (no formal
  accessibility conformance claim; measurement and reporting instead) as carried in
  `docs/01-requirements.md` §4.3, `contract/01` §6 and `contract/02` §4.2/§6.1. It is a
  process-document conflict for the project manager to align through a journal entry, not a
  contract-requirements conflict.
- **F-9** `process/03-metrics.md` M5's description still says "whether the two-option rule was
  applied" — stale after charter §8; the method row and D2 are already corrected. Wording only.
- **F-10** Precedence orderings differ: `contract/02` §1 ranks the contract first and the frozen
  statement second, while `docs/01-requirements.md` §1 says the frozen statement and the journal govern
  if the requirements document disagrees. No substantive conflict was found in the documents' content;
  recorded for the gate rather than edited unilaterally.
- No substantive contradiction remains between the contract, the frozen requirements and the glossary:
  all 12 requirements map one-to-one, the out-of-scope list is identical, and M1/M2/M3 match.

**Escalated.** Nothing further: the model and the windows are the Customer's (journal 007). Signature
and the group's own facts remain the humans' to execute.

**Not done / blocked.** None. The requirements and the contract are final; the design group can start.

**Correction, same session.** The line counts in entries 004 and 005 were taken with
`(Get-Content $f | Measure-Object -Line).Lines`, which counts **non-blank** lines only. Total lines,
counted from the raw text, are: `docs/01-requirements.md` 343 (202 non-blank), `docs/00-glossary.md`
112 (93), `contract/01-specification-negotiation.md` 286 (230), `contract/02-contract-terms.md` 544
(437). The word counts and byte sizes in entry 005 stand (6,647 / 3,816 / 3,860 / 7,236 words;
39,889 / 22,958 / 23,732 / 45,476 bytes). Also noted, outside my artefacts: `BRIEF.md` was restored
this session (untracked) and still carries 5 group-fact placeholder tokens — group number, member
number, member names, group leader and video URL. Those are the Customer's facts to supply, as the
file itself says and `contract/02` §6.2 item 6 records; they are outside `contract/` and `docs/`, both
of which contain zero placeholder tokens.


