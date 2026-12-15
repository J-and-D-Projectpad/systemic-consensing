<template>
  <div class="space-y-6">
    <!-- Session Management -->
    <div class="bg-white rounded-lg p-4 shadow-sm">
      <h3 class="text-sm font-semibold text-gray-900 mb-3">Session Management</h3>

      <div class="grid grid-cols-3 gap-1 mb-3">
        <button
          @click="sessionMode = 'join'"
          :disabled="!configLoaded"
          :title="sessionMode === 'join' ? 'Join Session (current)' : 'Join Session'"
          :class="[
            'px-2 py-2 text-xs font-medium rounded transition-colors disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed',
            sessionMode === 'join'
              ? 'bg-blue-100 text-blue-700 border border-blue-300'
              : 'bg-gray-100 text-gray-700 border border-gray-300'
          ]"
        >
          Join
        </button>
        <button
          @click="sessionMode = 'create'"
          :disabled="!configLoaded"
          :title="sessionMode === 'create' ? 'Create Session (current)' : 'Create Session'"
          :class="[
            'px-2 py-2 text-xs font-medium rounded transition-colors disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed',
            sessionMode === 'create'
              ? 'bg-green-100 text-green-700 border border-green-300'
              : 'bg-gray-100 text-gray-700 border border-gray-300'
          ]"
        >
          Create
        </button>
        <button
          @click="sessionMode = 'import'"
          :disabled="!configLoaded"
          :title="sessionMode === 'import' ? 'Import Session (current)' : 'Import Session'"
          :class="[
            'px-2 py-2 text-xs font-medium rounded transition-colors disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed',
            sessionMode === 'import'
              ? 'bg-purple-100 text-purple-700 border border-purple-300'
              : 'bg-gray-100 text-gray-700 border border-gray-300'
          ]"
        >
          Import
        </button>
      </div>

      <!-- Join Session Form -->
      <div v-if="sessionMode === 'join'" class="space-y-2">
        <label class="block text-xs font-medium text-gray-700">Session ID</label>
        <input
          type="text"
          placeholder="Enter Session ID"
          v-model="joinSessionId"
          class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          @click="join"
          :disabled="!configLoaded"
          class="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
          title="Join Session"
        >
          Join Session
        </button>

        <div v-if="sessions.length > 0" class="pt-2">
          <label class="block text-xs font-medium text-gray-700 mb-1">Available Sessions:</label>
          <div class="space-y-1 max-h-40 overflow-y-auto">
            <button
              v-for="s in sessions"
              :key="s._id"
              @click="joinSessionById(s._id)"
              :disabled="!configLoaded"
              :title="s.question"
              class="w-full text-left px-3 py-2 text-xs bg-gray-50 hover:bg-blue-50 disabled:bg-gray-100 disabled:text-gray-400 rounded border border-gray-200 transition-colors"
            >
              <div class="font-medium text-gray-900">{{ s.question }}</div>
              <div class="text-gray-500">
                {{ s._id.slice(0, 8) }}… · {{ s.options.length }} options
              </div>
            </button>
          </div>
        </div>
      </div>

      <!-- Import via Data Import Template (DIT) -->
      <div v-if="sessionMode === 'import'" class="space-y-2">
        <div
          v-if="!configLoaded"
          class="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2"
        >
          Import is disabled until this tool's configuration has been loaded.
        </div>
        <div v-else-if="ditLoading" class="text-xs text-gray-500">
          Loading Data Import Templates…
        </div>
        <div
          v-else-if="ditError"
          class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2"
        >
          {{ ditError }}
        </div>
        <div v-else class="space-y-2">
          <p class="text-xs text-gray-600">
            Only imports defined by the Toolchain Dashboard (Data Import Templates) are available.
          </p>
          <button
            v-for="imp in ditImports"
            :key="imp.id"
            @click="$emit('create-from-dit', imp)"
            :disabled="importBusy"
            class="w-full text-left px-3 py-2 text-xs bg-purple-50 hover:bg-purple-100 disabled:bg-gray-100 disabled:text-gray-400 rounded border border-purple-200 transition-colors"
            :title="`Import options from ${imp.sourceToolName}`"
          >
            <div class="font-medium text-purple-900">{{ imp.templateName }}</div>
            <div class="text-gray-600">from {{ imp.sourceToolName }} · {{ imp.structureName }}</div>
          </button>
        </div>
      </div>

      <!-- Create Session Form -->
      <div v-if="sessionMode === 'create'" class="space-y-2">
        <button
          @click="showCreateForm = !showCreateForm"
          :disabled="!configLoaded"
          class="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
          :title="showCreateForm ? 'Cancel' : 'Create Session'"
        >
          {{ showCreateForm ? 'Cancel' : 'Create Session' }}
        </button>

        <div v-if="showCreateForm" class="space-y-3 pt-2 border-t border-gray-200">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Question</label>
            <textarea
              v-model="newSession.question"
              placeholder="What are we deciding on?"
              class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="2"
            ></textarea>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1"
              >Options (one per line)</label
            >
            <textarea
              v-model="newSession.optionsText"
              placeholder="Option 1&#10;Option 2&#10;Option 3"
              class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="4"
            ></textarea>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Duration (hours)</label>
            <input
              type="number"
              v-model.number="newSession.hours"
              min="1"
              max="168"
              class="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            @click="create"
            :disabled="!canCreateSession || !configLoaded"
            class="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
            title="Create & Start"
          >
            Create & Start
          </button>
        </div>
      </div>
    </div>

    <!-- Session Info -->
    <div v-if="currentSession" class="bg-white rounded-lg p-4 shadow-sm">
      <h3 class="text-sm font-semibold text-gray-900 mb-3">Current Session</h3>
      <div class="space-y-2 text-xs">
        <div class="flex justify-between">
          <span class="text-gray-600">Session ID:</span>
          <span class="font-mono text-gray-900">{{ currentSession._id?.slice(0, 8) }}...</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Participants:</span>
          <span class="font-semibold text-gray-900">{{ participantCount }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Voted:</span>
          <span class="font-semibold text-gray-900">{{ votedCount }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Time Left:</span>
          <span class="font-semibold text-blue-600">{{ timeRemaining }}</span>
        </div>
      </div>
    </div>

    <!-- Export Options -->
    <div
      v-if="currentSession && hasVoted && sortedResults.length > 0"
      class="bg-white rounded-lg p-4 shadow-sm"
    >
      <h3 class="text-sm font-semibold text-gray-900 mb-3">Export Results</h3>
      <div class="grid grid-cols-2 gap-2">
        <button
          @click="$emit('export', 'csv')"
          class="px-3 py-2 text-xs font-medium bg-green-100 text-green-700 border border-green-300 rounded hover:bg-green-200 transition-colors"
          title="Export CSV"
        >
          📊 CSV
        </button>
        <button
          @click="$emit('export', 'json')"
          class="px-3 py-2 text-xs font-medium bg-blue-100 text-blue-700 border border-blue-300 rounded hover:bg-blue-200 transition-colors"
          title="Export JSON"
        >
          📋 JSON
        </button>
        <button
          @click="$emit('export', 'markdown')"
          class="px-3 py-2 text-xs font-medium bg-purple-100 text-purple-700 border border-purple-300 rounded hover:bg-purple-200 transition-colors"
          title="Export Markdown"
        >
          📝 Markdown
        </button>
        <button
          @click="$emit('export', 'excel')"
          class="px-3 py-2 text-xs font-medium bg-orange-100 text-orange-700 border border-orange-300 rounded hover:bg-orange-200 transition-colors"
          title="Export Excel"
        >
          📈 Excel
        </button>
      </div>
    </div>

    <div class="bg-blue-50 rounded-lg p-4">
      <h4 class="text-sm font-semibold text-blue-900 mb-2">How it works:</h4>
      <ol class="text-xs text-blue-800 space-y-1">
        <li>1. Rate your resistance (0-10) to each option</li>
        <li>2. 0 = No resistance, 10 = Strong opposition</li>
        <li>3. Option with lowest total wins</li>
        <li>4. Results visible after voting</li>
      </ol>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

defineProps({
  userName: { type: String, default: '' },
  sessions: { type: Array, default: () => [] },
  currentSession: { type: Object, default: null },
  participantCount: { type: Number, default: 0 },
  votedCount: { type: Number, default: 0 },
  timeRemaining: { type: String, default: '' },
  hasVoted: { type: Boolean, default: false },
  sortedResults: { type: Array, default: () => [] },
  configLoaded: { type: Boolean, default: false },
  ditImports: { type: Array, default: () => [] },
  ditLoading: { type: Boolean, default: false },
  ditError: { type: String, default: '' },
  importBusy: { type: Boolean, default: false }
})

const emit = defineEmits(['join', 'create', 'create-from-dit', 'export'])

const sessionMode = ref('join')
const joinSessionId = ref('')
const showCreateForm = ref(false)

const newSession = ref({
  question: '',
  optionsText: '',
  hours: 24
})

const canCreateSession = computed(() => {
  return (
    newSession.value.question.trim() &&
    newSession.value.optionsText.trim() &&
    newSession.value.optionsText.split('\n').filter((o) => o.trim()).length >= 2
  )
})

function join() {
  if (!joinSessionId.value.trim()) return
  emit('join', joinSessionId.value.trim())
}

function joinSessionById(id) {
  emit('join', id)
}

function create() {
  if (!canCreateSession.value) return
  const options = newSession.value.optionsText
    .split('\n')
    .map((o) => o.trim())
    .filter((o) => o.length > 0)
  emit('create', {
    question: newSession.value.question.trim(),
    options,
    endTime: new Date(Date.now() + (newSession.value.hours || 24) * 60 * 60 * 1000).toISOString()
  })
  newSession.value = { question: '', optionsText: '', hours: 24 }
  showCreateForm.value = false
  sessionMode.value = 'join'
}
</script>
