<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-primary/30 backdrop-blur-sm"
  >
    <div class="bg-white rounded-xl shadow-lg p-6 mx-4 max-w-sm w-full text-center">
      <p class="text-sm text-stone-500 mb-1">Time's up for</p>
      <p class="text-lg font-semibold text-primary mb-6">{{ taskLabel }}</p>

      <div class="space-y-3">
        <button
          @click="$emit('done')"
          class="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white
                 hover:opacity-90 transition-opacity"
        >
          Done
        </button>
        <button
          @click="$emit('delay')"
          class="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm
                 font-medium text-primary hover:bg-surface transition-colors"
        >
          +10 min
        </button>
        <button
          @click="$emit('reschedule')"
          class="text-sm text-stone-400 underline underline-offset-2 hover:text-stone-600 transition-colors"
        >
          Reschedule
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  taskLabel: string;
}>();

defineEmits<{
  delay: [];
  done: [];
  reschedule: [];
}>();
</script>
