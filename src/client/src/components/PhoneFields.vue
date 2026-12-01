<template>
  <fieldset class="phone-group">
    <legend>Phone number</legend>
    <div class="phone-row">
      <div class="field field--calling">
        <label :for="`${idPrefix}-calling-code`">Calling code</label>
        <div class="calling-row">
          <span class="phone-flag" aria-hidden="true">{{ selectedEntry.flag }}</span>
          <select
            :id="`${idPrefix}-calling-code`"
            :value="callingCode"
            :disabled="disabled"
            autocomplete="tel-country-code"
            @change="$emit('update:callingCode', $event.target.value)"
          >
            <option v-for="entry in CALLING_CODES" :key="entry.code" :value="entry.code">+{{ entry.code }} {{ entry.label }}</option>
          </select>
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
import { computed } from 'vue';

import { CALLING_CODES, callingCodeEntry } from '../lib/phone.js';
import * as M from '../lib/messages.js';

const props = defineProps({
  idPrefix: { type: String, required: true },
  callingCode: { type: String, required: true },
  nationalNumber: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});

defineEmits(['update:callingCode', 'update:nationalNumber']);

// The flag follows the selected calling code. It is decoration beside the control: the control's
// accessible name is its label plus the option text (code and country name), never the flag.
const selectedEntry = computed(() => callingCodeEntry(props.callingCode));
</script>
