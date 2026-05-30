/**
 * Parses simple npm scripts that only launch Electron, e.g. "electron ."
 * Complex scripts (webpack, concurrently) return undefined → npm mode is used.
 */
export interface ParsedElectronScript {
  electronArgs: string[];
}

export function tryParseElectronStartScript(
  script: string
): ParsedElectronScript | undefined {
  const trimmed = script.trim();

  const patterns = [
    /^electron(?:\.cmd)?\s+(.+)$/i,
    /^npx(?:\.cmd)?\s+electron(?:\.cmd)?\s+(.+)$/i,
    /^node_modules[/\\]\.bin[/\\]electron(?:\.cmd)?\s+(.+)$/i,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) {
      return { electronArgs: tokenizeArgs(match[1]) };
    }
  }

  return undefined;
}

function tokenizeArgs(value: string): string[] {
  const args: string[] = [];
  let current = '';
  let inQuotes = false;
  let quoteChar = '';

  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];

    if ((char === '"' || char === "'") && !inQuotes) {
      inQuotes = true;
      quoteChar = char;
      continue;
    }

    if (inQuotes && char === quoteChar) {
      inQuotes = false;
      quoteChar = '';
      continue;
    }

    if (char === ' ' && !inQuotes) {
      if (current.length > 0) {
        args.push(current);
        current = '';
      }
      continue;
    }

    current += char;
  }

  if (current.length > 0) {
    args.push(current);
  }

  return args;
}
