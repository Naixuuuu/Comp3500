<template>
  <div>
    <h1>Delivery settings</h1>
    <p class="purpose">{{ M.PURPOSE['delivery-settings'] }}</p>

    <template v-if="!memory.adminSignedIn || administratorRejected">
      <StatusMessage :text="M.DELIVERY_SETTINGS.notAdministrator" kind="error" />
      <p class="plain-links"><a href="#/administrator-sign-in" @click.prevent="signIn">Sign in as administrator</a></p>
    </template>

    <template v-else-if="state === 'loading'">
      <p class="loading">Loading the delivery settings…</p>
    </template>

    <template v-else-if="state === 'failed'">
      <StatusMessage :text="M.DELIVERY_SETTINGS.readFault" />
      <div class="actions">
        <button type="button" class="button button--secondary" @click="load">Try again</button>
      </div>
    </template>

    <template v-else-if="settings !== null">
      <section class="section">
        <h2>Current settings</h2>
        <dl class="data-list">
          <dt>Mode</dt>
          <dd>{{ modeLabel }}</dd>
          <dt>Provider account identifier</dt>
          <dd>{{ settings.provider_account_identifier_masked ?? M.DELIVERY_SETTINGS.maskedIdentifierNone }}</dd>
          <dt>Provider auth token</dt>
          <dd>{{ settings.provider_auth_token_set ? M.DELIVERY_SETTINGS.tokenSet : M.DELIVERY_SETTINGS.tokenNotSet }}</dd>
          <dt>Sender</dt>
          <dd>{{ settings.sender ?? M.DELIVERY_SETTINGS.maskedIdentifierNone }}</dd>
        </dl>
        <p :class="['note', settings.mode === 'simulated' ? 'note--caution' : '']">{{ behaviourStatement }}</p>
      </section>

      <form class="card card--primary" @submit.prevent="save">
        <div class="field">
          <label for="delivery-mode">Delivery mode</label>
          <select id="delivery-mode" v-model="mode">
            <option value="simulated">Simulated (fixed 000000)</option>
            <option value="release">Text-message provider (random code)</option>
          </select>
        </div>

        <div class="field">
          <label for="delivery-provider-account">New provider account identifier</label>
          <input
            id="delivery-provider-account"
            v-model="providerAccountIdentifier"
            type="text"
            autocomplete="off"
            placeholder="Leave empty to keep the current identifier"
          />
        </div>

        <div class="field">
          <label for="delivery-provider-token">New provider auth token</label>
          <input
            id="delivery-provider-token"
            v-model="providerAuthToken"
            type="password"
            autocomplete="new-password"
            placeholder="Leave empty to keep the current token"
          />
        </div>

        <div class="field">
          <label for="delivery-sender">Sender</label>
          <input id="delivery-sender" v-model="sender" type="text" autocomplete="off" />
        </div>

        <StatusMessage :text="message" :kind="messageKind" />
        <div class="actions">
          <button type="submit" class="button button--primary" :disabled="busy">
            {{ busy ? 'Saving…' : 'Save delivery settings' }}
          </button>
        </div>
      </form>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';

import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import { forgetAdministrator, memory } from '../lib/memory.js';
import * as M from '../lib/messages.js';
import { router } from '../lib/router.js';
import { requireAdministratorSignIn } from '../lib/ui.js';

const state = ref('loading');
const settings = ref(null);
const mode = ref('simulated');
const providerAccountIdentifier = ref('');
const providerAuthToken = ref('');
const sender = ref('');
const busy = ref(false);
const message = ref('');
const messageKind = ref('error');
const administratorRejected = ref(false);

const behaviourStatement = computed(() => {
  if (settings.value === null) return '';
  if (settings.value.mode === 'release') return M.DELIVERY_SETTINGS.configured;
  return providerStored.value ? M.DELIVERY_SETTINGS.storedInactive : M.DELIVERY_SETTINGS.unconfigured;
});

/** A provider is "stored" when any of its three values is present. The write path stores it
 * all-or-none, so this also means a complete stored provider. */
const providerStored = computed(() => {
  const current = settings.value;
  if (current === null) return false;
  return (
    current.provider_account_identifier_masked !== null ||
    current.provider_auth_token_set === true ||
    current.sender !== null
  );
});

/** The three mode labels of docs/10 §15.4.1: two simulated states and the release state. */
const modeLabel = computed(() => {
  if (settings.value === null) return '';
  if (settings.value.mode === 'release') return M.DELIVERY_SETTINGS.modeRelease;
  return providerStored.value
    ? M.DELIVERY_SETTINGS.modeStoredInactive
    : M.DELIVERY_SETTINGS.modeNoProvider;
});

function signIn() {
  administratorRejected.value = false;
  requireAdministratorSignIn(router.current);
}

function adopt(payload) {
  settings.value = payload.settings;
  mode.value = payload.settings.mode;
  sender.value = payload.settings.sender ?? '';
  providerAccountIdentifier.value = '';
  providerAuthToken.value = '';
  state.value = 'ready';
}

async function load() {
  state.value = 'loading';
  message.value = '';
  const result = classify(await operations.viewDeliverySettings());
  if (result.kind === 'success') {
    adopt(result.data);
    return;
  }
  if (result.kind === 'refusal' && result.code === 'not_administrator') {
    forgetAdministrator();
    administratorRejected.value = true;
    state.value = 'failed';
    return;
  }
  state.value = 'failed';
}

async function save() {
  busy.value = true;
  message.value = '';
  const result = classify(
    await operations.updateDeliverySettings({
      mode: mode.value,
      providerAccountIdentifier: providerAccountIdentifier.value.length > 0 ? providerAccountIdentifier.value : undefined,
      providerAuthToken: providerAuthToken.value.length > 0 ? providerAuthToken.value : undefined,
      sender: sender.value.length > 0 ? sender.value : undefined,
    }),
  );
  busy.value = false;
  if (result.kind === 'success') {
    adopt(result.data);
    messageKind.value = 'success';
    message.value = M.DELIVERY_SETTINGS.saved;
    return;
  }
  messageKind.value = 'error';
  if (result.kind === 'refusal' && result.code === 'not_administrator') {
    forgetAdministrator();
    administratorRejected.value = true;
    message.value = M.DELIVERY_SETTINGS.notAdministrator;
    return;
  }
  if (result.kind === 'input_error') {
    message.value = M.DELIVERY_SETTINGS.incompleteProvider;
    return;
  }
  message.value = result.kind === 'network' ? M.NETWORK : M.DELIVERY_SETTINGS.saveFault;
}

onMounted(() => {
  if (memory.adminSignedIn) void load();
});
</script>
