<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-primary/30 backdrop-blur-sm"
  >
    <div class="bg-white rounded-xl shadow-lg p-6 mx-4 max-w-sm w-full">
      <!-- Step 1: Choose reason -->
      <template v-if="step === 'reason'">
        <h3 class="text-lg font-semibold text-primary mb-1">
          Why are you rescheduling?
        </h3>
        <p class="text-sm text-stone-400 mb-5">{{ taskLabel }}</p>

        <div class="space-y-3">
          <button
            @click="selectReason('low_motivation')"
            class="w-full rounded-lg border border-stone-200 bg-surface px-4 py-3
                   text-sm text-left text-primary hover:border-accent transition-colors"
          >
            Low motivation
          </button>
          <button
            @click="selectReason('not_able_to_complete')"
            class="w-full rounded-lg border border-stone-200 bg-surface px-4 py-3
                   text-sm text-left text-primary hover:border-accent transition-colors"
          >
            Not able to complete right now
          </button>
        </div>

        <button
          @click="$emit('cancel')"
          class="mt-4 w-full text-sm text-stone-400 hover:text-stone-600 transition-colors"
        >
          Cancel
        </button>
      </template>

      <!-- Step 2: Low motivation follow-up -->
      <template v-if="step === 'motivation_followup'">
        <h3 class="text-lg font-semibold text-primary mb-1">
          Was the task too big?
        </h3>
        <p class="text-sm text-stone-400 mb-5">
          Should Flow break it down into smaller steps?
        </p>

        <div class="space-y-3">
          <button
            @click="$emit('breakDown')"
            class="w-full rounded-lg bg-accent px-4 py-3 text-sm font-medium
                   text-white hover:opacity-90 transition-opacity"
          >
            Yes, break it down
          </button>
          <button
            @click="confirmReschedule('low_motivation')"
            class="w-full rounded-lg border border-stone-200 bg-surface px-4 py-3
                   text-sm text-primary hover:border-accent transition-colors"
          >
            No, just reschedule it
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  taskLabel: string;
}>();

const emit = defineEmits<{
  confirm: [reason: "low_motivation" | "not_able_to_complete"];
  breakDown: [];
  cancel: [];
}>();

const step = ref<"reason" | "motivation_followup">("reason");

function selectReason(reason: "low_motivation" | "not_able_to_complete") {
  if (reason === "low_motivation") {
    step.value = "motivation_followup";
  } else {
    confirmReschedule(reason);
  }
}

function confirmReschedule(
  reason: "low_motivation" | "not_able_to_complete"
) {
  emit("confirm", reason);
}
</script>
