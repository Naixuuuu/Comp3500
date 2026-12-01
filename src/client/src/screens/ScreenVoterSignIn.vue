<template>
  <div>
    <h1>Voter sign-in</h1>

    <ol v-if="!done" class="task-path task-path--two" aria-label="Sign-in steps">
      <li class="task-step" :class="{ 'task-step--current': started === null }" :aria-current="started === null ? 'step' : undefined">
        <span class="task-step__marker" aria-hidden="true">1</span>
        <span>The phone number</span>
      </li>
      <li class="task-step" :class="{ 'task-step--current': started !== null }" :aria-current="started !== null ? 'step' : undefined">
        <span class="task-step__marker" aria-hidden="true">2</span>
        <span>The code</span>
      </li>
    </ol>

    <p class="purpose">{{ started === null ? M.PURPOSE['voter-sign-in'] : M.PURPOSE['voter-sign-in-code'] }}</p>

    <template v-if="done">
      <div class="message message--success" role="status">
        <p>{{ M.signedInAsAccount(doneMaskedPhone) }}</p>
      </div>
      <div class="actions">
        <button type="button" class="button button--primary" @click="continueAfter">Continue</button>
      </div>
    </template>

    <template v-else-if="started === null">
      <h2>Step 1: the phone number on your account</h2>

      <StatusMessage v-if="memory.adminSignedIn" :text="M.REPLACEMENT_ADMIN_TO_VOTER" kind="warning" />

      <form class="card card--primary" @submit.prevent="startSignIn">
        <PhoneFields
          id-prefix="voter-sign-in"
          v-model:calling-code="callingCode"
          v-model:national-number="nationalNumber"
          :disabled="busy"
        />
        <StatusMessage :text="stepMessage" />
        <div class="actions">
          <button type="submit" class="button button--primary" :disabled="busy">
            {{ busy ? 'Starting…' : 'Start sign-in' }}
          </button>
        </div>
      </form>

      <p class="plain-links">
        <a href="#/register" @click.prevent="createAccount">No account? Create your account</a>
      </p>
      <p class="admin-entry">
        <a href="#/administrator-sign-in" @click.prevent="adminSignIn">Administrator? Sign in as administrator.</a>
      </p>
    </template>
    <template v-else>
      <h2>Step 2: the sign-in code</h2>
      <p>Signing in to the account with the phone number ending {{ started.maskedPhone }}.</p>

      <p v-if="started.signInCode" class="code-box">Sign-in code: {{ started.signInCode }}</p>
      <template v-if="started.signInCode === '000000'">
        <p class="note">
          {{ started.providerStored === true ? M.STORED_INACTIVE_CODE_STATEMENT : M.DEFAULT_CODE_STATEMENT }}
        </p>
        <p class="attention-line">{{ M.ADMIN_ATTENTION }}</p>
      </template>
      <p v-else>{{ M.RELEASE_CODE_SENT }}</p>

      <form class="card card--primary" @submit.prevent="completeSignIn">
        <div class="field">
          <label for="sign-in-code">Sign-in code</label>
          <input
            id="sign-in-code"
            v-model="code"
            type="text"
            autocomplete="one-time-code"
            inputmode="numeric"
          />
        </div>
        <StatusMessage :text="codeMessage" />
        <div class="actions">
          <button type="submit" class="button button--primary" :disabled="busy">
            {{ busy ? 'Completing…' : 'Complete sign-in' }}
          </button>
          <button type="button" class="button button--secondary" @click="startAgain">Start again</button>
        </div>
      </form>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';

import PhoneFields from '../components/PhoneFields.vue';
import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import {
  completeVoterSignIn,
  forgetStartedSignIn,
  memory,
  setVoterName,
  startedVoterSignIn,
} from '../lib/memory.js';
import * as M from '../lib/messages.js';
import { navigate, router, setPageTitle } from '../lib/router.js';
import { continueAfterSignIn, requireAdministratorSignIn } from '../lib/ui.js';
import { DEFAULT_CALLING_CODE } from '../lib/phone.js';

const callingCode = ref(DEFAULT_CALLING_CODE);
const nationalNumber = ref('');
const code = ref('');
const busy = ref(false);
const stepMessage = ref('');
const codeMessage = ref('');
const done = ref(false);
const doneMaskedPhone = ref('');

const started = computed(() => memory.startedSignIn);

// The two steps are two different pages to a person and to WCAG 2.4.2: one asks for the phone
// number, the other for the code. They must not share a title.
watch(
  () => started.value !== null,
  (inStepTwo) => {
    setPageTitle(inStepTwo ? 'Voter sign-in: enter the code' : 'Voter sign-in');
  },
  { immediate: true },
);

onMounted(() => {
  if (memory.phonePrefill !== null) {
    callingCode.value = memory.phonePrefill.callingCode;
    nationalNumber.value = memory.phonePrefill.nationalNumber;
    memory.phonePrefill = null;
  }
});

async function startSignIn() {
  if (nationalNumber.value.length === 0) {
    stepMessage.value = M.INPUT_ERROR;
    return;
  }
  busy.value = true;
  stepMessage.value = '';
  const result = classify(await operations.startVoterSignIn(callingCode.value, nationalNumber.value));
  busy.value = false;
  if (result.kind === 'success') {
    startedVoterSignIn({
      maskedPhone: result.data.masked_phone,
      signInCode: result.data.sign_in_code,
      providerStored: result.data.provider_stored,
    });
    return;
  }
  if (result.kind === 'refusal') {
    if (result.code === 'account_not_found') {
      stepMessage.value = M.accountNotFound(callingCode.value, nationalNumber.value);
      return;
    }
    if (result.code === 'code_delivery_failed') {
      stepMessage.value = M.REFUSAL.code_delivery_failed;
      return;
    }
  }
  stepMessage.value = result.kind === 'network' ? M.NETWORK : M.FAULT;
}

async function completeSignIn() {
  if (code.value.length === 0) {
    codeMessage.value = M.INPUT_ERROR;
    return;
  }
  busy.value = true;
  codeMessage.value = '';
  const result = classify(await operations.completeVoterSignIn(code.value));
  busy.value = false;
  if (result.kind === 'success') {
    doneMaskedPhone.value = memory.startedSignIn?.maskedPhone ?? '';
    // The completion response carries no name; operation 18 is the read that has it (CR-D32). A
    // failure to read it leaves the masked-phone fallback, never a made-up name.
    const session = classify(await operations.readSession());
    if (session.kind === 'success' && session.data.subject === 'account') setVoterName(session.data.name);
    completeVoterSignIn();
    done.value = true;
    return;
  }
  if (result.kind === 'refusal') {
    if (result.code === 'wrong_sign_in_code') {
      codeMessage.value = M.REFUSAL.wrong_sign_in_code;
      return;
    }
    if (result.code === 'code_delivery_failed') {
      codeMessage.value = M.REFUSAL.code_delivery_failed;
      return;
    }
  }
  codeMessage.value = result.kind === 'network' ? M.NETWORK : M.FAULT;
}

function startAgain() {
  forgetStartedSignIn();
  codeMessage.value = '';
  navigate({ name: 'voter-sign-in' });
}

function createAccount() {
  memory.phonePrefill = {
    callingCode: callingCode.value,
    nationalNumber: nationalNumber.value,
  };
  navigate({ name: 'register' });
}

function adminSignIn() {
  requireAdministratorSignIn(router.current);
}

function continueAfter() {
  continueAfterSignIn();
}
</script>
