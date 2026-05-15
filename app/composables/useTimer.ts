export function useTimer() {
  const remainingSeconds = ref(0);
  const isRunning = ref(false);
  const isExpired = ref(false);
  let intervalId: ReturnType<typeof setInterval> | null = null;

  function start(minutes: number) {
    stop();
    remainingSeconds.value = minutes * 60;
    isRunning.value = true;
    isExpired.value = false;

    intervalId = setInterval(() => {
      remainingSeconds.value--;
      if (remainingSeconds.value <= 0) {
        isExpired.value = true;
        isRunning.value = false;
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
      }
    }, 1000);
  }

  function stop() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    isRunning.value = false;
  }

  function delay(extraMinutes: number = 10) {
    remainingSeconds.value += extraMinutes * 60;
    isExpired.value = false;
    if (!isRunning.value) {
      isRunning.value = true;
      intervalId = setInterval(() => {
        remainingSeconds.value--;
        if (remainingSeconds.value <= 0) {
          isExpired.value = true;
          isRunning.value = false;
          if (intervalId) {
            clearInterval(intervalId);
            intervalId = null;
          }
        }
      }, 1000);
    }
  }

  function reset() {
    stop();
    remainingSeconds.value = 0;
    isExpired.value = false;
  }

  onUnmounted(() => {
    if (intervalId) clearInterval(intervalId);
  });

  return {
    remainingSeconds: readonly(remainingSeconds),
    isRunning: readonly(isRunning),
    isExpired: readonly(isExpired),
    start,
    stop,
    delay,
    reset,
  };
}
