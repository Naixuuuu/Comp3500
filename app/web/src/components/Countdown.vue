<script setup>
/**
 * The visible countdown — CR-5.
 *
 * The number it starts from comes from the server (`remainingMs`), and the server refuses a
 * ballot at exactly `closes_at`. So the timer is a *display* of a decision that has already been
 * made elsewhere; it is never the thing that allows or forbids a vote. When it reaches zero it
 * asks the parent to re-read the form, because the answer has changed.
 */
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { splitRemaining } from '../datetime.js';

const props = defineProps({
  remainingMs: { type: Number, default: 0 },
  phase: { type: String, default: 'open' },
});
const emit = defineEmits(['finished']);

const left = ref(Math.max(0, props.remainingMs));
let target = Date.now() + left.value;
let timer = null;
let fired = false;

function tick() {
  left.value = Math.max(0, target - Date.now());
  if (left.value === 0 && !fired) {
    fired = true;
    emit('finished');
  }
}

// A fresh `remainingMs` from the server is the truth; resynchronise to it.
watch(() => props.remainingMs, (ms) => {
  left.value = Math.max(0, ms);
  target = Date.now() + left.value;
  fired = false;
});

onMounted(() => { timer = setInterval(tick, 1000); tick(); });
onUnmounted(() => clearInterval(timer));

const parts = computed(() => splitRemaining(left.value));
const ended = computed(() => props.phase === 'ended' || left.value === 0);
const caption = computed(() => {
  if (props.phase === 'ended') return 'Voting closed';
  if (props.phase === 'not_started') return 'Voting opens in';
  return 'Voting closes in';
});
const pad = (n) => String(n).padStart(2, '0');
</script>

<template>
  <div class="countdown">
    <span class="cap">{{ caption }}</span>
    <div class="clock" :class="{ ended }">
      <template v-if="!ended">
        <span class="unit">{{ parts.days }}</span><span class="u">d</span>
        <span class="unit">{{ pad(parts.hours) }}</span><span class="u">h</span>
        <span class="unit">{{ pad(parts.minutes) }}</span><span class="u">m</span>
        <span class="unit">{{ pad(parts.seconds) }}</span><span class="u">s</span>
      </template>
      <span v-else class="unit">00:00:00</span>
    </div>
  </div>
</template>
