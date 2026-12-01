<template>
  <div>
    <h1>Voting forms</h1>
    <p class="purpose">{{ M.PURPOSE.home }}</p>

    <p v-if="state === 'loading'" class="loading">Loading voting forms…</p>

    <template v-else-if="state === 'ready'">
      <div v-if="forms.length === 0" class="empty">
        <p v-if="memory.adminSignedIn">
          No voting forms have been created yet.
          <a href="#/create-form" @click.prevent="go({ name: 'create-form' })">Create the first voting form</a>.
        </p>
        <p v-else>
          No voting forms have been created yet. Nothing can be voted on until an administrator creates
          one; sign-in is available in the header.
        </p>
      </div>
      <ul v-else class="form-list">
        <li v-for="form in forms" :key="form.form_ref" class="form-list__row">
          <p class="form-list__name">
            <a :href="`#/form/${encodeURIComponent(form.form_ref)}`" @click.prevent="openForm(form.form_ref)">
              {{ form.name }}
            </a>
          </p>
          <p class="meta">
            <span :class="['phase-badge', `phase-badge--${form.phase}`]">{{ M.PHASE[form.phase] }}</span>
            <span v-if="form.phase === 'open'">Closing time: {{ localTimeText(form.closes_at) }}</span>
          </p>
          <p v-if="memory.adminSignedIn" class="form-list__actions">
            <a :href="`#/form/${encodeURIComponent(form.form_ref)}/manage`" @click.prevent="manageForm(form.form_ref)">
              Manage {{ form.name }}
            </a>
          </p>
        </li>
      </ul>

      <template v-if="memory.adminSignedIn">
        <h2>Administrator actions</h2>
        <ul class="link-list">
          <li><a href="#/create-form" @click.prevent="go({ name: 'create-form' })">Create a voting form</a></li>
          <li><a href="#/create-account" @click.prevent="go({ name: 'create-account' })">Create a voter account</a></li>
          <li>
            <a href="#/reissue-sign-in-code" @click.prevent="go({ name: 'reissue-sign-in-code' })">
              Re-issue a sign-in code
            </a>
          </li>
          <li>
            <a href="#/delivery-settings" @click.prevent="go({ name: 'delivery-settings' })">
              Delivery settings
            </a>
          </li>
        </ul>
      </template>
    </template>

    <template v-else>
      <StatusMessage :text="M.LOAD_FAILED" kind="error" />
      <button type="button" class="button button--secondary" @click="load">Try again</button>
    </template>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';

import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import { memory } from '../lib/memory.js';
import * as M from '../lib/messages.js';
import { navigate } from '../lib/router.js';
import { localTimeText } from '../lib/ui.js';

const forms = ref([]);
const state = ref('loading');

function go(route) {
  navigate(route);
}

function openForm(formRef) {
  navigate({ name: 'form', formRef });
}

function manageForm(formRef) {
  navigate({ name: 'manage', formRef });
}

async function load() {
  state.value = 'loading';
  const result = classify(await operations.listVotingForms());
  if (result.kind === 'success') {
    forms.value = [...result.data.forms].sort((left, right) =>
      left.name.localeCompare(right.name, undefined, { sensitivity: 'base' }),
    );
    state.value = 'ready';
    return;
  }
  state.value = 'failed';
}

onMounted(load);
</script>
