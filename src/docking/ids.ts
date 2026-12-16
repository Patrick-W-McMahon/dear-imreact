/** Turn any string into something safe inside an HTML id attribute. */
export function domSafe(value: string): string {
  return value.replace(/[^A-Za-z0-9_-]/g, (c) => `_${c.charCodeAt(0).toString(16)}`);
}
