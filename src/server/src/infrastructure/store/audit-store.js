/**
 * The audit-trail repository.
 *
 * ADR-1 and the data model make the audit trail's content a requirement: it records exactly the
 * events the requirements name — a sign-in code generated, a delivery failure, a re-issue — and it
 * records no ballot cast, no time and no sequence beyond the opaque event reference. The delivery
 * target is the account reference, from which the account's one stored phone number is resolved
 * for the AC-23.2 inspection; the number is never copied here (FR-32, data model §5.3).
 *
 * The trail is append-only in software: the schema's triggers reject update and delete. It is not
 * tamper-evident and the design does not claim that (confirmed out of scope).
 */

export function createAuditStore(connection) {
  const insertEvent = connection.prepare(
    `INSERT INTO audit_event
       (event_ref, event_kind, sign_in_ref, account_ref, delivery_route, code_value)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  return {
    insert({ eventRef, eventKind, signInRef, accountRef, deliveryRoute, codeValue }) {
      insertEvent.run(eventRef, eventKind, signInRef, accountRef, deliveryRoute, codeValue);
    },
  };
}
