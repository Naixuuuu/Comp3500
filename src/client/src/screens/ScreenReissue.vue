<template>
  <div>
    <h1>Re-issue a sign-in code</h1>

    <template v-if="!memory.adminSignedIn">
      <StatusMessage
        text="This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed."
        kind="error"
      />
      <p><a href="#/administrator-sign-in" @click.prevent="signIn">Administrator sign-in</a></p>
    </template>

    <template v-else>
      <p>
        Use this when a voter says the sign-in code did not arrive. There is no list of failed sign-ins:
        choose the calling code and enter the national number of the account whose sign-in failed, as it
        was stored when the account was created. The new code is not shown to you.
      </p>

      <form @submit.prevent="submit">
        <PhoneFields
          id-prefix="reissue"
          v-model:calling-code="callingCode"
          v-model:national-number="nationalNumber"
          :disabled="busy"
        />
        <p class="note">
          At release, the new code is sent as a text message. In this prototype, delivery is simulated:
          if the voter does not see a code, ask them to start the sign-in again so a code appears on
          their screen.
        </p>
        <StatusMessage :text="message" :kind="messageKind" />
        <div class="actions">
          <button type="submit" class="button button--primary" :disabled="busy">
            {{ busy ? 'Re-issuing…' : 'Re-issue the sign-in code' }}
          </button>
        </div>
      </form>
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
import { router } from '../lib/router.js';
import { requireAdministratorSignIn } from '../lib/ui.js';
import { DEFAULT_CALLING_CODE } from '../lib/phone.js';

const callingCode = ref(DEFAULT_CALLING_CODE);
const nationalNumber = ref('');
const busy = ref(false);
const message = ref('');
const messageKind = ref('error');

function signIn() {
  requireAdministratorSignIn(router.current);
}

async function submit() {
  if (nationalNumber.value.length === 0) {
    message.value = M.REISSUE_INPUT_ERROR;
    messageKind.value = 'error';
    return;
  }
  busy.value = true;
  message.value = '';
  const result = classify(
    await operations.reissueSignInCode(callingCode.value, nationalNumber.value),
  );
  busy.value = false;
  if (result.kind === 'success') {
    messageKind.value = result.data.delivery_state === 'delivered' ? 'success' : 'warning';
    message.value =
      result.data.delivery_state === 'delivered'
        ? M.MESSAGES.reissuedDelivered
        : M.MESSAGES.reissuedFailed;
    return;
  }
  messageKind.value = 'error';
  if (result.kind === 'refusal' && result.code === 'not_administrator') {
    forgetAdministrator();
    message.value = M.REFUSAL.not_administrator;
    return;
  }
  if (result.kind === 'input_error') {
    message.value = M.REISSUE_TARGET[result.detail] ?? M.REISSUE_INPUT_ERROR;
    return;
  }
  message.value =
    result.kind === 'network'
      ? M.NETWORK
      : 'The request did not complete. We cannot tell whether the code was re-issued. Reload the page ' +
        'before trying again.';
}
</script>
