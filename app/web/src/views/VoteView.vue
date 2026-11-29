<script setup>
/**
 * The voting screen — CR-1, CR-2, CR-3, CR-5, CR-6.
 *
 * Several forms can be open at once, so the list comes first and one is selected. The countdown
 * is fed by the server's `remainingMs`; when it reaches zero the screen re-reads the form, and the
 * server's answer — not the timer — decides whether a ballot can still be cast.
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
const badge = computed(() => (selected.value ? phaseBadge(selected.value.phase) : null));

function statusBadge(form) {
  if (form.status === 'draft') return { text: 'draft', tone: 'draft' };
  if (form.status === 'closed') return { text: 'closed', tone: 'closed' };
  return phaseBadge(form.phase);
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
  } catch (e) {
    error.value = e.message;
  }
}

function pick(form) {
  selectedId.value = form.id;
  receipt.value = '';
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
  try {
    const out = await api.vote(detail.value.id, choice.value);
    receipt.value = out.receipt;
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
  <div v-if="error" class="note err">{{ error }}</div>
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

    <div v-if="!forms.length" class="empty">No forms are available yet.</div>

    <div class="stack" v-else>
      <div
        v-for="form in forms" :key="form.id"
        class="choice" :class="{ on: form.id === selectedId }"
        @click="pick(form)"
      >
        <div style="flex: 1;">
          <div class="label">{{ form.title }}</div>
          <div class="detail">{{ formatWindow(form.opensAt, form.closesAt) }}</div>
        </div>
        <span class="badge" :class="statusBadge(form).tone">{{ statusBadge(form).text }}</span>
      </div>
    </div>
  </div>

  <template v-if="detail">
    <Countdown
      :remaining-ms="detail.remainingMs"
      :phase="detail.phase"
      @finished="onFinished"
    />

    <div class="card">
      <div class="spread" style="margin-bottom: 6px;">
        <h2 style="margin: 0;">{{ detail.title }}</h2>
        <span class="badge" :class="statusBadge(detail).tone">{{ statusBadge(detail).text }}</span>
      </div>
      <p v-if="detail.note" class="muted" style="margin-bottom: 12px;">{{ detail.note }}</p>

      <div v-if="detail.hasVoted" class="note ok" style="margin-top: 12px;">
        You have already voted in this form. A second ballot is not possible.
      </div>
      <div v-else-if="!detail.canVote" class="note info" style="margin-top: 12px;">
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
      </div>

      <template v-else>
        <p class="muted" style="margin: 14px 0 10px;">Choose one option:</p>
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
      </template>

      <div style="margin-top: 16px;">
        <button
          v-if="detail.canVote"
          :disabled="busy || choice === null"
          @click="submit"
        >{{ busy ? 'Casting…' : 'Cast ballot' }}</button>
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
