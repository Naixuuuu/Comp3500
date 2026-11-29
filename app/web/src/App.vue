<script setup>
import { ref, onMounted } from 'vue';
import { api, setToken, clearToken, setUnauthorizedHandler } from './api.js';
import LoginView from './views/LoginView.vue';
import VoteView from './views/VoteView.vue';
import ResultsView from './views/ResultsView.vue';
import AdminView from './views/AdminView.vue';

const user = ref(null);
const view = ref('vote');
const flash = ref(null);

function signedIn({ token, user: who }) {
  setToken(token);
  user.value = who;
  view.value = 'vote';
  flash.value = null;
}

async function signOut() {
  try { await api.logout(); } catch { /* the token may already be gone */ }
  clearToken();
  user.value = null;
  flash.value = null;
}

onMounted(() => {
  // A token lives in memory only, so a reload means signing in again; say so rather than
  // silently showing an empty page.
  setUnauthorizedHandler(() => {
    user.value = null;
    flash.value = { kind: 'info', text: 'Your session has ended. Please sign in again.' };
  });
});
</script>

<template>
  <div class="wrap">
    <header class="topbar">
      <h1>Ballot</h1>

      <template v-if="user">
        <nav class="tabs">
          <button class="tab" :class="{ on: view === 'vote' }" @click="view = 'vote'">Vote</button>
          <button class="tab" :class="{ on: view === 'results' }" @click="view = 'results'">Results</button>
          <button
            v-if="user.role === 'admin'"
            class="tab" :class="{ on: view === 'admin' }" @click="view = 'admin'"
          >Administration</button>
        </nav>
        <span class="who">
          <b>{{ user.name }}</b> · {{ user.role }}
        </span>
        <button class="ghost small" @click="signOut">Sign out</button>
      </template>
    </header>

    <div v-if="flash" class="note" :class="flash.kind">{{ flash.text }}</div>

    <LoginView v-if="!user" @signed-in="signedIn" />
    <template v-else>
      <VoteView v-if="view === 'vote'" />
      <ResultsView v-else-if="view === 'results'" />
      <AdminView v-else-if="view === 'admin' && user.role === 'admin'" />
    </template>
  </div>
</template>
