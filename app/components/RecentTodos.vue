<template>
  <div v-if="todos.length > 0" class="space-y-2">
    <h3 class="text-sm font-medium text-stone-400">Recent to-dos</h3>
    <div
      v-for="todo in todos"
      :key="todo.id"
      class="rounded-lg border border-stone-200 bg-surface px-4 py-3"
    >
      <div class="flex items-center justify-between gap-2">
        <p class="text-sm font-medium text-primary truncate">{{ todo.title }}</p>
        <div class="flex items-center gap-2 flex-shrink-0">
          <span
            class="text-xs rounded-full px-2 py-0.5"
            :class="{
              'bg-accent/10 text-accent': todo.status === 'pending',
              'bg-amber-50 text-amber-600': todo.status === 'in_progress',
              'bg-green-50 text-green-600': todo.status === 'completed',
              'bg-stone-100 text-stone-500': todo.status === 'rescheduled',
            }"
          >
            {{ statusLabel(todo.status) }}
          </span>
          <button
            @click="$emit('delete', todo.id)"
            class="text-stone-300 hover:text-red-500 transition-colors p-0.5"
            title="Remove task"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4">
              <path fill-rule="evenodd" d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" clip-rule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
      <p
        v-if="todo.subtasks.length > 0"
        class="mt-1 text-xs text-stone-400"
      >
        {{ completedCount(todo.subtasks) }}/{{ todo.subtasks.length }} steps done
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Subtask {
  id: number;
  status: string;
}

interface Todo {
  id: number;
  title: string;
  status: string;
  subtasks: Subtask[];
}

defineProps<{
  todos: Todo[];
}>();

defineEmits<{
  delete: [id: number];
}>();

function statusLabel(status: string) {
  switch (status) {
    case "pending":
      return "Planned";
    case "in_progress":
      return "In progress";
    case "completed":
      return "Done";
    case "rescheduled":
      return "Rescheduled";
    default:
      return status;
  }
}

function completedCount(subtasks: Subtask[]) {
  return subtasks.filter((s) => s.status === "completed").length;
}
</script>
