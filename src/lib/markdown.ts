/**
 * Some model replies use LaTeX delimiters \[...\] and \(...\) instead of
 * $$...$$ and $...$. react-markdown + remark-math only understand the dollar
 * forms, so convert the display form first, then the inline form.
 */
export function normalizeMathDelimiters(source: string): string {
  return source
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expression: string) => {
      return `\n$$\n${expression.trim()}\n$$\n`;
    })
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expression: string) => {
      return `$${expression.trim()}$`;
    });
}
