# ADR-6 — What does a voter present to identify their account at the start of voter sign-in?

**Status:** accepted
**Date:** 30 November 2026
**Decision owner:** `dg-design`
**Traces to:** CR-10, CR-12; FR-23, FR-24, FR-34; gap G-1; UC-8
**Affects:** the identity module, the account data definition, the sign-in-code flow, the FR-34 inspection, and the UX sign-in screen

## Context

The requirements never say how a voter identifies their account at the start of voter sign-in. The specification records this as gap G-1, explicitly not a design matter, and refuses to invent an answer (`docs/02-specification.md` §1.4 and §7.3). The journal rules on 30 November 2026 (entry 009): **the voter signs in by typing the phone number on their account.** The ruling gives three reasons: it is the only identifier the system already holds, so no new personal data is added (CR-12); a separately issued account reference would be additional stored data, and a name is not unique; and the number's restriction in CR-12 is about what it may be used for elsewhere, not about the sign-in step, which is the delivery of the code. The ruling also says this is a **team proposal within the contract's proposal list** (the shape of sign-in), not a requirement change, so the customer may refuse it at a gate.

The requirement that conflicts with a literal reading is FR-34: "the phone number of an account is used only to deliver that account's sign-in code". If the phone number is also the sign-in identifier, it has a second use. The journal ruling settles that the sign-in step is the delivery step, so identification at sign-in is within it; but the design must not hide the tension, and the FR-34 inspection (ES-5) must enumerate the uses honestly.

The design also has to decide the exact matching rule. The specification invents no phone-number format (gap G-11): "the format of a phone number ... [is] not stated by the requirements; this specification invents neither a format rule nor a name-uniqueness rule". If the design normalises numbers (for example strips spaces), it has invented a rule about what counts as the same number; if it does not, uniqueness and sign-in are textual.

## Options

### Chosen option — the account's stored phone number, typed at sign-in, matched exactly

1. **The account holds one phone number, stored as the text the administrator supplied.** There is no separate account reference for the voter to present, no name-based lookup and no additional stored value.
2. **Starting sign-in:** the voter types a phone number. The system looks for the account whose stored phone number is **exactly equal** to the typed text. If none exists, the request is refused `account_not_found` and no sign-in code is generated (FR-23; AC-23.3).
3. **The sign-in code is generated for that account's phone number and handed to the delivery port** (ADR-4), and the voter presents it to complete sign-in (FR-24).
4. **No format rule is invented.** The system does not strip spaces, add or remove a country code, or validate a country-specific shape; it stores and compares the exact text. The consequence is stated as an accepted risk: a voter must type the number the same way the administrator entered it.
5. **The number is never displayed in full:** every interface shows the masked phone number (FR-33), and the masked value is the only phone representation presentation can obtain (ADR-5).
6. **This decision is a proposal, not agreed scope.** It is recorded here and carried in the round evidence pack for gate acceptance; if refused, this ADR is superseded and voter sign-in has no identification route until the customer or `ca` settles one (which would be a change, because a new identifier adds personal data or a new rule).

**The uses of the phone number, enumerated for FR-34 (ES-5).** This enumeration is the object of the inspection required by FR-34 and is repeated in `docs/04-architecture.md` §6:
- it is stored as the account's single phone number;
- it is typed by the voter to identify the account at the start of voter sign-in (the journal entry 009 ruling places this within the sign-in step);
- it is compared to enforce one account per phone number (FR-31);
- it is the target of the sign-in-code delivery (FR-23), and of a re-issued code (FR-27);
- it is shown in masked form wherever an interface shows it (FR-33).
- **No other use exists.** It is not used as a ballot value, a session value, a count, an audit value beyond the delivery record's account reference, a search key for accounts other than the exact sign-in lookup, or a display value in any other form.

**What enforces it.** The account data definition has exactly one phone field and no other identifier field; the sign-in lookup is one repository method that compares the exact text; the masked-phone value type is the only phone representation given to presentation. FR-34's inspection checks the enumeration above against the code and the stored records.

**What it costs.** The phone number now has an identification use as well as a delivery use, which is the tension FR-34 records; the journal ruling accepts it as within the sign-in step. The exact-text rule means a legitimate voter can be refused `account_not_found` for a typing difference, with no format correction. Anyone who knows a phone number can start sign-in for that account — and until release the code is shown on screen, so the accepted limitation is that possession of the phone number plus the screen is enough to complete sign-in.

### Alternatives considered

**F1 — the voter types their name.** *Rejected:* the requirements state no uniqueness rule for names (gap G-11), so a name cannot identify an account; making names unique would invent a rule and a refusal the requirements do not contain. The reason does not apply to the chosen option, which uses a value the system already holds per account exactly once. F1 does better on privacy exposure: a name is not a value that a stranger can use to start a sign-in for a known person.

**F2 — a separately issued account reference (a code or number printed/issued when the account is created).** *Rejected:* it would add stored data about the voter beyond the name and one phone number, which CR-12 constrains; and it would need an out-of-band issuance route the requirements do not describe. The reason does not apply to the chosen option, which stores nothing new. F2 does better on the identification use: the phone number would stay exclusively a delivery target, so FR-34 would pass on a literal reading, and the exact-text problem would disappear because the reference would be exact by design.

**F3 — a new personal value such as an email address.** *Rejected:* directly forbidden by CR-12's limit on personal data. F3 does better on identification reliability, because an email address is unique in practice, but it is not available.

## Named trade-off

**No new personal data and no new stored value versus FR-34's literal wording and the exact-text matching risk.** The ruling buys an identification route that adds nothing to the account; it sells the phone number's single-use reading and introduces a text-exactness risk that a format rule would remove (but a format rule would be invented behaviour).

## Decision matrix

Weights are stated before the scores and sum to 100; the basis of each score follows the table.

| Criterion | Weight | Chosen | F1 name | F2 issued reference | F3 new personal value | Why this weight |
|---|---|---|---|---|---|---|
| No new personal data or stored identifier (CR-12) | 35 | 5 | 5 | 2 | 1 | This is the requirement the ruling used to choose; a violation needs a change request |
| Reliable identification | 25 | 3 | 1 | 5 | 5 | Sign-in must identify one account unambiguously |
| No newly invented rule (gap G-11) | 20 | 3 | 5 | 5 | 1 | The specification forbids inventing a phone format or a name-uniqueness rule |
| Implementation cost | 20 | 4 | 4 | 2 | 3 | The schedule is fixed; issuance and support routes cost time |

**Weighted totals:** chosen 3.90; F1 3.80; F2 3.35; F3 2.40.

**Basis of the scores.** *Minimal data:* chosen 5 because nothing is added; F1 5 because a name is already held; F2 2 because an issued reference is new stored data; F3 1 because it is a new personal value. *Reliable identification:* chosen 3 because an exact phone number identifies one account but typing differences can misfire; F1 1 because names are not unique; F2 5 and F3 5 because both identify exactly. *No invented rule:* chosen 3 because exact matching is a rule in effect, though it is the absence of normalisation rather than a format rule; F1 5 because it adds no rule but cannot work; F2 5 because an issued reference is exact by construction; F3 1 because it adds a new data rule. *Implementation cost:* chosen 4 because the lookup is one method; F1 4; F2 2 because it needs issuance and an out-of-band route; F3 3.

## Decision

**Voter sign-in is started by typing the phone number stored on the account, matched as exact text with no format rule, and for FR-34 the use of the number is enumerated as: store, sign-in identification within the sign-in step (the journal entry 009 ruling), one-account-per-number comparison, sign-in-code delivery and re-issue targeting, and masked display — no other use.** The route is a proposal for gate acceptance, not agreed scope.

## What the rejected alternatives do better

- **F1 does not use the phone number for identification at all,** so FR-34 would pass literally, and a name is not a value strangers can use to target a sign-in. It fails only because names cannot identify accounts.
- **F2 preserves FR-34's literal single use of the phone number** and removes the exact-text problem by issuing an exact reference. It is rejected for adding stored data the requirement constrains, not for being worse engineering.
- **F3 is the most reliable to type and to support,** but it is a new personal value and cannot be taken without a change request.

## Reversal condition

This decision is reversed if any one of the following observable conditions holds:

1. **The gate refuses the phone-number route** (the customer overturns the proposal, which is the customer's right under contract §5.5), or `ca` rules that identification at sign-in is outside CR-12's sign-in step and requires a different route.
2. **The FR-34 inspection finds a use of the phone number that is not in the enumeration above** — an account lookup by partial number, a ballot value, a count key, an export or a display in full.
3. **Sign-in failures that the acceptance tests attribute to the exact-text rule become a defect the customer will not accept** — for example, a voter with the correct number cannot sign in because the administrator entered it with different spacing, and `ca` records it as a defect rather than a typing expectation.

On 1, the fallback is F2 — an issued account reference — with the change request that adds the stored value; on 3, the fallback is a stated normalisation rule as a proposal to the customer, because a format rule is invented behaviour that must be agreed, not assumed.

## Consequences

### What becomes easier

- The account holds exactly what CR-12 allows and nothing else; the FR-34 enumeration has a closed list to inspect.
- The sign-in screen needs one field and no account-reference issuing step; account creation stays as simple as FR-31 describes.
- One repository lookup, exact match, makes the sign-in start easy to test and to review.

### What becomes harder

- A voter must reproduce the administrator's exact text; support (which does not exist as a feature) would have to handle it operationally.
- FR-34's inspection must be read with the journal ruling in hand; a reader who takes FR-34 literally will see a second use and report it (`docs/04-architecture.md` §12 records the tension).
- Anyone who knows a phone number can start a sign-in; until release the code is on screen, so that is enough to complete it.

### Accepted risks

- **The phone number has an identification use.** Plain consequence: FR-34's "used only to deliver" is met only under the journal entry 009 reading; if `ca` reads it literally, this decision is reversed. Reported to `ca`; the exact wording of the ruling is quoted in `docs/04-architecture.md` §12.
- **Exact-text brittleness.** Plain consequence: a valid voter may be refused `account_not_found` because the number was typed or stored differently; the design invents no format rule to tell which differences are harmless. Reported to `ca` as gap G-11's consequence, with a reversal condition above.
- **Phone-number disclosure by guessing.** Plain consequence: an attempt with a known number reveals whether an account exists (`account_not_found` versus a generated code), and before release it can complete the sign-in; the requirement itself fixes this refusal, and rate limiting is out of the delivered scope (`docs/01-requirements.md` §4.3). Reported to `ca`.
