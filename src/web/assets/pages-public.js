/**
 * The public screens: S1 (voting forms list), S2 (voting form, ballot and counts), S3 (voter
 * sign-in) and the shared status template S10.
 *
 * Each render function receives the app context (API client, sign-in state, timer, navigation) and
 * returns `{ title, node }`. It renders only the values `docs/06-ux-design.md` §3.1 allows, and it
 * exposes the documented observation hooks (C-13) on the elements that show the phase, the
 * countdown, the counts and the masked phone number.
 */

import { el, replace } from './dom.js';
import {
  CAST_REVIEW,
  CONFIRMATION,
  EMPTY,
  HONESTY,
  LOADING,
  PHASE_MESSAGES,
  TRANSPORT,
} from './messages.js';
import { displayedSeconds, formatCountdown, formatInstant, formatInstantWithZone } from './format.js';
import { createCountdown } from './countdown.js';
import {
  administratorRequired,
  backToForms,
  breadcrumb,
  focusRefusal,
  honestyNote,
  maskedPhoneValue,
  phaseBadge,
  phaseBlock,
  refusalRegion,
  statusPage,
  statusRegion,
} from './ui.js';

function transportFailure(message, { retryLabel = TRANSPORT.reload, onRetry } = {}) {
  const retry = el('button', { type: 'button', text: retryLabel });
  if (onRetry !== undefined) retry.addEventListener('click', () => onRetry());
  else retry.addEventListener('click', () => window.location.reload());
  return el('div', { class: 'region region--failure', attrs: { role: 'status', 'data-message-id': 'transport' } }, [
    el('p', { text: message }),
    el('p', {}, [retry]),
  ]);
}

function loadingRegion(label) {
  return el('div', {
    class: 'region region--loading',
    attrs: { role: 'status', 'aria-busy': 'true', 'data-observation': 'loading' },
  }, [el('p', { text: label })]);
}

function returnTarget(ctx) {
  const requested = ctx.query.get('return_to');
  if (typeof requested === 'string' && requested.startsWith('/') && !requested.startsWith('//')) {
    return requested;
  }
  return undefined;
}

function signInLinkWithReturn(ctx, label = 'Voter sign-in') {
  const target = returnTarget(ctx) ?? ctx.path;
  return el('a', { href: `/sign-in?return_to=${encodeURIComponent(target)}`, text: label });
}

// ---------------------------------------------------------------------------------------------
// S1 — Voting forms (list)
// ---------------------------------------------------------------------------------------------

export async function renderList(ctx) {
  const title = 'Voting forms';
  const result = await ctx.api.listForms();
  const children = [el('h1', { class: 'page-title', text: title, attrs: { tabindex: '-1' } })];

  if (!result.ok) {
    children.push(transportFailure(TRANSPORT.forms, { onRetry: () => ctx.remount() }));
  } else {
    const forms = [...result.body.forms].sort((left, right) => {
      const byName = left.name.localeCompare(right.name);
      return byName !== 0 ? byName : left.form_ref.localeCompare(right.form_ref);
    });
    const administratorSignedIn = ctx.session.administrator.signed_in;
    if (forms.length === 0) {
      children.push(
        el('p', {
          class: 'empty-state',
          text: administratorSignedIn ? EMPTY.formsAdministrator : EMPTY.formsAnyone,
        }),
      );
      if (administratorSignedIn) {
        children.push(el('p', {}, [el('a', { href: '/administrator/forms/new', text: 'Create the first voting form' })]));
      }
    } else {
      children.push(
        el('ul', { class: 'form-list' }, forms.map((form) =>
          el('li', { class: 'form-list__row' }, [
            el('a', { href: `/forms/${encodeURIComponent(form.form_ref)}`, text: form.name }),
            ' ',
            phaseBadge(form.phase),
            administratorSignedIn
              ? el('span', { class: 'row-action' }, [
                  ' ',
                  el('a', { href: `/administrator/forms/${encodeURIComponent(form.form_ref)}/manage`, text: 'Manage' }),
                ])
              : undefined,
          ]),
        )),
      );
    }
    if (administratorSignedIn) {
      children.push(
        el('section', { class: 'region administrator-actions', attrs: { 'aria-label': 'Administrator actions' } }, [
          el('h2', { text: 'Administrator actions' }),
          el('ul', {}, [
            el('li', {}, [el('a', { href: '/administrator/forms/new', text: 'Create voting form' })]),
            el('li', {}, [el('a', { href: '/administrator/accounts/new', text: 'Create voter account' })]),
            el('li', {}, [el('a', { href: '/administrator/delivery-failures', text: 'Sign-in code delivery failures' })]),
          ]),
        ]),
      );
    }
  }

  return { title: `${title} — Voting system`, node: el('div', { class: 'page' }, children) };
}

// ---------------------------------------------------------------------------------------------
// S2 — Voting form (view, ballot, counts)
// ---------------------------------------------------------------------------------------------

function countTable(kind, counts) {
  return el('table', {
    class: 'count-table',
    attrs: { 'data-observation': 'counts', 'data-count-kind': kind },
  }, [
    el('caption', { text: kind === 'live' ? 'Live count' : 'Final count' }),
    el('thead', {}, [el('tr', {}, [el('th', { text: 'Option' }), el('th', { text: 'Recorded ballots' })])]),
    el('tbody', {}, counts.map((row) =>
      el('tr', { attrs: { 'data-observation': 'count', 'data-option-ref': row.option_ref, 'data-count': String(row.count) } }, [
        el('td', { text: row.label }),
        el('td', { text: String(row.count) }),
      ]),
    )),
  ]);
}

function countdownBlock(form, ctx) {
  const served = form.remaining_ms;
  const container = el('section', { class: 'countdown', attrs: { 'aria-label': 'Countdown' } });
  const value = el('p', {
    class: 'countdown__value',
    text: formatCountdown(displayedSeconds(served)),
    attrs: {
      'data-observation': 'countdown',
      'data-served-remaining-ms': String(served),
      'data-displayed-seconds': String(displayedSeconds(served)),
      'data-render-granularity-ms': '1000',
    },
  });
  const status = el('div', { class: 'countdown__status' });
  container.append(
    el('p', { class: 'countdown__label', text: 'Time remaining to the closing time:' }),
    value,
    el('p', { text: `Closes at ${formatInstant(form.closes_at)}.` }),
    el('p', { text: 'The countdown is a display of the time remaining; the system decides whether a ballot is accepted.' }),
    status,
  );

  const countdown = createCountdown({
    servedRemainingMs: served,
    timer: ctx.timer,
    onTick: (state) => {
      value.textContent = state.text;
      value.setAttribute('data-displayed-seconds', String(state.displayedSeconds));
    },
    onZero: async () => {
      // §4.1: at zero the page shows 00:00:00 for one tick and performs one re-request of the
      // same voting form view; it does not simply declare the form closed, because the closing
      // time may have moved.
      countdown.stop();
      replace(status, loadingRegion(LOADING.checkingVotingForm));
      const refreshed = await ctx.api.viewForm(form.form_ref);
      if (!refreshed.ok) {
        replace(
          status,
          transportFailure(TRANSPORT.countdownCheckFailed, { onRetry: () => window.location.reload() }),
        );
        return;
      }
      const view = refreshed.body.form;
      if (view.phase === 'open' && typeof view.remaining_ms === 'number') {
        replace(status, statusRegion(`The closing time was changed to ${formatInstant(view.closes_at)}.`));
        // Re-render the whole page with the new anchor: the smallest honest correction.
        ctx.remount(undefined, { quiet: true });
        return;
      }
      ctx.remount('Voting on this voting form has closed.');
    },
  });
  countdown.start();
  ctx.onLeave(countdown.stop);
  return container;
}

function ballotRegion(form, ctx) {
  const region = el('section', { class: 'region ballot-region', attrs: { 'aria-label': 'Ballot' } });
  if (form.options.length === 0) {
    region.append(el('h2', { text: 'Cast a ballot' }), el('p', { text: EMPTY.noBallotOptions }));
    return region;
  }
  if (ctx.session.voter.state !== 'completed') {
    region.append(
      el('h2', { text: 'Cast a ballot' }),
      el('p', { text: CAST_REVIEW.signInToVote }),
      el('p', {}, [signInLinkWithReturn(ctx)]),
      el('p', {}, [
        'Are you an administrator? ',
        el('a', { href: '/administrator/sign-in', text: 'Administrator sign-in' }),
      ]),
    );
    return region;
  }

  region.append(el('h2', { text: 'Cast a ballot' }));
  const errorSlot = el('div', { class: 'region-slot' });
  const instruction = el('p', { text: CAST_REVIEW.chooseInstruction });
  const fieldset = el('fieldset', {}, [el('legend', { text: CAST_REVIEW.chooseOne })]);
  for (const option of form.options) {
    const inputId = `ballot-option-${option.option_ref}`;
    fieldset.append(
      el('div', { class: 'radio-row' }, [
        el('input', { type: 'radio', id: inputId, name: 'ballot-option', value: option.option_ref }),
        el('label', { for: inputId, text: option.label }),
      ]),
    );
  }
  const reviewButton = el('button', { type: 'submit', text: CAST_REVIEW.review });
  const reviewReason = el('p', { class: 'disabled-reason', text: CAST_REVIEW.chooseInstruction });
  reviewButton.disabled = true;
  fieldset.append(el('p', { class: 'disabled-reason', text: CAST_REVIEW.chooseInstruction }));
  for (const radio of fieldset.querySelectorAll('input[type="radio"]')) {
    radio.addEventListener('change', () => {
      reviewButton.disabled = false;
      reviewReason.remove();
    });
  }
  const formElement = el('form', { class: 'ballot-form' }, [errorSlot, fieldset, reviewButton]);
  formElement.addEventListener('submit', (event) => {
    event.preventDefault();
    const chosen = fieldset.querySelector('input[name="ballot-option"]:checked');
    if (chosen === null) return;
    const label = form.options.find((option) => option.option_ref === chosen.value)?.label ?? '';
    showReview(region, form, ctx, { optionRef: chosen.value, label });
  });
  region.append(instruction, formElement);
  return region;
}

function showReview(region, form, ctx, selection) {
  region.replaceChildren();
  region.append(el('h2', { text: CAST_REVIEW.heading }));
  const errorSlot = el('div', { class: 'region-slot' });
  const castButton = el('button', { type: 'button', text: CAST_REVIEW.cast });
  const changeButton = el('button', { type: 'button', class: 'secondary', text: CAST_REVIEW.changeSelection });
  const panel = el('div', { class: 'region' }, [
    errorSlot,
    el('p', { text: `${CAST_REVIEW.aboutToCast}${selection.label}.` }),
    el('p', { text: CAST_REVIEW.permanence }),
    el('p', {}, [CAST_REVIEW.castingAsPrefix, maskedPhoneValue(ctx.session.voter.masked_phone)]),
    castButton,
    ' ',
    changeButton,
  ]);
  changeButton.addEventListener('click', () => {
    region.replaceChildren();
    region.append(ballotRegion(form, ctx));
  });
  castButton.addEventListener('click', async () => {
    castButton.disabled = true;
    castButton.textContent = LOADING.castingBallot;
    setCastingBusy(panel, true);
    const result = await ctx.api.castBallot(form.form_ref, [selection.optionRef]);
    if (result.ok) {
      showConfirmation(region, ctx);
      return;
    }
    setCastingBusy(panel, false);
    castButton.disabled = false;
    castButton.textContent = CAST_REVIEW.cast;
    if (result.transport) {
      replace(errorSlot, transportFailure(TRANSPORT.castBallotUnknown, { onRetry: () => window.location.reload() }));
      return;
    }
    const refusal = refusalRegion({
      code: result.refusal,
      context: result.refusal === 'form_closed' || result.refusal === 'form_not_open' ? 'ballot' : undefined,
      substitutions:
        result.refusal === 'form_not_open'
          ? formatInstantWithZone(form.opens_at)
          : undefined,
      extraSuffix: refusalSuffix(result.refusal),
      control: castButton,
    });
    replace(errorSlot, refusal);
    focusRefusal(refusal);
    if (result.refusal === 'form_closed' || result.refusal === 'form_not_open') {
      // The phase changed under the page: reload the view so the page stops claiming the old phase.
      castButton.disabled = true;
    }
  });
  region.append(panel);
}

function refusalSuffix(code) {
  if (code === 'form_not_found') return ' No ballot was recorded.';
  return undefined;
}

function setCastingBusy(panel, busy) {
  panel.toggleAttribute('aria-busy', busy);
}

function showConfirmation(region, ctx) {
  ctx.refreshSession();
  region.replaceChildren(
    el('h2', { text: 'Your ballot was recorded' }),
    el('p', { text: CONFIRMATION.recorded }),
    el('p', { text: CONFIRMATION.permanence }),
    el('p', { text: CONFIRMATION.finalCountLater }),
    el('p', {}, [
      el('a', { href: '/', text: CONFIRMATION.backToForms }),
      ' ',
      el('a', { href: `/forms/${encodeURIComponent(region.dataset.formRef ?? '')}`, text: CONFIRMATION.viewThisForm }),
    ]),
  );
}

async function fillLiveCount(region, form, ctx) {
  replace(region, loadingRegion(LOADING.liveCount));
  const result = await ctx.api.liveCount(form.form_ref);
  if (!result.ok) {
    replace(
      region,
      result.transport
        ? transportFailure(TRANSPORT.liveCount, { retryLabel: TRANSPORT.retry, onRetry: () => fillLiveCount(region, form, ctx) })
        : undefined,
    );
    if (!result.transport) {
      const refusal = refusalRegion({ code: result.refusal });
      replace(region, refusal);
      focusRefusal(refusal);
    }
    return;
  }
  const body = result.body;
  if (body.count_available !== true) {
    replace(region, el('p', { text: 'The live count is available while the voting form is open.' }));
    return;
  }
  const refresh = el('button', { type: 'button', text: 'Refresh live count' });
  refresh.addEventListener('click', () => fillLiveCount(region, form, ctx));
  replace(
    region,
    el('h2', { text: 'Live count (administrator only)' }),
    countTable('live', body.counts),
    el('p', { text: 'This is the current number of recorded ballots per option.' }),
    el('p', {}, [refresh]),
  );
}

async function fillFinalCount(region, form, ctx) {
  replace(region, loadingRegion(LOADING.finalCount));
  const result = await ctx.api.finalCount(form.form_ref);
  if (!result.ok) {
    if (result.transport) {
      replace(
        region,
        transportFailure(TRANSPORT.finalCount, {
          retryLabel: TRANSPORT.retry,
          onRetry: () => fillFinalCount(region, form, ctx),
        }),
      );
      return;
    }
    replace(region, el('h2', { text: 'Final count' }));
    const refusal = refusalRegion({ code: result.refusal, context: 'final_count' });
    replace(region, el('h2', { text: 'Final count' }), refusal);
    focusRefusal(refusal);
    return;
  }
  replace(
    region,
    el('h2', { text: 'Final count' }),
    countTable('final', result.body.counts),
    el('p', { text: 'The count is made from the recorded ballots and does not change while it is displayed.' }),
  );
}

export async function renderForm(ctx, formRef) {
  const title = 'Voting form';
  const result = await ctx.api.viewForm(formRef);
  if (!result.ok) {
    if (!result.transport && result.refusal === 'form_not_found') {
      return {
        title: 'Voting form not found — Voting system',
        node: statusPage({
          title: 'Voting form not found',
          message: 'No voting form with that reference exists. It may have been deleted. Nothing was changed.',
        }),
      };
    }
    return {
      title: 'Voting form — Voting system',
      node: el('div', { class: 'page' }, [
        el('h1', { class: 'page-title', text: title, attrs: { tabindex: '-1' } }),
        transportFailure(TRANSPORT.votingForm, { onRetry: () => ctx.remount() }),
      ]),
    };
  }
  const form = result.body.form;
  const children = [
    breadcrumb(form.name),
    el('h1', { class: 'page-title', text: form.name, attrs: { tabindex: '-1' } }),
    // The phase hook of C-13: documented, machine-readable on the form view.
    el('div', { attrs: { 'data-observation': 'phase', 'data-phase': form.phase } }, [phaseBlock(form)]),
  ];

  if (form.phase === 'open') children.push(countdownBlock(form, ctx));

  if (form.phase === 'not_open' || form.phase === 'closed') {
    children.push(
      el('section', { class: 'region', attrs: { 'aria-label': 'Options' } }, [
        el('h2', { text: 'Options' }),
        form.options.length === 0
          ? el('p', { text: EMPTY.optionsView })
          : el('ul', { class: 'option-list' }, form.options.map((option) => el('li', { text: option.label }))),
      ]),
    );
  }

  if (form.phase === 'open') children.push(ballotRegion(form, ctx));

  if (form.phase === 'open' && ctx.session.administrator.signed_in) {
    const region = el('section', { class: 'region live-count', attrs: { 'aria-label': 'Live count' } });
    children.push(region);
    fillLiveCount(region, form, ctx);
  }

  if (form.phase === 'closed') {
    const region = el('section', { class: 'region final-count', attrs: { 'aria-label': 'Final count' } });
    children.push(region);
    if (ctx.session.administrator.signed_in || ctx.session.voter.state === 'completed') {
      fillFinalCount(region, form, ctx);
    } else {
      region.append(
        el('h2', { text: 'Final count' }),
        el('p', { text: 'Sign in to see the final count after the closing time.' }),
        el('p', {}, [
          signInLinkWithReturn(ctx),
          ' ',
          el('a', { href: '/administrator/sign-in', text: 'Administrator sign-in' }),
        ]),
      );
    }
  }

  if (ctx.session.administrator.signed_in) {
    children.push(
      el('p', { class: 'administrator-link' }, [
        el('a', {
          href: `/administrator/forms/${encodeURIComponent(form.form_ref)}/manage`,
          text: 'Manage this voting form',
        }),
      ]),
    );
  }

  return {
    title: `${form.name} — Voting system`,
    node: el('div', { class: 'page', attrs: { 'data-form-ref': form.form_ref } }, children),
  };
}

// ---------------------------------------------------------------------------------------------
// S3 — Voter sign-in
// ---------------------------------------------------------------------------------------------

function signInPage(ctx, children) {
  return {
    title: 'Voter sign-in — Voting system',
    node: el('div', { class: 'page' }, [
      backToForms(),
      el('h1', { class: 'page-title', text: 'Voter sign-in', attrs: { tabindex: '-1' } }),
      ...children,
    ]),
  };
}

function replacementWarning(ctx, otherKind) {
  if (otherKind === 'administrator' && ctx.session.administrator.signed_in) {
    return el('div', { class: 'region-warning', attrs: { role: 'status', 'data-message-id': 'replacement-warning' } }, [
      el('p', {
        text: 'You are signed in as administrator in this browser. Signing in as a voter will replace that sign-in.',
      }),
    ]);
  }
  if (otherKind === 'voter' && ctx.session.voter.state === 'completed') {
    return el('div', { class: 'region-warning', attrs: { role: 'status', 'data-message-id': 'replacement-warning' } }, [
      el('p', {
        text: 'You are signed in to a voter account in this browser. Signing in as administrator will replace that sign-in.',
      }),
    ]);
  }
  return undefined;
}

function alreadySignedInAsVoter(ctx) {
  return el('section', { class: 'region', attrs: { 'data-message-id': 'already-signed-in' } }, [
    el('p', {}, ['You are already signed in to the account ending ', maskedPhoneValue(ctx.session.voter.masked_phone), '.']),
    el('p', { text: 'This sign-in lasts until you close the browser. There is no sign-out.' }),
    el('p', {}, [el('a', { href: returnTarget(ctx) ?? '/', text: 'Continue to voting forms' })]),
  ]);
}

function startState(ctx) {
  const errorSlot = el('div', { class: 'region-slot' });
  const phoneId = 'sign-in-phone';
  const phoneInput = el('input', {
    type: 'tel',
    id: phoneId,
    name: 'phone',
    autocomplete: 'tel',
    required: true,
  });
  const startButton = el('button', { type: 'submit', text: 'Start sign-in' });
  const form = el('form', { class: 'sign-in-form' }, [
    errorSlot,
    el('p', { class: 'step-label', text: 'Step 1 of 2: the phone number on your account' }),
    el('div', { class: 'field' }, [
      el('label', { for: phoneId, text: 'Phone number on your account (required)' }),
      phoneInput,
      el('p', {
        class: 'field__hint',
        text: 'Type it exactly as it was entered for your account, including spaces and symbols.',
      }),
    ]),
    startButton,
  ]);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const phoneNumber = phoneInput.value;
    if (phoneNumber.length === 0) {
      const error = el('div', { class: 'region-refusal', attrs: { role: 'alert', tabindex: '-1' } }, [
        el('p', { text: 'Enter a phone number.' }),
      ]);
      replace(errorSlot, error);
      focusRefusal(error);
      return;
    }
    startButton.disabled = true;
    startButton.textContent = LOADING.startingSignIn;
    const result = await ctx.api.startVoterSignIn(phoneNumber);
    startButton.disabled = false;
    startButton.textContent = 'Start sign-in';
    if (result.ok) {
      await ctx.refreshSession();
      ctx.remount();
      return;
    }
    if (result.transport) {
      replace(errorSlot, transportFailure(TRANSPORT.generic, { onRetry: () => window.location.reload() }));
      return;
    }
    if (result.refusal === 'code_delivery_failed') {
      await ctx.refreshSession();
      ctx.remount();
      return;
    }
    const refusal = refusalRegion({ code: result.refusal, control: phoneInput });
    replace(errorSlot, refusal);
    focusRefusal(refusal);
  });
  return form;
}

function codeState(ctx) {
  const deliveryMode = ctx.session.delivery_mode;
  const errorSlot = el('div', { class: 'region-slot' });
  const children = [
    errorSlot,
    el('p', { class: 'step-label', text: 'Step 2 of 2: the sign-in code' }),
    el('p', {}, [
      'A sign-in code was generated for the account ending ',
      maskedPhoneValue(ctx.session.voter.masked_phone),
      '.',
    ]),
  ];

  if (ctx.session.voter.delivery_state === 'failed') {
    children.push(
      refusalRegion({ code: 'code_delivery_failed', context: deliveryMode === 'simulated' ? 'simulated' : 'release' }),
    );
  }

  if (deliveryMode === 'simulated' && typeof ctx.session.pending_code === 'string') {
    children.push(
      el('div', { class: 'code-panel', attrs: { 'aria-label': 'Simulated sign-in code' } }, [
        el('p', {}, ['Sign-in code (shown on screen because delivery is simulated until release): ',
          el('span', {
            class: 'code-value',
            text: ctx.session.pending_code,
            attrs: { 'data-observation': 'pending-code' },
          }),
        ]),
        el('p', { class: 'code-panel__note', text: HONESTY.codePanelNote }),
      ]),
    );
  } else if (deliveryMode === 'release') {
    children.push(
      el('p', {
        text: 'A sign-in code has been sent as a text message to the phone number on this account. Enter it below.',
      }),
    );
  }

  const codeId = 'sign-in-code';
  const codeInput = el('input', { type: 'text', id: codeId, name: 'code', autocomplete: 'one-time-code', required: true });
  const completeButton = el('button', { type: 'submit', text: 'Complete sign-in' });
  const changeLink = el('p', {}, [el('a', { href: '/sign-in', text: 'Use a different phone number' })]);
  changeLink.querySelector('a').addEventListener('click', (event) => {
    event.preventDefault();
    ctx.navigate('/sign-in' + (returnTarget(ctx) ? `?return_to=${encodeURIComponent(returnTarget(ctx))}` : ''));
  });
  const form = el('form', { class: 'sign-in-form' }, [
    el('div', { class: 'field' }, [
      el('label', { for: codeId, text: 'Sign-in code (required)' }),
      codeInput,
    ]),
    completeButton,
    changeLink,
  ]);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = codeInput.value;
    if (code.length === 0) {
      const error = el('div', { class: 'region-refusal', attrs: { role: 'alert', tabindex: '-1' } }, [
        el('p', { text: 'Enter the sign-in code.' }),
      ]);
      replace(errorSlot, error);
      focusRefusal(error);
      return;
    }
    completeButton.disabled = true;
    completeButton.textContent = LOADING.completingSignIn;
    const result = await ctx.api.completeVoterSignIn(code);
    completeButton.disabled = false;
    completeButton.textContent = 'Complete sign-in';
    if (result.ok) {
      await ctx.refreshSession();
      ctx.navigate(returnTarget(ctx) ?? '/', { replace: true });
      return;
    }
    if (result.transport) {
      replace(errorSlot, transportFailure(TRANSPORT.generic, { onRetry: () => window.location.reload() }));
      return;
    }
    const refusal = refusalRegion({
      code: result.refusal,
      context: result.refusal === 'code_delivery_failed' ? (deliveryMode === 'simulated' ? 'simulated' : 'release') : undefined,
      control: codeInput,
    });
    replace(errorSlot, refusal);
    focusRefusal(refusal);
  });
  children.push(form);
  return el('div', {}, children);
}

export async function renderSignIn(ctx) {
  if (ctx.session.voter.state === 'completed') {
    return signInPage(ctx, [alreadySignedInAsVoter(ctx)]);
  }
  const children = [];
  const warning = replacementWarning(ctx, 'administrator');
  if (warning !== undefined) children.push(warning);
  children.push(ctx.session.voter.state === 'started' ? codeState(ctx) : startState(ctx));
  children.push(honestyNote(ctx.session.delivery_mode));
  children.push(el('p', {}, [
    'Are you an administrator? ',
    el('a', { href: '/administrator/sign-in', text: 'Administrator sign-in.' }),
  ]));
  return signInPage(ctx, children);
}

// ---------------------------------------------------------------------------------------------
// S10 — Status page
// ---------------------------------------------------------------------------------------------

export async function renderStatusPage(ctx) {
  return {
    title: 'Page not found — Voting system',
    node: statusPage({
      title: 'Page not found',
      message: 'That page does not exist. Nothing was changed.',
    }),
  };
}
