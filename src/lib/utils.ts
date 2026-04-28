import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatEuro(n: number | null | undefined, opts: { compact?: boolean } = {}): string {
  if (n == null) return "—";
  if (opts.compact && Math.abs(n) >= 1000) {
    return `€${(n / 1000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatPct(n: number | null | undefined, fractionDigits = 1): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("pt-PT", {
    style: "percent",
    maximumFractionDigits: fractionDigits,
  }).format(n);
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 0 }).format(n);
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(d));
}

/** Recharts Tooltip formatter signature accepts undefined; coerce to number for our formatter. */
export const euroTooltipFormatter = (v: unknown): string => {
  return formatEuro(typeof v === "number" ? v : Number(v));
};

export function formatMonthShort(month: number, year?: number): string {
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
                  "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return year ? `${months[month - 1]}/${String(year).slice(2)}` : months[month - 1];
}
