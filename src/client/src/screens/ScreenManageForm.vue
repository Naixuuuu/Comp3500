<template>
  <div>
    <h1 v-if="form !== null">Manage: {{ form.name }}</h1>
    <h1 v-else>Manage a voting form</h1>
    <p class="purpose">{{ M.PURPOSE.manage }}</p>

    <template v-if="!memory.adminSignedIn">
      <StatusMessage
        text="This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed."
        kind="error"
      />
      <p class="plain-links"><a href="#/administrator-sign-in" @click.prevent="signIn">Sign in as administrator</a></p>
    </template>

    <template v-else-if="state === 'loading'">
      <p class="loading">Loading the voting form…</p>
    </template>

    <template v-else-if="state === 'failed'">
      <StatusMessage :text="loadMessage" />
    </template>

    <template v-else-if="form !== null">
      <section class="section">
        <h2>Voting form</h2>
        <p>
          <span :class="['phase-badge', `phase-badge--${form.phase}`]">{{ M.PHASE[form.phase] }}</span>
        </p>
        <dl class="data-list">
          <dt>Opening time</dt>
          <dd>{{ localTimeText(form.opens_at) }}</dd>
          <dt>Closing time</dt>
          <dd>{{ localTimeText(form.closes_at) }}</dd>
        </dl>
      </section>

      <section :class="['section', form.phase !== 'closed' ? 'section--accent' : '']">
        <h2>Changes</h2>
        <h3>Options</h3>
        <template v-if="form.phase === 'not_open'">
          <OptionEditor v-model:labels="optionLabels" id-prefix="manage-option" />
        </template>
        <template v-else>
          <ul class="plain-list">
            <li v-for="option in orderedOptions" :key="option.option_ref">{{ option.label }}</li>
          </ul>
        </template>
        <StatusMessage :text="optionsMessage" :kind="optionsMessageKind" />

        <h3>Closing time</h3>
        <template v-if="form.phase === 'closed'">
          <p>{{ localTimeText(form.closes_at) }}</p>
        </template>
        <template v-else>
          <div class="field">
            <label for="manage-closes-at">Closing time</label>
            <input id="manage-closes-at" v-model="closingInput" type="datetime-local" />
          </div>
        </template>
        <StatusMessage :text="closingMessage" :kind="closingMessageKind" />

        <div v-if="form.phase !== 'closed'" class="actions">
          <button type="button" class="button button--primary" :disabled="busy || !dirty" @click="saveChanges">
            {{ busy ? 'Saving…' : 'Save changes' }}
          </button>
        </div>
      </section>

      <StatusMessage :text="generalMessage" />

      <section class="section">
        <p class="plain-links">
          <a
            class="link--caution"
            :href="`#/form/${encodeURIComponent(form.form_ref)}/delete`"
            @click.prevent="goDelete"
          >
            Delete this voting form…
          </a>
        </p>
      </section>

      <div class="actions">
        <a href="#" @click.prevent="load">Refresh</a>
        <a :href="`#/form/${encodeURIComponent(form.form_ref)}`" @click.prevent="viewForm">View this voting form</a>
      </div>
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
import { navigate, router, setPageTitle } from '../lib/router.js';
import {
  goProblem,
  instantFromLocalInput,
  localInputValue,
  localTime,
  localTimeText,
  requireAdministratorSignIn,
} from '../lib/ui.js';

const props = defineProps({ route: { type: Object, required: true } });
const formRef = computed(() => props.route.formRef);

const state = ref('loading');
const form = ref(null);
const loadMessage = ref('');
const optionLabels = ref([]);
const closingInput = ref('');
const busy = ref(false);
const optionsMessage = ref('');
const optionsMessageKind = ref('error');
const closingMessage = ref('');
const closingMessageKind = ref('error');
const generalMessage = ref('');
let baselineOptions = '[]';
let baselineClosing = '';

const orderedOptions = computed(() =>
  form.value === null ? [] : [...form.value.options].sort((left, right) => left.position - right.position),
);

const optionsDirty = computed(() => JSON.stringify(optionLabels.value) !== baselineOptions);
const closingDirty = computed(() => closingInput.value !== '' && closingInput.value !== baselineClosing);
const dirty = computed(() => optionsDirty.value || closingDirty.value);

function signIn() {
  requireAdministratorSignIn(router.current);
}

function viewForm() {
  navigate({ name: 'form', formRef: formRef.value });
}

function goDelete() {
  navigate({ name: 'delete', formRef: formRef.value });
}

function adoptForm(nextForm) {
  form.value = nextForm;
  setPageTitle(`Manage: ${nextForm.name}`);
  optionLabels.value = nextForm.options.map((option) => option.label);
  closingInput.value = localInputValue(nextForm.closes_at);
  baselineOptions = JSON.stringify(optionLabels.value);
  baselineClosing = closingInput.value;
  state.value = 'ready';
}

async function load() {
  state.value = 'loading';
  loadMessage.value = '';
  const result = classify(await operations.viewVotingForm(formRef.value));
  if (result.kind === 'success') {
    adoptForm(result.data.form);
    return;
  }
  if (result.kind === 'refusal' && result.code === 'form_not_found') {
    goProblem('form-not-found', {
      context: 'change',
      retry: { name: 'manage', formRef: formRef.value },
    });
    return;
  }
  state.value = 'failed';
  loadMessage.value = result.kind === 'network' ? M.NETWORK : M.FAULT;
}

/** One primary action: save whichever of the two changes the person has made. */
async function saveChanges() {
  if (busy.value || !dirty.value) return;
  busy.value = true;
  generalMessage.value = '';
  if (optionsDirty.value) {
    const saved = await saveOptions();
    if (!saved) {
      busy.value = false;
      return;
    }
  }
  if (closingDirty.value) {
    const saved = await saveClosingTime();
    if (!saved) {
      busy.value = false;
      return;
    }
  }
  busy.value = false;
}

async function saveOptions() {
  if (optionLabels.value.some((label) => label.length === 0)) {
    optionsMessage.value = M.INPUT_ERROR;
    optionsMessageKind.value = 'error';
    return false;
  }
  optionsMessage.value = '';
  const result = classify(
    await operations.changeVotingFormOptions(formRef.value, [...optionLabels.value]),
  );
  if (result.kind === 'success') {
    form.value = result.data.form;
    optionLabels.value = result.data.form.options.map((option) => option.label);
    baselineOptions = JSON.stringify(optionLabels.value);
    optionsMessage.value = M.MESSAGES.optionsChanged;
    optionsMessageKind.value = 'success';
    return true;
  }
  if (result.kind === 'refusal') {
    switch (result.code) {
      case 'not_administrator':
        forgetAdministrator();
        optionsMessage.value = M.REFUSAL.not_administrator;
        return false;
      case 'form_not_found':
        optionsMessage.value = M.FORM_NOT_FOUND;
        return false;
      case 'form_closed':
        optionsMessage.value = M.REFUSAL.form_closed_options;
        await load();
        return false;
      case 'options_frozen':
        optionsMessage.value = M.REFUSAL.options_frozen;
        await load();
        return false;
      default:
        optionsMessage.value = M.FAULT;
        return false;
    }
  }
  optionsMessage.value = result.kind === 'network' ? M.NETWORK : M.SCREEN.manageFault;
  return false;
}

async function saveClosingTime() {
  const closesAt = instantFromLocalInput(closingInput.value);
  if (closesAt === undefined) {
    closingMessage.value = M.INPUT_ERROR;
    closingMessageKind.value = 'error';
    return false;
  }
  closingMessage.value = '';
  const result = classify(await operations.changeVotingFormClosingTime(formRef.value, closesAt));
  if (result.kind === 'success') {
    form.value = result.data.form;
    closingInput.value = localInputValue(result.data.form.closes_at);
    baselineClosing = closingInput.value;
    const formatted = localTime(result.data.form.closes_at);
    closingMessage.value = M.closingTimeChanged(
      formatted.text,
      formatted.zone,
      M.PHASE_LOWER[result.data.form.phase] ?? result.data.form.phase,
    );
    closingMessageKind.value = 'success';
    return true;
  }
  if (result.kind === 'refusal') {
    switch (result.code) {
      case 'not_administrator':
        forgetAdministrator();
        closingMessage.value = M.REFUSAL.not_administrator;
        return false;
      case 'form_not_found':
        closingMessage.value = M.FORM_NOT_FOUND;
        return false;
      case 'form_closed':
        closingMessage.value = M.REFUSAL.form_closed_closing;
        await load();
        return false;
      default:
        closingMessage.value = M.FAULT;
        return false;
    }
  }
  closingMessage.value = result.kind === 'network' ? M.NETWORK : M.SCREEN.manageFault;
  return false;
}

onMounted(() => {
  setBackGuard(() => !dirty.value);
  void load();
});
onUnmounted(clearBackGuard);
</script>
