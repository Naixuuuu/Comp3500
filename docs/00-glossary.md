# 00 — Glossary: the canonical vocabulary of the project

| | |
|---|---|
| Document | A0 — glossary and canonical vocabulary |
| Version | 2 — aligned with the Customer's decisions in `process/01-journal.md` entry 005 |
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
6. **Undecided concepts have no term.** If the Customer has not decided a concept, do not name it and then use it as if settled. Record it as an open question (`[[CUSTOMER TO DECIDE: …]]`) in `docs/01-requirements.md` §5, and give it a term only after the Customer answers.
7. **Adding a term.** A term may be added only when the Customer has decided the concept, or when a decision the Customer delegated has been recorded (journal, with its reason, cost and reversal condition). Add the term and its banned synonyms here in the same round.
8. **Precedence.** If this glossary and a product document disagree, the document is wrong until the glossary is amended through rule 7. If this glossary and the charter disagree about a process word, the charter governs.

---

## 2. Actors and product terms

| Term | Definition | Never write |
|---|---|---|
| **Administrator** | The person the Customer calls 网站管理员 / 管理员: the person entitled to sign in as administrator, create, view, change and delete voting forms, change a voting form's countdown, see live counts, and create voter accounts. | admin · site admin · superuser · operator · manager · site owner. ("Project manager" is a different person in this project: the `pm` role, not the administrator.) |
| **Voter** | The person the Customer calls 用户: a person who casts, or attempts to cast, a ballot through an account. One person may hold more than one account — the system cannot tell that two accounts belong to the same person (`docs/01-requirements.md` §4.2). | user · elector · participant · respondent · client. ("User" is banned because the Customer's word does not say whether it means an account or a person; "account" is a different concept and has its own term.) |
| **Account** | The record the system keeps for one voter: it has exactly one phone number, and it can cast at most one ballot on a given voting form. Accounts are created by an administrator; a voter signs in to their own account (CR-12). | user · profile · voter record · login · membership. |
| **Sign in** (verb), **sign-in** (noun) | To establish with the system that a person is an administrator (administrator sign-in) or that a voter holds an account (voter sign-in, which includes the sign-in code). The Customer's words for the administrator's are 管理员登陆界面. | login · log in · log on · logon · authenticate · access the system. ("Login" is banned because it names a mechanism; the requirement is the ability to sign in.) |
| **Sign-in code** | The code generated for the phone number of an account when a voter signs in. Until release it is shown on the screen and recorded instead of being sent as a message; it must be typed back to complete sign-in, and a wrong code does not complete it (CR-10, journal entry 005). It confirms the code, not ownership of the phone. | OTP · one-time password · one-time code · verification code · password · PIN · token. (The Customer's decision calls it a one-time code; project documents say "sign-in code".) |
| **Voting form** | The unit the Customer calls 投票表单: a named thing the administrator creates and voters vote on, with its own options, its own opening and closing times, its own countdown and its own recorded ballots. | election · poll · survey · ballot form · polling form · questionnaire · vote sheet. ("Election" is banned because the Customer's system holds several forms, not one contest with candidates; "ballot form" is banned because it mixes the form with the ballots cast on it.) |
| **Option** | One of the things a voter may choose on a voting form. The Customer's word is 选项. | candidate · choice · answer · item · alternative. ("Candidate" is banned because the Customer's statement has no candidate, person or party concept.) |
| **Ballot** | One voter's recorded selection on one voting form. | vote (as a noun for the record) · vote record · poll response · submission · ballot paper. |
| **Cast a ballot** (verb) | To record a selection on a voting form, producing a ballot. Canonical in normative text. | to vote (in a requirement or acceptance criterion) · submit a vote · poll · ballot (as a verb). Explanatory prose that explains the Customer's own words may say "vote twice"; it must not then use "vote" as the name of the system's concept. |
| **Recorded ballot** | A ballot the system has accepted and kept. Counts are made from recorded ballots. | saved vote · stored vote · vote record · ballot log. |
| **Opening time** | The moment at which a voting form starts accepting ballots. Before it, the interface says the form is not yet open and shows no countdown (CR-5, journal entry 005). | start time · go-live · opens at · voting opens. |
| **Countdown** | The display on a voting form, while the form is open for voting, of the time remaining until its closing time. Before the opening time there is no countdown; the interface states the phase instead. | timer · clock · deadline · time-to-live · two-phase countdown. ("Deadline" is banned because it suggests a moment the Customer has fixed; the administrator may change the countdown, CR-8.) |
| **Closing time** (also written **zero**) | The moment at which the countdown reaches zero; from that moment the form accepts no more ballots (CR-9). It is the single target of the countdown, and the administrator can change it (CR-8). | deadline · expiry · cut-off · end time · closing date. |
| **Text message** | The kind of message the Customer requires for the sign-in code (the Customer's words: 发短信). Until release no real text message is sent: delivery is simulated and the code is shown on screen (journal entry 005). At release the paid service sends real messages. | SMS (in requirement documents; design documents may name the service and its technology) · notification · alert. |
| **Phone verification** | The Customer's name for the sign-in code step (手机验证). In this project the step confirms that the correct code was presented; it does **not** verify that the voter owns the phone number, and must not be described as if it did (journal entry 005, `docs/01-requirements.md` §4.2). | verified phone · phone ownership confirmed · phone authentication · SMS verification · phone-number validation (checking the format is not verification) · OTP · 2FA. |
| **Live count** | The current number of recorded ballots per option on a voting form, counted as ballots are recorded. Only the administrator may see it (CR-11). | results · result · tally · running total · partial results · score · standings. ("Results" is banned: the Customer requires no published count; whether a count after voting stops may be seen is open, OQ-5.) |
| **Single-ballot rule** | The Customer's rule that one account can cast at most one ballot on a given voting form (CR-6). It is not "one person, one vote": a person who controls two phone numbers can hold two accounts (CR-12; `docs/01-requirements.md` §4.2). | one person one vote · double-vote prevention · duplicate check · uniqueness constraint. (Each of these claims more than the system guarantees.) |
| **Ballot linkability** | Whether a recorded ballot can be connected to the account that cast it. **Decided: it must not be possible** (CR-13; the Customer delegated the decision, journal entry 005). The system keeps a separate record of which accounts voted, but that record must not show which ballot an account cast. | traceability (reserved: it means the requirement chain, not ballots) · attribution · anonymity · voter-ballot mapping. |
| **Audit trail** | The record of events the system keeps for later inspection; the demonstration sign-in code is recorded there (journal entry 005). It is a record the delivery team keeps, not a customer requirement in itself; it is not tamper-evident, and it does not prove who owns a phone. | log (as a general word for the ballot record) · proof · black box. |

---

## 3. Documents and verification terms

| Term | Definition | Never write |
|---|---|---|
| **Requirement of record** | A requirement that is current and binding after all Customer changes. The requirements of record are CR-1 … CR-6, CR-8 … CR-11 and CR-12 … CR-13. | final requirement · original requirement · baseline requirement. |
| **Withdrawn requirement** | A requirement the Customer explicitly removed by a later statement. It stays recorded with the Customer's own reason, is not built, and has no acceptance criterion. CR-7 is the only withdrawn requirement. | deleted requirement · dropped requirement · removed requirement · cancelled requirement. (Requirements are not deleted: they are withdrawn, and the withdrawal stays on the record.) |
| **Change request** | A statement by the Customer, after the frozen statement, that adds, changes or withdraws a requirement. It is recorded in the journal and applied in the requirements of record; the frozen statement is never edited. | amendment (the frozen statement uses it; new documents say "change request") · tweak · clarification · scope update. |
| **Customer decision** | A decision the Customer made after the frozen statement, recorded in the journal with the date and the reason. It is part of the requirements of record and is not re-opened by the delivery team. | preference · feedback · comment · suggestion. |
| **Delegated decision** | A decision the Customer explicitly handed to the Customer's technical assistant because they did not want to make it. It is recorded with the decision, the reason in plain language, what it costs the Customer, and what would make it be revisited (journal entry 005; CR-13). | team decision · assumption · default · "the assistant's call". (A delegated decision belongs to the Customer's side and is recorded, not left implicit.) |
| **Open question** | A matter the Customer has not decided, recorded as `[[CUSTOMER TO DECIDE: …]]`. Neither the delivery team nor the Customer's assistant decides it. | TBD · to be confirmed · assumption · placeholder. (An open question is a missing decision; a placeholder is a missing fact.) |
| **Placeholder** | A fact that is not yet known and must be filled in before the gate, marked `[[…]]`. It is never guessed. | TBD · unknown · xxx. |
| **Team default** | A behaviour the delivery team adopts on its own authority where the Customer has not decided. It is not a requirement, it is recorded in the contract record, and the Customer may overturn it by a change request. | assumption · customer decision · requirement. |
| **Acceptance criterion** | A statement of behaviour observable from outside the system that shows whether one requirement is met, written so that the result can be judged pass or fail. | success criterion · acceptance test · test case · definition of done. (A test case is a concrete test, a different artefact; the definition of done is the charter's term for a finished artefact.) |
| **Traceability** | The chain that connects a Customer requirement to the functional requirements, use cases, design decisions and tests derived from it: CR → FR → UC → ADR → TST (`process/00-charter.md` §5). | mapping · coverage · trace · linkability. (Linkability is reserved for ballots: see ballot linkability.) |
| **Evidence** | A named test result, a screenshot that shows the claimed state, or a recorded command, cited beside the claim it supports. A claim without evidence is a finding, not a fact. | proof · claim · assertion · "the tests pass". ("Proof" overstates what evidence does; "the tests pass" is a claim about tests, not evidence that a requirement is met. A screenshot is one kind of evidence and may be false: it must show the claimed state.) |
| **Requirement identifier** | CR-n for a Customer requirement, FR-n for a functional requirement derived from it, UC-n for a use case, ADR-n for a recorded design decision, TST-n for a test. The scheme is fixed in `process/00-charter.md` §5. | REQ-n · R-n · FR-001 · "the voting requirement" (a requirement is cited by its identifier, never described by position). |
| **Out of scope** | Something the Customer has explicitly agreed the system will not do. In this project that is CR-7 and the limitations in `docs/01-requirements.md` §4.2. | future work · excluded · not required · won't do. ("Not required" is not out of scope: something not required needs no Customer decision; something out of scope has one.) |

---

## 4. Concepts the Customer has not required or decided: reserved words

These words name concepts the Customer's statement does not require, or concepts whose scope the Customer has not decided. They must not be used as if they were requirements, and they must not be presented to the Customer as already excluded.

| Word or concept | Why it is not used | What to write instead |
|---|---|---|
| **Results**, **published results** | The Customer requires no count visible to voters; the only count in the statement is the administrator's live count (CR-11). Who may see a count after voting stops is open (OQ-5). | "live count" for the administrator's running count; "open question OQ-5" for a count after voting stops. |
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

---

## 5. Terminology debt in documents written before this glossary

Documents written before 30 November 2026 use some words this glossary bans, and some of them describe behaviour the Customer's decisions have since settled differently. They are listed so the debt is visible; it is not a waiver. `process/00-charter.md` §6 requires every artefact's terminology to match this glossary, so these documents must be brought into line at their next editing pass. The frozen statement is exempt because it is evidence.

| Document | Non-conforming text | Action |
|---|---|---|
| `contract/01-specification-negotiation.md` | "ballot form", "administrator login"; its open-points tables still treat as open the four points the Customer has now decided (journal entry 005) | Replace with "voting form" and "administrator sign-in"; mark the four settled points as decided and bring the rest into line with `docs/01-requirements.md`. |
| `contract/02-contract-terms.md` | "ballot form", "administrator login", and the reserved words "receipt", "second factor", "window", "role", "server", "client", "tally" used while stating proposed behaviour; some per-requirement scope rows state design choices the decisions have now settled (for example one option per ballot, a real text message before release) | Replace the two banned synonyms. Each reserved word marks a proposal the Customer has not accepted; it needs a design decision behind it or must be reworded as a scope proposal. Align the per-requirement rows with the customer decisions of journal entry 005. |
| `process/03-metrics.md` | "design (two options)" as the method, and D2's formula "M5 with two options" | Not a vocabulary item: the charter's §8 amendment (one option plus a mandatory alternatives section) supersedes it. The measurement plan must be corrected through the journal; recorded for the project manager. |
| `README.md` | "two competing options with a decision matrix" | Same charter §8 amendment; recorded for the project manager. |

New text written after this date must comply. Where an existing document and the glossary conflict, the document is the one to correct.
