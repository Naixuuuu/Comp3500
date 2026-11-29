Status: DRAFT for the human customer to review and revise. They own the requirements; this file is a starting point.

# User stories — Election Management and Voting System (increment 01)

Customer-analyst draft, prepared for the human customer. Format follows `TEAM.md` §4.
Every acceptance criterion is written so that it can be observed from outside the system: an
HTTP status with its error code, a stored row, or a visible state in the web client. Section 4
of `TEAM.md` says a story is accepted only when every criterion is demonstrably true; the
evidence for each criterion is recorded in `final_project/review/increment-01.md`.

**Order is priority.** `US-01`–`US-03` are the stories without which the system is meaningless:
exactly one ballot, a secret ballot, and a tally. `US-04`–`US-12` are needed to run a real
election. `US-13`–`US-14` are completeness and quality-of-service stories.

---

## US-01

As a voter
I want to cast exactly one ballot in an election
So that my vote is counted once and cannot be duplicated or overwritten

Acceptance criteria
  AC-01.1  Given a voter on the election's voter roll, the session is open and the clock is inside the voting window, when the voter selects one candidate and submits the ballot, then the API returns 201 with a receipt code matching `ABCDE-FGHJK`, and the voter's ballot later reports `hasVoted: true` and `canVote: false`.
  AC-01.2  Given a voter who has already cast a ballot in that election, when they request the same election's ballot, then it reports `hasVoted: true` and `canVote: false`; when they submit a second ballot the API returns 409 with error `already_voted`, and the election still holds exactly one ballot for that voter.
  AC-01.3  Given a ballot that is accepted, when the ballot write and the voter-roll update are made, then both commit or roll back together, and a second ballot row for the same (election, voter) is refused by the database itself even if the service check is bypassed.
  AC-01.4  Given a ballot naming a candidate who belongs to a different election, when it is submitted, then the API returns 400 with error `candidate_not_in_election`.

Traces to  F4, F6, F7, D1, D2
Status  proposed

---

## US-02

As a voter
I want the record of my choice to be unreadable from the stored data
So that no administrator, auditor or database thief can learn how I voted

Acceptance criteria
  AC-02.1  Given an accepted ballot, when the ballot row is inspected directly, then the choice is AES-256-GCM ciphertext: the `payload` contains no candidate name and the `iv` and authentication `tag` are stored.
  AC-02.2  Given the ballots table, when its schema is inspected, then it has no `user_id` column; the only voter-derived value is a keyed hash that cannot be reversed without the application key.
  AC-02.3  Given any receipt code, when it is looked up, then the response returns only whether it was recorded, for which election and when; it never returns `candidateId` or `candidateName`.
  AC-02.4  Given a ballot that has been accepted, when any role tries to amend or delete it through the API, then no such operation exists and the request is answered with 404 `not_found`; the vote is not amendable.

Traces to  NF2, NF3, D3
Status  proposed

---

## US-03

As an auditor
I want the complete tally and turnout of a closed election
So that I can confirm the result describes the question that was actually asked

Acceptance criteria
  AC-03.1  Given a closed election with accepted ballots, when the auditor requests the result, then the API returns 200 with per-candidate votes and shares, `totalVotesCounted`, `totalBallots`, `votersMarkedAsVoted` and `turnoutPercent`, and the per-candidate votes sum exactly to `totalVotesCounted`.
  AC-03.2  Given an election that is still open, when a voter requests the result, then the API returns 403 with error `results_not_published`.
  AC-03.3  Given accepted ballots and the voter roll, when the tally is produced, then `invariantHolds` is true only when accepted ballots do not exceed voters marked as voted and there were no decryption failures, and the invariant is recomputed from the database rather than trusted from a stored counter.
  AC-03.4  Given an auditor views a result, then a `results.viewed` audit entry is written with the auditor's actor ID.

Traces to  F10, F13, D4
Status  proposed
Open question  Should an auditor or administrator be able to read a running count for an election that is still OPEN (the built system currently allows it), or must the count be refused to everyone until the session is closed, as D4 and the use-case model state?

---

## US-04

As a voter
I want to sign in with my password and a one-time password
So that a stolen password alone cannot be used to vote in my name

Acceptance criteria
  AC-04.1  Given a voter ID and a wrong password, when the voter signs in, then the API returns 401 with error `invalid_credentials`, and an unknown voter ID returns the identical response, so the API does not reveal which IDs exist.
  AC-04.2  Given a correct password, when the voter submits a wrong one-time password, then the API returns 401 with error `invalid_otp`, and that challenge is burnt: replaying it with the correct code returns 401 with error `challenge_used`.
  AC-04.3  Given a correct password and the valid one-time password, when the voter signs in, then the API returns a session token and authenticated requests with that token succeed; a request without a token returns 401 with error `not_authenticated`.
  AC-04.4  Given five consecutive failed sign-in attempts on one account, when that account next tries to sign in, then the API refuses with 403 with error `account_locked` even if the password is now correct.

Traces to  F2, F3
Status  proposed
Open question  F2 says the one-time password is "sent to a registered channel", but the built demo returns it in the sign-in response and displays it on the login screen. Is that simulated delivery acceptable for this submission, or is a real SMS/email delivery channel required?

---

## US-05

As a voter
I want to see every candidate with their name and party on the ballot
So that I can tell the options apart before I commit

Acceptance criteria
  AC-05.1  Given an eligible voter and an open election, when the voter opens the ballot, then the API returns 200 with the election, its voting window, and every candidate's name and party, and `canVote: true` while the voter has not voted.
  AC-05.2  Given the ballot screen, when no candidate is selected, then the "Cast ballot" button is disabled; when exactly one candidate is selected, then it becomes enabled and no second candidate can be selected.

Traces to  F5
Status  proposed

---

## US-06

As a voter
I want the system to refuse my ballot outside the published voting window
So that only votes with legal standing can enter the count

Acceptance criteria
  AC-06.1  Given an election whose session is open but whose window has not yet opened, when the voter opens the ballot and then submits, then the ballot reports `canVote: false` with `blockedBy: "voting_not_started"` and the submission returns 409 with error `voting_not_started`.
  AC-06.2  Given an election whose session is still open but whose window has already ended, when the voter opens the ballot and submits, then the ballot reports `blockedBy: "voting_closed"` and the submission returns 409 with error `voting_closed`.
  AC-06.3  Given an election whose session is not `open`, when a ballot is submitted, then the API returns 409 with error `election_not_open` even if the clock is inside the window.
  AC-06.4  Given any election, when the election list is read, then each entry exposes `opensAt`, `closesAt` and a `windowPhase` of `before`, `inside` or `after`, and the ballot screen displays the opening and closing date-times.

Traces to  F9b, D5
Status  proposed

---

## US-07

As an election administrator
I want to create an election, set its candidates and window, and change them only while that is still safe
So that the ballot describes the election that was actually run

Acceptance criteria
  AC-07.1  Given a signed-in administrator, when they create an election with a title, an opening and a closing date-time, then the API returns 201 with status `draft`, echoes the window back, and enrols every registered voter on that election's voter roll; a voter or presiding officer attempting the same creation gets 403 `forbidden_role`.
  AC-07.2  Given a draft election, when the administrator adds, renames or removes a candidate, then each change is applied; renaming to a name already used in the same election returns 409 with error `duplicate_candidate`.
  AC-07.3  Given the session is already `open`, when the administrator tries to add, edit or remove a candidate, then each call returns 409 with error `election_locked`.
  AC-07.4  Given an election, when the administrator edits its title or window, then the edit is accepted while the session is `draft` or `open` and a partial edit preserves the untouched field; once the session is `closed` the same edit returns 409 with error `election_closed_immutable`; deleting an election that holds ballots returns 409 with error `election_has_ballots`.

Traces to  F9b, F9c, F9d, F11b
Status  proposed
Open question  Is the administrator allowed to extend or move the voting window while voting is already in progress (the built system allows it)? If the customer sees that as a ballot-integrity risk, it needs a new rule before design.

---

## US-08

As an election administrator
I want to open and close the voting session under my control
So that no ballot can be accepted before I open, or after I close

Acceptance criteria
  AC-08.1  Given a draft election with no candidates, when the administrator opens it, then the API returns 409 with error `no_candidates` and the status stays `draft`.
  AC-08.2  Given a draft election with at least one candidate, when the administrator opens it, a voter casts a ballot, and the administrator then closes it, then the status goes `draft` → `open` → `closed` and the closed result counts that ballot.
  AC-08.3  Given an election that is already `closed`, when the administrator tries to reopen it, or when an election that is not `open` is closed, then the API returns 409 with error `invalid_transition`: there is no route back.
  AC-08.4  Given a session change succeeds, when the audit log is read, then it contains `election.open` or `election.closed` with the administrator's actor ID.

Traces to  F9, D4
Status  proposed

---

## US-09

As an election administrator
I want to register a voter and control who is on each election's voter roll
So that only entitled people can vote, and a mistake on the roll can be corrected

Acceptance criteria
  AC-09.1  Given a signed-in administrator, when they register a new person with a voter ID, a name and a role, then that person can sign in and is enrolled on the voter roll of an election created afterwards.
  AC-09.2  Given an administrator needs to correct one election's voter roll, when they add an eligible voter or remove one, then the system offers that operation; the removed voter gets 403 with error `not_on_roll` on that election's ballot.

Traces to  F1, F4
Status  proposed
Open question  F1 says the system registers voters, but the system model (`02-system-modeling.md` §2.1) says the identity registry is external and the election system "must not become a second source of identity". Which is intended: does this system own voter registration, or only consume an existing registry? And who is allowed to curate a specific election's roll?

---

## US-10

As a presiding officer
I want to record at my polling station that a voter has voted on paper
So that the paper vote consumes that person's one vote and they cannot also vote electronically

Acceptance criteria
  AC-10.1  Given a signed-in presiding officer, when they open the officer function in the web client, then the client offers a field for the voter ID and an action to mark that voter as having voted.
  AC-10.2  Given a voter who has not voted, when the officer marks that voter as voted on paper, then the API returns 200 `{ok:true}` and the voter's ballot reports `hasVoted: true` and `canVote: false`; when the officer marks the same voter again, then the API returns 409 with error `already_voted`.
  AC-10.3  Given a voter, when they call the officer's mark-as-voted operation, then the API returns 403 with error `forbidden_role`.

Traces to  F12, D1
Status  proposed
Open question  F12 says the system "shall let a presiding officer mark a voter as having voted". The built system exposes only a tested API endpoint — there is no officer screen. Is an API-only path acceptable for submission, or must the officer be able to do it in the web client?

---

## US-11

As a voter
I want to check that my ballot was recorded without showing which candidate I chose
So that I have evidence my vote was accepted while my choice stays secret

Acceptance criteria
  AC-11.1  Given a ballot was accepted, when the voter checks the receipt code, then the API returns 200 with `recorded: true`, the election title and the time the ballot was accepted.
  AC-11.2  Given a receipt code that was never issued, when it is checked, then the API returns `recorded: false` rather than an error or a candidate.
  AC-11.3  Given a receipt lookup, when it is made without a session token, then it still succeeds and the response contains no `candidateId` and no `candidateName`.

Traces to  F8, F14
Status  proposed
Open question  F14 is a "should": is "recorded true/false" enough for this stage, or does the customer require a receipt the voter can cryptographically verify against a published tally?

---

## US-12

As an auditor
I want a complete, append-only audit log of authentication, voting, session changes and result views
So that disputes are settled from evidence, not from memory

Acceptance criteria
  AC-12.1  Given sign-ins, ballots and result views have occurred, when the auditor reads the audit log, then it contains `login.success`, `vote.*` and `results.viewed` entries with actor and timestamp.
  AC-12.2  Given a voter, when they request the audit log, then the API returns 403 with error `forbidden_role`.
  AC-12.3  Given an administrator creates, edits or deletes an election, or adds or removes a candidate, when the audit log is read afterwards, then each action appears in the log as `election.created`, `election.updated`, `election.deleted`, `election.candidate_added` or `election.candidate_removed`.
  AC-12.4  Given the audit log, when the service layer is inspected, then only insert and read operations exist, so no role can update or delete an audit entry.

Traces to  F11
Status  proposed
Open question  The built system lets an administrator read the audit log as well as the auditor. Given the auditor is meant to be independent of the administration, should the administrator be able to read the audit log, or only the auditor?

---

## US-13

As an auditor
I want every refused ballot recorded with its reason code
So that a dispute about a voter turned away can be resolved from the log

Acceptance criteria
  AC-13.1  Given a voter who has already voted, when their second ballot is refused with 409 `already_voted`, then a new audit entry records the refusal and its reason code.
  AC-13.2  Given a ballot refused because the session is closed or the clock is outside the voting window, when it is refused, then an audit entry records `election_not_open`, `voting_not_started` or `voting_closed` as appropriate.

Traces to  NF6
Status  proposed
Open question  NF6 says "the statutory period" without defining it. What retention period must the customer's organisation meet, and does a rejected ballot need to record the attempted election and voter (which is itself identity data)?

---

## US-14

As a voter
I want the ballot to be fast, available and usable on the day
So that I can vote inside the window from a polling-station laptop or my own phone

Acceptance criteria
  AC-14.1  Given 200 concurrent voters on the reference hardware, when they submit ballots, then the 95th-percentile acceptance or rejection time is at most 2 seconds.
  AC-14.2  Given a 360 px wide screen and keyboard-only operation, when the ballot is displayed, then candidate names, parties, the selection control and the Cast button are reachable without horizontal scrolling, and the ballot can be completed without a mouse.
  AC-14.3  Given the published voting window, when voters use the system, then it is available for at least 99.5% of the window with no planned downtime inside the window.

Traces to  NF1, NF4, NF5
Status  proposed
Open question  What is the "reference hardware" and load profile for NF1 (the requirement names neither a machine nor a scenario), and does the customer require measured load/availability evidence for this submission or only a documented test plan?
