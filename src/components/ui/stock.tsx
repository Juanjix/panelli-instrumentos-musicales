import { stockLabel, stockLevel } from "@/lib/format";

export function StockIndicator({ stock, className = "" }: { stock: number; className?: string }) {
  const level = stockLevel(stock);
  const tone = level === "out" ? "text-stone" : level === "low" ? "text-copper-text" : "text-ink";
  const mark =
    level === "out" ? "border border-stone bg-transparent" : level === "low" ? "bg-copper" : "bg-ok";
  return (
    <span className={`inline-flex items-center gap-1.5 text-[0.8125rem] ${tone} ${className}`}>
      <i aria-hidden className={`block size-[7px] ${mark}`} />
      {stockLabel(stock)}
    </span>
  );
}
