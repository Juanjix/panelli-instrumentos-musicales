import { formatARS } from "@/lib/format";

export function Price({ value, className = "" }: { value: number; className?: string }) {
  return <span className={`font-semibold tabular ${className}`}>{formatARS(value)}</span>;
}
