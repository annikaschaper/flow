<template>
  <form @submit.prevent="handleSubmit" class="relative">
    <input
      v-model="title"
      type="text"
      placeholder="What do you want to do?"
      class="w-full rounded-lg border border-stone-200 px-4 py-3 text-primary
             placeholder:text-stone-400 focus:border-accent focus:outline-none focus:ring-1
             focus:ring-accent transition-colors"
      :disabled="disabled"
    />
    <button
      type="submit"
      :disabled="!title.trim() || disabled"
      class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-accent px-3 py-1.5
             text-sm font-medium text-white transition-opacity
             disabled:opacity-30 hover:opacity-90"
    >
      Next
    </button>
  </form>
</template>

<script setup lang="ts">
const title = ref("");

defineProps<{
  disabled?: boolean;
}>();

const emit = defineEmits<{
  submit: [value: string, type: "small" | "big"];
}>();

function isAllCaps(str: string): boolean {
  // Check if the meaningful characters (letters) are all uppercase
  const letters = str.replace(/[^a-zA-Z]/g, "");
  return letters.length > 0 && letters === letters.toUpperCase();
}

function handleSubmit() {
  const value = title.value.trim();
  if (!value) return;
  const type = isAllCaps(value) ? "big" : "small";
  emit("submit", value, type);
  title.value = "";
}
</script>
