type Part = { text: string; changed: boolean };

// Keep inline markup intact so icons, emphasis and links still render in each version.
function tokens(text: string) {
  return text.match(/\[[^\]]+\]\(\/[^)]+\)|\*{1,3}[^*]+\*{1,3}|:[\w-]+:|_[^_]+_|`[^`]+`|[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*|\s+|./gu) ?? [];
}

export function compareWording(before: string, after: string) {
  const a = tokens(before);
  const b = tokens(after);
  const old: Part[] = [];
  const current: Part[] = [];
  function append(parts: Part[], text: string, changed: boolean) {
    const last = parts.at(-1);
    if (last && last.changed === changed) last.text += text;
    else parts.push({ text, changed });
  }

  // Align matching words across multiple edits in a single card's text.
  const lengths = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i][j] = a[i] === b[j]
        ? lengths[i + 1][j + 1] + 1
        : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) {
      append(old, a[i++], false);
      append(current, b[j++], false);
    } else if (j === b.length || (i < a.length && lengths[i + 1][j] >= lengths[i][j + 1])) {
      append(old, a[i++], true);
    } else {
      append(current, b[j++], true);
    }
  }
  return { old, current };
}
