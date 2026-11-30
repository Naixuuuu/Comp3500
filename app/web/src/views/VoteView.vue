<script setup>
/**
 * The voting screen — CR-1, CR-2, CR-3, CR-5, CR-6.
 *
 * Several forms can be open at once, so the list comes first and one is selected. The countdown
 * is fed by the server's `remainingMs`; when it reaches zero the screen re-reads the form, and the
 * server's answer — not the timer — decides whether a ballot can still be cast.
 *
 * Accessibility: the form rows are real <button> elements, not clickable <div>s, so a keyboard
 * user can select a form. The options stay visible when voting is not possible, because hiding
 * them makes the ballot unreadable for anyone who arrives outside the window.
 */
import { ref, computed, onMounted } from 'vue';
import { api } from '../api.js';
import Countdown from '../components/Countdown.vue';
import { formatWindow, phaseBadge } from '../datetime.js';

const forms = ref([]);
const selectedId = ref(null);
const detail = ref(null);
const choice = ref(null);
const receipt = ref('');
const error = ref('');
const info = ref('');
const busy = ref(false);

const lookupCode = ref('');
const lookup = ref(null);

const selected = computed(() => forms.value.find((f) => f.id === selectedId.value) || null);

function statusBadge(form) {
  if (form.status === 'draft') return { text: 'draft', tone: 'draft' };
  if (form.status === 'closed') return { text: 'closed', tone: 'closed' };
  return phaseBadge(form.phase);
}

// A receipt is the voter's only proof. It lives in component state, so it is also written to
// sessionStorage: a refresh would otherwise destroy the one artefact they were told to keep.
function receiptKey(id) { return `receipt:${id}`; }

function rememberReceipt(id, code) {
  receipt.value = code;
  try { sessionStorage.setItem(receiptKey(id), code); } catch { /* private mode */ }
}

function recallReceipt(id) {
  try { return sessionStorage.getItem(receiptKey(id)) || ''; } catch { return ''; }
}

async function loadForms() {
  error.value = '';
  try {
    forms.value = (await api.listForms()).forms;
    if (!forms.value.length) { detail.value = null; return; }
    if (selectedId.value === null || !forms.value.some((f) => f.id === selectedId.value)) {
      selectedId.value = forms.value[0].id;
    }
    await loadDetail();
  } catch (e) {
    error.value = e.message;
  }
}

async function loadDetail() {
  if (selectedId.value === null) { detail.value = null; return; }
  try {
    detail.value = await api.getForm(selectedId.value);
    choice.value = null;
    receipt.value = recallReceipt(detail.value.id);
  } catch (e) {
    error.value = e.message;
  }
}

function pick(form) {
  selectedId.value = form.id;
  info.value = '';
  loadDetail();
}

// The countdown reached zero: the server's view has changed, so re-read it.
function onFinished() { loadForms(); }

async function submit() {
  if (!detail.value || choice.value === null) return;
  error.value = '';
  info.value = '';
  busy.value = true;
  const id = detail.value.id;
  try {
    const out = await api.vote(id, choice.value);
    rememberReceipt(id, out.receipt);
    info.value = 'Your ballot was recorded. Keep the receipt code below.';
    await loadForms();
  } catch (e) {
    error.value = e.message;
    await loadForms();
  } finally {
    busy.value = false;
  }
}

async function checkReceipt() {
  lookup.value = null;
  error.value = '';
  try {
    lookup.value = await api.receipt(lookupCode.value.trim());
  } catch (e) {
    error.value = e.message;
  }
}

onMounted(loadForms);
</script>

<template>
  <div v-if="error" class="note err" role="alert">{{ error }}</div>
  <div v-if="info" class="note ok">{{ info }}</div>

  <div v-if="receipt" class="card" style="border-color: #bfe0c0; background: #f6fbf6;">
    <h2>Ballot recorded</h2>
    <p class="muted" style="margin-bottom: 8px;">Your receipt code:</p>
    <p class="mono" style="font-size: 22px; letter-spacing: 2px; font-weight: 700;">{{ receipt }}</p>
  </div>

  <div class="card">
    <div class="spread" style="margin-bottom: 12px;">
      <h2 style="margin: 0;">Forms</h2>
      <button class="ghost small" :disabled="busy" @click="loadForms">Refresh</button>
    </div>

    <p v-if="!forms.length" class="empty">No forms are available yet.</p>

    <nav v-else class="stack" aria-label="Available forms">
      <button
        v-for="form in forms" :key="form.id"
        type="button"
        class="choice" :class="{ on: form.id === selectedId }"
        :aria-current="form.id === selectedId ? 'true' : undefined"
        @click="pick(form)"
      >
        <span style="flex: 1;">
          <span class="label" style="display: block;">{{ form.title }}</span>
          <span class="detail">{{ formatWindow(form.opensAt, form.closesAt) }}</span>
        </span>
        <span class="badge" :class="statusBadge(form).tone">{{ statusBadge(form).text }}</span>
      </button>
    </nav>
  </div>

  <template v-if="detail">
    <Countdown
      :remaining-ms="detail.remainingMs"
      :phase="detail.phase"
      :status="detail.status"
      @finished="onFinished"
    />

    <div class="card">
      <div class="spread" style="margin-bottom: 6px;">
        <h2 style="margin: 0;">{{ detail.title }}</h2>
        <span class="badge" :class="statusBadge(detail).tone">{{ statusBadge(detail).text }}</span>
      </div>
      <p v-if="detail.note" class="muted" style="margin-bottom: 12px;">{{ detail.note }}</p>

      <p v-if="detail.hasVoted" class="note ok" style="margin-top: 12px;">
        You have already voted in this form. A second ballot is not possible.
      </p>
      <p v-else-if="!detail.canVote" class="note info" style="margin-top: 12px;">
        <template v-if="detail.blockedBy === 'voting_not_started'">
          Voting has not started yet — the countdown above shows when it opens.
        </template>
        <template v-else-if="detail.blockedBy === 'voting_ended'">
          Voting has ended for this form.
        </template>
        <template v-else-if="detail.blockedBy === 'form_not_open'">
          This form is not currently accepting ballots.
        </template>
        <template v-else>You are not entitled to vote in this form.</template>
      </p>

      <!-- The options are shown whatever the state: a ballot you cannot read is not a ballot. -->
      <fieldset
        class="stack"
        style="border: 0; margin-top: 14px;"
        :disabled="!detail.canVote"
      >
        <legend class="muted" style="margin-bottom: 10px;">Options on this form</legend>
        <label
          v-for="opt in detail.options" :key="opt.id"
          class="choice" :class="{ on: choice === opt.id }"
        >
          <input type="radio" name="option" :value="opt.id" v-model="choice" />
          <span>
            <span class="label">{{ opt.label }}</span>
            <span v-if="opt.detail" class="detail"> — {{ opt.detail }}</span>
          </span>
        </label>
      </fieldset>

      <div style="margin-top: 16px;">
        <button
          v-if="detail.canVote"
          :disabled="busy || choice === null"
          @click="submit"
        >{{ busy ? 'Casting…' : 'Cast ballot' }}</button>
        <p v-else class="muted">A ballot can only be cast while the countdown is running.</p>
      </div>
    </div>
  </template>

  <div class="card tight">
    <h2 style="font-size: 15px; margin-bottom: 10px;">Check a receipt</h2>
    <div class="row" style="align-items: flex-end;">
      <div class="field" style="margin: 0;">
        <label for="rc">Receipt code</label>
        <input id="rc" v-model="lookupCode" placeholder="ABCDE-FGHJK" class="mono" />
      </div>
      <button class="ghost" :disabled="!lookupCode" @click="checkReceipt">Check</button>
    </div>
    <p v-if="lookup" class="muted" style="margin-top: 10px;">
      <template v-if="lookup.recorded">
        Recorded in <b>{{ lookup.formTitle }}</b>. This lookup confirms the ballot exists; it does
        not reveal which option was chosen.
      </template>
      <template v-else>No ballot carries that code.</template>
    </p>
  </div>
</template>
