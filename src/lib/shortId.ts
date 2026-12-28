/** The first eight characters of an id, enough to recognise it. */
export function shortId(id: string): string {
  return `${id.slice(0, 8)}…`;
}
