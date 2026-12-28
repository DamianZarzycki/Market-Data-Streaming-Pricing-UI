import { count } from "@/lib/format";

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** "$97,674". Decimals of the API are strings. */
export function money(value: number | string, currency: string, digits = 0): string {
  const options = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  const amount = Number(value);
  // Intl throws for a code that is not three letters, e.g. USDT.
  return /^[a-z]{3}$/i.test(currency)
    ? amount.toLocaleString("en-US", { ...options, style: "currency", currency })
    : `${amount.toLocaleString("en-US", options)} ${currency}`.trim();
}

/** The price of one share: "$189.10", four decimals below 10. */
export function sharePrice(value: number | string, currency: string): string {
  return money(value, currency, Number(value) < 10 ? 4 : 2);
}

/** A measured share: 0.451 is "45.1%". */
export function percent(value: number): string {
  const text = (value * 100).toFixed(1);
  return `${text === "-0.0" ? "0.0" : text}%`;
}

/** A configured share, not rounded to one digit: "-10%", "-12.5%". */
export function limitPercent(value: number): string {
  return `${Number((value * 100).toFixed(2))}%`;
}

/** "1.0x", "0.25x": one decimal, two when the value needs them. */
export function multiple(value: number): string {
  return `${value.toFixed(2).replace(/0$/, "")}x`;
}

/** "+303", "-65", "0". */
export function signed(value: number): string {
  return value > 0 ? `+${count(value)}` : count(value);
}

/** "26 Dec", or null when `utc` is today. */
function otherDay(utc: string, now: number): string | null {
  if (utc.slice(0, 10) === new Date(now).toISOString().slice(0, 10)) return null;
  return `${Number(utc.slice(8, 10))} ${MONTHS[Number(utc.slice(5, 7)) - 1]}`;
}

/** The time in UTC: "14:31:07" today, "26 Dec 14:31" on another day. */
export function shortTime(iso: string | null, now: number): string {
  if (!iso) return "—";
  const utc = new Date(iso).toISOString();
  const day = otherDay(utc, now);
  return day ? `${day} ${utc.slice(11, 16)}` : utc.slice(11, 19);
}

/** The same for a narrow column: "14:31" today, "26 Dec" on another day. */
export function narrowTime(iso: string, now: number): string {
  const utc = new Date(iso).toISOString();
  return otherDay(utc, now) ?? utc.slice(11, 16);
}

/** "14:32:00.412", in UTC. */
export function clockMs(iso: string): string {
  return new Date(iso).toISOString().slice(11, 23);
}

/** "614 ms", "42.1 s", "14 min", "3 h". */
export function duration(ms: number): string {
  if (ms < 1_000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1_000).toFixed(1)} s`;
  if (ms < 7_200_000) return `${Math.floor(ms / 60_000)} min`;
  return `${Math.floor(ms / 3_600_000)} h`;
}

/** "14 min ago". */
export function ago(iso: string, now: number): string {
  const ms = now - Date.parse(iso);
  return ms < 5_000 ? "just now" : `${duration(ms)} ago`;
}
