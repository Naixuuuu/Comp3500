<script setup>
/**
 * Administration — CR-1, CR-4 and the customer's CR-5 rule that the countdown is editable here.
 *
 * Three things this screen does that the voting screen cannot: it edits a form's window (including
 * while the form is open), it reads live per-option counts, and it reads the audit trail.
 *
 * The window editor is deliberately not free: the server refuses any change that would stop a live
 * form accepting ballots, in either direction, so an administrator cannot retroactively strand
 * ballots by moving the clock. Ending a session is the Open/Close buttons, not a window edit.
 */
import { ref, computed, onMounted, watch } from 'vue';
import { api } from '../api.js';
import { toLocalInput, fromLocalInput, formatWindow, defaultWindow } from '../datetime.js';

const forms = ref([]);
const selectedId = ref(null);
const detail = ref(null);
const live = ref(null);
const auditEntries = ref([]);
const error = ref('');
const info = ref('');
const busy = ref(false);

const editing = ref({ title: '', note: '', opensAt: '', closesAt: '' });
const newOption = ref({ label: '', detail: '' });
const creating = ref(null);

const draft = computed(() => (detail.value ? detail.value.status === 'draft' : false));
const isOpen = computed(() => (detail.value ? detail.value.status === 'open' : false));

/**
 * Report a failure where the administrator can actually see it.
 *
 * The banner lives at the top of a page that scrolls well past a screen; without this, a refused
 * save looked like a no-op and the typed values were lost on the reload that followed.
 */
function fail(e) {
  error.value = (e && e.message) || 'Something went wrong';
  info.value = '';
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { /* headless */ }
}

async function loadForms() {
  error.value = '';
  try {
    forms.value = (await api.listForms()).forms;
    if (!forms.value.length) {
      selectedId.value = null;
      detail.value = null;
      return;
    }
    if (selectedId.value === null || !forms.value.some((f) => f.id === selectedId.value)) {
      selectedId.value = forms.value[0].id;
    }
    await loadDetail();
  } catch (e) {
    error.value = e.message;
  }
}

async function loadDetail() {
  if (selectedId.value === null) return;
  try {
    detail.value = await api.adminDetail(selectedId.value);
    live.value = null;
    editing.value = {
      title: detail.value.title,
      note: detail.value.note,
      opensAt: toLocalInput(detail.value.opensAt),
      closesAt: toLocalInput(detail.value.closesAt),
    };
  } catch (e) {
    error.value = e.message;
  }
}

async function loadAudit() {
  try {
    auditEntries.value = (await api.audit(60)).entries;
  } catch (e) {
    error.value = e.message;
  }
}

function pick(form) {
  selectedId.value = form.id;
  info.value = '';
  error.value = '';
  loadDetail();
}

function startCreate() {
  creating.value = { title: '', note: '', ...defaultWindow() };
}

async function createForm() {
  busy.value = true;
  error.value = '';
  info.value = '';
  try {
    const out = await api.createForm({
      title: creating.value.title,
      note: creating.value.note,
      opensAt: fromLocalInput(creating.value.opensAt),
      closesAt: fromLocalInput(creating.value.closesAt),
    });
    creating.value = null;
    info.value = `Form #${out.id} created as a draft. Add at least two options before opening it.`;
    selectedId.value = out.id;
    await loadForms();
    await loadAudit();
  } catch (e) {
    fail(e);
  } finally {
    busy.value = false;
  }
}

async function saveForm() {
  busy.value = true;
  error.value = '';
  info.value = '';
  try {
    detail.value = await api.updateForm(detail.value.id, {
      title: editing.value.title,
      note: editing.value.note,
      opensAt: fromLocalInput(editing.value.opensAt),
      closesAt: fromLocalInput(editing.value.closesAt),
    });
    info.value = 'Saved. The countdown on the voting screen will follow this window.';
    await loadForms();
    await loadAudit();
  } catch (e) {
    fail(e);
    await loadDetail();
  } finally {
    busy.value = false;
  }
}

async function addOption() {
  busy.value = true;
  error.value = '';
  info.value = '';
  try {
    detail.value = await api.addOption(detail.value.id, {
      label: newOption.value.label,
      detail: newOption.value.detail,
    });
    newOption.value = { label: '', detail: '' };
    info.value = 'Option added.';
    await loadForms();
    await loadAudit();
  } catch (e) {
    fail(e);
  } finally {
    busy.value = false;
  }
}

async function removeOption(opt) {
  if (!window.confirm(`Remove the option "${opt.label}"?`)) return;
  error.value = '';
  info.value = '';
  try {
    detail.value = await api.deleteOption(opt.id);
    info.value = 'Option removed.';
    await loadForms();
    await loadAudit();
  } catch (e) {
    fail(e);
  }
}

async function openForm() {
  error.value = '';
  info.value = '';
  try {
    detail.value = await api.openForm(detail.value.id);
    info.value = 'Session opened. Ballots are accepted while the countdown is running.';
    await loadForms();
    await loadAudit();
  } catch (e) {
    fail(e);
  }
}

async function closeForm() {
  if (!window.confirm('Close this session? This cannot be undone and ballots stop immediately.')) return;
  error.value = '';
  info.value = '';
  try {
    detail.value = await api.closeForm(detail.value.id);
    info.value = 'Session closed. Results are now published.';
    await loadForms();
    await loadAudit();
  } catch (e) {
    fail(e);
  }
}

async function deleteForm() {
  if (!window.confirm('Delete this form? Only a form with no ballots can be deleted.')) return;
  error.value = '';
  info.value = '';
  try {
    await api.deleteForm(detail.value.id);
    info.value = 'Form deleted.';
    selectedId.value = null;
    await loadForms();
    await loadAudit();
  } catch (e) {
    fail(e);
  }
}

async function loadLive() {
  error.value = '';
  try {
    live.value = await api.live(detail.value.id);
  } catch (e) {
    fail(e);
  }
}

watch(selectedId, () => { live.value = null; });
onMounted(async () => { await loadForms(); await loadAudit(); });
</script>

<template>
  <div v-if="error" class="note err">{{ error }}</div>
  <div v-if="info" class="note ok">{{ info }}</div>

  <div class="card">
    <div class="spread" style="margin-bottom: 12px;">
      <h2 style="margin: 0;">Forms</h2>
      <div class="row" style="flex: 0;">
        <button class="ghost small" @click="startCreate">New form</button>
        <button class="ghost small" @click="loadForms">Refresh</button>
      </div>
    </div>

    <div v-if="creating" class="card tight" style="background: #f7f9fc; margin-bottom: 14px;">
      <h3 style="margin-bottom: 10px;">New form</h3>
      <div class="field">
        <label for="new-title">Title</label>
        <input id="new-title" v-model="creating.title" placeholder="e.g. Student Union President 2027" />
      </div>
      <div class="field">
        <label for="new-note">Note (optional)</label>
        <input id="new-note" v-model="creating.note" />
      </div>
      <div class="row">
        <div class="field">
          <label for="new-opens">Opens</label>
          <input id="new-opens" v-model="creating.opensAt" type="datetime-local" />
        </div>
        <div class="field">
          <label for="new-closes">Closes</label>
          <input id="new-closes" v-model="creating.closesAt" type="datetime-local" />
        </div>
      </div>
      <div class="row" style="flex: 0;">
        <button :disabled="busy || creating.title.length < 3" @click="createForm">Create draft</button>
        <button class="ghost" @click="creating = null">Cancel</button>
      </div>
    </div>

    <div v-if="!forms.length" class="empty">No forms yet.</div>
    <div v-else class="stack">
      <button
        v-for="form in forms" :key="form.id"
        type="button"
        class="choice" :class="{ on: form.id === selectedId }"
        :aria-pressed="form.id === selectedId ? 'true' : 'false'"
        @click="pick(form)"
      >
        <span style="flex: 1;">
          <span class="label" style="display: block;">{{ form.title }}</span>
          <span class="detail">{{ formatWindow(form.opensAt, form.closesAt) }}</span>
        </span>
        <span class="badge" :class="form.status === 'open' ? 'open' : form.status === 'closed' ? 'closed' : 'draft'">
          {{ form.status }}
        </span>
      </button>
    </div>
  </div>

  <template v-if="detail">
    <div class="card">
      <div class="spread" style="margin-bottom: 4px;">
        <h2 style="margin: 0;">#{{ detail.id }} · {{ detail.title }}</h2>
        <span class="badge" :class="isOpen ? 'open' : detail.status === 'closed' ? 'closed' : 'draft'">
          {{ detail.status }}
        </span>
      </div>
      <p class="muted" style="margin-bottom: 16px;">
        {{ formatWindow(detail.opensAt, detail.closesAt) }} ·
        {{ detail.votersVoted }} of {{ detail.votersOnRoll }} have voted ·
        {{ detail.ballots }} ballot(s) recorded ·
        invariant {{ detail.invariantHolds ? 'holds' : 'BROKEN' }}
      </p>

      <template v-if="detail.status !== 'closed'">
        <h3 style="margin: 16px 0 10px;">Countdown window</h3>
        <div class="row">
          <div class="field">
            <label for="edit-opens">Opens</label>
            <input id="edit-opens" v-model="editing.opensAt" type="datetime-local" />
          </div>
          <div class="field">
            <label for="edit-closes">Closes</label>
            <input id="edit-closes" v-model="editing.closesAt" type="datetime-local" />
          </div>
        </div>
        <div class="field">
          <label for="edit-title">Title</label>
          <input id="edit-title" v-model="editing.title" />
        </div>
        <div class="field">
          <label for="edit-note">Note</label>
          <input id="edit-note" v-model="editing.note" />
        </div>
        <p v-if="isOpen" class="muted" style="margin-bottom: 12px;">
          This form is live. The server refuses any window change that would stop it accepting
          ballots — close the session instead.
        </p>
        <button :disabled="busy" @click="saveForm">Save changes</button>
      </template>
      <p v-else class="muted">
        This session is closed. The window and options are frozen so the published result keeps
        describing the question that was actually asked.
      </p>

      <div class="row" style="margin-top: 16px; flex: 0;">
        <button v-if="detail.status === 'draft'" :disabled="busy" @click="openForm">Open session</button>
        <button v-if="detail.status === 'open'" class="ghost" :disabled="busy" @click="closeForm">Close session</button>
        <button class="danger small" @click="deleteForm">Delete form</button>
      </div>
    </div>

    <div class="card">
      <h2>Options</h2>
      <table v-if="detail.options.length">
        <thead>
          <tr><th>Label</th><th>Detail</th><th style="width: 90px;"></th></tr>
        </thead>
        <tbody>
          <tr v-for="opt in detail.options" :key="opt.id">
            <td>{{ opt.label }}</td>
            <td class="muted">{{ opt.detail || '—' }}</td>
            <td>
              <button v-if="draft" class="danger small" @click="removeOption(opt)">Remove</button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="muted">No options yet.</p>

      <div v-if="draft" class="row" style="margin-top: 14px; align-items: flex-end;">
        <div class="field" style="margin: 0;">
          <label for="opt-label">New option</label>
          <input id="opt-label" v-model="newOption.label" placeholder="Label" />
        </div>
        <div class="field" style="margin: 0;">
          <label for="opt-detail">Detail (optional)</label>
          <input id="opt-detail" v-model="newOption.detail" />
        </div>
        <button :disabled="busy || newOption.label.length < 2" @click="addOption">Add</button>
      </div>
      <p v-else class="muted" style="margin-top: 12px;">
        Options are frozen once the session opens: changing the choice list would change the
        meaning of votes already cast.
      </p>
    </div>

    <div class="card">
      <div class="spread" style="margin-bottom: 12px;">
        <h2 style="margin: 0;">Live count</h2>
        <button class="ghost small" @click="loadLive">Read now</button>
      </div>
      <p class="muted" style="margin-bottom: 12px;">
        Live per-option counts are visible here only. Voters see nothing until the session closes.
      </p>
      <table v-if="live">
        <thead><tr><th>Option</th><th class="n" style="width: 80px;">Votes</th></tr></thead>
        <tbody>
          <tr v-for="row in live.counts" :key="row.optionId">
            <td>{{ row.label }}</td>
            <td class="n">{{ row.votes }}</td>
          </tr>
          <tr>
            <td class="muted">Total ballots</td>
            <td class="n muted">{{ live.totalBallots }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="muted">Not read yet.</p>
    </div>
  </template>

  <div class="card">
    <div class="spread" style="margin-bottom: 12px;">
      <h2 style="margin: 0;">Audit trail</h2>
      <button class="ghost small" @click="loadAudit">Refresh</button>
    </div>
    <table v-if="auditEntries.length">
      <thead><tr><th style="width: 130px;">When</th><th style="width: 110px;">Actor</th><th style="width: 150px;">Action</th><th>Detail</th></tr></thead>
      <tbody>
        <tr v-for="e in auditEntries" :key="e.id">
          <td class="muted">{{ new Date(e.at).toLocaleString('en-GB') }}</td>
          <td class="mono">{{ e.actor }}</td>
          <td class="mono">{{ e.action }}</td>
          <td class="muted">{{ e.detail }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else class="muted">No audit entries yet.</p>
  </div>
</template>
