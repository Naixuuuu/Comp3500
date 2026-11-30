/**
 * The administrator screens: S4 (administrator sign-in), S5 (create a voting form), S6 (manage a
 * voting form), S7 (delete a voting form), S8 (create a voter account) and S9 (sign-in code delivery
 * failures).
 *
 * The administrator-required state of P-11 is a navigation affordance only: it never stands in for
 * the server's `not_administrator` refusal, which is still shown when a stale page submits a request
 * (`docs/06-ux-design.md` §1.3, X1).
 */

import { el, replace } from './dom.js';
import { EMPTY, HONESTY, INPUT_ERRORS, LOADING, TRANSPORT } from './messages.js';
import { formatInstant, fromDateTimeLocalValue, toDateTimeLocalValue } from './format.js';
import {
  administratorRequired,
  backToForms,
  breadcrumb,
  focusRefusal,
  inputErrorRegion,
  maskedPhoneValue,
  phaseBlock,
  refusalRegion,
  statusRegion,
  notePanel,
} from './ui.js';

function transportFailure(message, { retryLabel = TRANSPORT.reload, onRetry } = {}) {
  const retry = el('button', { type: 'button', text: retryLabel });
  if (onRetry !== undefined) retry.addEventListener('click', () => onRetry());
  else retry.addEventListener('click', () => window.location.reload());
  return el('div', { class: 'region region--failure', attrs: { role: 'status' } }, [
    el('p', { text: message }),
    el('p', {}, [retry]),
  ]);
}

function page(title, children, { backLink = true } = {}) {
  return {
    title: `${title} — Voting system`,
    node: el('div', { class: 'page' }, [
      backLink ? backToForms() : undefined,
      el('h1', { class: 'page-title', text: title, attrs: { tabindex: '-1' } }),
      ...children,
    ]),
  };
}

function adminGuard(ctx, title) {
  if (ctx.session.administrator.signed_in) return undefined;
  return page(title, [administratorRequired()]);
}

// ---------------------------------------------------------------------------------------------
// The shared options editor (S6-E8, used at creation by S5-E7)
// ---------------------------------------------------------------------------------------------

function optionsEditor(initialLabels) {
  const rows = el('div', { class: 'options-editor' });
  const errorSlot = el('div', { class: 'region-slot' });
  const labels = [];

  function refreshButtons() {
    const allRows = [...rows.querySelectorAll('.option-row')];
    allRows.forEach((row, index) => {
      row.querySelector('[data-action="up"]').disabled = index === 0;
      row.querySelector('[data-action="down"]').disabled = index === allRows.length - 1;
    });
  }

  function addRow(value = '') {
    const input = el('input', { type: 'text', value });
    const row = el('div', { class: 'option-row' }, [
      el('label', { class: 'visually-hidden', text: 'Option label' }),
      input,
      el('button', { type: 'button', text: 'Move up', attrs: { 'data-action': 'up' } }),
      el('button', { type: 'button', text: 'Move down', attrs: { 'data-action': 'down' } }),
      el('button', { type: 'button', text: 'Remove' }),
    ]);
    const [up, down, remove] = row.querySelectorAll('button');
    up.addEventListener('click', () => {
      const previous = row.previousElementSibling;
      if (previous !== null) rows.insertBefore(row, previous);
      refreshButtons();
    });
    down.addEventListener('click', () => {
      const next = row.nextElementSibling;
      if (next !== null) rows.insertBefore(next, row);
      refreshButtons();
    });
    remove.addEventListener('click', () => {
      row.remove();
      refreshButtons();
    });
    rows.append(row);
    refreshButtons();
  }

  for (const label of initialLabels) addRow(label);
  const add = el('button', { type: 'button', text: 'Add option' });
  add.addEventListener('click', () => addRow(''));

  const container = el('div', {}, [
    errorSlot,
    rows,
    el('p', {}, [add]),
    el('p', {
      class: 'empty-state',
      text: initialLabels.length === 0 ? EMPTY.optionsEditor : undefined,
    }),
  ]);

  return {
    node: container,
    labels() {
      return [...rows.querySelectorAll('.option-row input')].map((input) => input.value);
    },
    /** Validate at the input-error level (a blank label is not a refusal code). */
    validate() {
      const inputs = [...rows.querySelectorAll('.option-row input')];
      const blank = inputs.find((input) => input.value.length === 0);
      if (blank === undefined) return true;
      const message = inputErrorRegion({ id: 'option-error', message: INPUT_ERRORS.optionLabel, control: blank });
      replace(errorSlot, message);
      focusRefusal(message);
      return false;
    },
    clearError() {
      replace(errorSlot);
    },
  };
}

// ---------------------------------------------------------------------------------------------
// S4 — Administrator sign-in
// ---------------------------------------------------------------------------------------------

export async function renderAdministratorSignIn(ctx) {
  if (ctx.session.administrator.signed_in) {
    return page('Administrator sign-in', [
      el('section', { class: 'region', attrs: { 'data-message-id': 'already-signed-in' } }, [
        el('p', { text: 'You are already signed in as administrator.' }),
        el('p', {}, [el('a', { href: '/', text: 'Back to voting forms' })]),
        el('p', {}, [
          el('a', { href: '/administrator/accounts/new', text: 'Create voter account' }),
          ' ',
          el('a', { href: '/administrator/delivery-failures', text: 'Sign-in code delivery failures' }),
        ]),
      ]),
    ]);
  }

  const children = [];
  if (ctx.session.voter.state === 'completed') {
    children.push(
      el('div', { class: 'region-warning', attrs: { role: 'status', 'data-message-id': 'replacement-warning' } }, [
        el('p', {
          text: 'You are signed in to a voter account in this browser. Signing in as administrator will replace that sign-in.',
        }),
      ]),
    );
  }

  const errorSlot = el('div', { class: 'region-slot' });
  const secretId = 'administrator-secret';
  const secretInput = el('input', { type: 'password', id: secretId, name: 'secret', autocomplete: 'current-password', required: true });
  const submit = el('button', { type: 'submit', text: 'Sign in as administrator' });
  const form = el('form', { class: 'sign-in-form' }, [
    errorSlot,
    el('div', { class: 'field' }, [
      el('label', { for: secretId, text: 'Administrator secret (required)' }),
      secretInput,
      el('p', { class: 'field__hint', text: 'The secret set when the system was installed.' }),
    ]),
    submit,
    el('p', {
      class: 'field__hint',
      text: 'The administrator secret is set when the system is installed. There is no in-system reset; if it is lost, the operator must set it again.',
    }),
    el('p', {}, ['Looking to vote? ', el('a', { href: '/sign-in', text: 'Voter sign-in.' })]),
  ]);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    submit.textContent = 'Signing in as administrator…';
    const result = await ctx.api.signInAdministrator(secretInput.value);
    submit.disabled = false;
    submit.textContent = 'Sign in as administrator';
    if (result.ok) {
      await ctx.refreshSession();
      ctx.navigate('/', { replace: true });
      return;
    }
    if (result.transport) {
      replace(errorSlot, transportFailure(TRANSPORT.generic, { onRetry: () => window.location.reload() }));
      return;
    }
    // The stated exception: the secret field is cleared after wrong_credentials and focused.
    secretInput.value = '';
    const refusal = refusalRegion({ code: result.refusal, control: secretInput });
    replace(errorSlot, refusal);
    focusRefusal(refusal);
    secretInput.focus();
  });
  children.push(form);
  return page('Administrator sign-in', children);
}

// ---------------------------------------------------------------------------------------------
// S5 — Create a voting form
// ---------------------------------------------------------------------------------------------

export async function renderFormNew(ctx) {
  const guard = adminGuard(ctx, 'Create a voting form');
  if (guard !== undefined) return guard;

  const nameInput = el('input', { type: 'text', id: 'form-name', name: 'name', autocomplete: 'off', required: true });
  const openingInput = el('input', { type: 'datetime-local', id: 'form-opening', name: 'opening', required: true });
  const closingInput = el('input', { type: 'datetime-local', id: 'form-closing', name: 'closing', required: true });
  const editor = optionsEditor([]);
  const errorSlot = el('div', { class: 'region-slot' });
  const submit = el('button', { type: 'submit', text: 'Create voting form' });

  const form = el('form', {}, [
    errorSlot,
    el('div', { class: 'field' }, [
      el('label', { for: 'form-name', text: 'Name (required)' }),
      nameInput,
      el('p', {
        class: 'field__hint',
        text: 'This name is shown to voters. Names need not be unique, but two voting forms with the same name are hard to tell apart.',
      }),
    ]),
    el('div', { class: 'field' }, [
      el('label', { for: 'form-opening', text: 'Opening time (required)' }),
      openingInput,
      el('p', {
        class: 'field__hint',
        text: 'The moment the voting form starts accepting ballots. It cannot be changed after creation.',
      }),
    ]),
    el('div', { class: 'field' }, [
      el('label', { for: 'form-closing', text: 'Closing time (required)' }),
      closingInput,
      el('p', {
        class: 'field__hint',
        text: 'The countdown targets the closing time. A closing time in the past closes the voting form immediately. A closing time at or before the opening time means the voting form never opens. The closing time can be changed later while the voting form has not closed.',
      }),
    ]),
    el('section', { class: 'region', attrs: { 'aria-label': 'Options' } }, [
      el('h2', { text: 'Options' }),
      el('p', { text: 'You may create a voting form with no options, but no ballot can be cast on it.' }),
      editor.node,
    ]),
    el('p', {}, [submit, ' ', el('a', { href: '/', text: 'Cancel and return to voting forms' })]),
  ]);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    editor.clearError();
    replace(errorSlot);
    const firstInvalid = [
      [nameInput, nameInput.value.trim().length === 0, INPUT_ERRORS.name],
      [openingInput, openingInput.value.length === 0, INPUT_ERRORS.openingTime],
      [closingInput, closingInput.value.length === 0, INPUT_ERRORS.closingTime],
    ].find(([, invalid]) => invalid);
    if (firstInvalid !== undefined) {
      const [control, , message] = firstInvalid;
      const error = inputErrorRegion({ id: 'form-input-error', message, control });
      replace(errorSlot, error);
      focusRefusal(error);
      control.focus();
      return;
    }
    if (!editor.validate()) return;

    const opensAt = fromDateTimeLocalValue(openingInput.value);
    const closesAt = fromDateTimeLocalValue(closingInput.value);
    if (opensAt === undefined || closesAt === undefined) {
      const control = opensAt === undefined ? openingInput : closingInput;
      const error = inputErrorRegion({
        id: 'form-input-error',
        message: opensAt === undefined ? INPUT_ERRORS.openingTime : INPUT_ERRORS.closingTime,
        control,
      });
      replace(errorSlot, error);
      focusRefusal(error);
      control.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = LOADING.creatingVotingForm;
    const created = await ctx.api.createForm({ name: nameInput.value, opensAt, closesAt });
    if (!created.ok) {
      submit.disabled = false;
      submit.textContent = 'Create voting form';
      if (created.transport) {
        replace(errorSlot, transportFailure(TRANSPORT.createFormUnknown));
        return;
      }
      const refusal = refusalRegion({ code: created.refusal });
      replace(errorSlot, refusal);
      focusRefusal(refusal);
      return;
    }
    const formRef = created.body.form.form_ref;
    const labels = editor.labels();
    if (labels.length > 0) {
      const options = await ctx.api.changeOptions(formRef, labels);
      if (!options.ok) {
        // The voting form exists; the options did not save. Say so and go to its manage screen.
        ctx.navigate(`/administrator/forms/${encodeURIComponent(formRef)}/manage`, {
          replace: true,
          statusMessage: options.transport
            ? 'The voting form was created, but its options may not have been saved. Check them on this page.'
            : 'The voting form was created, but its options were refused.',
        });
        return;
      }
    }
    submit.disabled = false;
    submit.textContent = 'Create voting form';
    ctx.navigate(`/administrator/forms/${encodeURIComponent(formRef)}/manage`, { replace: true });
  });

  return page('Create a voting form', [form]);
}

// ---------------------------------------------------------------------------------------------
// S6 — Manage a voting form
// ---------------------------------------------------------------------------------------------

export async function renderFormManage(ctx, formRef) {
  const guard = adminGuard(ctx, 'Manage a voting form');
  if (guard !== undefined) return guard;
  const result = await ctx.api.viewForm(formRef);
  if (!result.ok) {
    if (!result.transport && result.refusal === 'form_not_found') {
      return statusPageForForm();
    }
    return page('Manage a voting form', [transportFailure(TRANSPORT.votingForm, { onRetry: () => ctx.remount() })]);
  }
  const form = result.body.form;
  const children = [
    breadcrumb(form.name, 'Manage'),
    el('h1', { class: 'page-title', text: `Manage: ${form.name}`, attrs: { tabindex: '-1' } }),
    el('div', { attrs: { 'data-observation': 'phase', 'data-phase': form.phase } }, [phaseBlock(form)]),
    el('section', { class: 'region', attrs: { 'aria-label': 'Details' } }, [
      el('h2', { text: 'Details' }),
      el('p', { text: `Name: ${form.name}` }),
      el('p', { text: `Opening time: ${formatInstant(form.opens_at)}` }),
      el('p', { text: `Closing time: ${formatInstant(form.closes_at)}` }),
      el('p', { text: 'The name and opening time are set at creation and cannot be changed.' }),
    ]),
  ];

  // The options region.
  const optionsRegion = el('section', { class: 'region', attrs: { 'aria-label': 'Options', 'data-region': 'options' } }, [
    el('h2', { text: 'Options' }),
  ]);
  const editable = form.phase === 'not_open';
  if (editable) {
    const editor = optionsEditor(form.options.map((option) => option.label));
    const errorSlot = el('div', { class: 'region-slot' });
    const save = el('button', { type: 'button', text: 'Save options' });
    const discard = el('p', {}, [el('a', { href: '#', text: 'Discard changes and show the saved options' })]);
    discard.querySelector('a').addEventListener('click', (event) => {
      event.preventDefault();
      ctx.remount();
    });
    save.addEventListener('click', async () => {
      if (!editor.validate()) return;
      const labels = editor.labels();
      save.disabled = true;
      save.textContent = LOADING.savingOptions;
      const saved = await ctx.api.changeOptions(form.form_ref, labels);
      save.disabled = false;
      save.textContent = 'Save options';
      if (saved.ok) {
        replace(errorSlot, statusRegion(`The options were changed. The voting form now has ${labels.length} options.`));
        return;
      }
      if (saved.transport) {
        replace(errorSlot, transportFailure(TRANSPORT.saveOptionsUnknown));
        return;
      }
      const refusal = refusalRegion({ code: saved.refusal, context: saved.refusal === 'form_closed' ? 'options' : undefined, control: save });
      replace(errorSlot, refusal, discard);
      focusRefusal(refusal);
      save.disabled = true;
    });
    optionsRegion.append(errorSlot, editor.node, el('p', {}, [save]), discard);
  } else {
    optionsRegion.append(
      el('p', { text: form.options.length === 0 ? EMPTY.optionsView : form.options.map((option) => option.label).join(', ') }),
      el('p', {
        class: 'region-status',
        text:
          form.phase === 'open'
            ? 'The options are frozen because the voting form has opened. They cannot be changed.'
            : 'The voting form has closed. No change to it is possible.',
      }),
    );
  }
  children.push(optionsRegion);

  // The closing-time region.
  const closingRegion = el('section', { class: 'region', attrs: { 'aria-label': 'Closing time', 'data-region': 'closing-time' } }, [
    el('h2', { text: 'Closing time' }),
  ]);
  if (form.phase !== 'closed') {
    const errorSlot = el('div', { class: 'region-slot' });
    const closingInput = el('input', {
      type: 'datetime-local',
      id: 'manage-closing',
      value: toDateTimeLocalValue(form.closes_at),
      required: true,
    });
    const save = el('button', { type: 'button', text: 'Save closing time' });
    save.addEventListener('click', async () => {
      const closesAt = fromDateTimeLocalValue(closingInput.value);
      if (closesAt === undefined) {
        const error = inputErrorRegion({ id: 'closing-input-error', message: INPUT_ERRORS.closingTime, control: closingInput });
        replace(errorSlot, error);
        focusRefusal(error);
        closingInput.focus();
        return;
      }
      save.disabled = true;
      save.textContent = LOADING.savingClosingTime;
      const saved = await ctx.api.changeClosingTime(form.form_ref, closesAt);
      save.disabled = false;
      save.textContent = 'Save closing time';
      if (saved.ok) {
        const changed = saved.body.form;
        replace(
          errorSlot,
          statusRegion(
            `The closing time was changed to ${formatInstant(changed.closes_at)}. Voting on this voting form is now ${phasePhrase(changed.phase)}. A voter who is already viewing the voting form sees the change when that page next reloads or checks it.`,
          ),
        );
        return;
      }
      if (saved.transport) {
        replace(errorSlot, transportFailure(TRANSPORT.saveClosingTimeUnknown));
        return;
      }
      const refusal = refusalRegion({ code: saved.refusal, context: saved.refusal === 'form_closed' ? 'closing_time' : undefined, control: save });
      replace(errorSlot, refusal);
      focusRefusal(refusal);
      save.disabled = true;
    });
    closingRegion.append(
      errorSlot,
      el('div', { class: 'field' }, [
        el('label', { for: 'manage-closing', text: 'Closing time (required)' }),
        closingInput,
        el('p', {
          class: 'field__hint',
          text: 'The countdown and the moment ballots stop being accepted both follow the changed closing time. A closing time in the past closes the voting form immediately; a closing time at or before the opening time means the voting form never opens.',
        }),
      ]),
      el('p', {}, [save]),
    );
  } else {
    closingRegion.append(
      el('p', { text: `Closing time: ${formatInstant(form.closes_at)}` }),
      el('p', { text: 'The voting form has closed. Its closing time cannot be changed and it cannot be reopened for voting.' }),
    );
  }
  children.push(closingRegion);

  children.push(
    el('section', { class: 'region', attrs: { 'aria-label': 'Delete' } }, [
      el('h2', { text: 'Delete' }),
      el('p', {}, [el('a', { href: `/administrator/forms/${encodeURIComponent(form.form_ref)}/delete`, text: 'Delete this voting form…' })]),
      el('p', {
        text: 'A voting form that holds recorded ballots cannot be deleted. A voting form that holds none may be deleted, including one that is open or closed.',
      }),
    ]),
  );

  return {
    title: `Manage: ${form.name} — Voting system`,
    node: el('div', { class: 'page', attrs: { 'data-form-ref': form.form_ref } }, children),
  };
}

function phasePhrase(phase) {
  if (phase === 'open') return 'open';
  if (phase === 'closed') return 'closed';
  return 'not yet open';
}

function statusPageForForm() {
  return {
    title: 'Voting form not found — Voting system',
    node: el('div', { class: 'page' }, [
      el('h1', { class: 'page-title', text: 'Voting form not found', attrs: { tabindex: '-1' } }),
      el('p', { text: 'No voting form with that reference exists. It may have been deleted. Nothing was changed.' }),
      el('p', {}, [el('a', { href: '/', text: 'Back to voting forms' })]),
    ]),
  };
}

// ---------------------------------------------------------------------------------------------
// S7 — Delete a voting form
// ---------------------------------------------------------------------------------------------

export async function renderFormDelete(ctx, formRef) {
  const guard = adminGuard(ctx, 'Delete this voting form?');
  if (guard !== undefined) return guard;
  const result = await ctx.api.viewForm(formRef);
  if (!result.ok) {
    if (!result.transport && result.refusal === 'form_not_found') return statusPageForForm();
    return page('Delete this voting form?', [transportFailure(TRANSPORT.votingForm)]);
  }
  const form = result.body.form;
  const errorSlot = el('div', { class: 'region-slot' });
  const actions = el('p', {});
  const deleteButton = el('button', { type: 'button', class: 'danger', text: 'Delete the voting form' });
  const cancelLink = el('a', { href: `/administrator/forms/${encodeURIComponent(form.form_ref)}/manage`, text: 'Cancel' });
  actions.append(deleteButton, ' ', cancelLink);
  deleteButton.addEventListener('click', async () => {
    deleteButton.disabled = true;
    deleteButton.textContent = LOADING.deletingVotingForm;
    const deleted = await ctx.api.deleteForm(form.form_ref);
    if (deleted.ok) {
      ctx.navigate('/', { replace: true });
      return;
    }
    deleteButton.disabled = true;
    deleteButton.textContent = 'Delete the voting form';
    if (deleted.transport) {
      replace(errorSlot, transportFailure(TRANSPORT.deleteFormUnknown));
      return;
    }
    const refusal = refusalRegion({ code: deleted.refusal, control: deleteButton });
    replace(actions, refusal, el('p', {}, [
      el('a', { href: `/forms/${encodeURIComponent(form.form_ref)}`, text: 'Back to the voting form' }),
      ' ',
      el('a', { href: `/administrator/forms/${encodeURIComponent(form.form_ref)}/manage`, text: 'Manage this voting form' }),
    ]));
    deleteButton.remove();
    cancelLink.remove();
    focusRefusal(refusal);
  });
  return {
    title: 'Delete this voting form? — Voting system',
    node: el('div', { class: 'page' }, [
      breadcrumb(form.name, 'Delete'),
      el('h1', { class: 'page-title', text: 'Delete this voting form?', attrs: { tabindex: '-1' } }),
      el('p', {
        text: `You are about to delete the voting form ${form.name} and its options. This cannot be undone. No recorded ballots are deleted: if this voting form holds a recorded ballot, the system refuses the deletion and nothing changes.`,
      }),
      el('div', { class: 'region-warning', attrs: { role: 'note' } }, [
        el('p', { text: 'A voting form that holds recorded ballots cannot be deleted.' }),
      ]),
      errorSlot,
      actions,
    ]),
  };
}

// ---------------------------------------------------------------------------------------------
// S8 — Create a voter account
// ---------------------------------------------------------------------------------------------

export async function renderAccountNew(ctx) {
  const guard = adminGuard(ctx, 'Create a voter account');
  if (guard !== undefined) return guard;

  const nameId = 'account-name';
  const phoneId = 'account-phone';
  const nameInput = el('input', { type: 'text', id: nameId, name: 'name', autocomplete: 'name', required: true });
  const phoneInput = el('input', { type: 'tel', id: phoneId, name: 'phone', autocomplete: 'tel', required: true });
  const errorSlot = el('div', { class: 'region-slot' });
  const submit = el('button', { type: 'submit', text: 'Create account' });
  const form = el('form', {}, [
    errorSlot,
    el('div', { class: 'field' }, [
      el('label', { for: nameId, text: 'Name (required)' }),
      nameInput,
      el('p', { class: 'field__hint', text: 'Two accounts may have the same name; the phone number is what distinguishes them.' }),
    ]),
    el('div', { class: 'field' }, [
      el('label', { for: phoneId, text: 'Phone number (required)' }),
      phoneInput,
      el('p', {
        class: 'field__hint',
        text: 'Stored exactly as typed. The voter must type it exactly the same way to sign in. Each phone number belongs to exactly one account.',
      }),
    ]),
    notePanel('What this number is used for', [HONESTY.accountCreationNote]),
    el('p', {}, [submit]),
  ]);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    replace(errorSlot);
    const invalid = [
      [nameInput, nameInput.value.trim().length === 0, INPUT_ERRORS.name],
      [phoneInput, phoneInput.value.length === 0, INPUT_ERRORS.phone],
    ].find(([, bad]) => bad);
    if (invalid !== undefined) {
      const [control, , message] = invalid;
      const error = inputErrorRegion({ id: 'account-input-error', message, control });
      replace(errorSlot, error);
      focusRefusal(error);
      control.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = LOADING.creatingAccount;
    const created = await ctx.api.createAccount({ name: nameInput.value, phoneNumber: phoneInput.value });
    submit.disabled = false;
    submit.textContent = 'Create account';
    if (created.ok) {
      const account = created.body.account;
      const successSlot = el('section', { class: 'region region--success', attrs: { role: 'status', 'data-message-id': 'account-created' } }, [
        el('h2', { text: 'The account was created' }),
        el('p', {}, ['The phone number, shown masked, is ', maskedPhoneValue(account.masked_phone), '. Sign-in codes will be delivered to it.']),
        el('p', {}, [
          el('a', { href: '/administrator/accounts/new', text: 'Create another account' }),
          ' ',
          el('a', { href: '/', text: 'Back to voting forms' }),
        ]),
      ]);
      replace(form, successSlot);
      return;
    }
    if (created.transport) {
      replace(errorSlot, transportFailure(TRANSPORT.createAccountUnknown));
      return;
    }
    if (created.refusal === 'phone_taken') {
      // The stated exception: the phone field is cleared, the name is kept.
      phoneInput.value = '';
    }
    const refusal = refusalRegion({ code: created.refusal, control: created.refusal === 'phone_taken' ? phoneInput : undefined });
    replace(errorSlot, refusal);
    focusRefusal(refusal);
    if (created.refusal === 'phone_taken') phoneInput.focus();
  });
  return page('Create a voter account', [form]);
}

// ---------------------------------------------------------------------------------------------
// S9 — Sign-in code delivery failures
// ---------------------------------------------------------------------------------------------

export async function renderDeliveryFailures(ctx) {
  const guard = adminGuard(ctx, 'Sign-in code delivery failures');
  if (guard !== undefined) return guard;

  const explanation = [
    el('p', {
      text: 'These sign-ins could not receive their sign-in code. Re-issuing generates a new code and delivers it again. The code is not shown to you.',
    }),
    el('p', {
      text: 'The system does not record when a delivery failed, so this list shows no times and its order is not a recency order.',
    }),
  ];
  const statusSlot = el('div', { class: 'region-slot' });
  const listRegion = el('section', { class: 'region', attrs: { 'aria-label': 'Failed sign-ins' } }, [
    el('div', { attrs: { role: 'status', 'aria-busy': 'true' } }, [el('p', { text: LOADING.deliveryFailures })]),
  ]);
  const children = [
    el('h1', { class: 'page-title', text: 'Sign-in code delivery failures', attrs: { tabindex: '-1' } }),
    ...explanation,
    statusSlot,
    listRegion,
  ];

  async function load() {
    const result = await ctx.api.failedSignIns();
    if (!result.ok) {
      if (result.transport) {
        replace(listRegion, transportFailure(TRANSPORT.deliveryFailures, { onRetry: () => load() }));
        return;
      }
      const refusal = refusalRegion({ code: result.refusal });
      replace(listRegion, refusal);
      focusRefusal(refusal);
      return;
    }
    const entries = result.body.failed_sign_ins;
    if (entries.length === 0) {
      replace(
        listRegion,
        el('p', { class: 'empty-state', text: EMPTY.deliveryFailures }),
        el('p', { text: EMPTY.deliveryFailuresHint }),
      );
      return;
    }
    replace(listRegion, el('ul', { class: 'failure-list' }, entries.map((entry) =>
      el('li', { class: 'failure-list__row' }, [
        el('span', { text: `Account: ${entry.account_name}; ` }),
        el('span', {}, ['phone number ', maskedPhoneValue(entry.masked_phone)]),
        ' ',
        reissueButton(entry),
      ]),
    )));
  }

  function reissueButton(entry) {
    const button = el('button', { type: 'button', text: 'Re-issue sign-in code' });
    button.addEventListener('click', async () => {
      button.disabled = true;
      button.textContent = LOADING.reissuingCode;
      const result = await ctx.api.reissueCode(entry.sign_in_ref);
      button.disabled = false;
      button.textContent = 'Re-issue sign-in code';
      if (!result.ok) {
        replace(
          statusSlot,
          result.transport
            ? transportFailure(TRANSPORT.reissueUnknown)
            : refusalRegion({ code: result.refusal }),
        );
        if (!result.transport) focusRefusal(statusSlot.firstElementChild);
        return;
      }
      if (result.body.delivery_state === 'failed') {
        replace(
          statusSlot,
          statusRegion(
            'The new sign-in code could not be delivered again. The failure is recorded and the sign-in remains on this list. You can try again.',
          ),
        );
        return;
      }
      const message =
        ctx.session.delivery_mode === 'simulated'
          ? "A new sign-in code was generated and is available on the voter's sign-in screen. Delivery is simulated until release. The voter can now complete sign-in with the new code."
          : 'A new sign-in code was generated and sent as a text message. The voter can now complete sign-in with the new code.';
      replace(statusSlot, statusRegion(message));
      await load();
    });
    return button;
  }

  await load();
  return page('Sign-in code delivery failures', children);
}
