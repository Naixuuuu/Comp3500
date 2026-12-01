<template>
  <div>
    <h1>Create a voter account</h1>

    <template v-if="!memory.adminSignedIn">
      <StatusMessage
        text="This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was created."
        kind="error"
      />
      <p><a href="#/administrator-sign-in" @click.prevent="signIn">Administrator sign-in</a></p>
    </template>

    <template v-else>
      <template v-if="created !== null">
        <div class="message message--success" role="status">
          <p>{{ M.accountCreatedThirdPerson(created.name, created.maskedPhone) }}</p>
        </div>
        <div class="actions">
          <a href="#/" @click.prevent="goHome">Back to the voting forms</a>
        </div>
      </template>

      <template v-else>
        <form @submit.prevent="submit">
          <div class="field">
            <label for="account-name">Name</label>
            <p class="helper">Names do not have to be unique.</p>
            <input id="account-name" v-model="name" type="text" autocomplete="name" />
          </div>
          <PhoneFields
            id-prefix="create-account"
            v-model:calling-code="callingCode"
            v-model:national-number="nationalNumber"
            :disabled="busy"
            :helper="'Choose the calling code, then type the national number. Spaces, hyphens, brackets and dots are ignored; leading zeros are significant. The voter must sign in with the same number. Each phone number belongs to exactly one account.'"
          />
          <div class="note">{{ M.THIRD_PERSON_HONESTY }}</div>
          <StatusMessage :text="message" />
          <div class="actions">
            <button type="submit" class="button button--primary" :disabled="busy">
              {{ busy ? 'Creating…' : 'Create account' }}
            </button>
          </div>
        </form>
      </template>
    </template>
  </div>
</template>

<script setup>
import { ref } from 'vue';

import PhoneFields from '../components/PhoneFields.vue';
import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import { forgetAdministrator, memory } from '../lib/memory.js';
import * as M from '../lib/messages.js';
import { navigate, router } from '../lib/router.js';
import { requireAdministratorSignIn } from '../lib/ui.js';
import { DEFAULT_CALLING_CODE } from '../lib/phone.js';

const name = ref('');
const callingCode = ref(DEFAULT_CALLING_CODE);
const nationalNumber = ref('');
const busy = ref(false);
const message = ref('');
const created = ref(null);

function signIn() {
  requireAdministratorSignIn(router.current);
}

function goHome() {
  navigate({ name: 'home' });
}

async function submit() {
  if (name.value.length === 0 || nationalNumber.value.length === 0) {
    message.value = 'The system did not accept one of the values. Check the name and the phone number.';
    return;
  }
  busy.value = true;
  message.value = '';
  const result = classify(
    await operations.createVoterAccount({
      name: name.value,
      callingCode: callingCode.value,
      nationalNumber: nationalNumber.value,
    }),
  );
  busy.value = false;
  if (result.kind === 'success') {
    created.value = {
      name: result.data.account.name,
      maskedPhone: String(result.data.account.masked_phone),
    };
    return;
  }
  if (result.kind === 'refusal') {
    if (result.code === 'phone_taken') {
      // The administrator can see what was refused and correct it (§4.8).
      message.value = M.REFUSAL.phone_taken_admin;
      return;
    }
    if (result.code === 'not_administrator') {
      forgetAdministrator();
      message.value = M.REFUSAL.not_administrator;
      return;
    }
  }
  if (result.kind === 'input_error') {
    message.value = 'The system did not accept one of the values. Check the name and the phone number.';
    return;
  }
  message.value =
    result.kind === 'network'
      ? M.NETWORK
      : 'The request did not complete. We cannot tell whether the account was created. Try again with ' +
        'the same number; if the account exists, the same phone number will be refused as already in use.';
}
</script>
