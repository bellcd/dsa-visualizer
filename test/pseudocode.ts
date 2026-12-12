const CONDITION = /^(?:else\s+if|if|while)\b/;

// NOTE: A branch's code goes on its own line under the condition, because many readers find `if x: y` and `else y` hard to follow.
function putsCodeOnConditionLine(line: string): boolean {
  const text = line.trim();
  if (/^else\b(?!\s+if\b)\s*:?\s*[^\s:]/.test(text)) return true;
  if (/\bthen\s+\S/.test(text)) return true;
  if (CONDITION.test(text)) {
    return (
      /:\s*\S/.test(text) ||
      /\b(?:return|break|continue)\b/.test(text) ||
      /[^=!<>]=[^=]/.test(text)
    );
  }
  return /\S\s+if\b/.test(text);
}

/** The pseudocode lines that put a branch's code on the same line as its condition. */
export function inlineBranches(pseudocode: readonly string[]): string[] {
  return pseudocode.filter(putsCodeOnConditionLine);
}
