<template>
  <fieldset class="phone-group">
    <legend>Phone number</legend>
    <p class="helper">{{ helper ?? M.PHONE_GROUP_HELPER }}</p>
    <div class="phone-row">
      <div class="field field--calling">
        <label :for="`${idPrefix}-calling-code`">Calling code</label>
        <select
          :id="`${idPrefix}-calling-code`"
          :value="callingCode"
          :disabled="disabled"
          autocomplete="tel-country-code"
          @change="$emit('update:callingCode', $event.target.value)"
        >
          <option v-for="entry in CALLING_CODES" :key="entry.code" :value="entry.code">
            +{{ entry.code }} — {{ entry.label }}
          </option>
        </select>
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
    <p class="helper">{{ M.NATIONAL_NUMBER_HELPER }}</p>
  </fieldset>
</template>

<script setup>
import { CALLING_CODES } from '../lib/phone.js';
import * as M from '../lib/messages.js';

defineProps({
  idPrefix: { type: String, required: true },
  callingCode: { type: String, required: true },
  nationalNumber: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  helper: { type: String, default: undefined },
});

defineEmits(['update:callingCode', 'update:nationalNumber']);
</script>
