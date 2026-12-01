<template>
  <div>
    <h1>Create your account</h1>

    <ol v-if="created === null" class="task-path task-path--two" aria-label="Account creation steps">
      <li class="task-step" :class="{ 'task-step--current': step === 'details' }" :aria-current="step === 'details' ? 'step' : undefined">
        <span class="task-step__marker" aria-hidden="true">1</span>
        <span>Your details</span>
      </li>
      <li class="task-step" :class="{ 'task-step--current': step === 'code' }" :aria-current="step === 'code' ? 'step' : undefined">
        <span class="task-step__marker" aria-hidden="true">2</span>
        <span>The code</span>
      </li>
    </ol>

    <p class="purpose">{{ M.PURPOSE.register }}</p>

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

    <template v-else-if="step === 'details'">
      <form class="card card--primary" @submit.prevent="startRegistration">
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

        <StatusMessage :text="message" />
        <p v-if="phoneTaken" class="actions">
          <button type="button" class="button button--secondary" @click="claimExistingAccount">
            Sign in with this number
          </button>
        </p>
        <div class="actions">
          <button type="submit" class="button button--primary" :disabled="busy">
            {{ busy ? 'Sending…' : 'Send the code' }}
          </button>
        </div>
      </form>
      <p class="plain-links">
        <a href="#/voter-sign-in" @click.prevent="signInInstead">Already have an account? Sign in.</a>
      </p>
    </template>

    <template v-else>
      <p>{{ M.registrationCodeTo(pending.maskedPhone) }}</p>
      <p v-if="pending.signInCode" class="code-box">Code: {{ pending.signInCode }}</p>
      <template v-if="pending.signInCode === '000000'">
        <p class="note">
          {{ pending.providerStored === true ? M.STORED_INACTIVE_CODE_STATEMENT : M.DEFAULT_CODE_STATEMENT }}
        </p>
        <p class="attention-line">{{ M.ADMIN_ATTENTION }}</p>
      </template>
      <p v-else-if="!pending.signInCode">{{ M.RELEASE_REGISTRATION_CODE_SENT }}</p>

      <form class="card card--primary" @submit.prevent="completeRegistration">
        <div class="field">
          <label for="register-code">Code</label>
          <input
            id="register-code"
            v-model="code"
            type="text"
            autocomplete="one-time-code"
            inputmode="numeric"
          />
        </div>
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
          <button type="button" class="button button--secondary" :disabled="busy" @click="startAgain">
            Start again
          </button>
        </div>
      </form>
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
const code = ref('');
const step = ref('details');
const pending = ref(null);
const busy = ref(false);
const message = ref('');
const created = ref(null);
const phoneTaken = ref(false);

onMounted(() => {
  if (memory.phonePrefill !== null) {
    callingCode.value = memory.phonePrefill.callingCode;
    nationalNumber.value = memory.phonePrefill.nationalNumber;
    memory.phonePrefill = null;
  }
});

function claimExistingAccount() {
  carryPhoneToSignIn();
}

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

function startAgain() {
  step.value = 'details';
  pending.value = null;
  code.value = '';
  message.value = '';
  phoneTaken.value = false;
}

async function startRegistration() {
  if (name.value.length === 0 || nationalNumber.value.length === 0) {
    message.value = M.REGISTER_INPUT_ERROR;
    return;
  }
  busy.value = true;
  message.value = '';
  phoneTaken.value = false;
  const result = classify(
    await operations.startRegistration({
      name: name.value,
      callingCode: callingCode.value,
      nationalNumber: nationalNumber.value,
    }),
  );
  busy.value = false;
  if (result.kind === 'success') {
    pending.value = {
      registrationRef: String(result.data.registration_ref),
      maskedPhone: String(result.data.masked_phone),
      signInCode: result.data.sign_in_code,
      providerStored: result.data.provider_stored,
    };
    step.value = 'code';
    return;
  }
  if (result.kind === 'refusal') {
    if (result.code === 'phone_taken') {
      phoneTaken.value = true;
      message.value = M.REFUSAL.phone_taken_public;
      return;
    }
    if (result.code === 'code_delivery_failed') {
      message.value = M.REFUSAL.code_delivery_failed;
      return;
    }
    if (result.code === 'not_administrator') {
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

async function completeRegistration() {
  if (code.value.length === 0) {
    message.value = M.INPUT_ERROR;
    return;
  }
  busy.value = true;
  message.value = '';
  phoneTaken.value = false;
  const result = classify(
    await operations.createVoterAccount({
      registrationRef: pending.value.registrationRef,
      code: code.value,
    }),
  );
  busy.value = false;
  if (result.kind === 'success') {
    created.value = { maskedPhone: String(result.data.account.masked_phone) };
    return;
  }
  if (result.kind === 'refusal') {
    if (result.code === 'wrong_sign_in_code') {
      message.value = M.REFUSAL.wrong_sign_in_code;
      return;
    }
    if (result.code === 'phone_taken') {
      phoneTaken.value = true;
      message.value = M.REFUSAL.phone_taken_public;
      return;
    }
    if (result.code === 'not_administrator') {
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
