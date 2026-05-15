<template>
  <div class="flex flex-col items-center justify-center min-h-[60vh] text-center">
    <!-- Parent todo title (for big tasks showing subtask) -->
    <p class="text-sm text-stone-400 mb-2" v-if="item.todoType === 'big' && item.todoTitle">
      {{ item.todoTitle }}
    </p>

    <!-- Task label -->
    <div class="max-w-md">
      <h2 class="text-2xl font-semibold text-primary leading-snug text-center">
        {{ parseLabel(item.label).main }}
      </h2>
      <div v-if="parseLabel(item.label).details.length > 0" class="mt-3 space-y-1 text-left">
        <p
          v-for="(detail, i) in parseLabel(item.label).details"
          :key="i"
          class="text-sm text-stone-500 pl-2"
        >
          <span class="text-stone-400">-</span> {{ detail }}
        </p>
      </div>
    </div>

    <!-- Notes (for small tasks) -->
    <div
      v-if="item.notes && item.notes.length > 0"
      class="mt-4 w-full max-w-sm text-left"
    >
      <div class="rounded-lg border border-stone-200 bg-surface px-4 py-3 space-y-1.5">
        <div
          v-for="(note, index) in item.notes"
          :key="index"
          class="flex items-start gap-2 text-sm text-stone-500"
          :class="isSubNote(note) ? 'pl-6' : ''"
        >
          <span class="text-stone-400 mt-0.5">{{ isSubNote(note) ? '-' : '•' }}</span>
          <span>{{ cleanNote(note) }}</span>
        </div>
      </div>
    </div>

    <!-- Action buttons -->
    <div class="mt-16 flex flex-col items-center gap-3">
      <button
        @click="$emit('done')"
        class="rounded-lg bg-accent px-8 py-2.5 text-sm font-medium text-white
               hover:opacity-90 transition-opacity"
      >
        Done
      </button>
      <button
        @click="$emit('reschedule')"
        class="text-sm text-stone-400 underline underline-offset-2 hover:text-stone-600 transition-colors"
      >
        Reschedule
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ScheduleItem } from "~/composables/useSchedule";

defineProps<{
  item: ScheduleItem;
}>();

defineEmits<{
  done: [];
  reschedule: [];
}>();

function isSubNote(note: string): boolean {
  return note.startsWith("\t");
}

function cleanNote(note: string): string {
  return note.replace(/^\t/, "");
}

function parseLabel(label: string): { main: string; details: string[] } {
  const parts = label.split(/\s+--\s+|\s+—\s+/);
  const main = parts[0]!.trim();
  const details = parts.slice(1).map((p) => p.trim()).filter(Boolean);
  return { main, details };
}
</script>
