import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { Skeleton } from "../ui/skeleton";
import { cn, formatEuro, formatNumber, formatPct } from "../../lib/utils";

export interface KpiCardProps {
  label: string;
  value: number | string | null | undefined;
  format?: "currency" | "percent" | "number" | "raw";
  trend?: {
    value: number;
    period: string;
    /** higher = better (default true). For things like cancellations, set false. */
    positiveIsGood?: boolean;
  };
  helper?: string;
  loading?: boolean;
  icon?: React.ReactNode;
}

export function KpiCard({
  label,
  value,
  format = "currency",
  trend,
  helper,
  loading,
  icon,
}: KpiCardProps) {
  const formatted = (() => {
    if (loading) return "";
    if (value == null) return "—";
    if (typeof value === "string") return value;
    switch (format) {
      case "currency": return formatEuro(value);
      case "percent":  return formatPct(value);
      case "number":   return formatNumber(value);
      default:         return String(value);
    }
  })();

  const positiveIsGood = trend?.positiveIsGood !== false;
  const isNeutral = !trend || trend.value === 0;
  const isUp = trend != null && trend.value > 0;
  const goodDirection = isNeutral ? null : (isUp === positiveIsGood);

  return (
    <Card className="relative">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          {icon && <div className="text-muted-foreground">{icon}</div>}
        </div>
        <div className="mt-3 num text-3xl font-semibold tracking-tight text-ink">
          {loading ? <Skeleton className="h-9 w-32" /> : formatted}
        </div>
        {(trend || helper) && (
          <div className="mt-3 flex items-center gap-2 text-xs">
            {trend && !loading && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 ring-1 ring-inset font-medium",
                  isNeutral && "bg-surface text-muted-foreground ring-border",
                  goodDirection === true && "bg-success/10 text-success ring-success/20",
                  goodDirection === false && "bg-danger/10 text-danger ring-danger/20"
                )}
              >
                {isNeutral ? (
                  <Minus className="h-3 w-3" />
                ) : isUp ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {trend.value > 0 ? "+" : ""}
                {formatPct(trend.value, 1)}
              </span>
            )}
            {trend && !loading && (
              <span className="text-muted-foreground">{trend.period}</span>
            )}
            {helper && !loading && (
              <span className="text-muted-foreground">{helper}</span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
