<template>
  <div>
    <h1>Administrator sign-in</h1>

    <template v-if="memory.adminSignedIn">
      <div class="message message--success" role="status">
        <p>You are signed in as administrator.</p>
      </div>
      <div class="actions">
        <button type="button" class="button button--primary" @click="continueAfter">Continue</button>
      </div>
    </template>

    <template v-else>
      <template v-if="success">
        <div class="message message--success" role="status">
          <p>{{ M.MESSAGES.signedInAdministrator }}</p>
        </div>
        <div class="actions">
          <button type="button" class="button button--primary" @click="continueAfter">Continue</button>
        </div>
      </template>

      <template v-else>
        <StatusMessage v-if="memory.voterSignedIn" :text="M.replacementVoterToAdmin(memory.voterMaskedPhone)" kind="warning" />
        <p>{{ M.ADMIN_NO_RESET }}</p>
        <p class="helper">
          Administrator sign-in and voter sign-in are separate. Signing in here replaces any sign-in in
          this browser.
        </p>
        <p class="helper">{{ M.NO_SIGN_OUT }}</p>

        <form @submit.prevent="signIn">
          <div class="field">
            <label for="administrator-secret">Administrator secret</label>
            <input
              id="administrator-secret"
              v-model="secret"
              type="password"
              autocomplete="current-password"
            />
          </div>
          <StatusMessage :text="message" />
          <div class="actions">
            <button type="submit" class="button button--primary" :disabled="busy">
              {{ busy ? 'Signing in…' : 'Sign in as administrator' }}
            </button>
          </div>
        </form>

        <p>
          <span>Are you a voter? </span>
          <a href="#/voter-sign-in" @click.prevent="voterSignIn">Voter sign-in</a>
        </p>
      </template>
    </template>
  </div>
</template>

<script setup>
import { ref } from 'vue';

import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import { completeAdministratorSignIn, memory } from '../lib/memory.js';
import * as M from '../lib/messages.js';
import { navigate } from '../lib/router.js';
import { continueAfterSignIn } from '../lib/ui.js';

const secret = ref('');
const busy = ref(false);
const message = ref('');
const success = ref(false);

async function signIn() {
  if (secret.value.length === 0) {
    message.value = M.INPUT_ERROR;
    return;
  }
  busy.value = true;
  message.value = '';
  const result = classify(await operations.signInAdministrator(secret.value));
  busy.value = false;
  if (result.kind === 'success') {
    completeAdministratorSignIn();
    success.value = true;
    return;
  }
  secret.value = '';
  if (result.kind === 'refusal' && result.code === 'wrong_credentials') {
    message.value = M.REFUSAL.wrong_credentials;
    return;
  }
  message.value = result.kind === 'network' ? M.NETWORK : M.FAULT;
}

function continueAfter() {
  continueAfterSignIn();
}

function voterSignIn() {
  navigate({ name: 'voter-sign-in' });
}
</script>
