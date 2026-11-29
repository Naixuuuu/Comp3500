<script setup>
/**
 * Two-step sign-in — CR-4 (administrator login) and CR-6 (phone as the second factor).
 *
 * Step 1 takes the username and password. Step 2 takes the code that was sent to the phone number
 * on the account; the screen shows the number masked, because echoing it in full would hand out
 * account data to anyone who has the password.
 */
import { ref } from 'vue';
import { api } from '../api.js';

const emit = defineEmits(['signed-in']);

const username = ref('');
const password = ref('');
const code = ref('');
const challenge = ref(null);
const busy = ref(false);
const error = ref('');

async function startSignIn() {
  error.value = '';
  busy.value = true;
  try {
    challenge.value = await api.requestOtp(username.value.trim(), password.value);
    code.value = '';
    password.value = '';
  } catch (e) {
    error.value = e.message || 'Sign-in failed';
  } finally {
    busy.value = false;
  }
}

async function finishSignIn() {
  error.value = '';
  busy.value = true;
  try {
    const out = await api.verify(challenge.value.challengeId, code.value.trim());
    emit('signed-in', out);
  } catch (e) {
    error.value = e.message || 'Verification failed';
  } finally {
    busy.value = false;
  }
}

function restart() {
  challenge.value = null;
  code.value = '';
  error.value = '';
}

const devCode = () => (challenge.value && challenge.value.devCode) || '';
</script>

<template>
  <div class="card" style="max-width: 460px; margin: 40px auto;">
    <h2>Sign in</h2>

    <div v-if="error" class="note err">{{ error }}</div>

    <form v-if="!challenge" @submit.prevent="startSignIn">
      <div class="field">
        <label for="u">Username</label>
        <input id="u" v-model="username" autocomplete="username" required />
      </div>
      <div class="field">
        <label for="p">Password</label>
        <input id="p" v-model="password" type="password" autocomplete="current-password" required />
      </div>
      <button type="submit" :disabled="busy || !username || !password">
        {{ busy ? 'Checking…' : 'Continue' }}
      </button>
    </form>

    <form v-else @submit.prevent="finishSignIn">
      <p class="muted" style="margin-bottom: 12px;">
        A six-digit code was sent to <b class="mono">{{ challenge.sentTo }}</b>.
        It expires at {{ new Date(challenge.expiresAt).toLocaleTimeString('en-GB') }}.
      </p>
      <div class="field">
        <label for="c">Verification code</label>
        <input id="c" v-model="code" inputmode="numeric" maxlength="6"
               autocomplete="one-time-code" required />
      </div>

      <div v-if="devCode()" class="note info" style="font-size: 13px;">
        Demo transport — the code for this run is
        <b class="mono">{{ devCode() }}</b>. With a real SMS transport this is never returned.
      </div>

      <div class="row" style="align-items: center;">
        <button type="submit" :disabled="busy || code.length < 6">
          {{ busy ? 'Verifying…' : 'Verify' }}
        </button>
        <button type="button" class="ghost" @click="restart">Start over</button>
      </div>
    </form>
  </div>
</template>
