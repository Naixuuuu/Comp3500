<template>
  <div>
    <h1>Create your account</h1>
    <p class="purpose">{{ M.PURPOSE.register }}</p>
    <p class="next-step">After the account is created, the next step is signing in with a code.</p>

    <template v-if="created !== null">
      <div class="message message--success" role="status">
        <p>{{ M.accountCreatedOwn(created.maskedPhone) }}</p>
      </div>
      <div class="actions">
        <button type="button" class="button button--primary" @click="continueToSignIn">
          Continue to sign in
        </button>
      </div>
    </template>

    <template v-else>
      <form class="card card--primary" @submit.prevent="submit">
        <div class="field">
          <label for="register-name">Name</label>
          <input id="register-name" v-model="name" type="text" autocomplete="name" />
        </div>

        <PhoneFields
          id-prefix="register"
          v-model:calling-code="callingCode"
          v-model:national-number="nationalNumber"
          :disabled="busy"
        />

        <div class="note">{{ M.CODE_NOT_OWNER }}</div>

        <StatusMessage :text="message" />
        <p v-if="phoneTaken" class="actions">
          <button type="button" class="button button--secondary" @click="claimExistingAccount">
            Sign in with this number
          </button>
        </p>
        <div class="actions">
          <button type="submit" class="button button--primary" :disabled="busy">
            {{ busy ? 'Creating…' : 'Create my account' }}
          </button>
        </div>
      </form>
      <p class="plain-links">
        <a href="#/voter-sign-in" @click.prevent="signInInstead">Already have an account? Sign in.</a>
      </p>
    </template>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import PhoneFields from '../components/PhoneFields.vue';
import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import { memory } from '../lib/memory.js';
import * as M from '../lib/messages.js';
import { navigate } from '../lib/router.js';
import { DEFAULT_CALLING_CODE } from '../lib/phone.js';

const name = ref('');
const callingCode = ref(DEFAULT_CALLING_CODE);
const nationalNumber = ref('');
const busy = ref(false);
const message = ref('');
const created = ref(null);
const phoneTaken = ref(false);

function claimExistingAccount() {
  carryPhoneToSignIn();
}

onMounted(() => {
  if (memory.phonePrefill !== null) {
    callingCode.value = memory.phonePrefill.callingCode;
    nationalNumber.value = memory.phonePrefill.nationalNumber;
    memory.phonePrefill = null;
  }
});

function carryPhoneToSignIn() {
  memory.phonePrefill = {
    callingCode: callingCode.value,
    nationalNumber: nationalNumber.value,
  };
  navigate({ name: 'voter-sign-in' });
}

function continueToSignIn() {
  carryPhoneToSignIn();
}

function signInInstead() {
  carryPhoneToSignIn();
}

async function submit() {
  if (name.value.length === 0 || nationalNumber.value.length === 0) {
    message.value = M.REGISTER_INPUT_ERROR;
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
      maskedPhone: String(result.data.account.masked_phone),
    };
    return;
  }
  if (result.kind === 'refusal') {
    if (result.code === 'phone_taken') {
      phoneTaken.value = true;
      message.value = M.REFUSAL.phone_taken_public;
      return;
    }
    if (result.code === 'not_administrator') {
      // Operation 14 is public; this can only mean the server's public audience is not implemented.
      message.value = M.REGISTER_DEFENSIVE_NOT_ADMINISTRATOR;
      return;
    }
  }
  if (result.kind === 'input_error') {
    message.value = M.REGISTER_INPUT_ERROR;
    return;
  }
  message.value = result.kind === 'network' ? M.NETWORK : M.registerFault();
}
</script>
