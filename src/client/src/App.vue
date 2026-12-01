<template>
  <a class="skip-link" href="#main" @click.prevent="skipToMain">Skip to main content</a>
  <header class="site-header">
    <div class="site-header__inner container">
      <p class="product">
        <a href="#/" @click.prevent="goHome">Voting system</a>
      </p>
      <p id="sign-in-state" class="sign-in-state">
        <template v-if="memory.adminSignedIn">
          <span>Signed in as administrator</span>
        </template>
        <template v-else-if="memory.voterSignedIn">
          <span>{{ M.signedInAsAccount(memory.voterMaskedPhone) }}</span>
        </template>
        <template v-else-if="!onAccountPath">
          <a class="header-sign-in" href="#/voter-sign-in" @click.prevent="goTo({ name: 'voter-sign-in' })">
            Sign in
          </a>
        </template>
      </p>
    </div>
  </header>

  <main id="main" class="container" ref="main" tabindex="-1">
    <div v-if="backTarget !== null" class="back-block">
      <template v-if="!leaveConfirmOpen">
        <a
          class="back-control"
          :href="backHash"
          @click.prevent="onBackClick"
        ><span class="back-control__arrow" aria-hidden="true">←</span> {{ backTarget.label }}</a>
      </template>
      <div v-else class="message message--warning" role="alert">
        <p>{{ M.SCREEN.unsavedChanges }}</p>
        <div class="actions">
          <button type="button" class="button button--secondary" @click="leaveWithoutSaving">
            {{ M.SCREEN.leave }}
          </button>
          <button type="button" class="button button--tertiary" @click="stayOnScreen">
            {{ M.SCREEN.stay }}
          </button>
        </div>
      </div>
    </div>

    <component
      :is="screenComponent"
      :key="`${router.current.name}:${router.current.formRef ?? ''}:${router.current.caseName ?? ''}:${router.epoch}`"
      :route="router.current"
    />
  </main>

  <footer class="site-footer">
    <div class="container">
      <p class="version">Voting system <span id="app-version">{{ M.APP_VERSION }}</span></p>
    </div>
  </footer>

  <div id="announcer" class="visually-hidden" role="status" aria-live="polite">{{ feedback.text }}</div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue';

import { backIsAllowed, backTargetFor, clearBackGuard } from './lib/back.js';
import { feedback } from './lib/feedback.js';
import { memory } from './lib/memory.js';
import * as M from './lib/messages.js';
import { navigate, router, toHash } from './lib/router.js';

import ScreenHome from './screens/ScreenHome.vue';
import ScreenForm from './screens/ScreenForm.vue';
import ScreenVoterSignIn from './screens/ScreenVoterSignIn.vue';
import ScreenAdministratorSignIn from './screens/ScreenAdministratorSignIn.vue';
import ScreenCreateForm from './screens/ScreenCreateForm.vue';
import ScreenManageForm from './screens/ScreenManageForm.vue';
import ScreenDeleteForm from './screens/ScreenDeleteForm.vue';
import ScreenCreateAccount from './screens/ScreenCreateAccount.vue';
import ScreenReissue from './screens/ScreenReissue.vue';
import ScreenDeliverySettings from './screens/ScreenDeliverySettings.vue';
import ScreenProblem from './screens/ScreenProblem.vue';
import ScreenRegister from './screens/ScreenRegister.vue';

const SCREENS = {
  home: ScreenHome,
  form: ScreenForm,
  'voter-sign-in': ScreenVoterSignIn,
  'administrator-sign-in': ScreenAdministratorSignIn,
  'create-form': ScreenCreateForm,
  manage: ScreenManageForm,
  delete: ScreenDeleteForm,
  'create-account': ScreenCreateAccount,
  'reissue-sign-in-code': ScreenReissue,
  'delivery-settings': ScreenDeliverySettings,
  problem: ScreenProblem,
  register: ScreenRegister,
};

const main = ref(null);
const leaveConfirmOpen = ref(false);

const screenComponent = computed(() => SCREENS[router.current.name] ?? ScreenProblem);
const backTarget = computed(() => backTargetFor(router.current, router.previous));
const backHash = computed(() => (backTarget.value === null ? '#' : toHash(backTarget.value)));
/** The account path: on these screens the header must not offer Sign in (CR-D18). */
const onAccountPath = computed(() =>
  ['voter-sign-in', 'administrator-sign-in', 'register'].includes(router.current.name),
);

function skipToMain() {
  main.value?.focus();
  main.value?.scrollIntoView();
}

function goHome() {
  clearBackGuard();
  leaveConfirmOpen.value = false;
  navigate({ name: 'home' });
}

function goTo(route) {
  clearBackGuard();
  leaveConfirmOpen.value = false;
  navigate(route);
}

function onBackClick() {
  if (backTarget.value === null) return;
  if (!backIsAllowed()) {
    leaveConfirmOpen.value = true;
    return;
  }
  goTo(backTarget.value);
}

function leaveWithoutSaving() {
  clearBackGuard();
  leaveConfirmOpen.value = false;
  if (backTarget.value !== null) navigate(backTarget.value);
}

function stayOnScreen() {
  leaveConfirmOpen.value = false;
}

// A new screen is focused at its heading, so a route change is announced; the back control and the
// heading are still one Shift+Tab apart.
watch(
  () => router.epoch,
  () => {
    leaveConfirmOpen.value = false;
    void nextTick(() => {
      const heading = main.value?.querySelector('h1');
      if (heading !== null && heading !== undefined) {
        heading.setAttribute('tabindex', '-1');
        heading.focus();
      }
    });
  },
);
</script>
