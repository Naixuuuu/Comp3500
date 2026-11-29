# 1 Introduction

## 1.1 The problem

Small organisations that run votes — a student union, a faculty, a society — often need more than one form at the same time: a president, a committee position, a motion. Running those forms with paper slips or a shared spreadsheet creates three difficulties. There is no reliable way to show that a person voted only once. A ballot that an organiser can read or change is not a secret ballot, and a ballot that is only counted in memory is not a record. And the organiser must set up every form, tell voters when it opens and closes, and count the result by hand, so each step is an opportunity for an error that nobody can detect afterwards.

## 1.2 The system and its users

This project is an Election Management and Voting System for that situation. In the code and in this report, a **form** is one decision put to voters: it has a title, a status (draft, open or closed), a voting window, a set of options and a roll. A **ballot** is one recorded choice, and a **vote** is the act that produces it.

The system has two kinds of user. A **voter** signs in with a username, a password and a one-time code sent by SMS to the phone number on the account. They see the forms they are entitled to vote on, cast one ballot in a form, receive a receipt, check that the receipt was recorded, and read the published tally after a form has closed. An **administrator** signs in through the same steps and can additionally create, read, update and delete forms and options, set and change a voting window, open and close a form, see the roll and live turnout, and read the audit trail. No other role exists in the rewrite: the earlier implementation's auditor and presiding-officer roles are not part of it.

## 1.3 Scope

The system is specified by the six requirements the customer stated, CR-1 to CR-6, whose restatement is given in Section 3. They cover several forms at once, options within each form, a persistent record of every ballot, administrator sign-in with form management, a live countdown, and one ballot per voter with phone-based verification. The deliverable is a single deployment: a Node.js server with an embedded SQLite database that enforces the rules and exposes them through its JSON API. The system described in this report is the rewrite built from those requirements; the earlier implementation is kept in `legacy/` and is described as a source of reused components, not as current behaviour.

## 1.4 Out of scope

Several things are deliberately outside the system. The customer withdrew the requirement that the interface be as simple as possible (CR-7) before the rewrite, so it is neither specified nor assessed. There is no self-registration and no identity proofing: accounts are provisioned by the administrator, and creating a form enrols every existing account on the form's roll. Administrator access is a role on the account, not a separate login; all accounts use the same two-step sign-in. Voters cannot verify the tally independently of the published result, because the system provides no end-to-end cryptographic proof. Paper ballots, identity-document issuance, a nomination campaign, multi-organisation deployment and native mobile applications are outside the scope as well.

A fuller list of exclusions, at the level of individual requirements, is given in Section 3.4.
