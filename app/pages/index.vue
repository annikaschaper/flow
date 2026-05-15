<template>
  <div class="space-y-8">
    <!-- View: Input & Chat -->
    <template v-if="view === 'input'">
      <!-- Start my day button -->
      <button
        @click="startFocus"
        class="w-full rounded-xl bg-primary px-6 py-4 text-base font-semibold
               text-white hover:opacity-90 transition-opacity"
      >
        Start my day
      </button>

      <!-- Step 1: Task type + title -->
      <TaskInput
        v-if="inputStep === 'title'"
        :disabled="false"
        @submit="handleTaskTitle"
      />

      <!-- Step 2: Notes (bullet points) -->
      <div v-if="inputStep === 'notes'">
        <div class="mb-2 flex items-center justify-between">
          <p class="text-sm font-medium text-primary">
            {{ pendingTaskType === 'big' ? pendingTaskTitle.toUpperCase() : pendingTaskTitle }}
          </p>
          <button
            @click="resetInput"
            class="text-xs text-stone-400 hover:text-stone-600 transition-colors"
          >
            Cancel
          </button>
        </div>
        <NotesInput @done="handleNotesDone" />
      </div>

      <!-- Step 3: AI chat (enrichment / subtask creation) -->
      <template v-if="inputStep === 'chat'">
        <div class="mb-2 flex items-center justify-between">
          <p class="text-sm font-medium text-primary">
            {{ pendingTaskType === 'big' ? pendingTaskTitle.toUpperCase() : pendingTaskTitle }}
          </p>
          <button
            @click="resetInput"
            class="text-xs text-stone-400 hover:text-stone-600 transition-colors"
          >
            Cancel
          </button>
        </div>

        <div v-if="chat.messages.length === 0" class="text-sm text-stone-400 py-4 text-center">
          Thinking...
        </div>

        <AiChat
          v-if="chat.messages.length > 0"
          :messages="chat.messages"
          :is-loading="chat.status === 'streaming'"
        />

        <!-- Answered questions stacked above, current question in input -->
        <div v-if="chat.messages.length > 0" class="space-y-1.5">
          <div
            v-for="(qa, idx) in answeredQuestions"
            :key="idx"
            class="text-sm text-stone-500"
          >
            <span class="text-stone-400">{{ idx + 1 }}.</span> {{ qa.question }}
            <span class="text-primary font-medium">{{ qa.answer ? qa.answer : '(skipped)' }}</span>
          </div>

          <form @submit.prevent="handleAnswerSubmit" class="flex gap-2">
            <div class="flex-1 flex items-center gap-1.5">
              <div v-if="pendingQuestions.length > 0" class="flex items-center gap-1 text-sm text-stone-400 flex-shrink-0">
                <span>{{ currentQuestionIndex + 1 }}.</span>
                <span class="truncate max-w-[200px]">{{ currentQuestion }}</span>
              </div>
              <input
                ref="replyInputEl"
                v-model="replyInput"
                type="text"
                :placeholder="chat.status === 'streaming' ? 'Your answer...' : (pendingQuestions.length > 0 ? 'Answer or Enter to skip...' : 'Your answer...')"
                class="flex-1 rounded-lg border border-stone-200 bg-surface px-4 py-2.5
                       text-sm text-primary placeholder:text-stone-400 focus:border-accent
                       focus:outline-none focus:ring-1 focus:ring-accent transition-colors"
              />
            </div>
            <button
              v-if="pendingQuestions.length === 0"
              type="submit"
              class="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white
                     transition-opacity hover:opacity-90"
            >
              Send
            </button>
          </form>
        </div>
      </template>

      <!-- Todos dropdown -->
      <div v-if="activeTodos.length > 0" class="space-y-2">
        <button
          @click="todosExpanded = !todosExpanded"
          class="flex items-center justify-between w-full rounded-lg bg-surface border border-stone-200 px-4 py-3 hover:bg-stone-50 transition-colors"
        >
          <div class="flex items-center gap-3">
            <svg
              xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"
              class="w-5 h-5 text-accent transition-transform"
              :class="{ 'rotate-90': todosExpanded }"
            >
              <path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z" clip-rule="evenodd" />
            </svg>
            <span class="text-sm font-semibold text-primary">To-dos</span>
          </div>
        </button>
        <div v-if="todosExpanded" class="space-y-1.5 pl-2">
          <div
            v-for="todo in activeTodos"
            :key="todo.id"
          >
            <div class="rounded-lg border border-stone-100 bg-surface px-4 py-3">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <button
                    v-if="todo.taskType === 'big' && todo.subtasks.length > 0"
                    @click="toggleTodoExpand(todo.id)"
                    class="flex-shrink-0"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"
                      class="w-4 h-4 text-stone-400 transition-transform"
                      :class="{ 'rotate-90': expandedTodoIds.has(todo.id) }"
                    >
                      <path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z" clip-rule="evenodd" />
                    </svg>
                  </button>
                  <span v-else-if="todo.taskType === 'small'" class="w-4 flex-shrink-0"></span>
                  <p class="text-sm font-medium text-primary truncate">{{ todo.title }}</p>
                </div>
                <div class="flex items-center gap-2 flex-shrink-0">
                  <span v-if="todo.subtasks.length > 0" class="text-xs text-stone-400">
                    {{ todo.subtasks.filter(s => s.status === 'completed').length }}/{{ todo.subtasks.length }}
                  </span>
                  <button
                    @click="handleDeleteTodo(todo.id)"
                    class="text-stone-300 hover:text-red-500 transition-colors p-0.5"
                    title="Remove task"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4">
                      <path fill-rule="evenodd" d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" clip-rule="evenodd" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            <div v-if="todo.taskType === 'big' && expandedTodoIds.has(todo.id) && todo.subtasks.length > 0" class="pl-4 pt-1 space-y-1">
              <div
                v-for="subtask in todo.subtasks"
                :key="subtask.id"
                class="px-3 py-2 rounded-md border border-stone-100 bg-white"
                :class="subtask.status === 'completed' ? 'opacity-50' : ''"
              >
                <div class="min-w-0">
                    <p
                      class="text-xs font-medium text-black"
                      :class="subtask.status === 'completed' ? 'line-through text-stone-400' : ''"
                    >{{ parseSubtaskTitle(subtask.title).main }}</p>
                    <div v-if="parseSubtaskTitle(subtask.title).details.length > 0" class="mt-1 space-y-0.5">
                      <p
                        v-for="(detail, di) in parseSubtaskTitle(subtask.title).details"
                        :key="di"
                        class="text-xs text-stone-400 pl-4"
                      >- {{ detail }}</p>
                    </div>
                  </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Fixed blocks manager -->
      <div class="pt-4 border-t border-stone-200">
        <FixedBlockManager @updated="loadSchedule()" />
      </div>

      <!-- Completed todos list -->
      <div v-if="completedTodos.length > 0" class="pt-4 border-t border-stone-200">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-medium text-stone-400">Done today</h3>
          <button
            @click="handleClearDone"
            class="text-xs text-stone-400 hover:text-stone-600 transition-colors"
          >
            Clear completed
          </button>
        </div>
        <div class="space-y-1.5">
          <div
            v-for="todo in completedTodos"
            :key="todo.id"
            class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone-400"
          >
            <button
              @click="handleUndoDone(todo.id)"
              class="flex-shrink-0"
              title="Undo"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"
                class="w-4 h-4 text-green-400 hover:text-stone-400 transition-colors">
                <path fill-rule="evenodd"
                  d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                  clip-rule="evenodd" />
              </svg>
            </button>
            <span class="line-through">{{ todo.title }}</span>
          </div>
        </div>
      </div>
    </template>

    <!-- View: Focus Mode -->
    <template v-if="view === 'focus'">
      <button
        @click="view = 'input'"
        class="text-sm text-stone-400 hover:text-stone-600 transition-colors"
      >
        &larr; Back to overview
      </button>

      <!-- Active task -->
      <FocusView
        v-if="currentItem"
        :item="currentItem"
        @done="handleDone"
        @reschedule="openReschedule"
      />

      <!-- All done screen -->
      <div
        v-else-if="allDone"
        class="flex flex-col items-center justify-center min-h-[50vh] text-center relative overflow-hidden"
      >
        <!-- Confetti -->
        <div class="confetti-container absolute inset-0 pointer-events-none">
          <div v-for="i in 40" :key="i" class="confetti-piece" :style="confettiStyle(i)" />
        </div>

        <!-- Smiling sloth face -->
        <svg viewBox="0 0 120 80" class="w-48 h-32 mb-4" xmlns="http://www.w3.org/2000/svg">
          <circle cx="60" cy="38" r="22" fill="#c4a882" />
          <ellipse cx="60" cy="42" rx="16" ry="14" fill="#e8dcc8" />
          <ellipse cx="50" cy="36" rx="8" ry="6" fill="#8b7355" />
          <ellipse cx="70" cy="36" rx="8" ry="6" fill="#8b7355" />
          <path d="M47 36 Q50 32 53 36" stroke="#3d2e1a" stroke-width="2" fill="none" stroke-linecap="round" />
          <path d="M67 36 Q70 32 73 36" stroke="#3d2e1a" stroke-width="2" fill="none" stroke-linecap="round" />
          <ellipse cx="60" cy="42" rx="3" ry="2.5" fill="#3d2e1a" />
          <path d="M54 47 Q60 53 66 47" stroke="#3d2e1a" stroke-width="1.5" fill="none" stroke-linecap="round" />
        </svg>

        <h2 class="text-2xl font-semibold text-primary mb-2">All done for today</h2>
        <p class="text-stone-400 mb-8">Great work. Time to relax.</p>

        <!-- Rescheduled items prompt -->
        <div
          v-if="rescheduledItems.length > 0"
          class="w-full max-w-sm rounded-xl border border-stone-200 bg-surface p-5 text-left mb-6"
        >
          <p class="text-sm font-medium text-primary mb-3">
            {{ rescheduledItems.length }} rescheduled {{ rescheduledItems.length === 1 ? 'task' : 'tasks' }}
          </p>
          <div class="space-y-2 mb-4">
            <div
              v-for="item in rescheduledItems"
              :key="item.id"
              class="text-sm text-stone-500 flex items-center gap-2"
            >
              <span class="h-1.5 w-1.5 rounded-full bg-stone-300 flex-shrink-0" />
              {{ item.label }}
            </div>
          </div>
          <div class="flex gap-2">
            <button
              @click="doRescheduledNow"
              class="flex-1 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white
                     hover:opacity-90 transition-opacity"
            >
              Do them now
            </button>
            <div class="flex-1 relative">
              <input
                type="date"
                v-model="rescheduleDate"
                :min="tomorrowStr"
                class="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm
                       font-medium text-primary hover:bg-surface transition-colors cursor-pointer"
              />
            </div>
          </div>
          <button
            v-if="rescheduleDate"
            @click="moveRescheduledToDate"
            class="w-full rounded-lg border border-accent/30 bg-accent/5 px-3 py-2 text-sm
                   font-medium text-accent hover:bg-accent/10 transition-colors"
          >
            Move to {{ formattedRescheduleDate }}
          </button>
        </div>

        <button
          @click="view = 'input'"
          class="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium
                 text-white hover:opacity-90 transition-opacity"
        >
          Add more tasks
        </button>
      </div>

      <!-- No tasks at all -->
      <div
        v-else
        class="flex flex-col items-center justify-center min-h-[50vh] text-center"
      >
        <h2 class="text-2xl font-semibold text-primary mb-2">No tasks yet</h2>
        <p class="text-stone-400">Add some to-dos to get started.</p>
        <button
          @click="view = 'input'"
          class="mt-6 rounded-lg bg-accent px-6 py-2.5 text-sm font-medium
                 text-white hover:opacity-90 transition-opacity"
        >
          Add tasks
        </button>
      </div>
    </template>

    <!-- Timer expired overlay -->
    <TaskControls
      v-if="timer.isExpired.value && view === 'focus' && currentItem"
      :task-label="currentItem.label"
      @delay="handleDelay"
      @done="handleDone"
      @reschedule="openReschedule"
    />

    <!-- Reschedule modal -->
    <RescheduleModal
      v-if="showReschedule && activeRescheduleLabel"
      :task-label="activeRescheduleLabel"
      @confirm="handleRescheduleConfirm"
      @break-down="handleBreakDown"
      @cancel="showReschedule = false"
    />
  </div>
</template>

<script setup lang="ts">
import { Chat } from "@ai-sdk/vue";

// --- State ---
const view = ref<"input" | "focus">("input");
const inputStep = ref<"title" | "notes" | "chat">("title");
const pendingTaskTitle = ref("");
const pendingTaskType = ref<"small" | "big">("small");
const replyInput = ref("");
const replyInputEl = ref<HTMLInputElement | null>(null);

const pendingQuestions = ref<string[]>([]);
const questionAnswers = ref<{ question: string; answer: string }[]>([]);
const currentQuestionIndex = ref(0);

const answeredQuestions = computed(() =>
  questionAnswers.value.slice(0, currentQuestionIndex.value)
);

const currentQuestion = computed(() =>
  pendingQuestions.value[currentQuestionIndex.value] || ""
);

function extractQuestions(): string[] {
  const lastAssistant = [...chat.messages].reverse().find((m) => m.role === "assistant");
  if (!lastAssistant) return [];
  const text = lastAssistant.parts
    .filter((p) => p.type === "text")
    .map((p) => (p as any).text)
    .join("\n");
  const questions: string[] = [];
  const lines = text.split("\n");
  for (const line of lines) {
    const match = line.match(/^(\d+)[.)]\s+(.+)/);
    if (match) {
      questions.push(match[2]!.trim());
    }
  }
  return questions;
}

function resetQuestionState() {
  pendingQuestions.value = [];
  questionAnswers.value = [];
  currentQuestionIndex.value = 0;
}
const showReschedule = ref(false);
const activeRescheduleLabel = ref("");
const todosExpanded = ref(true);
const expandedTodoIds = ref<Set<number>>(new Set());

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const tomorrowStr = tomorrow.toISOString().split("T")[0]!;
const rescheduleDate = ref(tomorrowStr);

const formattedRescheduleDate = computed(() => {
  if (!rescheduleDate.value) return "";
  const d = new Date(rescheduleDate.value + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
});

// --- Composables ---
const timer = useTimer();
const notification = useNotification();
const {
  currentItem,
  completedItems,
  rescheduledItems,
  allDone,
  recentTodos,
  activeTodos,
  completedTodos,
  loadSchedule,
  advanceToNext,
  markCurrentCompleted,
  markCurrentRescheduled,
} = useSchedule();

// --- AI Chat ---
const chat = new Chat({});

function checkChatResult() {
  const lastAssistant = [...chat.messages]
    .reverse()
    .find((m) => m.role === "assistant");
  if (!lastAssistant) return;

  const hasToolResult = lastAssistant.parts.some((p) => {
    const type = p.type as string;
    return (
      (type === "tool-createSubtasks" && (p as any).result?.todoId) ||
      (type === "tool-createSmallTask" && (p as any).result?.todoId) ||
      (type === "tool-deleteTodo" && (p as any).result?.success) ||
      type === "tool-listTodos"
    );
  });

  if (hasToolResult) {
    const wasCreated = lastAssistant.parts.some((p) => {
      const type = p.type as string;
      return (
        (type === "tool-createSubtasks" && (p as any).result?.todoId) ||
        (type === "tool-createSmallTask" && (p as any).result?.todoId)
      );
    });
    loadSchedule().then(() => {
      if (wasCreated) {
        inputStep.value = "title";
        pendingTaskTitle.value = "";
        pendingTaskType.value = "small";
        chat.messages.splice(0);
        resetQuestionState();
      }
    });
  }
}

watch(
  () => chat.status,
  (newStatus) => {
    if (newStatus !== "streaming" && chat.messages.length > 0) {
      nextTick(() => {
        checkChatResult();
      });
    }
  }
);

// Watch timer expiry
watch(
  () => timer.isExpired.value,
  (expired) => {
    if (expired && currentItem.value) {
      notification.notify(
        `Time to move on from: ${currentItem.value.label}`
      );
    }
  }
);

function toggleTodoExpand(id: number) {
  if (expandedTodoIds.value.has(id)) {
    expandedTodoIds.value.delete(id);
  } else {
    expandedTodoIds.value.add(id);
  }
}

function parseSubtaskTitle(title: string): { main: string; details: string[] } {
  const parts = title.split(/\s+--\s+|\s+—\s+/);
  const main = parts[0]!.trim();
  const details = parts.slice(1).map((p) => p.trim()).filter(Boolean);
  return { main, details };
}

// --- Input flow ---
function handleTaskTitle(title: string, type: "small" | "big") {
  pendingTaskTitle.value = title;
  pendingTaskType.value = type;
  inputStep.value = "notes";
}

let chatPoll: ReturnType<typeof setInterval> | null = null;

function startChatPoll() {
  if (chatPoll) return;
  chatPoll = setInterval(async () => {
    if (chat.status !== "streaming") {
      if (chatPoll) {
        clearInterval(chatPoll);
        chatPoll = null;
      }
      if (chat.messages.length > 0) {
        const qs = extractQuestions();
        if (qs.length > 0) {
          pendingQuestions.value = qs;
          questionAnswers.value = qs.map((q) => ({ question: q, answer: "" }));
          currentQuestionIndex.value = 0;
        }
        nextTick(() => replyInputEl.value?.focus());
        checkChatResult();
      }
      return;
    }
  }, 500);
}

function handleNotesDone(notes: string[]) {
  if (notes.length === 0) {
    inputStep.value = "chat";
    chat.sendMessage({
      text: `[${pendingTaskType.value.toUpperCase()} TASK] ${pendingTaskTitle.value}\n\n[NO NOTES]`,
    });
  } else {
    inputStep.value = "chat";
    const notesText = notes.map((n) => n.startsWith("\t") ? `    - ${n.slice(1)}` : `• ${n}`).join("\n");
    chat.sendMessage({
      text: `[${pendingTaskType.value.toUpperCase()} TASK] ${pendingTaskTitle.value}\n\nNotes:\n${notesText}`,
    });
  }
  startChatPoll();
}

function handleAnswerSubmit() {
  const value = replyInput.value.trim();

  if (pendingQuestions.value.length > 0 && currentQuestionIndex.value < pendingQuestions.value.length) {
    questionAnswers.value[currentQuestionIndex.value]!.answer = value;
    currentQuestionIndex.value++;
    replyInput.value = "";

    if (currentQuestionIndex.value >= pendingQuestions.value.length) {
      const formatted = questionAnswers.value
        .map((qa, i) => `${i + 1}. ${qa.answer || "(skipped)"}`)
        .join("\n");
      sendReply(formatted);
      resetQuestionState();
    }
    return;
  }

  replyInput.value = "";
  if (!value) return;
  sendReply(value);
}

function sendReply(text: string) {
  if (chat.status === "streaming") {
    chat.stop();
    const lastUserMsg = [...chat.messages].reverse().find((m) => m.role === "user");
    const lastUserText = lastUserMsg?.parts
      ?.filter((p) => p.type === "text")
      .map((p) => (p as any).text)
      .join("") || "";
    chat.messages.splice(0);
    chat.sendMessage({ text: lastUserText + "\n\n" + text });
  } else {
    chat.sendMessage({ text });
  }
  resetQuestionState();
  startChatPoll();
}

async function handleDeleteTodo(id: number) {
  await $fetch(`/api/todos/${id}`, { method: "DELETE" });
  await loadSchedule();
}

async function handleClearDone() {
  await $fetch("/api/todos/done", { method: "DELETE" });
  await loadSchedule();
}

async function handleUndoDone(todoId: number) {
  const subtaskIds = completedTodos.value
    .find((t) => t.id === todoId)
    ?.subtasks.map((s) => s.id) || [];
  for (const sid of subtaskIds) {
    await $fetch(`/api/subtasks/${sid}`, {
      method: "PATCH",
      body: { status: "pending" },
    });
  }
  await loadSchedule();
}

function resetInput() {
  inputStep.value = "title";
  pendingTaskTitle.value = "";
  pendingTaskType.value = "small";
  chat.messages.splice(0);
  resetQuestionState();
  if (chatPoll) {
    clearInterval(chatPoll);
    chatPoll = null;
  }
}

async function startFocus() {
  await loadSchedule();
  view.value = "focus";
  if (currentItem.value) {
    startCurrentTask();
  }
}

function startCurrentTask() {
  const item = currentItem.value;
  if (item && item.type === "subtask") {
    timer.start(item.estimatedMinutes || 15);
    $fetch(`/api/subtasks/${item.id}`, {
      method: "PATCH",
      body: { status: "in_progress" },
    });
  }
}

async function handleDone() {
  const item = currentItem.value;
  if (!item || item.type !== "subtask") return;

  await $fetch(`/api/subtasks/${item.id}`, {
    method: "PATCH",
    body: { status: "completed" },
  });
  markCurrentCompleted();

  timer.reset();
  notification.dismiss();
  showReschedule.value = false;

  const hasNext = advanceToNext();
  if (hasNext) {
    startCurrentTask();
  }
}

function handleDelay() {
  timer.delay(10);
  notification.dismiss();
}

async function handleRescheduleConfirm(
  reason: "low_motivation" | "not_able_to_complete"
) {
  const item = currentItem.value;
  if (item && item.type === "subtask") {
    const daysAhead = Math.floor(Math.random() * 3) + 1;
    const rescheduleDate = new Date();
    rescheduleDate.setDate(rescheduleDate.getDate() + daysAhead);
    const dateStr = rescheduleDate.toISOString().split("T")[0];

    await $fetch(`/api/subtasks/${item.id}`, {
      method: "PATCH",
      body: {
        status: "rescheduled",
        rescheduleReason: reason,
        rescheduledTo: dateStr,
      },
    });
    markCurrentRescheduled();
  }

  timer.reset();
  notification.dismiss();
  showReschedule.value = false;
  activeRescheduleLabel.value = "";

  const hasNext = advanceToNext();
  if (hasNext) {
    startCurrentTask();
  }
}

function openReschedule() {
  activeRescheduleLabel.value = currentItem.value?.label || "";
  showReschedule.value = true;
}

function handleBreakDown() {
  showReschedule.value = false;
  const label = activeRescheduleLabel.value;
  if (label) {
    view.value = "input";
    inputStep.value = "chat";
    timer.reset();
    activeRescheduleLabel.value = "";
    chat.sendMessage({
      text: `The task "${label}" was too big for me. Can you break it down into smaller, more manageable steps?`,
    });
    startChatPoll();
  }
}

// Rescheduled items: do them now
async function doRescheduledNow() {
  for (const item of rescheduledItems.value) {
    await $fetch(`/api/subtasks/${item.id}`, {
      method: "PATCH",
      body: { status: "pending" },
    });
  }
  await loadSchedule();
  startCurrentTask();
}

// Rescheduled items: move to chosen date
async function moveRescheduledToDate() {
  const dateStr = rescheduleDate.value;

  for (const item of rescheduledItems.value) {
    await $fetch(`/api/subtasks/${item.id}`, {
      method: "PATCH",
      body: { rescheduledTo: dateStr },
    });
  }
  await loadSchedule();
}

// Confetti
const confettiColors = ["#3b82f6", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#ec4899"];

function confettiStyle(i: number) {
  const left = Math.random() * 100;
  const delay = Math.random() * 3;
  const duration = 2.5 + Math.random() * 2;
  const size = 4 + Math.random() * 6;
  const color = confettiColors[i % confettiColors.length];
  const rotation = Math.random() * 360;
  return {
    left: `${left}%`,
    animationDelay: `${delay}s`,
    animationDuration: `${duration}s`,
    width: `${size}px`,
    height: `${size * (0.4 + Math.random() * 0.6)}px`,
    backgroundColor: color,
    transform: `rotate(${rotation}deg)`,
  };
}

// Load schedule on mount
onMounted(() => {
  loadSchedule();
});
</script>

<style scoped>
.confetti-container {
  overflow: hidden;
}

.confetti-piece {
  position: absolute;
  top: -10px;
  border-radius: 2px;
  opacity: 0;
  animation: confetti-fall linear forwards;
}

@keyframes confetti-fall {
  0% {
    opacity: 1;
    top: -10px;
    transform: translateX(0) rotate(0deg);
  }
  25% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    top: 100%;
    transform: translateX(calc(-30px + 60px * var(--random, 0.5))) rotate(720deg);
  }
}
</style>
