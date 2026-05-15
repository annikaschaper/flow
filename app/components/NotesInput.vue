<template>
  <div class="rounded-lg border border-stone-200 bg-surface p-4">
    <div class="mb-2">
      <p class="text-xs text-stone-400">Notes <span class="text-stone-300">(Tab for sub-note)</span></p>
    </div>
    <textarea
      ref="editorRef"
      v-model="text"
      class="w-full bg-transparent text-sm text-primary outline-none resize-none leading-relaxed"
      :rows="Math.max(2, lineCount)"
      @keydown="handleKeydown"
      @beforeinput="handleBeforeInput"
      @paste="handlePaste"
    />
    <div class="mt-3 flex justify-end">
      <button
        @click="handleDone"
        class="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white
               transition-opacity hover:opacity-90"
      >
        {{ hasContent ? 'Continue' : 'Skip notes' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const BULLET = "•  ";
const SUB_BULLET = "    -  ";

const text = ref(BULLET);
const editorRef = ref<HTMLTextAreaElement | null>(null);

const emit = defineEmits<{
  done: [notes: string[]];
}>();

const lineCount = computed(() => text.value.split("\n").length);

const hasContent = computed(() =>
  text.value.split("\n").some((line) => stripBullet(line).trim() !== "")
);

function stripBullet(line: string): string {
  if (line.startsWith(SUB_BULLET)) return line.slice(SUB_BULLET.length);
  if (line.startsWith(BULLET)) return line.slice(BULLET.length);
  return line;
}

function getLinePrefix(line: string): string {
  if (line.startsWith(SUB_BULLET)) return SUB_BULLET;
  if (line.startsWith(BULLET)) return BULLET;
  return "";
}

function getLinePrefixLength(line: string): number {
  return getLinePrefix(line).length;
}

function getLineStart(value: string, lineIndex: number): number {
  const lines = value.split("\n");
  let pos = 0;
  for (let i = 0; i < lineIndex; i++) {
    pos += lines[i]!.length + 1;
  }
  return pos;
}

function wrapSelection(before: string, after: string) {
  const ta = editorRef.value;
  if (!ta) return;
  const { selectionStart, selectionEnd, value } = ta;
  const selected = value.substring(selectionStart, selectionEnd);

  if (selected.startsWith(before) && selected.endsWith(after) && selected.length > before.length + after.length) {
    const unwrapped = selected.slice(before.length, selected.length - after.length);
    text.value = value.substring(0, selectionStart) + unwrapped + value.substring(selectionEnd);
    nextTick(() => {
      ta.setSelectionRange(selectionStart, selectionStart + unwrapped.length);
    });
  } else {
    text.value = value.substring(0, selectionStart) + before + selected + after + value.substring(selectionEnd);
    nextTick(() => {
      ta.setSelectionRange(selectionStart + before.length, selectionStart + before.length + selected.length);
    });
  }
  ta.focus();
}

function insertLink() {
  const ta = editorRef.value;
  if (!ta) return;
  const { selectionStart, selectionEnd, value } = ta;
  const selected = value.substring(selectionStart, selectionEnd);
  const linkText = selected || "link text";
  const insertion = `[${linkText}](url)`;
  text.value = value.substring(0, selectionStart) + insertion + value.substring(selectionEnd);
  nextTick(() => {
    const urlStart = selectionStart + linkText.length + 3;
    ta.setSelectionRange(urlStart, urlStart + 3);
    ta.focus();
  });
}

function isAllSelected(selStart: number, selEnd: number, val: string): boolean {
  return selStart === 0 && selEnd === val.length;
}

function resetEditor() {
  text.value = BULLET;
  nextTick(() => {
    const ta = editorRef.value;
    if (ta) ta.setSelectionRange(BULLET.length, BULLET.length);
  });
}

function deleteSelection(selStart: number, selEnd: number, value: string) {
  const lines = value.split("\n");
  const startLineIdx = value.substring(0, selStart).split("\n").length - 1;
  const endLineIdx = value.substring(0, selEnd).split("\n").length - 1;

  const startLineStart = getLineStart(value, startLineIdx);
  const startPrefixLen = getLinePrefixLength(lines[startLineIdx]!);
  const startContentStart = startLineStart + startPrefixLen;

  const endLineStart = getLineStart(value, endLineIdx);
  const endPrefixLen = getLinePrefixLength(lines[endLineIdx]!);
  const endContentStart = endLineStart + endPrefixLen;

  const delFrom = Math.max(startContentStart, selStart);
  const delTo = Math.max(endContentStart, selEnd);

  const before = value.substring(0, delFrom);
  const after = value.substring(delTo);

  text.value = before + after;
  nextTick(() => {
    const ta = editorRef.value;
    if (ta) ta.setSelectionRange(delFrom, delFrom);
  });
}

function handleBeforeInput(e: InputEvent) {
  const ta = editorRef.value;
  if (!ta) return;

  const { selectionStart, selectionEnd, value } = ta;
  const deleteTypes = [
    "deleteContentBackward",
    "deleteContentForward",
    "deleteByCut",
    "deleteByDrag",
    "deleteContent",
    "deleteWordBackward",
    "deleteWordForward",
    "deleteSoftLineBackward",
    "deleteSoftLineForward",
    "deleteHardLineBackward",
    "deleteHardLineForward",
  ];

  if (deleteTypes.includes(e.inputType)) {
    if (isAllSelected(selectionStart, selectionEnd, value)) {
      e.preventDefault();
      resetEditor();
      return;
    }

    if (selectionStart !== selectionEnd) {
      e.preventDefault();
      deleteSelection(selectionStart, selectionEnd, value);
      return;
    }
  }
}

function normalizePastedLine(line: string): string {
  const trimmed = line.trimEnd();
  if (trimmed.startsWith(BULLET) || trimmed.startsWith(SUB_BULLET)) {
    return trimmed;
  }
  if (/^\t/.test(line) || /^\s{2,}(–|-|\*)\s/.test(line)) {
    const content = line.replace(/^\t/, "").replace(/^(\s{2,})(–|-|\*)\s/, "").trim();
    return SUB_BULLET + content;
  }
  if (/^[•·]\s/.test(trimmed)) {
    return BULLET + trimmed.replace(/^[•·]\s*/, "");
  }
  if (/^[-*]\s/.test(trimmed)) {
    return BULLET + trimmed.replace(/^[-*]\s*/, "");
  }
  if (/^\d+[.)]\s/.test(trimmed)) {
    return BULLET + trimmed.replace(/^\d+[.)]\s*/, "");
  }
  return BULLET + trimmed;
}

function handlePaste(e: ClipboardEvent) {
  const pasted = e.clipboardData?.getData("text");
  if (!pasted) return;

  const ta = editorRef.value;
  if (!ta) return;

  e.preventDefault();
  let { selectionStart, selectionEnd, value } = ta;

  const pastedLines = pasted.split("\n");
  const normalized = pastedLines.map((line) => {
    if (line.trim() === "") return "";
    return normalizePastedLine(line);
  }).join("\n");

  const lines = value.split("\n");
  const lineIdx = value.substring(0, selectionStart).split("\n").length - 1;
  const lineStart = getLineStart(value, lineIdx);
  const currentLine = lines[lineIdx]!;
  const currentContent = stripBullet(currentLine).trim();

  if (!currentContent && selectionStart === lineStart + getLinePrefixLength(currentLine)) {
    const newLines = [...lines];
    newLines[lineIdx] = normalized;
    const newVal = newLines.join("\n");
    text.value = newVal;
    nextTick(() => {
      const pos = lineStart + normalized.length;
      ta.setSelectionRange(pos, pos);
    });
    return;
  }

  const isReplacingAll = selectionStart === 0 && selectionEnd === value.length;
  if (isReplacingAll) {
    const filtered = normalized.split("\n").filter((l) => l.trim() !== "");
    text.value = filtered.length > 0 ? filtered.join("\n") : BULLET;
    nextTick(() => {
      const pos = text.value.length;
      ta.setSelectionRange(pos, pos);
    });
    return;
  }

  text.value = value.substring(0, selectionStart) + normalized + value.substring(selectionEnd);
  nextTick(() => {
    const pos = selectionStart + normalized.length;
    ta.setSelectionRange(pos, pos);
  });
}

let lastEnterTime = 0;

function handleKeydown(e: KeyboardEvent) {
  const ta = editorRef.value;
  if (!ta) return;

  const { selectionStart, selectionEnd, value } = ta;
  const mod = e.metaKey || e.ctrlKey;

  if (mod && e.key === "a") {
    e.preventDefault();
    ta.setSelectionRange(0, value.length);
    return;
  }

  if (mod && e.key === "b") {
    e.preventDefault();
    wrapSelection("**", "**");
    return;
  }

  if (mod && e.key === "i") {
    e.preventDefault();
    wrapSelection("*", "*");
    return;
  }

  if (mod && e.key === "e") {
    e.preventDefault();
    wrapSelection("`", "`");
    return;
  }

  if (mod && e.shiftKey && e.key === "s") {
    e.preventDefault();
    wrapSelection("~~", "~~");
    return;
  }

  if (mod && e.key === "k") {
    e.preventDefault();
    insertLink();
    return;
  }

  if (e.key === "Enter") {
    e.preventDefault();
    const now = Date.now();
    const before = value.substring(0, selectionStart);
    const after = value.substring(selectionEnd);
    const currentLine = before.split("\n").pop()!;
    const lineContent = stripBullet(currentLine).trim();

    if (!lineContent && now - lastEnterTime < 400) {
      handleDone();
      lastEnterTime = 0;
      return;
    }
    lastEnterTime = now;

    const prefix = getLinePrefix(currentLine) || BULLET;
    const insertion = "\n" + prefix;
    text.value = before + insertion + after;
    nextTick(() => {
      const pos = selectionStart + insertion.length;
      ta.setSelectionRange(pos, pos);
    });
  }

  else if (e.key === "Tab" && !e.shiftKey) {
    e.preventDefault();
    const before = value.substring(0, selectionStart);
    const lines = value.split("\n");
    const lineIndex = before.split("\n").length - 1;
    const currentLine = lines[lineIndex]!;

    let newLine: string;
    if (currentLine.startsWith(SUB_BULLET)) {
      newLine = BULLET + currentLine.slice(SUB_BULLET.length);
    } else if (currentLine.startsWith(BULLET)) {
      newLine = SUB_BULLET + currentLine.slice(BULLET.length);
    } else {
      newLine = SUB_BULLET + currentLine;
    }

    lines[lineIndex] = newLine;
    text.value = lines.join("\n");
    const offset = newLine.length - currentLine.length;
    nextTick(() => {
      ta.setSelectionRange(selectionStart + offset, selectionEnd + offset);
    });
  }

  else if (e.key === "Tab" && e.shiftKey) {
    e.preventDefault();
    const before = value.substring(0, selectionStart);
    const lines = value.split("\n");
    const lineIndex = before.split("\n").length - 1;
    const currentLine = lines[lineIndex]!;

    let newLine: string;
    if (currentLine.startsWith(SUB_BULLET)) {
      newLine = BULLET + currentLine.slice(SUB_BULLET.length);
    } else {
      newLine = currentLine;
    }

    lines[lineIndex] = newLine;
    text.value = lines.join("\n");
    const offset = newLine.length - currentLine.length;
    nextTick(() => {
      const ta2 = editorRef.value;
      if (ta2) ta2.setSelectionRange(selectionStart + offset, selectionEnd + offset);
    });
  }

  else if (e.key === "Backspace") {
    if (isAllSelected(selectionStart, selectionEnd, value)) {
      e.preventDefault();
      resetEditor();
      return;
    }

    if (selectionStart !== selectionEnd) {
      e.preventDefault();
      deleteSelection(selectionStart, selectionEnd, value);
      return;
    }

    const before = value.substring(0, selectionStart);
    const lines = value.split("\n");
    const lineIndex = before.split("\n").length - 1;
    const currentLine = lines[lineIndex]!;
    const prefixLen = getLinePrefixLength(currentLine);
    const lineStart = getLineStart(value, lineIndex);
    const contentStart = lineStart + prefixLen;

    if (selectionStart <= contentStart) {
      e.preventDefault();
      const lineContent = stripBullet(currentLine).trim();
      if (!lineContent && lines.length > 1) {
        lines.splice(lineIndex, 1);
        text.value = lines.join("\n");
        nextTick(() => {
          let pos = 0;
          for (let i = 0; i < Math.min(lineIndex, lines.length) - 1; i++) {
            pos += lines[i]!.length + 1;
          }
          if (lineIndex > 0) {
            pos += lines[lineIndex - 1]!.length;
          }
          ta.setSelectionRange(pos, pos);
        });
      }
    }
  }

  else if (e.key === "Delete") {
    if (isAllSelected(selectionStart, selectionEnd, value)) {
      e.preventDefault();
      resetEditor();
      return;
    }

    if (selectionStart !== selectionEnd) {
      e.preventDefault();
      deleteSelection(selectionStart, selectionEnd, value);
      return;
    }

    const before = value.substring(0, selectionStart);
    const lines = value.split("\n");
    const lineIndex = before.split("\n").length - 1;
    const currentLine = lines[lineIndex]!;
    const prefixLen = getLinePrefixLength(currentLine);
    const lineStart = getLineStart(value, lineIndex);
    const contentStart = lineStart + prefixLen;

    if (selectionStart < contentStart) {
      e.preventDefault();
    }
  }
}

function handleDone() {
  const lines = text.value.split("\n");
  const result: string[] = [];
  for (const line of lines) {
    let content: string;
    let indent = false;
    if (line.startsWith(SUB_BULLET)) {
      content = line.slice(SUB_BULLET.length).trim();
      indent = true;
    } else if (line.startsWith(BULLET)) {
      content = line.slice(BULLET.length).trim();
    } else {
      content = line.trim();
    }
    if (content) {
      result.push(indent ? `\t${content}` : content);
    }
  }
  emit("done", result);
}

onMounted(() => {
  nextTick(() => {
    const ta = editorRef.value;
    if (ta) {
      ta.focus();
      ta.setSelectionRange(BULLET.length, BULLET.length);
    }
  });
});
</script>
