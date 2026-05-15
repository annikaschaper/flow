<template>
  <div class="relative">
    <!-- Expandable history -->
    <div v-if="olderMessages.length > 0">
      <button
        @click="showHistory = !showHistory"
        class="mb-3 flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-600 transition-colors"
      >
        <span
          class="inline-block transition-transform"
          :class="showHistory ? 'rotate-90' : ''"
        >
          &#9656;
        </span>
        {{ showHistory ? "Hide" : "Show" }} earlier messages ({{ olderMessages.length }})
      </button>

      <div
        v-if="showHistory"
        class="mb-4 max-h-60 overflow-y-auto space-y-3 border-b border-stone-200 pb-4
               scrollbar-thin scrollbar-thumb-stone-300 scrollbar-track-transparent"
      >
        <div
          v-for="m in olderMessages"
          :key="m.id"
          class="flex"
          :class="m.role === 'user' ? 'justify-end' : 'justify-start'"
        >
          <div
            class="max-w-[80%] rounded-lg px-4 py-2.5 text-sm leading-relaxed opacity-60"
            :class="
              m.role === 'user'
                ? 'bg-accent text-white'
                : 'bg-surface text-primary border border-stone-200'
            "
          >
            <template v-for="(part, index) in m.parts" :key="`${m.id}-${index}`">
              <p v-if="part.type === 'text'" class="whitespace-pre-wrap">
                {{ part.text }}
              </p>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- Latest exchange (last user message + last assistant message) -->
    <div class="space-y-3">
      <div
        v-for="m in latestMessages"
        :key="m.id"
        class="flex"
        :class="m.role === 'user' ? 'justify-end' : 'justify-start'"
      >
        <div
          class="max-w-[80%] rounded-lg px-4 py-2.5 text-sm leading-relaxed"
          :class="
            m.role === 'user'
              ? 'bg-accent text-white'
              : 'bg-surface text-primary border border-stone-200'
          "
        >
          <template v-for="(part, index) in m.parts" :key="`${m.id}-${index}`">
            <p v-if="part.type === 'text'" class="whitespace-pre-wrap">
              {{ part.text }}
            </p>
            <div
              v-if="(part.type as string) === 'tool-createSubtasks' && (part as any).result"
              class="mt-2 rounded-md bg-white/10 p-2 text-xs"
            >
              <p class="font-medium mb-1">
                Planned {{ (part as any).result.subtaskCount }} steps
              </p>
            </div>
          </template>
        </div>
      </div>

      <!-- Loading indicator -->
      <div v-if="isLoading" class="flex justify-start">
        <div
          class="rounded-lg bg-surface border border-stone-200 px-4 py-2.5 text-sm text-stone-400"
        >
          <span class="inline-flex gap-1">
            <span class="animate-bounce" style="animation-delay: 0ms">.</span>
            <span class="animate-bounce" style="animation-delay: 150ms">.</span>
            <span class="animate-bounce" style="animation-delay: 300ms">.</span>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { UIMessage } from "ai";

const props = defineProps<{
  messages: UIMessage[];
  isLoading: boolean;
}>();

const showHistory = ref(false);

const visibleMessages = computed(() =>
  props.messages.filter((m) => {
    if (m.role === "user") return true;
    if (m.role === "assistant") {
      return m.parts.some(
        (p) => p.type === "text" || (p.type as string).startsWith("tool-")
      );
    }
    return false;
  })
);

// Last user message + last assistant response
const latestMessages = computed(() => {
  const all = visibleMessages.value;
  if (all.length === 0) return [];

  // Find last assistant message
  let lastAssistantIdx = -1;
  for (let i = all.length - 1; i >= 0; i--) {
    if (all[i]!.role === "assistant") {
      lastAssistantIdx = i;
      break;
    }
  }

  // Find last user message before or at that assistant message
  let lastUserIdx = -1;
  const searchUpTo = lastAssistantIdx >= 0 ? lastAssistantIdx : all.length;
  for (let i = searchUpTo - 1; i >= 0; i--) {
    if (all[i]!.role === "user") {
      lastUserIdx = i;
      break;
    }
  }

  // If no assistant yet but there's a user message (waiting for response)
  if (lastAssistantIdx === -1) {
    const lastUser = all[all.length - 1];
    return lastUser ? [lastUser] : [];
  }

  const result: UIMessage[] = [];
  if (lastUserIdx >= 0) result.push(all[lastUserIdx]!);
  result.push(all[lastAssistantIdx]!);
  return result;
});

// Everything before the latest exchange
const olderMessages = computed(() => {
  const all = visibleMessages.value;
  const latest = latestMessages.value;
  if (latest.length === 0) return [];

  const firstLatestId = latest[0]!.id;
  const cutoff = all.findIndex((m) => m.id === firstLatestId);
  return cutoff > 0 ? all.slice(0, cutoff) : [];
});
</script>
