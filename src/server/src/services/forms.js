/**
 * The voting-form application operations (operations 5, 6, 9, 10, 11, 12).
 *
 * One operation per command. Each one, in this order: resolves the requester through identity (the
 * snapshot binds the whole operation, ADR-002), applies the specification's ordered refusal list
 * exactly (`docs/04-architecture.md` §3.6), samples the clock once where a phase is decided, and runs
 * one transaction for a writing operation (`BEGIN IMMEDIATE` before its first read, ADR-008).
 *
 * The phase is never stored and never re-read from the store's clock: it is `phaseOf(two instants,
 * the one sampled instant)`. A form that has closed cannot be changed (FR-12); its options are frozen
 * from opening (FR-11); deletion is guarded only by the recorded ballots (FR-13), because the
 * specification's FR-12 acceptance criterion names the two change operations and not the delete.
 */

import { OPERATION } from '../identity/operations.js';
import { phaseOf, PHASE, remainingInterval } from '../model/domain/phase.js';
import { runWithContentionRetry } from '../model/persistence/retry.js';
import { firstRefusalFor, REQUIRED } from './requester-policy.js';
import { success } from './result.js';

function formView(form, options, now) {
  const phase = phaseOf(form.opens_at, form.closes_at, now);
  return {
    formRef: form.form_ref,
    name: form.name,
    opensAt: form.opens_at,
    closesAt: form.closes_at,
    phase,
    // Before opening there is no countdown value (FR-15); from the closing instant the value is zero,
    // which is the only value that satisfies "reads zero at the closing time" and "never positive
    // afterwards" together (FR-16).
    remainingMs: phase === PHASE.NOT_OPEN ? null : remainingInterval(form.closes_at, now),
    options: options.map((option) => ({
      optionRef: option.option_ref,
      label: option.label,
      position: option.position,
    })),
  };
}

function optionRows(random, labels) {
  return labels.map((label, position) => ({
    optionRef: random.opaqueRef(),
    label,
    position,
  }));
}

/**
 * @param {{store: object, clock: object, identity: object, mint: Function, random: object}} bindings
 */
export function createFormService({ store, clock, identity, mint, random }) {
  const repositories = store.repositories;

  function listVotingForms({ sessionRef }) {
    // Every operation resolves the requester once, even where no list begins with an entitlement
    // condition (ADR-002 choice 3: the snapshot binds the operation).
    identity.resolveRequester(sessionRef);
    const now = clock.now();
    const forms = repositories.form.list().map((form) => ({
      formRef: form.form_ref,
      name: form.name,
      opensAt: form.opens_at,
      closesAt: form.closes_at,
      phase: phaseOf(form.opens_at, form.closes_at, now),
    }));
    return success(OPERATION.LIST_VOTING_FORMS, { forms });
  }

  function viewVotingForm({ sessionRef, formRef }) {
    identity.resolveRequester(sessionRef);
    const now = clock.now();
    const form = repositories.form.get(formRef);
    if (form === undefined) {
      return mint({ code: 'form_not_found', operation: OPERATION.VIEW_VOTING_FORM });
    }
    const options = repositories.form.listOptions(formRef);
    return success(OPERATION.VIEW_VOTING_FORM, formView(form, options, now));
  }

  async function createVotingForm({ sessionRef, name, opensAt, closesAt, optionLabels }) {
    return runWithContentionRetry(async () => {
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ADMINISTRATOR,
        operation: OPERATION.CREATE_VOTING_FORM,
        mint,
      });
      if (first !== null) return first;
      const now = clock.now();
      const formRef = random.opaqueRef();
      const options = optionRows(random, optionLabels);
      return store.runTransaction((transaction) => {
        transaction.form.insert({ formRef, name, opensAt, closesAt });
        transaction.form.replaceOptions(formRef, options);
        const stored = transaction.form.get(formRef);
        return success(
          OPERATION.CREATE_VOTING_FORM,
          formView(stored, transaction.form.listOptions(formRef), now),
        );
      });
    });
  }

  async function changeVotingFormOptions({ sessionRef, formRef, optionLabels }) {
    return runWithContentionRetry(async () => {
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ADMINISTRATOR,
        operation: OPERATION.CHANGE_VOTING_FORM_OPTIONS,
        mint,
      });
      if (first !== null) return first;
      const now = clock.now();
      return store.runTransaction((transaction) => {
        const form = transaction.form.get(formRef);
        if (form === undefined) {
          return mint({ code: 'form_not_found', operation: OPERATION.CHANGE_VOTING_FORM_OPTIONS });
        }
        const phase = phaseOf(form.opens_at, form.closes_at, now);
        if (phase === PHASE.CLOSED) {
          return mint({ code: 'form_closed', operation: OPERATION.CHANGE_VOTING_FORM_OPTIONS });
        }
        if (phase === PHASE.OPEN) {
          return mint({ code: 'options_frozen', operation: OPERATION.CHANGE_VOTING_FORM_OPTIONS });
        }
        transaction.form.replaceOptions(formRef, optionRows(random, optionLabels));
        return success(
          OPERATION.CHANGE_VOTING_FORM_OPTIONS,
          formView(form, transaction.form.listOptions(formRef), now),
        );
      });
    });
  }

  async function changeVotingFormClosingTime({ sessionRef, formRef, closesAt }) {
    return runWithContentionRetry(async () => {
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ADMINISTRATOR,
        operation: OPERATION.CHANGE_VOTING_FORM_CLOSING_TIME,
        mint,
      });
      if (first !== null) return first;
      const now = clock.now();
      return store.runTransaction((transaction) => {
        const form = transaction.form.get(formRef);
        if (form === undefined) {
          return mint({
            code: 'form_not_found',
            operation: OPERATION.CHANGE_VOTING_FORM_CLOSING_TIME,
          });
        }
        if (phaseOf(form.opens_at, form.closes_at, now) === PHASE.CLOSED) {
          return mint({
            code: 'form_closed',
            operation: OPERATION.CHANGE_VOTING_FORM_CLOSING_TIME,
          });
        }
        // CR-D41: the new closing instant must still be after the stored opening instant, or the form
        // becomes one that can never open. This needs the stored value, so it is a refusal here rather
        // than a shape rule at the edge (the edge does not know opens_at for a change).
        if (closesAt <= form.opens_at) {
          return mint({
            code: 'closing_time_not_after_opening',
            operation: OPERATION.CHANGE_VOTING_FORM_CLOSING_TIME,
          });
        }
        transaction.form.updateClosingTime(formRef, closesAt);
        const updated = transaction.form.get(formRef);
        return success(
          OPERATION.CHANGE_VOTING_FORM_CLOSING_TIME,
          formView(updated, transaction.form.listOptions(formRef), now),
        );
      });
    });
  }

  async function deleteVotingForm({ sessionRef, formRef }) {
    return runWithContentionRetry(async () => {
      const requester = identity.resolveRequester(sessionRef);
      const first = firstRefusalFor({
        requester,
        required: REQUIRED.ADMINISTRATOR,
        operation: OPERATION.DELETE_VOTING_FORM,
        mint,
      });
      if (first !== null) return first;
      return store.runTransaction((transaction) => {
        const form = transaction.form.get(formRef);
        if (form === undefined) {
          return mint({ code: 'form_not_found', operation: OPERATION.DELETE_VOTING_FORM });
        }
        // The count inside the transaction is the deciding step; the restrict foreign key is the
        // schema's second line and its rejection is mapped to the same refusal.
        if (transaction.form.countBallots(formRef) > 0) {
          return mint({ code: 'form_has_ballots', operation: OPERATION.DELETE_VOTING_FORM });
        }
        const outcome = transaction.form.delete(formRef);
        if (outcome.outcome === 'form_has_ballots') {
          return mint({ code: 'form_has_ballots', operation: OPERATION.DELETE_VOTING_FORM });
        }
        if (outcome.outcome === 'form_not_found') {
          return mint({ code: 'form_not_found', operation: OPERATION.DELETE_VOTING_FORM });
        }
        return success(OPERATION.DELETE_VOTING_FORM, { deleted: true });
      });
    });
  }

  return Object.freeze({
    listVotingForms,
    viewVotingForm,
    createVotingForm,
    changeVotingFormOptions,
    changeVotingFormClosingTime,
    deleteVotingForm,
  });
}
