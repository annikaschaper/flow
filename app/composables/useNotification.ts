export function useNotification() {
  const isVisible = ref(false);
  const message = ref("");
  let audioContext: AudioContext | null = null;

  function playSound() {
    try {
      audioContext = audioContext || new AudioContext();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Gentle two-tone chime
      oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
      oscillator.frequency.setValueAtTime(
        659.25,
        audioContext.currentTime + 0.15
      ); // E5

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        audioContext.currentTime + 0.5
      );

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch {
      // Audio not available, silently fail
    }
  }

  function notify(msg: string) {
    message.value = msg;
    isVisible.value = true;
    playSound();
  }

  function dismiss() {
    isVisible.value = false;
    message.value = "";
  }

  return {
    isVisible: readonly(isVisible),
    message: readonly(message),
    notify,
    dismiss,
  };
}
