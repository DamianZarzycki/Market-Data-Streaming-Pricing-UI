/** The endpoints behind a view, one per line. */
export function ApiMap({ lines }: { lines: string[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 rounded border border-border bg-surface-alt p-2.5 font-mono text-[11px] text-accent">
      {lines.map((line) => (
        <li key={line} className="truncate">
          {line}
        </li>
      ))}
    </ul>
  );
}
