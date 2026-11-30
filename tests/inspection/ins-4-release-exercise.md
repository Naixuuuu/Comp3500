# INS-4 — the release delivery exercise

**Status:** a release-time procedure, not part of the delivered automated suite.
**Requirement:** FR-26 / AC-26.1 — a real text message reaches a real handset at release.
**Why it is not automated:** constraint C-1 and journal entry 005 forbid sending a real message before
release, and the delivered suite runs before release. The delivered suite evidences the release
*configuration* and the *documented request* (TST-26, `tests/contract/tst-26-delivery-contract.test.js`);
a handset receiving a message cannot be evidenced before release (`docs/02-specification.md` §7.2
NE-2). This file is the recorded procedure for the leg that remains.

## When

At release, with the paid text-message service configured, in the release configuration. Never before
release. The project pays for the delivery (C-1, journal entry 006 answer 2).

## Preconditions

1. The release store is provisioned (the documented out-of-band command) and the release composition
   starts: `ELECTION_DELIVERY_ROUTE=release`, `ELECTION_SMS_ACCOUNT_SID`, `ELECTION_SMS_AUTH_TOKEN`,
   `ELECTION_SMS_FROM`, `ELECTION_SMS_MESSAGE_TEMPLATE` (with `{code}`) set from the operator's
   secret store — never from a file in the repository.
2. The paid service account is funded and the sending number is approved by the service.
3. A real handset is available, and the number the test account will use is a working number that can
   receive a text message (the account's stored phone number is the delivery target).
4. The recording transport is **not** bound: the release composition binds the HTTP transport, which
   is the only transport that can send.

## Procedure

1. Record the start: the command, the environment variable names (not their secret values), the
   chosen service and the documentation version the request shape was checked against
   (`docs/08-api.md` §5; Twilio Messages API v2010-04-01).
2. Create an account with the real handset's number through the administrator interface.
3. Start voter sign-in for that number.
4. Observe and record:
   - the handset receives a text message carrying the sign-in code;
   - the sign-in response **does not** show the code on screen (`sign_in_code` absent);
   - the audit trail records a `sign_in_code_generated` event with `delivery_route = release` and
     `code_value = NULL`;
   - the code typed from the handset completes the sign-in;
   - the measured cost of the message is recorded for the release payment record.
5. Exercise one delivery failure: use a number the service rejects or a temporarily invalid
   configuration in a **release rehearsal** (never in a live election), and record that the failure is
   reported `code_delivery_failed`, recorded in the audit trail, and recoverable by the administrator
   re-issuing the code (FR-27; the automated TST-27 covers this path with the failing adapter).

## Falsifiers (what would make this procedure fail)

- The handset does not receive the message, or receives it without the sign-in code.
- The sign-in response shows the code at release.
- The audit trail records a code value on a release-route event.
- A delivery failure is silent: not reported to the voter, not recorded, or not recoverable by
  re-issue.
- The recorded request does not match the service documentation the release was checked against.

## Where the output goes

The release round report and the final acceptance pack: the recorded command, the environment
variable names, the handset observation (the message time and text with the code redacted), the audit
event fields, the failure-exercise record and the cost record. The delivered automated suite never
claims this leg.
