/**
 * Capture the delivered client's screens as a reproducible evidence pack.
 *
 * The paper compares this project's first usable version against the first version a single agent
 * produced from one wish, in terms of functional completeness. A hand-taken folder of screenshots is
 * not evidence for that comparison; a script that starts the delivered server, seeds a known state,
 * drives the delivered client in a real browser and writes the images plus a manifest is.
 *
 * Usage: node tests/browser/capture-screens.mjs [outputDirectory]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { openClientSession } from './client-flow.mjs';
import {
  BASE_INSTANT,
  administrator,
  createAcceptanceContext,
  createAccount,
  createForm,
} from '../acceptance/support/harness.mjs';

const OUT = process.argv[2] ?? join(process.cwd(), 'process', 'review', 'screens-v0.5.0-beta.1');
const MINUTE = 60_000;
const shots = [];

async function shot(session, name, note) {
  const path = join(OUT, `${name}.png`);
  await new Promise((r) => setTimeout(r, 250));
  await session.page.screenshot(path);
  shots.push({ file: `${name}.png`, note });
  process.stdout.write(`  ${name}.png — ${note}\n`);
}

async function shotAt(session, hash, name, note) {
  await session.page.evaluate(`location.hash = ${JSON.stringify(hash)}`);
  await new Promise((r) => setTimeout(r, 900));
  const text = await session.screenText();
  console.log(`     [text] ${String(text).replace(/\s+/g, ' ').slice(0, 110)}`);
  await shot(session, name, note);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const context = await createAcceptanceContext({ clockStart: BASE_INSTANT });
  let session;
  try {
    const admin = await administrator(context);
    await createAccount(admin, 'Alice Example', '+85255550001');
    await createAccount(admin, 'Bob Example', '+85255550002');

    const open = await createForm(admin, {
      name: 'Committee chair 2026',
      opensAt: BASE_INSTANT - 5 * MINUTE,
      closesAt: BASE_INSTANT + 120 * MINUTE,
      optionLabels: ['Alice Chan', 'Bob Lee', 'Carol Wong'],
    });
    const future = await createForm(admin, {
      name: 'Budget 2027',
      opensAt: BASE_INSTANT + 60 * MINUTE,
      closesAt: BASE_INSTANT + 240 * MINUTE,
      optionLabels: ['Approve', 'Reject'],
    });
    const closed = await createForm(admin, {
      name: 'Past ballot',
      opensAt: BASE_INSTANT - 240 * MINUTE,
      closesAt: BASE_INSTANT - 120 * MINUTE,
      optionLabels: ['Yes', 'No'],
    });

    session = await openClientSession(context);
    await session.page.setViewport(1280, 900);

    // ---- S1
    await session.goto('#/', { h1: 'Voting forms' });
    await shot(session, '01-s1-voting-forms', 'the public home: every form with its phase');

    // ---- S2 open, not signed in
    await session.hash(`#/form/${open.form_ref}`, { countdown: true });
    await shot(session, '02-s2-form-open', 'an open form: phase, countdown, options, and the sign-in route');

    // ---- S2 not yet open
    await session.hash(`#/form/${future.form_ref}`, { text: 'Phase' });
    await shot(session, '03-s2-form-not-open', 'a form whose opening instant is in the future');

    // ---- S2 closed
    await session.hash(`#/form/${closed.form_ref}`, { text: 'Phase' });
    await shot(session, '04-s2-form-closed', 'a closed form: no cast control, no countdown running');

    // ---- S3 step one and two
    await session.signInAdministrator();
    await shot(session, '05-s4-administrator-signin-success', 'administrator signed in, header remembers it');
    await session.hash('#/voter-sign-in', { h1: 'Voter sign-in' });
    await shot(session, '06-s3-voter-signin-step1', 'step one: the phone number, with the not-verified statement');

    const signInCode = await session.startVoterSignIn('+85255550001');
    await shot(session, '07-s3-voter-signin-step2-code', 'step two: the simulated code on screen, with its statement');

    // ---- cast, then the refusal
    await session.completeVoterSignIn(signInCode);
    await session.castFirstOption(open.form_ref);
    await shot(session, '08-s2-cast-recorded', 'the confirmation: recorded, and no receipt and no confirmation number');

    // the page is showing the confirmation, and setting the same hash does not re-render;
    // go home first so the form screen is loaded afresh
    await session.hash('#/', { h1: 'Voting forms' });
    await session.hash(`#/form/${open.form_ref}`, { countdown: true });
    await session.page.waitFor(`document.querySelector('input[name="ballot-option"]') !== null`, {
      description: 'cast options for the second attempt',
    });
    await session.page.evaluate(`document.querySelector('input[name="ballot-option"]').click()`);
    await session.clickButton('Cast ballot');
    await session.page.waitFor(`document.querySelector('#screen').innerText.includes('already cast a ballot')`, {
      description: 'the already_voted refusal',
    });
    await shot(session, '09-s2-refusal-already-voted', 'the second attempt refused, while the page cannot say who voted');

    // ---- live count as administrator
    await session.signInAdministrator();
    await session.hash(`#/form/${open.form_ref}`, { countdown: true });
    await shot(session, '10-s2-live-count-administrator', 'the same form as administrator: the live count section');

    // ---- S5 create form
    await session.hash('#/create-form', { h1: 'Create a voting form' });
    await shot(session, '11-s5-create-form', 'creating a form: name, opening, closing, ordered options');

    // ---- S6 manage
    await shotAt(session, `#/form/${open.form_ref}/manage`, '12-s6-manage-form',
      'managing an open form: options frozen, closing time still editable');

    // ---- S7 delete
    await shotAt(session, `#/form/${closed.form_ref}/delete`, '13-s7-delete-form',
      'the delete confirmation states the ballot protection first');

    // ---- S8 create account
    await shotAt(session, '#/create-account', '14-s8-create-account',
      'creating an account: a name and exactly one phone number');

    // ---- S9 re-issue
    await shotAt(session, '#/reissue-sign-in-code', '15-s9-reissue',
      'the re-issue screen says there is no list and no code shown');

    // ---- S10 problem page
    await shotAt(session, '#/problem/page-not-found', '16-s10-problem', 'the problem page');

    const manifest = {
      capturedAt: new Date().toISOString(),
      build: 'v0.5.0-beta.1',
      baseUrl: context.baseUrl,
      note:
        'Captured by tests/browser/capture-screens.mjs against the delivered server and the delivered client in a real Chromium browser. The state is seeded by the script, so the pack can be reproduced exactly.',
      fixtures: { open: open.form_ref, future: future.form_ref, closed: closed.form_ref },
      shots,
    };
    writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    writeFileSync(
      join(OUT, 'README.md'),
      [
        '# Screenshots of `v0.5.0-beta.1`',
        '',
        'The delivered browser client, captured from the delivered server by `tests/browser/capture-screens.mjs`',
        'in a real Chromium browser. **Reproduce with** `node tests/browser/capture-screens.mjs` — nothing here is',
        'hand-taken, so the pack can be regenerated at any commit and compared.',
        '',
        'These are kept because the paper compares this project\'s first usable version against the first version',
        'produced by wishing at a single agent, on **functional completeness**. That comparison is only worth anything',
        'if the evidence for it is reproducible and dates to a known build.',
        '',
        '| File | Screen | What it shows |',
        '|---|---|---|',
        ...shots.map((s) => `| \`${s.file}\` | ${s.note.split(':')[0]} | ${s.note} |`),
      ].join('\n') + '\n',
      'utf8',
    );
    console.log(`\n${shots.length} screenshots + manifest in ${OUT}`);
  } finally {
    if (session !== undefined) await session.close().catch(() => context.stop());
    else await context.stop().catch(() => {});
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
