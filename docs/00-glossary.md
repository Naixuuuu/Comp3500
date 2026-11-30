# 00 — Glossary: the canonical vocabulary of the project

| | |
|---|---|
| Document | A0 — glossary and canonical vocabulary |
| Prepared by | `ca`, the Customer's Technical Assistant |
| Status | **In force for all text written after 30 November 2026.** |
| Date | 30 November 2026 |
| What it fixes | One term per concept, its definition, and the words that must not be used for it. Two names for one thing is how documents start contradicting each other. |
| Applies to | Every project document: requirements, specification, use cases, design decisions, UX, module and interface documentation, tests, round reports, the report and the slides. |
| Exempt | Verbatim quotations of the Customer's statement. The Customer's own words, including the Chinese quotations in `docs/01-requirements.md`, are evidence and keep the Customer's wording; the English around a quotation uses the canonical term. |
| Process vocabulary | Round, gate, increment, prototype, artefact, definition of done, journal and log are defined in `process/00-charter.md` (§2–§9) and are not redefined here. If this glossary and the charter disagree about a process word, the charter governs. |

---

## 1. Rules

1. **One concept, one term.** Use the canonical term exactly as written. Do not introduce a second name for the same concept, however natural it sounds in the sentence.
2. **The "Never write" column is binding.** A word listed there is not used for that concept in any project document. If the word is needed for a different concept, define that concept here first.
3. **Quotations are exempt, and only quotations.** The Customer's words may appear verbatim, including in Chinese. The prose around them still uses canonical terms.
4. **Normative text uses the term in full.** In requirements, acceptance criteria and tests write "voting form", not "form". Prose may shorten to "form" once the referent is unambiguous.
5. **Requirements name no technology.** Requirements and acceptance criteria name no technology and no mechanism; that is the A1 gate condition in `process/00-charter.md` §4. Technical vocabulary, including mechanisms the design chooses, belongs in design, module and test documents.
6. **Undecided concepts have no term.** If the Customer has not decided a concept, do not name it and then use it as if settled. Record it as an open question (`[[CUSTOMER TO DECIDE: …]]`) in `docs/01-requirements.md` §5, and give it a term only after the Customer answers.
7. **Adding a term.** A term may be added only when the Customer has decided the concept, or when the delivery team has legitimate design authority for it (a recorded design decision). Add the term and its banned synonyms here in the same round.
8. **Precedence.** If this glossary and a product document disagree, the document is wrong until the glossary is amended through rule 7. If this glossary and the charter disagree about a process word, the charter governs.

---

## 2. Actors and product terms

| Term | Definition | Never write |
|---|---|---|
| **Administrator** | The person the Customer calls 网站管理员 / 管理员. The person entitled to sign in as administrator, create, view, change and delete voting forms, change a voting form's countdown, and see live counts. | admin · site admin · superuser · operator · manager · site owner. ("Project manager" is a different person in this project: the `pm` role, not the administrator.) |
| **Sign in** (verb), **sign-in** (noun) | To establish, with the system, that the person is signing in as administrator. The Customer's words are 管理员登陆界面 ("an administrator sign-in interface"). | login · log in · log on · logon · authenticate · access the system. ("Login" is banned because it is the name of a mechanism; the requirement is the administrator's ability to sign in.) |
| **Voter** | The person the Customer calls 用户: a person who casts, or attempts to cast, a ballot on a voting form. How the system recognises a voter is an open question. | user · elector · participant · respondent · account holder · client. ("User" is banned because the Customer's word does not say whether it means an account or a real person; see `docs/01-requirements.md` OQ-1 and OQ-10.) |
| **Voting form** | The unit the Customer calls 投票表单: a named thing the administrator creates and voters vote on, with its own options, its own countdown and its own recorded ballots. | election · poll · survey · ballot form · polling form · questionnaire · vote sheet. ("Election" is banned because the Customer's system holds several forms, not one contest with candidates; "ballot form" is banned because it mixes the form with the ballots cast on it.) |
| **Option** | One of the things a voter may choose on a voting form. The Customer's word is 选项. | candidate · choice · answer · item · alternative. ("Candidate" is banned because the Customer's statement has no candidate, person or party concept.) |
| **Ballot** | One voter's recorded selection on one voting form. | vote (as a noun for the record) · vote record · poll response · submission · ballot paper. |
| **Cast a ballot** (verb) | To record a selection on a voting form, producing a ballot. Canonical in normative text. | to vote (in a requirement or acceptance criterion) · submit a vote · poll · ballot (as a verb). Explanatory prose that explains the Customer's own words may say "vote twice"; it must not then use "vote" as the name of the system's concept. |
| **Recorded ballot** | A ballot the system has accepted and kept. Counts are made from recorded ballots. | saved vote · stored vote · vote record · ballot log. |
| **Countdown** | The display on a voting form of the time remaining before voting on that form stops. It changes as time passes and reaches zero at the moment voting stops. | timer · clock · deadline · time-to-live. ("Deadline" is banned because it implies a moment the Customer has fixed; the administrator may change the countdown, CR-8.) |
| **Countdown zero** (also written **zero**) | The moment at which a voting form's countdown reaches zero. From that moment the system accepts no more ballots on that form. | deadline · expiry · cut-off · close time · closing time · end time. |
| **Text message** | The kind of message the Customer requires to be sent to a voter's phone number for phone verification (the Customer's words: 发短信). The channel is part of the requirement, not a design choice. | SMS (in requirement documents; design documents may name the service and its technology) · notification · alert. |
| **Phone verification** | The process that confirms a voter can receive messages at the phone number the voter claims: the system sends a message to that number and checks that the voter received it. | OTP · one-time password · one-time code · verification code · 2FA · two-factor authentication · second factor · phone authentication · phone-number validation (checking the format is not verification) · SMS verification. These name or assume a mechanism the Customer did not specify; the requirement is the verification, the mechanism belongs to the design. |
| **Live count** | The current number of recorded ballots per option on a voting form, counted as ballots are recorded. Only the administrator may see it (CR-11). | results · result · tally · running total · partial results · score · standings. ("Results" is banned: the Customer requires no published count; whether a count after voting stops may be seen is open, OQ-9.) |
| **Single-ballot rule** | The Customer's rule that the same voter cannot cast more than one ballot on a voting form (CR-6). Who counts as the same voter and whether the rule covers one form or all forms are open (OQ-1). | one person one vote · double-vote prevention · duplicate check · uniqueness constraint. (Each of these assumes OQ-1's answer.) |
| **Ballot linkability** | Whether a recorded ballot can be connected to the voter who cast it. The Customer's statement requires neither linkability nor unlinkability; it is an open question (OQ-4), and the answer has a privacy consequence. | traceability (reserved: it means the requirement chain, not ballots) · attribution · anonymity · voter-ballot mapping. |

---

## 3. Documents and verification terms

| Term | Definition | Never write |
|---|---|---|
| **Requirement of record** | A requirement that is current and binding after all Customer changes. The requirements of record are CR-1 … CR-6 and CR-8 … CR-11. | final requirement · original requirement · baseline requirement. |
| **Withdrawn requirement** | A requirement the Customer explicitly removed by a later statement. It stays recorded with the Customer's own reason, is not built, and has no acceptance criterion. CR-7 is the only withdrawn requirement. | deleted requirement · dropped requirement · removed requirement · cancelled requirement. (Requirements are not deleted: they are withdrawn, and the withdrawal stays on the record.) |
| **Change request** | A statement by the Customer, after the frozen statement, that adds, changes or withdraws a requirement. It is recorded in the journal and applied in the requirements of record; the frozen statement is never edited. | amendment (the frozen statement uses it for batch 2; new documents say "change request") · tweak · clarification · scope update. |
| **Open question** | A matter the Customer has not decided, recorded as `[[CUSTOMER TO DECIDE: …]]`. Neither the delivery team nor the Customer's assistant decides it. | TBD · to be confirmed · assumption · placeholder. (An open question is a missing decision; a placeholder is a missing fact.) |
| **Placeholder** | A fact that is not yet known and must be filled in before the gate, marked `[[…]]`. It is never guessed. | TBD · unknown · xxx. |
| **Team default** | A behaviour the delivery team adopts on its own authority where the Customer has not decided. It is not a requirement, it is recorded in the contract record, and the Customer may overturn it by a change request. | assumption · customer decision · requirement. |
| **Acceptance criterion** | A statement of behaviour observable from outside the system that shows whether one requirement is met, written so that the result can be judged pass or fail. | success criterion · acceptance test · test case · definition of done. (A test case is a different artefact: a concrete test; the definition of done is the charter's term for a finished artefact.) |
| **Traceability** | The chain that connects a Customer requirement to the functional requirements, use cases, design decisions and tests derived from it: CR → FR → UC → ADR → TST (`process/00-charter.md` §5). | mapping · coverage · trace · linkability. (Linkability is reserved for ballots: see ballot linkability.) |
| **Evidence** | A named test result, a screenshot that shows the claimed state, or a recorded command, cited beside the claim it supports. A claim without evidence is a finding, not a fact. | proof · claim · assertion · "the tests pass". ("Proof" overstates what evidence does; "the tests pass" is a claim about tests, not evidence that a requirement is met. A screenshot is one kind of evidence and may be false: it must show the claimed state.) |
| **Requirement identifier** | CR-n for a Customer requirement, FR-n for a functional requirement derived from it, UC-n for a use case, ADR-n for a recorded design decision, TST-n for a test. The scheme is fixed in `process/00-charter.md` §5. | REQ-n · R-n · FR-001 · "the voting requirement" (a requirement is cited by its identifier, never described by position). |
| **Out of scope** | Something the Customer has explicitly agreed the system will not do. The only out-of-scope item in this project is CR-7. | future work · excluded · not required · won't do. ("Not required" is not out of scope: something not required needs no Customer decision; something out of scope has one.) |

---

## 4. Concepts the Customer has not required or decided: reserved words

These words name concepts the Customer's statement does not require, or concepts whose scope the Customer has not decided. They must not be used as if they were requirements, and they must not be presented to the Customer as already excluded.

| Word or concept | Why it is not used | What to write instead |
|---|---|---|
| **Results**, **published results** | The Customer requires no count visible to voters; the only count in the statement is the administrator's live count (CR-11). Who may see a count after voting stops is open (OQ-9). | "live count" for the administrator's running count; "open question OQ-9" for a count after voting stops. |
| **Receipt** | The Customer does not require the voter to receive proof that a ballot was recorded. | "recorded ballot" for the system's record. A receipt the team proposes is a scope addition needing a change request. |
| **Audit trail**, **audit log** | Not required by the Customer's statement; the project record treats it as a team extra that the Customer must accept or refuse. | "recorded ballot" for ballots. If an event history is built, it is a design decision and is written up as one; the term appears only in design documents. |
| **Voting window**, **opening time**, **closing time** | The Customer describes a countdown that stops voting at zero and does not describe an opening moment (OQ-8). | "countdown", "countdown zero", "stops accepting ballots". Use "window" only after OQ-8 is answered and the concept is defined here. |
| **Voting session** | Same reason as voting window; "session" also collides with a sign-in session. | "voting form" and "countdown". |
| **Candidate** | The Customer's options are not candidates; no person or party concept is stated. | "option". |
| **Election** | The Customer's system holds several voting forms; the word "election" imports a single-contest, candidate-based meaning the statement does not have. | "voting form". |
| **OTP**, **one-time password**, **one-time code**, **verification code** | Mechanisms the Customer did not specify; the requirement is phone verification (CR-10). | "phone verification". A mechanism appears in design documents only after a recorded design decision. |
| **2FA**, **two-factor authentication**, **second factor** | The Customer did not state a two-factor scheme; phone verification is the requirement. | "phone verification". |
| **API**, **provider name** | The requirement names no service. Choosing the text-message service is the delivery team's job (CR-10), and the choice belongs in design documents. | "text-message delivery service" whenever scope or cost is being discussed; the service's name in design documents. |
| **Voter roll**, **eligible-voter list** | Not in the Customer's statement; how a voter becomes known to the system is open (OQ-10). | "voter"; "open question OQ-10" for enrolment. |
| **Role** | The Customer describes an administrator and voters, not a role system. | "administrator", "voter". The design may use roles as a mechanism, recorded as a design decision. |
| **Form** (alone) | Bare "form" is ambiguous: it can mean a data-entry form, a request form, or a voting form. The canonical term is "voting form". | "voting form" in normative text; "form" is acceptable in prose once the referent is unambiguous. |

---

## 5. Terminology debt in documents written before this glossary

Documents written before 30 November 2026 use some words this glossary bans. They are listed so the debt is visible; it is not a waiver. `process/00-charter.md` §6 requires every artefact's terminology to match this glossary, so these documents must be brought into line at their next editing pass. The frozen statement is exempt because it is evidence.

| Document | Non-conforming text | Action |
|---|---|---|
| `contract/01-specification-negotiation.md` | "ballot form", "administrator login" | Replace with "voting form" and "administrator sign-in". The archive descriptions in that document may keep the archive's own names when they are clearly labelled as the archive's. |
| `contract/02-contract-terms.md` | "ballot form", "administrator login", and the reserved words "receipt", "second factor", "window", "role", "server", "client", "tally" used while stating proposed behaviour | Replace the two banned synonyms. Each reserved word marks a proposal the Customer has not accepted; it needs a design decision behind it or it must be reworded as a scope proposal for the Customer to accept (see the findings in the assistant's log). |
| `process/03-metrics.md` | "design (two options)" as the method, and D2's formula "M5 with two options" | Not a vocabulary item: the charter's §8 amendment (one option plus a mandatory alternatives section) supersedes it. The measurement plan must be corrected through the journal; recorded for the project manager. |
| `README.md` | "two competing options with a decision matrix" | Same charter §8 amendment; recorded for the project manager. |

New text written after this date must comply. Where an existing document and the glossary conflict, the document is the one to correct.
