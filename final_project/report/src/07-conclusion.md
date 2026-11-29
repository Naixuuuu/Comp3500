# 7 Conclusion

The project delivered the rebuilt voting system in `app/`, specified by CR-1…CR-6. An
administrator signs in with a password and a one-time code, then creates, edits and deletes forms
and their options, and opens or closes each form; a form that already holds ballots cannot be
deleted, and a closed one cannot be edited. A voter signs in, casts one ballot, and receives a
receipt. Ballots are encrypted at rest, the single-vote rule is enforced in one database
transaction backed by a unique index, the tally is published only after a form closes, and live
counts are visible to administrators only. Each form exposes its phase and the milliseconds
remaining to the next boundary; the administrator can edit the window of a live form, and at zero
the server refuses ballots. The rebuilt server passes its 57 automated tests; the client's
evidence is [[TO BE SUPPLIED]]. The first implementation remains in `legacy/` and was reused at
component level rather than discarded.

The process lesson is that requirements arrive when they arrive, and the honest response is to
measure the running implementation against the customer's own words. The gap analysis found what
the analyst's invented user stories had missed — an absent countdown and a half-met identity
rule — and it let the customer withdraw a requirement before it cost anything. The functional
organisation helped here: with design and development groups separate, a claim had to survive
review, and an acceptance argument rested on a test, a recorded command or a screenshot. The
rewrite was not a failure of process but a consequence of one; the first increment stayed
replaceable because what was valuable in it was components and design decisions, not its
structure.

If the team started again, it would obtain the customer's requirements before writing the first
implementation, and it would settle the three questions that shape the architecture — who holds
the ballot key, how a voter's phone number is confirmed, and what may be published while a form
is open — before writing code. It would also treat a rewrite as a migration problem, so that the
second implementation could read the first one's data or state plainly why it need not. The
limitations in §6, not the feature list, are where those decisions show.
