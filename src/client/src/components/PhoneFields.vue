<template>
  <fieldset class="phone-group">
    <legend>Phone number</legend>
    <div class="phone-row">
      <div class="field field--calling">
        <span :id="`${idPrefix}-calling-code-label`" class="field-label">Calling code</span>
        <div ref="root" class="listbox-wrap">
          <button
            :id="`${idPrefix}-calling-code`"
            type="button"
            class="listbox-trigger"
            :disabled="disabled"
            aria-haspopup="listbox"
            :aria-expanded="open ? 'true' : 'false'"
            :aria-controls="listboxId"
            :aria-label="`Calling code +${selectedEntry.code} ${selectedEntry.label}`"
            @click="toggle"
            @keydown="onTriggerKeydown"
            @change="onExternalChange"
          >
            <img class="listbox-flag" :src="selectedEntry.flag" alt="" aria-hidden="true" />
            <span class="listbox-value">+{{ selectedEntry.code }} {{ selectedEntry.label }}</span>
            <span class="listbox-chevron" aria-hidden="true">▾</span>
          </button>
          <ul
            v-if="open"
            :id="listboxId"
            ref="listbox"
            class="listbox"
            role="listbox"
            tabindex="-1"
            :aria-labelledby="`${idPrefix}-calling-code-label`"
            :aria-activedescendant="activeOptionId"
            @keydown="onListboxKeydown"
            @focusout="onListboxFocusOut"
          >
            <li
              v-for="(entry, index) in CALLING_CODES"
              :id="optionId(entry)"
              :key="entry.code"
              class="listbox-option"
              :class="{ 'listbox-option--active': index === activeIndex, 'listbox-option--selected': entry.code === callingCode }"
              role="option"
              :aria-selected="entry.code === callingCode ? 'true' : 'false'"
              :aria-label="`+${entry.code} ${entry.label}`"
              @click="choose(entry)"
              @mousemove="activeIndex = index"
            >
              <img class="listbox-flag" :src="entry.flag" alt="" aria-hidden="true" />
              <span class="listbox-option__text">+{{ entry.code }} {{ entry.label }}</span>
            </li>
          </ul>
        </div>
      </div>
      <div class="field field--national">
        <label :for="`${idPrefix}-national-number`">National number</label>
        <input
          :id="`${idPrefix}-national-number`"
          :value="nationalNumber"
          :disabled="disabled"
          type="tel"
          autocomplete="tel-national"
          inputmode="tel"
          @input="$emit('update:nationalNumber', $event.target.value)"
        />
      </div>
    </div>
    <p class="helper phone-helper">{{ M.PHONE_HELPER }}</p>
  </fieldset>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';

import { CALLING_CODES, callingCodeEntry } from '../lib/phone.js';
import * as M from '../lib/messages.js';

const props = defineProps({
  idPrefix: { type: String, required: true },
  callingCode: { type: String, required: true },
  nationalNumber: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:callingCode', 'update:nationalNumber']);

const open = ref(false);
const activeIndex = ref(0);
const listbox = ref(null);
const root = ref(null);
const typeahead = ref('');
let typeaheadTimer = null;

const listboxId = computed(() => `${props.idPrefix}-calling-code-listbox`);
const selectedEntry = computed(() => callingCodeEntry(props.callingCode));
const activeIndexSafe = computed(() => Math.min(Math.max(activeIndex.value, 0), CALLING_CODES.length - 1));
const activeOptionId = computed(() => optionId(CALLING_CODES[activeIndexSafe.value]));

function optionId(entry) {
  return `${props.idPrefix}-calling-code-option-${entry.code}`;
}

function focusListbox() {
  void nextTick(() => {
    listbox.value?.focus();
    scrollActiveIntoView();
  });
}

function scrollActiveIntoView() {
  void nextTick(() => {
    document.getElementById(activeOptionId.value)?.scrollIntoView({ block: 'nearest' });
  });
}

function openListbox() {
  if (props.disabled || open.value) return;
  open.value = true;
  activeIndex.value = Math.max(
    0,
    CALLING_CODES.findIndex((entry) => entry.code === props.callingCode),
  );
  document.addEventListener('pointerdown', onPointerDown, true);
  focusListbox();
}

function closeListbox({ returnFocus = false } = {}) {
  if (!open.value) return;
  open.value = false;
  document.removeEventListener('pointerdown', onPointerDown, true);
  if (returnFocus) void nextTick(() => document.getElementById(`${props.idPrefix}-calling-code`)?.focus());
}

function toggle() {
  if (open.value) closeListbox({ returnFocus: true });
  else openListbox();
}

function onPointerDown(event) {
  if (root.value !== null && !root.value.contains(event.target)) closeListbox();
}

function choose(entry) {
  emit('update:callingCode', entry.code);
  closeListbox({ returnFocus: true });
}

function onExternalChange(event) {
  // A programmatic change (tests and automation) can still set the trigger's value; honour a real code
  // so the control has one documented value as well as its keyboard and pointer behaviour.
  const code = String(event.target?.value ?? '');
  if (CALLING_CODES.some((entry) => entry.code === code)) emit('update:callingCode', code);
}

function onTriggerKeydown(event) {
  const key = event.key;
  if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ' || key === 'Spacebar') {
    event.preventDefault();
    openListbox();
    return;
  }
  if (key === 'Escape' && open.value) {
    event.preventDefault();
    closeListbox({ returnFocus: true });
    return;
  }
  if (/^[0-9]$/.test(key)) {
    event.preventDefault();
    openListbox();
    jumpToCode(key);
  }
}

function onListboxKeydown(event) {
  const key = event.key;
  if (key === 'ArrowDown') {
    event.preventDefault();
    activeIndex.value = (activeIndexSafe.value + 1) % CALLING_CODES.length;
    scrollActiveIntoView();
    return;
  }
  if (key === 'ArrowUp') {
    event.preventDefault();
    activeIndex.value = (activeIndexSafe.value - 1 + CALLING_CODES.length) % CALLING_CODES.length;
    scrollActiveIntoView();
    return;
  }
  if (key === 'Home') {
    event.preventDefault();
    activeIndex.value = 0;
    scrollActiveIntoView();
    return;
  }
  if (key === 'End') {
    event.preventDefault();
    activeIndex.value = CALLING_CODES.length - 1;
    scrollActiveIntoView();
    return;
  }
  if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
    event.preventDefault();
    choose(CALLING_CODES[activeIndexSafe.value]);
    return;
  }
  if (key === 'Escape') {
    event.preventDefault();
    closeListbox({ returnFocus: true });
    return;
  }
  if (key === 'Tab') {
    closeListbox();
    return;
  }
  if (/^[0-9]$/.test(key)) {
    event.preventDefault();
    jumpToCode(key);
  }
}

function jumpToCode(digit) {
  typeahead.value = (typeahead.value + digit).slice(-3);
  if (typeaheadTimer !== null) clearTimeout(typeaheadTimer);
  typeaheadTimer = setTimeout(() => {
    typeahead.value = '';
  }, 700);
  const index = CALLING_CODES.findIndex((entry) => entry.code.startsWith(typeahead.value));
  if (index >= 0) {
    activeIndex.value = index;
    scrollActiveIntoView();
  }
}

function onListboxFocusOut(event) {
  if (root.value !== null && !root.value.contains(event.relatedTarget)) closeListbox();
}

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) closeListbox();
  },
);

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown, true);
  if (typeaheadTimer !== null) clearTimeout(typeaheadTimer);
});
</script>
