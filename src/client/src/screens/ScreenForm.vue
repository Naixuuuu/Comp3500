<template>
  <div>
    <h1 v-if="form !== null">Voting form: {{ form.name }}</h1>
    <h1 v-else>Voting form</h1>

    <ol
      v-if="state === 'ready' && form !== null && form.phase === 'open'"
      class="task-path"
      aria-label="Voting form steps"
    >
      <li class="task-step" :class="{ 'task-step--current': currentStep === 1 }" :aria-current="currentStep === 1 ? 'step' : undefined">
        <span class="task-step__marker" aria-hidden="true">1</span>
        <span>Choose an option</span>
      </li>
      <li class="task-step" :class="{ 'task-step--current': currentStep === 2 }" :aria-current="currentStep === 2 ? 'step' : undefined">
        <span class="task-step__marker" aria-hidden="true">2</span>
        <span>Cast your ballot</span>
      </li>
      <li class="task-step" :class="{ 'task-step--current': currentStep === 3 }" :aria-current="currentStep === 3 ? 'step' : undefined">
        <span class="task-step__marker" aria-hidden="true">3</span>
        <span>Done</span>
      </li>
    </ol>

    <p class="purpose">{{ M.PURPOSE.form }}</p>

    <p v-if="rememberedLabel !== null" class="memory-line">{{ M.REMEMBERED_CHOICE(rememberedLabel) }}</p>
    <p v-else-if="choiceNotRemembered" class="memory-line">{{ M.REMEMBERED_CHOICE_NONE }}</p>

    <p v-if="state === 'loading'" class="loading">Loading the voting form…</p>

    <template v-else-if="state === 'ready' && form !== null">
      <section class="section" aria-labelledby="phase-heading">
        <h2 id="phase-heading">Phase</h2>
        <p>
          <span :class="['phase-badge', `phase-badge--${form.phase}`]">{{ M.PHASE[form.phase] }}</span>
          {{ M.PHASE_STATEMENT[form.phase] }}
        </p>
        <dl class="data-list">
          <dt>Opening time</dt>
          <dd>{{ localTimeText(form.opens_at) }}</dd>
          <dt>Closing time</dt>
          <dd>{{ localTimeText(form.closes_at) }}</dd>
        </dl>

        <template v-if="form.phase === 'open'">
          <p class="countdown">
            <span class="countdown__label">Time remaining:</span>
            <span class="countdown__digits" aria-hidden="true">{{ countdownText }}</span>
          </p>
          <p class="note">{{ M.COUNTDOWN_NOTE }}</p>
        </template>
      </section>

      <section class="section" aria-labelledby="options-heading">
        <h2 id="options-heading">Options</h2>
        <p v-if="form.options.length === 0">This voting form has no options.</p>
        <ul v-else class="plain-list">
          <li v-for="option in orderedOptions" :key="option.option_ref">{{ option.label }}</li>
        </ul>
      </section>

      <section v-if="form.phase === 'open'" class="section section--accent" aria-labelledby="cast-heading">
        <h2 id="cast-heading">Cast a ballot</h2>

        <template v-if="confirmation !== null">
          <div class="message message--success" role="status">
            <p>{{ confirmation }}</p>
            <p>{{ M.NO_RECEIPT }}</p>
          </div>
        </template>

        <template v-else-if="form.options.length === 0">
          <p>This voting form has no options, so no ballot can be cast on it.</p>
        </template>

        <template v-else-if="memory.voterSignedIn">
          <p class="note">{{ M.ONE_BALLOT_NOTE }}</p>
          <fieldset class="choice-list">
            <legend>Choose one option</legend>
            <label v-for="option in orderedOptions" :key="option.option_ref" class="choice">
              <input
                type="radio"
                name="ballot-option"
                :value="option.option_ref"
                :checked="selectedOption === option.option_ref"
                @change="selectedOption = option.option_ref"
              />
              <span>{{ option.label }}</span>
            </label>
          </fieldset>
          <StatusMessage :text="castMessage" />
          <div class="actions">
            <button type="button" class="button button--primary" :disabled="casting" @click="cast">
              {{ casting ? 'Casting…' : 'Cast ballot' }}
            </button>
          </div>
        </template>

        <template v-else>
          <p>Sign in to cast a ballot.</p>
        </template>
      </section>

      <section v-if="form.phase === 'closed'" class="section" aria-labelledby="final-heading">
        <h2 id="final-heading">Final count</h2>
        <template v-if="memory.voterSignedIn || memory.adminSignedIn">
          <p v-if="finalState === 'loading'" class="loading">Reading the final count…</p>
          <template v-else-if="finalCount !== null">
            <p>{{ M.FINAL_COUNT_NOTE }}</p>
            <ul class="count-list">
              <li v-for="option in finalCount.options" :key="option.option_ref">
                <span>{{ option.label }}</span><span class="count-list__number">{{ option.count }}</span>
              </li>
            </ul>
          </template>
          <StatusMessage :text="finalMessage" />
          <button v-if="finalMessage !== ''" type="button" class="button button--secondary" @click="loadFinalCount">
            Try again
          </button>
        </template>
        <template v-else>
          <p>Sign in to see the final count.</p>
        </template>
      </section>

      <section v-if="form.phase === 'open' && memory.adminSignedIn" class="section" aria-labelledby="live-heading">
        <h2 id="live-heading">Live count</h2>
        <p v-if="liveState === 'loading'" class="loading">Reading the live count…</p>
        <template v-else-if="liveCount !== null">
          <p>{{ M.LIVE_COUNT_NOTE }}</p>
          <ul class="count-list">
            <li v-for="option in liveCount.count.options" :key="option.option_ref">
              <span>{{ option.label }}</span><span class="count-list__number">{{ option.count }}</span>
            </li>
          </ul>
        </template>
        <StatusMessage :text="liveMessage" />
        <div class="actions">
          <button type="button" class="button button--secondary" @click="loadLiveCount">Refresh the live count</button>
        </div>
      </section>

      <div class="actions">
        <button type="button" class="button button--secondary" @click="loadForm">Refresh this voting form</button>
        <a
          v-if="memory.adminSignedIn"
          href="#"
          @click.prevent="manageThisForm"
        >Manage this voting form</a>
      </div>
    </template>

    <template v-else>
      <StatusMessage :text="loadMessage" />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';

import StatusMessage from '../components/StatusMessage.vue';
import { classify, operations } from '../lib/api.js';
import { forgetAdministrator, forgetVoter, memory } from '../lib/memory.js';
import { rememberedChoice, rememberChoice } from '../lib/remembered-choice.js';
import * as M from '../lib/messages.js';
import { navigate, setPageTitle } from '../lib/router.js';
import {
  formatRemaining,
  goProblem,
  localTimeText,
} from '../lib/ui.js';

const props = defineProps({ route: { type: Object, required: true } });
const formRef = computed(() => props.route.formRef);

const state = ref('loading');
const form = ref(null);
const loadMessage = ref('');
const selectedOption = ref(null);
const casting = ref(false);
const castMessage = ref('');
const confirmation = ref(null);
/** This browser's memory of the choice for this form (CR-D23); null when it remembers none. */
const rememberedLabel = ref(null);
/** True only after an `already_voted` refusal in a browser that remembers no choice. */
const choiceNotRemembered = ref(false);

/** Where the person is in the form's three-step task path. Guidance is structure, not prose. A
 *  browser that remembers a choice for this form has completed the task, even after a refresh. */
const currentStep = computed(() => {
  if (confirmation.value !== null || rememberedLabel.value !== null) return 3;
  if (selectedOption.value !== null) return 2;
  return 1;
});
const countdownText = ref('');
const liveState = ref('idle');
const liveCount = ref(null);
const liveMessage = ref('');
const finalState = ref('idle');
const finalCount = ref(null);
const finalMessage = ref('');
let countdownTimer = null;
let deadline = 0;

const orderedOptions = computed(() =>
  form.value === null ? [] : [...form.value.options].sort((left, right) => left.position - right.position),
);

function stopCountdown() {
  if (countdownTimer !== null) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function startCountdown() {
  stopCountdown();
  if (form.value === null || form.value.phase !== 'open') return;
  deadline = Date.now() + form.value.remaining_ms;
  countdownText.value = formatRemaining(form.value.remaining_ms);
  countdownTimer = setInterval(() => {
    const left = deadline - Date.now();
    countdownText.value = formatRemaining(left);
    if (left <= 0) {
      stopCountdown();
      void loadForm();
    }
  }, 1000);
}

async function loadForm() {
  state.value = 'loading';
  loadMessage.value = '';
  const result = classify(await operations.viewVotingForm(formRef.value));
  if (result.kind === 'success') {
    form.value = result.data.form;
    rememberedLabel.value = rememberedChoice(formRef.value);
  setPageTitle(`Voting form: ${result.data.form.name}`);
    state.value = 'ready';
    startCountdown();
    if (form.value.phase === 'open' && memory.adminSignedIn) void loadLiveCount();
    if (form.value.phase === 'closed' && (memory.voterSignedIn || memory.adminSignedIn)) void loadFinalCount();
    return;
  }
  if (result.kind === 'refusal' && result.code === 'form_not_found') {
    goProblem('form-not-found', { retry: { name: 'form', formRef: formRef.value } });
    return;
  }
  goProblem(result.kind === 'network' ? 'network' : 'fault', {
    retry: { name: 'form', formRef: formRef.value },
  });
}

async function cast() {
  if (selectedOption.value === null) {
    castMessage.value = M.CHOOSE_ONE_OPTION;
    return;
  }
  casting.value = true;
  castMessage.value = '';
  const result = classify(await operations.castBallot(formRef.value, [selectedOption.value]));
  casting.value = false;
  if (result.kind === 'success') {
    const chosen = form.value?.options.find((option) => option.option_ref === selectedOption.value);
    if (chosen !== undefined) {
      rememberChoice(formRef.value, chosen.label);
      rememberedLabel.value = chosen.label;
    }
    confirmation.value = M.MESSAGES.ballotRecorded;
    return;
  }
  if (result.kind === 'refusal') {
    switch (result.code) {
      case 'already_voted':
        castMessage.value = M.REFUSAL.already_voted;
        if (rememberedLabel.value === null) choiceNotRemembered.value = true;
        return;
      case 'not_signed_in':
        forgetVoter();
        castMessage.value = M.REFUSAL.not_signed_in_cast;
        return;
      case 'form_closed':
        castMessage.value = M.REFUSAL.form_closed_cast;
        await loadForm();
        return;
      case 'form_not_open':
        castMessage.value = M.REFUSAL.form_not_open;
        await loadForm();
        return;
      case 'form_not_found':
        goProblem('form-not-found', { context: 'cast' });
        return;
      case 'invalid_option':
        castMessage.value = M.REFUSAL.invalid_option;
        return;
      case 'multiple_options':
        castMessage.value = M.REFUSAL.multiple_options;
        return;
      default:
        castMessage.value = M.FAULT;
        return;
    }
  }
  castMessage.value = result.kind === 'network' ? M.NETWORK : M.CAST_FAULT;
}

async function loadLiveCount() {
  liveState.value = 'loading';
  liveMessage.value = '';
  const result = classify(await operations.viewLiveCount(formRef.value));
  if (result.kind === 'success') {
    liveCount.value = result.data;
    liveState.value = 'ready';
    return;
  }
  liveState.value = 'failed';
  liveCount.value = null;
  if (result.kind === 'refusal' && result.code === 'not_administrator') {
    forgetAdministrator();
    liveMessage.value = M.REFUSAL.not_administrator_live_count;
    return;
  }
  if (result.kind === 'refusal' && result.code === 'form_not_found') {
    goProblem('form-not-found', { retry: { name: 'form', formRef: formRef.value } });
    return;
  }
  liveMessage.value = M.FAULT;
}

async function loadFinalCount() {
  finalState.value = 'loading';
  finalMessage.value = '';
  const result = classify(await operations.viewFinalCount(formRef.value));
  if (result.kind === 'success') {
    finalCount.value = result.data;
    finalState.value = 'ready';
    return;
  }
  finalState.value = 'failed';
  finalCount.value = null;
  if (result.kind === 'refusal') {
    if (result.code === 'not_signed_in') {
      forgetVoter();
      finalMessage.value = M.REFUSAL.not_signed_in_final_count;
      return;
    }
    if (result.code === 'final_count_not_available') {
      finalMessage.value = M.REFUSAL.final_count_not_available;
      return;
    }
    if (result.code === 'form_not_found') {
      goProblem('form-not-found', { retry: { name: 'form', formRef: formRef.value } });
      return;
    }
  }
  finalMessage.value = M.FAULT;
}

function manageThisForm() {
  navigate({ name: 'manage', formRef: formRef.value });
}

onMounted(loadForm);
onUnmounted(stopCountdown);
</script>
