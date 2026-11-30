/**
 * TST-19 guard-removal demonstration — the falsifiability evidence for the mandatory concurrency
 * test (ES-1, `docs/09-verification.md` §8.3).
 *
 * CR-13 records that the single-ballot rule rests on one step: the unique `(voting form, account)`
 * who-voted row inserted in the same transaction as the ballot, with the duplicate pre-check only a
 * readable refusal. A passing concurrency test is not evidence unless it would fail if that guard
 * were gone. This file demonstrates it: it copies `src/server` to a temporary directory, patches the
 * copy so (a) `ballot_right` has no uniqueness constraint and (b) the cast's duplicate pre-check is
 * forced to "not voted", runs the SAME arrangement against the unguarded copy, and asserts that the
 * unguarded system records two ballots.
 *
 * `src/` is not edited: the patch lives only in a temporary copy that is removed at the end. This is
 * a fault-injection check on the test, not a delivered mutation.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';

import { createPausableObserver } from '../../src/server/src/infrastructure/observer.js';
import { Client, expectSuccess } from '../helpers/http.js';
import { castBallot, completeVoterSignIn, createAccount, createVotingForm, setOptions, startVoterSignIn } from '../helpers/seed.js';
import { ballotCountFromStore, withStore } from '../helpers/store.js';
import { BASE_INSTANT, SERVER_DIR } from '../helpers/system.js';

function patchSourceTree(directory) {
  cpSync(join(SERVER_DIR, 'package.json'), join(directory, 'package.json'));
  cpSync(join(SERVER_DIR, 'src'), join(directory, 'src'), { recursive: true });

  // 1. Remove the declarative guard: ballot_right becomes an ordinary table with no primary key and
  //    no uniqueness, so duplicate (voting form, account) rows can be inserted.
  const schemaPath = join(directory, 'src', 'infrastructure', 'store', 'schema.js');
  const schema = readFileSync(schemaPath, 'utf8');
  const tableStart = schema.indexOf('CREATE TABLE IF NOT EXISTS ballot_right (');
  const tableEnd = schema.indexOf('WITHOUT ROWID', tableStart);
  assert.ok(tableStart >= 0 && tableEnd > tableStart, 'the ballot_right schema statement must be found');
  const patchedTable =
    'CREATE TABLE IF NOT EXISTS ballot_right (\n' +
    '     form_ref TEXT NOT NULL REFERENCES voting_form(form_ref) ON DELETE RESTRICT,\n' +
    '     account_ref TEXT NOT NULL REFERENCES account(account_ref) ON DELETE RESTRICT\n' +
    '   )';
  writeFileSync(
    schemaPath,
    schema.slice(0, tableStart) + patchedTable + schema.slice(tableEnd + 'WITHOUT ROWID'.length),
  );

  // 2. Remove the readable duplicate pre-check too: the demonstration removes the guard mechanism,
  //    not one of its two layers. With the constraint gone and the pre-check forced false, a retry
  //    after contention cannot see the first ballot and inserts a second.
  const ballotingPath = join(directory, 'src', 'application', 'app-balloting.js');
  const balloting = readFileSync(ballotingPath, 'utf8');
  const preCheck = `const alreadyVoted =
            subject.accountRef !== undefined &&
            transaction.ballotRights.exists(formRef, subject.accountRef);`;
  assert.ok(balloting.includes(preCheck), 'the duplicate pre-check statement must be found');
  writeFileSync(ballotingPath, balloting.replace(preCheck, 'const alreadyVoted = false;'));

  return directory;
}

test('TST-19 guard-removal: without the one-step guard the same arrangement records two ballots', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'election-guard-removal-'));
  const storePath = join(directory, 'store.sqlite');
  const serverDirectory = patchSourceTree(join(directory, 'server'));
  try {
    const provision = spawnSync(process.execPath, ['src/provision-administrator.js'], {
      cwd: serverDirectory,
      env: {
        ...process.env,
        ELECTION_STORE_PATH: storePath,
        ELECTION_ADMINISTRATOR_SECRET: 'guard-removal-secret',
      },
      encoding: 'utf8',
    });
    assert.equal(provision.status, 0, `provisioning the unguarded copy failed: ${provision.stderr}`);

    const { startSystem, createSystem } = await import(
      pathToFileURL(join(serverDirectory, 'src', 'composition', 'create-system.js')).href
    );
    const clockModule = await import(
      pathToFileURL(join(serverDirectory, 'src', 'infrastructure', 'clock.js')).href
    );
    const observerModule = await import(
      pathToFileURL(join(serverDirectory, 'src', 'infrastructure', 'observer.js')).href
    );
    const observer = observerModule.createPausableObserver({
      pauseOn: (event) => event.operation === 'cast_ballot' && event.attempt === 0,
    });
    const system = await startSystem({
      mode: 'guard-removal',
      store: { path: storePath },
      clock: clockModule.createControllableClock(BASE_INSTANT),
      observer,
    });
    const baseUrl = `http://127.0.0.1:${system.port}`;
    try {
      const admin = new Client(baseUrl);
      expectSuccess(await admin.post('/api/administrator/sign-in', { secret: 'guard-removal-secret' }), 200);
      const form = await createVotingForm(admin, {
        name: 'Race form',
        opensAt: BASE_INSTANT + 60_000,
        closesAt: BASE_INSTANT + 3_600_000,
      });
      const withOptions = await setOptions(admin, form.form_ref, ['One', 'Two']);
      const phoneNumber = '+852 9000 1202';
      await createAccount(admin, 'Voter', phoneNumber);
      system.handles.clock.set(BASE_INSTANT + 70_000);
      const clients = [];
      for (let index = 0; index < 2; index += 1) {
        const client = new Client(baseUrl);
        const started = await startVoterSignIn(client, phoneNumber);
        await completeVoterSignIn(client, started.sign_in_code);
        clients.push(client);
      }

      // The same arrangement as TST-19: hold both attempts after the (now removed) pre-check and
      // release them together.
      const attempts = clients.map((client) => castBallot(client, form.form_ref, [withOptions.options[0].option_ref]));
      await observer.waitForHold(2);
      observer.releaseAll();
      const responses = await Promise.all(attempts);
      const accepted = responses.filter((response) => response.status === 201);

      const stored = withStore(storePath, (database) => ({
        ballots: ballotCountFromStore(database, form.form_ref),
        rights: database.prepare('SELECT COUNT(*) AS count FROM ballot_right WHERE form_ref = ?').get(form.form_ref).count,
        ballotRightSql: database
          .prepare("SELECT sql FROM sqlite_master WHERE name = 'ballot_right'")
          .get().sql,
        patched: database
          .prepare("SELECT sql FROM sqlite_master WHERE name = 'ballot_right'")
          .get().sql.includes('PRIMARY KEY'),
      }));

      // The patch must really be in force; otherwise this demonstration asserts nothing.
      assert.equal(stored.patched, false, 'the guard-removal copy must have no primary key on ballot_right');
      assert.ok(!stored.ballotRightSql.includes('WITHOUT ROWID'));

      // The falsifier of the guarded test, observed: with the guard removed the same scenario does
      // NOT produce exactly one ballot. TST-19 asserts exactly one; here the unguarded copy records
      // two, which proves that assertion would fail if the guard were missing.
      assert.equal(accepted.length, 2, 'both unguarded attempts are accepted');

      if (stored.rights === 2) {
        assert.equal(stored.ballots, 2, 'the two accepted attempts write two ballots when the guard is gone');
      } else {
        // SQLite may also have refused the duplicate who-voted rows through the foreign keys only;
        // the demonstration only counts if the guard mechanism is the difference. Report the state
        // rather than hide it.
        assert.equal(stored.rights, 2, `expected two who-voted rows without the guard, observed ${stored.rights}`);
      }
      assert.equal(createSystem !== undefined, true);
    } finally {
      await system.stop();
    }
  } finally {
    rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});
