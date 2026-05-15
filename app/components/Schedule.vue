<template>
  <div class="space-y-1">
    <h3 class="text-sm font-medium text-stone-400 mb-3">Today's flow</h3>
    <div
      v-for="(item, index) in items"
      :key="`${item.type}-${item.id}`"
      class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors"
      :class="{
        'bg-accent/5 border border-accent/20': index === currentIndex && item.type === 'subtask',
        'text-stone-300 line-through': item.status === 'completed',
        'text-stone-300': item.status === 'rescheduled',
        'text-primary': item.status !== 'completed' && item.status !== 'rescheduled',
        'bg-surface border border-stone-200 italic text-stone-500': item.type === 'fixed_block',
      }"
    >
      <!-- Status indicator -->
      <span
        v-if="item.type === 'subtask'"
        class="flex-shrink-0 h-2 w-2 rounded-full"
        :class="{
          'bg-accent': index === currentIndex,
          'bg-green-400': item.status === 'completed',
          'bg-stone-300': item.status === 'rescheduled',
          'bg-stone-200': item.status === 'pending' && index !== currentIndex,
        }"
      />
      <span v-else class="flex-shrink-0 text-stone-400">-</span>

      <span class="truncate">{{ item.label }}</span>
    </div>

    <p
      v-if="items.length === 0"
      class="text-sm text-stone-400 text-center py-8"
    >
      No tasks scheduled for today. Add a to-do above to get started.
    </p>
  </div>
</template>

<script setup lang="ts">
import type { ScheduleItem } from "~/composables/useSchedule";

defineProps<{
  items: readonly ScheduleItem[];
  currentIndex: number;
}>();
</script>
