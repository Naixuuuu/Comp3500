<template>
  <div>
    <h1 v-if="form !== null">Manage: {{ form.name }}</h1>
    <h1 v-else>Manage a voting form</h1>

    <template v-if="!memory.adminSignedIn">
      <StatusMessage
        text="This action needs an administrator sign-in. Sign in as administrator and try again. Nothing was changed."
        kind="error"
      />
      <p><a href="#/administrator-sign-in" @click.prevent="signIn">Administrator sign-in</a></p>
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
        <p class="helper">The name and the opening time cannot be changed.</p>
      </section>

      <section class="section">
        <h2>Options</h2>
        <template v-if="form.phase === 'not_open'">
          <OptionEditor v-model:labels="optionLabels" id-prefix="manage-option" />
          <StatusMessage :text="optionsMessage" :kind="optionsMessageKind" />
          <div class="actions">
            <button type="button" class="button button--primary" :disabled="busyOptions" @click="saveOptions">
              {{ busyOptions ? 'Saving…' : 'Save options' }}
            </button>
          </div>
        </template>
        <template v-else>
          <p v-if="form.phase === 'open'">Voting has started, so the options can no longer be changed.</p>
          <p v-else>The voting form has closed, so its options can no longer be changed.</p>
          <ul class="plain-list">
            <li v-for="option in orderedOptions" :key="option.option_ref">{{ option.label }}</li>
          </ul>
          <StatusMessage :text="optionsMessage" :kind="optionsMessageKind" />
        </template>
      </section>

      <section class="section">
        <h2>Closing time</h2>
        <template v-if="form.phase === 'closed'">
          <p>{{ localTimeText(form.closes_at) }}</p>
          <p>The voting form has closed, so its closing time can no longer be changed.</p>
        </template>
        <template v-else>
          <div class="field">
            <label for="manage-closes-at">Closing time</label>
            <p class="helper">
              The countdown and the moment ballots stop being accepted both follow this closing time. A
              closing time in the past closes the form immediately. To close the form now, set a closing
              time that has already passed: the system's clock decides when the form closes. A closing
              time at or before the opening time means the form never opens.
            </p>
            <input id="manage-closes-at" v-model="closingInput" type="datetime-local" />
          </div>
          <StatusMessage :text="closingMessage" :kind="closingMessageKind" />
          <div class="actions">
            <button type="button" class="button button--primary" :disabled="busyClosing" @click="saveClosingTime">
              {{ busyClosing ? 'Saving…' : 'Save closing time' }}
            </button>
          </div>
        </template>
      </section>

      <section class="section">
        <h2>Delete</h2>
        <p>
          <a :href="`#/form/${encodeURIComponent(form.form_ref)}/delete`" @click.prevent="goDelete">
            Delete this voting form…
          </a>
        </p>
        <p class="helper">A voting form that holds recorded ballots cannot be deleted.</p>
      </section>

      <StatusMessage :text="generalMessage" />

      <div class="actions">
        <button type="button" class="button button--secondary" @click="load">Refresh</button>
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
const busyOptions = ref(false);
const busyClosing = ref(false);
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

const dirty = computed(
  () =>
    JSON.stringify(optionLabels.value) !== baselineOptions ||
    (closingInput.value !== '' && closingInput.value !== baselineClosing),
);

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

async function saveOptions() {
  if (optionLabels.value.some((label) => label.length === 0)) {
    optionsMessage.value = M.INPUT_ERROR;
    optionsMessageKind.value = 'error';
    return;
  }
  busyOptions.value = true;
  optionsMessage.value = '';
  const result = classify(
    await operations.changeVotingFormOptions(formRef.value, [...optionLabels.value]),
  );
  busyOptions.value = false;
  if (result.kind === 'success') {
    adoptForm(result.data.form);
    optionsMessage.value = M.MESSAGES.optionsChanged;
    optionsMessageKind.value = 'success';
    return;
  }
  if (result.kind === 'refusal') {
    switch (result.code) {
      case 'not_administrator':
        forgetAdministrator();
        optionsMessage.value = M.REFUSAL.not_administrator;
        return;
      case 'form_not_found':
        optionsMessage.value = M.FORM_NOT_FOUND;
        return;
      case 'form_closed':
        optionsMessage.value = M.REFUSAL.form_closed_options;
        await load();
        return;
      case 'options_frozen':
        optionsMessage.value = M.REFUSAL.options_frozen;
        await load();
        return;
      default:
        optionsMessage.value = M.FAULT;
        return;
    }
  }
  optionsMessage.value =
    result.kind === 'network'
      ? M.NETWORK
      : 'The request did not complete. We cannot tell whether the change was saved. Reload the form to ' +
        'see its current state before trying again.';
}

async function saveClosingTime() {
  const closesAt = instantFromLocalInput(closingInput.value);
  if (closesAt === undefined) {
    closingMessage.value = M.INPUT_ERROR;
    closingMessageKind.value = 'error';
    return;
  }
  busyClosing.value = true;
  closingMessage.value = '';
  const result = classify(await operations.changeVotingFormClosingTime(formRef.value, closesAt));
  busyClosing.value = false;
  if (result.kind === 'success') {
    adoptForm(result.data.form);
    const formatted = localTime(result.data.form.closes_at);
    closingMessage.value = M.closingTimeChanged(
      formatted.text,
      formatted.zone,
      M.PHASE_LOWER[result.data.form.phase] ?? result.data.form.phase,
    );
    closingMessageKind.value = 'success';
    return;
  }
  if (result.kind === 'refusal') {
    switch (result.code) {
      case 'not_administrator':
        forgetAdministrator();
        closingMessage.value = M.REFUSAL.not_administrator;
        return;
      case 'form_not_found':
        closingMessage.value = M.FORM_NOT_FOUND;
        return;
      case 'form_closed':
        closingMessage.value = M.REFUSAL.form_closed_closing;
        await load();
        return;
      default:
        closingMessage.value = M.FAULT;
        return;
    }
  }
  closingMessage.value =
    result.kind === 'network'
      ? M.NETWORK
      : 'The request did not complete. We cannot tell whether the change was saved. Reload the form to ' +
        'see its current state before trying again.';
}

onMounted(() => {
  setBackGuard(() => !dirty.value);
  void load();
});
onUnmounted(clearBackGuard);
</script>
