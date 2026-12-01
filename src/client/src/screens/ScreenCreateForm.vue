<template>
  <div>
    <h1>Create a voting form</h1>

    <template v-if="!memory.adminSignedIn">
      <StatusMessage
        text="This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was created."
        kind="error"
      />
      <p><a href="#/administrator-sign-in" @click.prevent="signIn">Administrator sign-in</a></p>
    </template>

    <template v-else-if="created !== null">
      <div class="message message--success" role="status">
        <p>{{ M.MESSAGES.votingFormCreated }}</p>
        <dl class="data-list">
          <dt>Name</dt>
          <dd>{{ created.name }}</dd>
          <dt>Phase</dt>
          <dd>{{ M.PHASE[created.phase] }}</dd>
          <dt>Opening time</dt>
          <dd>{{ localTimeText(created.opens_at) }}</dd>
          <dt>Closing time</dt>
          <dd>{{ localTimeText(created.closes_at) }}</dd>
        </dl>
      </div>
      <div class="actions">
        <a :href="`#/form/${encodeURIComponent(created.form_ref)}`" @click.prevent="viewCreated">View this voting form</a>
        <a :href="`#/form/${encodeURIComponent(created.form_ref)}/manage`" @click.prevent="manageCreated">Manage this voting form</a>
      </div>
    </template>

    <template v-else>
      <form @submit.prevent="submit">
        <div class="field">
          <label for="form-name">Name</label>
          <p class="helper">The name is shown to voters. Names do not have to be unique.</p>
          <input id="form-name" v-model="name" type="text" />
        </div>
        <div class="field">
          <label for="form-opens-at">Opening time</label>
          <p class="helper">The voting form starts accepting ballots at this moment. It cannot be changed after creation.</p>
          <input id="form-opens-at" v-model="opensAt" type="datetime-local" />
        </div>
        <div class="field">
          <label for="form-closes-at">Closing time</label>
          <p class="helper">
            The countdown runs to this moment. A closing time in the past closes the form as soon as it
            is created. A closing time at or before the opening time means the form never opens. The
            closing time can be changed later while the form has not closed.
          </p>
          <input id="form-closes-at" v-model="closesAt" type="datetime-local" />
        </div>

        <div class="field">
          <p class="helper">Options, in the order voters will see them. A voting form may be created with no options.</p>
          <OptionEditor v-model:labels="labels" id-prefix="create-option" />
        </div>

        <StatusMessage :text="message" />
        <div class="actions">
          <button type="submit" class="button button--primary" :disabled="busy">
            {{ busy ? 'Creating…' : 'Create voting form' }}
          </button>
          <button type="button" class="button button--text" @click="cancel">Cancel and return to the voting forms</button>
        </div>
      </form>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';

import OptionEditor from '../components/OptionEditor.vue';
import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import { clearBackGuard, setBackGuard } from '../lib/back.js';
import { forgetAdministrator, memory } from '../lib/memory.js';
import * as M from '../lib/messages.js';
import { navigate, router } from '../lib/router.js';
import { instantFromLocalInput, localTimeText, requireAdministratorSignIn } from '../lib/ui.js';

const name = ref('');
const opensAt = ref('');
const closesAt = ref('');
const labels = ref([]);
const busy = ref(false);
const message = ref('');
const created = ref(null);
const baseline = JSON.stringify({ name: '', opensAt: '', closesAt: '', labels: [] });

const dirty = computed(() => JSON.stringify({ name: name.value, opensAt: opensAt.value, closesAt: closesAt.value, labels: labels.value }) !== baseline);

onMounted(() => {
  setBackGuard(() => !dirty.value);
});
onUnmounted(clearBackGuard);

function signIn() {
  requireAdministratorSignIn(router.current);
}

function cancel() {
  clearBackGuard();
  navigate({ name: 'home' });
}

function viewCreated() {
  navigate({ name: 'form', formRef: created.value.form_ref });
}

function manageCreated() {
  navigate({ name: 'manage', formRef: created.value.form_ref });
}

async function submit() {
  const opens = instantFromLocalInput(opensAt.value);
  const closes = instantFromLocalInput(closesAt.value);
  if (name.value.length === 0 || opens === undefined || closes === undefined || labels.value.some((label) => label.length === 0)) {
    message.value =
      'The system did not accept one of the values. Check the name, the times and the option labels.';
    return;
  }
  busy.value = true;
  message.value = '';
  const result = classify(
    await operations.createVotingForm({ name: name.value, opensAt: opens, closesAt: closes, options: [...labels.value] }),
  );
  busy.value = false;
  if (result.kind === 'success') {
    created.value = result.data.form;
    clearBackGuard();
    return;
  }
  if (result.kind === 'refusal' && result.code === 'not_administrator') {
    forgetAdministrator();
    message.value = M.REFUSAL.not_administrator;
    return;
  }
  if (result.kind === 'input_error') {
    message.value =
      'The system did not accept one of the values. Check the name, the times and the option labels.';
    return;
  }
  message.value =
    result.kind === 'network'
      ? M.NETWORK
      : 'The request did not complete. We cannot tell whether the voting form was created. Check the ' +
        'voting forms list before trying again.';
}
</script>
