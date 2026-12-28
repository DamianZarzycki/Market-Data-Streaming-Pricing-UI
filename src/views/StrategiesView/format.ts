export function paramsSummary(params: Record<string, number>): string {
  return Object.values(params).join(" / ");
}
