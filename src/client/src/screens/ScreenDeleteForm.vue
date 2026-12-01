<template>
  <div>
    <h1>Delete this voting form?</h1>

    <template v-if="!memory.adminSignedIn">
      <StatusMessage
        text="This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was deleted."
        kind="error"
      />
      <p><a href="#/administrator-sign-in" @click.prevent="signIn">Administrator sign-in</a></p>
    </template>

    <template v-else-if="deleted">
      <div class="message message--success" role="status">
        <p>{{ M.MESSAGES.votingFormDeleted }}</p>
      </div>
      <p><a href="#/" @click.prevent="goHome">Back to the voting forms</a></p>
    </template>

    <template v-else-if="form !== null">
      <dl class="data-list">
        <dt>Name</dt>
        <dd>{{ form.name }}</dd>
        <dt>Phase</dt>
        <dd>{{ M.PHASE[form.phase] }}</dd>
      </dl>
      <p>
        This cannot be undone. If the voting form holds recorded ballots, it cannot be deleted and
        every recorded ballot remains recorded.
      </p>
      <StatusMessage :text="message" />
      <div class="actions">
        <button type="button" class="button button--danger" :disabled="busy" @click="remove">
          {{ busy ? 'Deleting…' : 'Delete the voting form' }}
        </button>
        <button type="button" class="button button--secondary" @click="goManage">Cancel</button>
      </div>
    </template>

    <template v-else-if="state === 'loading'">
      <p class="loading">Loading the voting form…</p>
    </template>

    <template v-else>
      <StatusMessage :text="loadMessage" />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';

import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import { forgetAdministrator, memory } from '../lib/memory.js';
import * as M from '../lib/messages.js';
import { navigate, router, setPageTitle } from '../lib/router.js';
import { goProblem, requireAdministratorSignIn } from '../lib/ui.js';

const props = defineProps({ route: { type: Object, required: true } });
const formRef = computed(() => props.route.formRef);

const state = ref('loading');
const form = ref(null);
const deleted = ref(false);
const busy = ref(false);
const message = ref('');
const loadMessage = ref('');

function signIn() {
  requireAdministratorSignIn(router.current);
}

function goHome() {
  navigate({ name: 'home' });
}

function goManage() {
  navigate({ name: 'manage', formRef: formRef.value });
}

async function load() {
  const result = classify(await operations.viewVotingForm(formRef.value));
  if (result.kind === 'success') {
    form.value = result.data.form;
  setPageTitle(`Delete: ${result.data.form.name}`);
    state.value = 'ready';
    return;
  }
  state.value = 'failed';
  if (result.kind === 'refusal' && result.code === 'form_not_found') {
    goProblem('form-not-found', { context: 'delete' });
    return;
  }
  loadMessage.value = result.kind === 'network' ? M.NETWORK : M.FAULT;
}

async function remove() {
  busy.value = true;
  message.value = '';
  const result = classify(await operations.deleteVotingForm(formRef.value));
  busy.value = false;
  if (result.kind === 'success') {
    deleted.value = true;
    return;
  }
  if (result.kind === 'refusal') {
    switch (result.code) {
      case 'form_has_ballots':
        message.value = M.REFUSAL.form_has_ballots;
        return;
      case 'not_administrator':
        forgetAdministrator();
        message.value = M.REFUSAL.not_administrator;
        return;
      case 'form_not_found':
        message.value = 'This voting form does not exist. Nothing was deleted.';
        return;
      default:
        break;
    }
  }
  message.value =
    result.kind === 'network'
      ? M.NETWORK
      : 'The request did not complete. We cannot tell whether the voting form was deleted. Check the ' +
        'voting forms list before trying again.';
}

onMounted(load);
</script>
