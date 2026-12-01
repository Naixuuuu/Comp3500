<template>
  <div class="option-editor">
    <ul class="option-editor__list">
      <li v-for="(label, index) in labels" :key="`${idPrefix}-${index}`" class="option-editor__row">
        <label :for="`${idPrefix}-${index}`">Option {{ index + 1 }}</label>
        <input
          :id="`${idPrefix}-${index}`"
          :value="label"
          type="text"
          @input="changeLabel(index, $event.target.value)"
        />
        <div class="option-editor__buttons">
          <button type="button" class="button button--secondary button--small" :disabled="index === 0" @click="move(index, -1)">
            Move up
          </button>
          <button
            type="button"
            class="button button--secondary button--small"
            :disabled="index === labels.length - 1"
            @click="move(index, 1)"
          >
            Move down
          </button>
          <button type="button" class="button button--secondary button--small" @click="remove(index)">
            Remove
          </button>
        </div>
      </li>
    </ul>
    <button type="button" class="button button--secondary" @click="add">Add an option</button>
  </div>
</template>

<script setup>
import { nextTick } from 'vue';

const props = defineProps({
  labels: { type: Array, required: true },
  idPrefix: { type: String, default: 'option' },
});

const emit = defineEmits(['update:labels']);

function copy() {
  return [...props.labels];
}

function changeLabel(index, value) {
  const next = copy();
  next[index] = value;
  emit('update:labels', next);
}

function add() {
  const next = copy();
  next.push('');
  emit('update:labels', next);
  // Focus the new field, so the keyboard does not have to hunt for the row it just added.
  void nextTick(() => document.getElementById(`${props.idPrefix}-${next.length - 1}`)?.focus());
}

function remove(index) {
  const next = copy();
  next.splice(index, 1);
  emit('update:labels', next);
}

function move(index, delta) {
  const target = index + delta;
  const next = copy();
  if (target < 0 || target >= next.length) return;
  const [entry] = next.splice(index, 1);
  next.splice(target, 0, entry);
  emit('update:labels', next);
}
</script>
