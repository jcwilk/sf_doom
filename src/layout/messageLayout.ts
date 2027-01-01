const MESSAGE_FONT = '12px "Courier New", monospace';
const LINE_HEIGHT = 14;
const MAX_LINES = 2;
const TEXT_PAD_X = 12;

export function messageLineHeight(): number {
  return LINE_HEIGHT;
}

export function messageMaxLines(): number {
  return MAX_LINES;
}

export function layoutMessageLines(
  measure: (text: string) => number,
  message: string,
  barWidth: number,
): { lines: string[]; fits: boolean } {
  const maxWidth = barWidth - TEXT_PAD_X;
  const words = message.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = word;
    if (lines.length >= MAX_LINES) {
      return { lines: lines.slice(0, MAX_LINES), fits: false };
    }
  }
  if (current && lines.length < MAX_LINES) lines.push(current);
  else if (current) return { lines: lines.slice(0, MAX_LINES), fits: false };

  const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
  const widthOk = lines.every((l) => measure(l) <= maxWidth);
  return {
    lines,
    fits: norm(lines.join(' ')) === norm(message) && widthOk,
  };
}

export function hudMessageFont(): string {
  return MESSAGE_FONT;
}