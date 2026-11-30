/**
 * Live check against the SMS provider — run this only when a real key exists.
 *
 * `npm run sms:live` used to point at a script that did not exist, so the one check the project
 * promised for release could not be run at all. This is that script.
 *
 * Textbelt documents the request at https://textbelt.com/ :
 *
 *   POST https://textbelt.com/text   phone, message, key   (form-urlencoded)
 *   success      {"success": true,  "quotaRemaining": 40, "textId": 12345}
 *   out of quota {"success": false, "quotaRemaining": 0,  "error": "Out of quota"}
 *   incomplete   {"success": false, "error": "Incomplete request"}
 *
 * and documents the test mechanism as: append `_test` to the key to validate without spending
 * quota. So this script has two modes:
 *
 *   node scripts/sms-live-check.js --test       (default) adds the _test suffix, spends nothing
 *   node scripts/sms-live-check.js --live       really sends, spends one credit
 *
 * Usage:
 *   SMS_API_KEY=yourkey node scripts/sms-live-check.js --test
 *   SMS_API_KEY=yourkey SMS_TO=+85291230001 node scripts/sms-live-check.js --live
 *
 * A key is required. Without one the script refuses rather than silently passing, because a check
 * that cannot fail is not a check.
 */
import { buildRequest, parseResponse, effectiveKey, DEFAULT_ENDPOINT } from '../src/sms/textbelt.js';

const args = process.argv.slice(2);
const live = args.includes('--live');
const mode = live ? 'textbelt' : 'textbelt_test';

const key = process.env.SMS_API_KEY;
const phone = process.env.SMS_TO || '';
const endpoint = process.env.SMS_ENDPOINT || DEFAULT_ENDPOINT;
const message = 'COMP 3500SEF voting system: SMS transport check. No action needed.';

if (!key) {
  console.error('FAIL  SMS_API_KEY is not set.');
  console.error('      Set it to your Textbelt key. There is no default on purpose:');
  console.error('      a check with a placeholder key would report success without proving anything.');
  process.exit(2);
}

if (live && !/^\+[1-9]\d{6,14}$/.test(phone)) {
  console.error('FAIL  --live needs SMS_TO in international form, e.g. +85291230001');
  process.exit(2);
}

const sentKey = effectiveKey(key, mode);
const req = buildRequest({
  phone: live ? phone : '+85200000000',
  message,
  key,
  mode,
  endpoint,
});

console.log(`mode        ${live ? 'LIVE — this spends one credit' : 'test — no credit spent'}`);
console.log(`endpoint    ${req.url}`);
console.log(`key sent    ${sentKey.slice(0, 4)}…${sentKey.slice(-4)} (${mode === 'textbelt_test' ? 'documented _test suffix' : 'unchanged'})`);
console.log(`phone       ${live ? req.body.match(/phone=[^&]*/)[0] : '+85200000000 (placeholder, test mode only)'}`);
console.log('');

let json = null;
try {
  const res = await fetch(req.url, {
    method: req.method,
    headers: req.headers,
    body: req.body,
    signal: AbortSignal.timeout(10000),
  });
  json = await res.json();
} catch (err) {
  console.error(`FAIL  the request did not complete: ${err.name}: ${err.message}`);
  process.exit(1);
}

const outcome = parseResponse(json);
console.log(`raw         ${JSON.stringify(json)}`);

if (outcome.ok) {
  console.log(`PASS  the provider accepted the request${outcome.id ? ` (textId ${outcome.id})` : ''}.`);
  if (outcome.quotaRemaining !== null) console.log(`      quota remaining: ${outcome.quotaRemaining}`);
  process.exit(0);
}

// In test mode the provider still answers honestly about a bad key or an exhausted quota, so a
// refusal here is a real failure, not an artefact of the test suffix.
console.error(`FAIL  the provider refused the request: ${outcome.error}`);
if (outcome.quotaRemaining !== null) console.error(`      quota remaining: ${outcome.quotaRemaining}`);
process.exit(1);
