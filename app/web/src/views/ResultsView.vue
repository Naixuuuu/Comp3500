<script setup>
/**
 * Published results.
 *
 * Only closed forms appear here, for every role — live counting is an administrator-only view,
 * which is exactly why this screen can be shown to any signed-in voter without changing the
 * outcome of a ballot currently being cast.
 */
import { ref, computed, onMounted } from 'vue';
import { api } from '../api.js';
import { formatWindow } from '../datetime.js';

const forms = ref([]);
const selectedId = ref(null);
const data = ref(null);
const error = ref('');

const closed = computed(() => forms.value.filter((f) => f.status === 'closed'));

async function load() {
  error.value = '';
  try {
    forms.value = (await api.listForms()).forms;
    if (closed.value.length) {
      if (selectedId.value === null) selectedId.value = closed.value[0].id;
      data.value = await api.results(selectedId.value);
    } else {
      data.value = null;
    }
  } catch (e) {
    error.value = e.message;
  }
}

async function pick(form) {
  selectedId.value = form.id;
  data.value = null;
  error.value = '';
  try {
    data.value = await api.results(form.id);
  } catch (e) {
    error.value = e.message;
  }
}

const width = (share) => `${Math.max(2, share)}%`;

onMounted(load);
</script>

<template>
  <div v-if="error" class="note err">{{ error }}</div>

  <div v-if="!closed.length" class="card empty">
    No form has closed yet, so there is nothing to publish. Results appear here once a session
    is closed — live counts are not shown outside the administration screen.
  </div>

  <template v-else>
    <div class="card">
      <h2>Closed forms</h2>
      <button
        v-for="form in closed" :key="form.id"
        type="button"
        class="choice" :class="{ on: form.id === selectedId }"
        :aria-pressed="form.id === selectedId ? 'true' : 'false'"
        @click="pick(form)"
      >
        <span style="flex: 1;">
          <span class="label" style="display: block;">{{ form.title }}</span>
          <span class="detail">{{ formatWindow(form.opensAt, form.closesAt) }}</span>
        </span>
      </button>
    </div>

    <div v-if="data" class="card">
      <h2>{{ data.form.title }}</h2>
      <p class="muted" style="margin-bottom: 16px;">
        {{ data.totalCounted }} ballot(s) counted from {{ data.ballotsRecorded }} recorded ·
        turnout {{ data.turnoutPercent }}% of {{ data.votersOnRoll }} on the roll
      </p>

      <table>
        <thead>
          <tr>
            <th>Option</th>
            <th class="n" style="width: 70px;">Votes</th>
            <th class="n" style="width: 70px;">Share</th>
            <th style="width: 30%;"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in data.rows" :key="row.optionId">
            <td>{{ row.label }}</td>
            <td class="n">{{ row.votes }}</td>
            <td class="n">{{ row.share }}%</td>
            <td><div class="bar"><i :style="{ width: width(row.share) }"></i></div></td>
          </tr>
        </tbody>
      </table>

      <p class="muted" style="margin-top: 14px;">
        Every recorded ballot is accounted for:
        <b>{{ data.invariantHolds ? 'consistent' : 'INCONSISTENT' }}</b>
        <span v-if="data.undecryptable || data.decryptFailures">
          · {{ data.undecryptable + data.decryptFailures }} ballot(s) could not be read
        </span>
      </p>
    </div>
  </template>
</template>
