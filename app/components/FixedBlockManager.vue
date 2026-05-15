<template>
  <div>
    <button
      @click="showForm = !showForm"
      class="text-sm text-stone-400 hover:text-accent transition-colors"
    >
      {{ showForm ? "Cancel" : "+ Add fixed time block" }}
    </button>

    <form
      v-if="showForm"
      @submit.prevent="addBlock"
      class="mt-3 space-y-3 rounded-lg border border-stone-200 bg-surface p-4"
    >
      <input
        v-model="label"
        type="text"
        placeholder="Label (e.g. Lunch)"
        class="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm
               text-primary placeholder:text-stone-400 focus:border-accent focus:outline-none"
      />

      <div class="flex gap-2">
        <input
          v-model="startTime"
          type="time"
          class="flex-1 rounded-md border border-stone-200 bg-white px-3 py-2 text-sm
                 text-primary focus:border-accent focus:outline-none"
        />
        <span class="self-center text-stone-400 text-sm">to</span>
        <input
          v-model="endTime"
          type="time"
          class="flex-1 rounded-md border border-stone-200 bg-white px-3 py-2 text-sm
                 text-primary focus:border-accent focus:outline-none"
        />
      </div>

      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="day in allDays"
          :key="day.value"
          type="button"
          @click="toggleDay(day.value)"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
          :class="
            selectedDays.includes(day.value)
              ? 'bg-accent text-white'
              : 'bg-white border border-stone-200 text-stone-500 hover:border-accent'
          "
        >
          {{ day.label }}
        </button>
      </div>

      <button
        type="submit"
        :disabled="!label || !startTime || !endTime || selectedDays.length === 0"
        class="w-full rounded-md bg-accent px-3 py-2 text-sm font-medium text-white
               transition-opacity disabled:opacity-30 hover:opacity-90"
      >
        Add block
      </button>
    </form>

    <!-- Existing blocks -->
    <div v-if="blocks.length > 0" class="mt-3 space-y-1.5">
      <div
        v-for="block in blocks"
        :key="block.id"
        class="flex items-center justify-between rounded-md bg-surface px-3 py-2 text-sm"
      >
        <span class="text-primary">
          {{ block.label }}
          <span class="text-stone-400">
            {{ block.startTime }}-{{ block.endTime }}
          </span>
        </span>
        <button
          @click="removeBlock(block.id)"
          class="text-stone-400 hover:text-red-500 transition-colors text-xs"
        >
          Remove
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface FixedBlock {
  id: number;
  label: string;
  startTime: string;
  endTime: string;
  days: string[];
}

const allDays = [
  { value: "mon", label: "Mon" },
  { value: "tue", label: "Tue" },
  { value: "wed", label: "Wed" },
  { value: "thu", label: "Thu" },
  { value: "fri", label: "Fri" },
  { value: "sat", label: "Sat" },
  { value: "sun", label: "Sun" },
];

const showForm = ref(false);
const label = ref("");
const startTime = ref("");
const endTime = ref("");
const selectedDays = ref<string[]>([]);
const blocks = ref<FixedBlock[]>([]);

const emit = defineEmits<{
  updated: [];
}>();

function toggleDay(day: string) {
  const idx = selectedDays.value.indexOf(day);
  if (idx >= 0) {
    selectedDays.value.splice(idx, 1);
  } else {
    selectedDays.value.push(day);
  }
}

async function loadBlocks() {
  blocks.value = await $fetch<FixedBlock[]>("/api/fixed-blocks");
}

async function addBlock() {
  await $fetch("/api/fixed-blocks", {
    method: "POST",
    body: {
      label: label.value,
      startTime: startTime.value,
      endTime: endTime.value,
      days: selectedDays.value,
    },
  });

  label.value = "";
  startTime.value = "";
  endTime.value = "";
  selectedDays.value = [];
  showForm.value = false;

  await loadBlocks();
  emit("updated");
}

async function removeBlock(id: number) {
  await $fetch(`/api/fixed-blocks/${id}`, { method: "DELETE" });
  await loadBlocks();
  emit("updated");
}

onMounted(() => {
  loadBlocks();
});
</script>
