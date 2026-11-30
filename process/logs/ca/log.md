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
