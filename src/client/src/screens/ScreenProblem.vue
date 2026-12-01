<template>
  <div>
    <h1>{{ heading }}</h1>
    <p class="purpose">{{ M.PURPOSE.problem }}</p>
    <div class="card card--accent">
      <p>{{ reason }}</p>
      <div class="actions">
        <button type="button" class="button button--primary" @click="goHome">Back to voting forms</button>
        <button v-if="canRetry" type="button" class="button button--secondary" @click="retry">Try again</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

import * as M from '../lib/messages.js';
import { memory } from '../lib/memory.js';
import { navigate } from '../lib/router.js';

const props = defineProps({ route: { type: Object, required: true } });

const caseName = computed(() => props.route.caseName ?? 'page-not-found');

const heading = computed(() => {
  if (caseName.value === 'form-not-found') return 'Voting form not found';
  if (caseName.value === 'page-not-found') return 'Page not found';
  return 'The system could not answer';
});

const reason = computed(() => {
  if (caseName.value === 'form-not-found') {
    const context = memory.problemContext;
    const extra =
      context === 'cast'
        ? ' No ballot was recorded.'
        : context === 'change' || context === 'delete'
          ? ' Nothing was changed.'
          : '';
    return M.FORM_NOT_FOUND + extra;
  }
  if (caseName.value === 'page-not-found') return M.PAGE_NOT_FOUND;
  if (caseName.value === 'network') return M.NETWORK;
  return M.FAULT;
});

const canRetry = computed(() => memory.problemRetry !== null && memory.problemRetry !== undefined);

function retry() {
  if (canRetry.value) navigate(memory.problemRetry);
}

function goHome() {
  navigate({ name: 'home' });
}
</script>
