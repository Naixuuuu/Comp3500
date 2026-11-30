# 00 — Glossary: the canonical vocabulary of the project

| | |
|---|---|
| Document | A0 — glossary and canonical vocabulary |
| Version | 3 — aligned with the frozen requirements (`docs/01-requirements.md` v3) and with `process/01-journal.md` entries 005 and 006 |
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
2. **The "Never write" column is binding.** A word listed there is not used for that concept in any project document, and in particular never in a requirement, an acceptance criterion or a test. If the word is needed for a different concept, define that concept here first.
3. **Quotations are exempt, and only quotations.** The Customer's words may appear verbatim, including in Chinese. The prose around them still uses canonical terms.
4. **Normative text uses the term in full.** In requirements, acceptance criteria and tests write "voting form", not "form". Prose may shorten to "form" once the referent is unambiguous.
5. **Requirements name no technology, and no unproven claim.** Requirements and acceptance criteria name no technology and no mechanism, and they do not claim a guarantee the system does not give. The system does not verify that a voter owns a phone number, and no document may say that it does (`docs/01-requirements.md` §4.2).
6. **Undecided concepts have no term.** If the Customer has not decided a concept, do not name it and then use it as if settled. In this project the requirements were frozen with no open questions (journal entry 006); if a new question arises it is recorded in the requirements with the words CUSTOMER TO DECIDE inside double square brackets, and given a term only after the Customer answers.
7. **Adding a term.** A term may be added only when the Customer has decided the concept, or when a decision the Customer delegated has been recorded (journal, with its reason, cost and reversal condition). Add the term and its banned synonyms here in the same round.
8. **Precedence.** If this glossary and a product document disagree, the document is wrong until the glossary is amended through rule 7. If this glossary and the charter disagree about a process word, the charter governs.

---

## 2. Actors and product terms

| Term | Definition | Never write |
|---|---|---|
| **Administrator** | The person the Customer calls 网站管理员 / 管理员: the person entitled to sign in as administrator; create, view, change and delete voting forms within the protections in CR-4; change a voting form's countdown until it closes; see live counts; see a final count; and create voter accounts. | admin · site admin · superuser · operator · manager · site owner. ("Project manager" is a different person in this project: the `pm` role, not the administrator.) |
| **Voter** | The person the Customer calls 用户: a person who casts, or attempts to cast, a ballot through an account. One person may hold more than one account — the system cannot tell that two accounts belong to the same person (`docs/01-requirements.md` §4.2). | user · elector · participant · respondent · client. ("User" is banned because the Customer's word does not say whether it means an account or a person; "account" is a different concept and has its own term.) |
| **Account** | The record the system keeps for one voter: it holds a name and exactly one phone number, and it can cast at most one ballot on a given voting form. Accounts are created by an administrator; a voter signs in to their own account (CR-12). | user · profile · voter record · login · membership. |
| **Sign in** (verb), **sign-in** (noun) | To establish with the system that a person is an administrator (administrator sign-in) or that a voter holds an account (voter sign-in, which includes the sign-in code). The Customer's words for the administrator's are 管理员登陆界面. | login · log in · log on · logon · authenticate · access the system. ("Login" is banned because it names a mechanism; the requirement is the ability to sign in.) |
| **Sign-in code** | The code generated for the phone number of an account when a voter signs in. Until release it is shown on the screen and recorded instead of being sent as a message; it must be typed back to complete sign-in, and a wrong code does not complete it (CR-10, journal entry 005). It confirms the code, not ownership of the phone. | OTP · one-time password · one-time code · verification code · password · PIN · token. (The Customer's decision calls it a one-time code; project documents say "sign-in code".) |
| **Delivery failure** | A failure to deliver a sign-in code to a voter at release. It is an error the system reports, the event is recorded, and the administrator can re-issue the code; it must never silently block a voter (CR-10, journal entry 006, answer 2). | lost code · silent failure · undelivered message · "the voter cannot sign in" (that is the consequence, not the concept). |
| **Voting form** | The unit the Customer calls 投票表单: a named thing the administrator creates and voters vote on, with its own options, its own opening and closing times, its own countdown and its own recorded ballots. | election · poll · survey · ballot form · polling form · questionnaire · vote sheet. ("Election" is banned because the Customer's system holds several forms, not one contest with candidates; "ballot form" is banned because it mixes the form with the ballots cast on it.) |
| **Option** | One of the things a voter may choose on a voting form. The Customer's word is 选项. A ballot names exactly one option (CR-2, journal entry 006, answer 3). | candidate · choice · answer · item · alternative. ("Candidate" is banned because the Customer's statement has no candidate, person or party concept.) |
| **Ballot** | One voter's recorded selection on one voting form; a ballot names exactly one option (CR-2). | vote (as a noun for the record) · vote record · poll response · submission · ballot paper. |
| **Cast a ballot** (verb) | To record a selection on a voting form, producing a ballot. Canonical in normative text. | to vote (in a requirement or acceptance criterion) · submit a vote · poll · ballot (as a verb). Explanatory prose that explains the Customer's own words may say "vote twice"; it must not then use "vote" as the name of the system's concept. |
| **Recorded ballot** | A ballot the system has accepted and kept. Counts are made from recorded ballots. | saved vote · stored vote · vote record · ballot log. |
| **Opening time** | The moment at which a voting form starts accepting ballots. Before it, the interface says the form is not yet open and shows no countdown (CR-5, journal entry 005). The form's options freeze at this moment (CR-4, journal entry 006, answer 4). | start time · go-live · opens at · voting opens. |
| **Countdown** | The display on a voting form, while the form is open for voting, of the time remaining until its closing time. Before the opening time there is no countdown; the interface states the phase instead. | timer · clock · deadline · time-to-live · two-phase countdown. ("Deadline" is banned because it suggests a moment the Customer has fixed; the administrator may change the countdown, CR-8.) |
| **Closing time** (also written **zero**) | The moment at which the countdown reaches zero; from that moment the form accepts no more ballots and cannot be reopened for voting (CR-9, journal entry 006, answer 1). It is the single target of the countdown, and the administrator can change it only until the form closes (CR-8). | deadline · expiry · cut-off · end time · closing date. |
| **Text message** | The kind of message the Customer requires for the sign-in code (the Customer's words: 发短信). Until release no real text message is sent: delivery is simulated and the code is shown on screen (journal entry 005). At release the paid service sends real messages, a delivery failure is reported and recorded, and the administrator can re-issue (CR-10, journal entry 006, answer 2). | SMS (in requirement documents; design documents may name the service and its technology) · notification · alert. |
| **Phone verification** | The Customer's name for the sign-in code step (手机验证). In this project the step confirms that the correct code was presented; it does **not** verify that the voter owns the phone number, and must not be described as if it did (journal entry 005, `docs/01-requirements.md` §4.2). | verified phone · phone ownership confirmed · phone authentication · SMS verification · phone-number validation (checking the format is not verification) · OTP · 2FA. |
| **Live count** | The current number of recorded ballots per option on a voting form, counted as ballots are recorded, while the form is open. Only the administrator may see it while the form is open (CR-11). | results · result · tally · running total · partial results · score · standings. |
| **Final count** | The count of recorded ballots per option on a voting form, shown once voting on that form has stopped. Any signed-in account may see it (CR-11, journal entry 006, answer 5). | results · result · outcome · published results · tally · score. ("Results" is banned: the canonical term is "final count"; a count while the form is open is a "live count".) |
| **Masked phone number** | A phone number shown in a form that does not reveal it, in every interface that shows it (CR-12, journal entry 006, answer 7). | hidden number · redacted number · full number · partially shown. |
| **Personal data** | Information about a person that the system holds. In this project that is a voter's name and one phone number, and nothing else (CR-12, journal entry 006, answer 7). | PII · user data · profile data · personal information. |
| **Single-ballot rule** | The Customer's rule that one account can cast at most one ballot on a given voting form (CR-6). It is not "one person, one vote": a person who controls two phone numbers can hold two accounts (CR-12; `docs/01-requirements.md` §4.2). | one person one vote · double-vote prevention · duplicate check · uniqueness constraint. (Each of these claims more than the system guarantees.) |
| **Ballot linkability** | Whether a recorded ballot can be connected to the account that cast it. **Decided: it must not be possible** (CR-13; the Customer delegated the decision, journal entry 005). The system keeps a separate record of which accounts voted, but that record must not show which ballot an account cast. | traceability (reserved: it means the requirement chain, not ballots) · attribution · anonymity · voter-ballot mapping. |
| **Audit trail** | The record of events the system keeps for later inspection. The Customer's decisions require the demonstration sign-in code and every delivery failure to be recorded (CR-10, journal entries 005 and 006); the audit trail is the record kept for that purpose. It is not required to be tamper-evident (out of scope, journal entry 006, answer 6), and it does not prove who owns a phone. | log (as a general word for the ballot record) · proof · black box. |
| **Accessibility measurement** | The design's recorded findings against named accessibility checks, reporting what the interface meets and what it does not. Required even though no formal conformance claim may be made (`docs/01-requirements.md` §4.3; journal entry 006, answer 6). | accessibility conformance · "WCAG compliant" · "fully accessible" · accessibility excluded. (A conformance claim is out of scope; a measurement is not.) |

---

## 3. Documents and verification terms

| Term | Definition | Never write |
|---|---|---|
| **Requirement of record** | A requirement that is current and binding after all Customer changes. The requirements of record are CR-1 … CR-6, CR-8 … CR-11, CR-12 and CR-13; they are frozen (`docs/01-requirements.md`, journal entry 006). | final requirement · original requirement · baseline requirement. |
| **Frozen requirements** | The requirements of record fixed before the specification exists. A change after the freeze is a change request under `contract/02-contract-terms.md` §5 and is counted in M3. **M3 = 0** while no change has been made. | locked · closed · finalised requirements · "the spec". |
| **Withdrawn requirement** | A requirement the Customer explicitly removed by a later statement. It stays recorded with the Customer's own reason, is not built, and has no acceptance criterion. CR-7 is the only withdrawn requirement. | deleted requirement · dropped requirement · removed requirement · cancelled requirement. (Requirements are not deleted: they are withdrawn, and the withdrawal stays on the record.) |
| **Change request** | A statement by the Customer, after the frozen statement, that adds, changes or withdraws a requirement. It is recorded in the journal and applied in the requirements of record; the frozen statement is never edited. After the requirements were frozen, a change request is the only route to a changed requirement (`contract/02-contract-terms.md` §5). | amendment (the frozen statement uses it; new documents say "change request") · tweak · clarification · scope update. |
| **Customer decision** | A decision the Customer made after the frozen statement, recorded in the journal with the date and the reason. It is part of the requirements of record and is not re-opened by the delivery team. In this project all eleven were made before the specification (journal entries 005 and 006). | preference · feedback · comment · suggestion. |
| **Delegated decision** | A decision the Customer explicitly handed to the Customer's technical assistant because they did not want to make it. It is recorded with the decision, the reason in plain language, what it costs the Customer, and what would make it be revisited (journal entry 005; CR-13). | team decision · assumption · default · "the assistant's call". (A delegated decision belongs to the Customer's side and is recorded, not left implicit.) |
| **Open question** | A matter the Customer has not decided, marked in the requirements with the words CUSTOMER TO DECIDE. Neither the delivery team nor the Customer's assistant decides it. **There are none in this project**: the requirements were frozen with zero open questions (journal entry 006). | TBD · to be confirmed · assumption · placeholder. (An open question is a missing decision; a placeholder is a missing fact.) |
| **Placeholder** | A fact that is not yet known and must be filled in before the gate, marked in square brackets in the text. It is never guessed. The requirements of record contain none. | TBD · unknown · xxx. |
| **Team default** | A behaviour the delivery team adopts on its own authority where the Customer has not decided. It is not a requirement, it is recorded in the contract record as a proposal, and the Customer may overturn it by a change request. | assumption · customer decision · requirement. |
| **Acceptance criterion** | A statement of behaviour observable from outside the system that shows whether one requirement is met, written so that the result can be judged pass or fail. | success criterion · acceptance test · test case · definition of done. (A test case is a concrete test, a different artefact; the definition of done is the charter's term for a finished artefact.) |
| **Traceability** | The chain that connects a Customer requirement to the functional requirements, use cases, design decisions and tests derived from it: CR → FR → UC → ADR → TST (`process/00-charter.md` §5). | mapping · coverage · trace · linkability. (Linkability is reserved for ballots: see ballot linkability.) |
| **Evidence** | A named test result, a screenshot that shows the claimed state, or a recorded command, cited beside the claim it supports. A claim without evidence is a finding, not a fact. | proof · claim · assertion · "the tests pass". ("Proof" overstates what evidence does; "the tests pass" is a claim about tests, not evidence that a requirement is met. A screenshot is one kind of evidence and may be false: it must show the claimed state.) |
| **Requirement identifier** | CR-n for a Customer requirement, FR-n for a functional requirement derived from it, UC-n for a use case, ADR-n for a recorded design decision, TST-n for a test. The scheme is fixed in `process/00-charter.md` §5. | REQ-n · R-n · FR-001 · "the voting requirement" (a requirement is cited by its identifier, never described by position). |
| **Out of scope** | Something the Customer has explicitly agreed the system will not do. In this project that is CR-7 and the confirmed list in `docs/01-requirements.md` §4.3 — the latter excluding accessibility as a claim but **not** as a measurement. | future work · excluded · not required · won't do. ("Not required" is not out of scope: something not required needs no Customer decision; something out of scope has one.) |

---

## 4. Concepts the Customer has not required or decided: reserved words

These words name concepts the Customer's statement does not require, or concepts whose scope the Customer has not decided. They must not be used as if they were requirements, and they must not be presented to the Customer as already excluded.

| Word or concept | Why it is not used | What to write instead |
|---|---|---|
| **Receipt** | The Customer does not require the voter to receive proof that a ballot was recorded. | "recorded ballot" for the system's record. A receipt the team proposes is a scope addition needing a change request. |
| **Voting window** | Not a term in this project: the Customer describes an opening time, a closing time and a countdown to the closing time. Use the three terms. | "opening time", "closing time", "countdown". |
| **Voting session** | Same reason; "session" also collides with a sign-in session. | "voting form" and "countdown". |
| **Candidate** | The Customer's options are not candidates; no person or party concept is stated. | "option". |
| **Election** | The Customer's system holds several voting forms; the word "election" imports a single-contest, candidate-based meaning the statement does not have. | "voting form". |
| **2FA**, **two-factor authentication**, **second factor** | The Customer did not state a two-factor scheme; the requirement is the sign-in code step, and the phone is not verified (journal entry 005). | "sign-in code"; "phone verification" only with the limitation stated. |
| **API**, **provider name** | The requirement names no service. Choosing the text-message service is the delivery team's job (CR-10), and the choice belongs in design documents. | "text-message delivery service" whenever scope or cost is being discussed; the service's name in design documents. |
| **Voter roll**, **eligible-voter list** | Not in the Customer's statement; the system knows accounts, and accounts are created by an administrator (CR-12). | "account". |
| **Role** | The Customer describes an administrator and voters, not a role system. | "administrator", "voter". The design may use roles as a mechanism, recorded as a design decision. |
| **Form** (alone) | Bare "form" is ambiguous: it can mean a data-entry form, a request form, or a voting form. The canonical term is "voting form". | "voting form" in normative text; "form" is acceptable in prose once the referent is unambiguous. |
| **My own phone number is safe / verified** | The phone is not verified: the code is shown on screen until release and anyone can see it. No document may claim the phone is proven. | "the sign-in code step"; state the §4.2 limitation wherever the phone is mentioned. |

---

## 5. Terminology debt in documents written before this glossary

Documents written before 30 November 2026 use some words this glossary bans. They are listed so the debt is visible; it is not a waiver. `process/00-charter.md` §6 requires every artefact's terminology to match this glossary, so these documents must be brought into line at their next editing pass. The frozen statement is exempt because it is evidence.

| Document | Non-conforming text | Action |
|---|---|---|
| `contract/01-specification-negotiation.md`, `contract/02-contract-terms.md` | "ballot form", "administrator login", and reserved words such as "receipt", "second factor", "window", "role", "tally" | **Aligned on 30 November 2026** to the frozen requirements and journal entries 005 and 006. Requirement-scope text in both documents now uses the canonical terms; archive evidence and risk descriptions keep the archive's technical words where they describe the archive. Any remaining banned term outside those descriptions is a defect to report. |
| `process/03-metrics.md` | "design (two options)" as the method, and D2's formula "M5 with two options" | Not a vocabulary item: the charter's §8 amendment (one option plus a mandatory alternatives section) supersedes it. The measurement plan must be corrected through the journal; recorded for the project manager. |
| `README.md` | "two competing options with a decision matrix" | Same charter §8 amendment; recorded for the project manager. |

New text written after this date must comply. Where an existing document and the glossary conflict, the document is the one to correct.
