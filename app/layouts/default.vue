<template>
  <div class="min-h-screen bg-white text-primary">
    <header>
      <div class="mx-auto max-w-2xl px-6 pt-8 pb-0 flex items-center justify-between">
        <h1 class="text-2xl font-semibold tracking-tight">Flow</h1>
        <span class="text-sm text-stone-400 ml-4">{{ todayFormatted }}</span>
      </div>
    </header>
    <main class="mx-auto max-w-2xl px-6 pt-4 pb-8">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const todayFormatted = computed(() => {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
});
</script>
