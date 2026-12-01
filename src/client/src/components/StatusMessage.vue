<template>
  <div
    v-if="text !== ''"
    ref="root"
    :class="['message', `message--${kind}`]"
    :role="kind === 'error' ? 'alert' : 'status'"
    tabindex="-1"
  >
    <p>{{ text }}</p>
    <slot />
  </div>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue';

import { announce } from '../lib/feedback.js';

const props = defineProps({
  text: { type: String, default: '' },
  kind: { type: String, default: 'error' },
});

const root = ref(null);

function present() {
  if (props.text === '') return;
  if (props.kind === 'error') {
    // A refusal takes focus, so a keyboard or screen-reader user hears it where it appears (§7.6).
    void nextTick(() => root.value?.focus());
  } else if (props.kind === 'success') {
    announce(props.text);
  }
}

watch(() => [props.text, props.kind], present, { immediate: true });
</script>
