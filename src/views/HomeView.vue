<template>
  <div class="space-y-6">
    <div class="text-center">
      <h2 class="text-3xl font-bold text-gray-900">Systemic Consensus Tool</h2>
      <p class="mt-2 text-gray-600">Entscheidungen durch minimalen Widerstand treffen</p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
      <div class="card">
        <h3 class="text-lg font-semibold mb-4">Neue Session erstellen</h3>
        <p class="text-gray-600 mb-4">Erstellen Sie eine neue Abstimmung fÃ¼r Ihr Team.</p>
        <button class="btn-primary w-full">Session erstellen</button>
      </div>

      <div class="card">
        <h3 class="text-lg font-semibold mb-4">Bestehender Session beitreten</h3>
        <p class="text-gray-600 mb-4">Treten Sie einer laufenden Abstimmung bei.</p>
        <input
          type="text"
          placeholder="Session ID eingeben"
          class="w-full p-2 border rounded mb-4"
        />
        <button class="btn-secondary w-full">Beitreten</button>
      </div>
    </div>
  </div>
</template>

<script setup>
// Home Logic hier
</script>
