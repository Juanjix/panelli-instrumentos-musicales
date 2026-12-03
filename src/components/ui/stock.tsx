import { stockLabel, stockLevel } from "@/lib/format";

/** Stock status: own status colours (never brand colours), always with text. */
export function StockIndicator({ stock, className = "" }: { stock: number; className?: string }) {
  const level = stockLevel(stock);
  const tone = level === "out" ? "text-stock-out" : level === "low" ? "text-stock-low" : "text-stock-ok";
  const mark =
    level === "out" ? "border border-stock-out bg-transparent" : level === "low" ? "bg-stock-low" : "bg-stock-ok";
  return (
    <span className={`inline-flex items-center gap-1.5 text-[0.8125rem] font-medium ${tone} ${className}`}>
      <i aria-hidden className={`block size-2 rounded-full ${mark}`} />
      {stockLabel(stock)}
    </span>
  );
}
