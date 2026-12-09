export function clock(iso: string | null | undefined): string {
  return iso ? iso.slice(11, 19) : "—";
}

export function shortId(id: string): string {
  return `${id.slice(0, 8)}…`;
}

export function count(value: number): string {
  return value.toLocaleString("en-US");
}

export function price(value: number | null | undefined): string {
  if (value == null) return "—";
  return value < 10 ? value.toFixed(4) : value.toFixed(2);
}

export function latency(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value < 1 ? value.toFixed(2) : value.toFixed(1)} ms`;
}

export function paramsSummary(params: Record<string, number>): string {
  return Object.values(params).join(" / ");
}
