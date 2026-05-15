interface Subtask {
  id: number;
  todoId: number;
  title: string;
  order: number;
  estimatedMinutes: number;
  status: string;
  rescheduleReason: string | null;
  rescheduledTo: string | null;
}

interface Todo {
  id: number;
  title: string;
  taskType: "small" | "big";
  notes: string[] | null;
  status: string;
  estimatedMinutes: number | null;
  createdAt: string;
  scheduledDate: string;
  subtasks: Subtask[];
}

interface FixedBlock {
  id: number;
  label: string;
  startTime: string;
  endTime: string;
  days: string[];
}

export interface ScheduleItem {
  type: "subtask" | "fixed_block";
  id: number;
  label: string;
  todoTitle?: string;
  todoType?: "small" | "big";
  notes?: string[];
  estimatedMinutes?: number;
  status?: string;
  todoId?: number;
}

export function useSchedule() {
  const schedule = ref<ScheduleItem[]>([]);
  const todosRaw = ref<Todo[]>([]);
  const currentIndex = ref(0);
  const isLoading = ref(false);

  const currentItem = computed(() => {
    const item = schedule.value[currentIndex.value];
    if (!item) return null;
    // Only return subtasks that are still actionable
    if (item.type === "subtask" && (item.status === "completed" || item.status === "rescheduled")) {
      return null;
    }
    return item;
  });

  const pendingItems = computed(() =>
    schedule.value.filter(
      (item) =>
        item.type === "subtask" &&
        (item.status === "pending" || item.status === "in_progress")
    )
  );

  const completedItems = computed(() =>
    schedule.value.filter(
      (item) => item.type === "subtask" && item.status === "completed"
    )
  );

  const rescheduledItems = computed(() =>
    schedule.value.filter(
      (item) => item.type === "subtask" && item.status === "rescheduled"
    )
  );

  const allDone = computed(() => {
    const subtasks = schedule.value.filter((item) => item.type === "subtask");
    if (subtasks.length === 0) return false;
    return subtasks.every(
      (item) => item.status === "completed" || item.status === "rescheduled"
    );
  });

  async function loadSchedule(date?: string) {
    isLoading.value = true;
    try {
      const [todosData, blocksData] = await Promise.all([
        $fetch<Todo[]>("/api/todos"),
        $fetch<FixedBlock[]>("/api/fixed-blocks"),
      ]);

      // Get current day abbreviation
      const dayNames = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
      const today = new Date().getDay();
      const todayAbbr = dayNames[today]!;

      // Filter fixed blocks for today
      const todayBlocks = blocksData.filter((b) =>
        b.days.includes(todayAbbr)
      );

      todosRaw.value = todosData;

      // Build schedule: interleave subtasks with fixed blocks by time
      const items: ScheduleItem[] = [];

      // Add all subtasks, shuffled
      const subtaskItems: ScheduleItem[] = [];
      for (const todo of todosData) {
        for (const subtask of todo.subtasks) {
          subtaskItems.push({
            type: "subtask",
            id: subtask.id,
            label: subtask.title,
            todoTitle: todo.title,
            todoType: todo.taskType,
            notes: todo.notes || undefined,
            estimatedMinutes: subtask.estimatedMinutes,
            status: subtask.status,
            todoId: todo.id,
          });
        }
      }

      // Fisher-Yates shuffle
      for (let i = subtaskItems.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [subtaskItems[i], subtaskItems[j]] = [subtaskItems[j]!, subtaskItems[i]!];
      }

      items.push(...subtaskItems);

      // Add fixed blocks (they get inserted as markers)
      for (const block of todayBlocks) {
        items.push({
          type: "fixed_block",
          id: block.id,
          label: `${block.label} (${block.startTime} - ${block.endTime})`,
        });
      }

      schedule.value = items;

      // Find the first non-completed subtask
      const firstPending = items.findIndex(
        (item) =>
          item.type === "subtask" &&
          (item.status === "pending" || item.status === "in_progress")
      );
      currentIndex.value = firstPending >= 0 ? firstPending : 0;
    } finally {
      isLoading.value = false;
    }
  }

  function advanceToNext() {
    // Find next pending subtask after current
    for (let i = currentIndex.value + 1; i < schedule.value.length; i++) {
      const item = schedule.value[i]!;
      if (
        item.type === "subtask" &&
        (item.status === "pending" || item.status === "in_progress")
      ) {
        currentIndex.value = i;
        return true;
      }
    }
    return false; // No more tasks
  }

  function markCurrentCompleted() {
    const item = schedule.value[currentIndex.value];
    if (item && item.type === "subtask") {
      item.status = "completed";
    }
  }

  function markCurrentRescheduled() {
    const item = schedule.value[currentIndex.value];
    if (item && item.type === "subtask") {
      item.status = "rescheduled";
    }
  }

  // Last 3 added todos (most recent first)
  const recentTodos = computed(() => {
    return [...todosRaw.value].reverse().slice(0, 3);
  });

  // All non-completed todos
  const activeTodos = computed(() => {
    return todosRaw.value.filter((todo) => {
      if (todo.subtasks.length === 0) return true;
      if (todo.subtasks.every((s) => s.status === "completed")) return false;
      if (todo.subtasks.every((s) => s.status === "completed" || s.status === "rescheduled")) return false;
      return true;
    });
  });

  const completedTodos = computed(() => {
    return todosRaw.value.filter((todo) => {
      if (todo.subtasks.length === 0) return false;
      return todo.subtasks.every((s) => s.status === "completed" || s.status === "rescheduled");
    });
  });

  return {
    schedule: readonly(schedule),
    currentIndex: readonly(currentIndex),
    currentItem,
    pendingItems,
    completedItems,
    rescheduledItems,
    allDone,
    recentTodos,
    activeTodos,
    completedTodos,
    isLoading: readonly(isLoading),
    loadSchedule,
    advanceToNext,
    markCurrentCompleted,
    markCurrentRescheduled,
  };
}
