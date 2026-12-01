import { createApp } from 'vue';

import App from './App.vue';
import './styles.css';
import { classify, operations } from './lib/api.js';
import { completeAdministratorSignIn, restoreVoterSignIn } from './lib/memory.js';

/**
 * CR-D25: read the session before the first screen mounts. The client has no other way to know that
 * the cookie is live after a refresh; without this the header says "Sign in" over a live session and
 * S2 invites a ballot the server would refuse. The answer is the server's (operation 18), not a
 * guess, and a failed read leaves the client signed out rather than claiming a session.
 */
async function restoreSession() {
  try {
    const result = classify(await operations.readSession());
    if (result.kind !== 'success' || result.data.signed_in !== true) return;
    if (result.data.subject === 'administrator') {
      completeAdministratorSignIn();
      return;
    }
    if (result.data.subject === 'account') {
      restoreVoterSignIn({
        maskedPhone: result.data.masked_phone,
        name: result.data.name,
      });
    }
  } catch {
    // Leave the memory at its initial signed-out state; no screen claims a session it could not read.
  }
}

await restoreSession();
createApp(App).mount('#app');
