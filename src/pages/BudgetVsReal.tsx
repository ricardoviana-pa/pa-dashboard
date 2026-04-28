import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { KpiCard } from "../components/kpi/KpiCard";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import {
  fetchBudgetLineProperty,
  fetchBudgetVsActual,
  fetchPerformanceMonthly,
  queryKeys,
} from "../lib/queries";
import { cn, formatEuro, euroTooltipFormatter, formatMonthShort, formatPct } from "../lib/utils";

const FISCAL_YEAR = 2026;

export default function BudgetVsReal() {
  const bvA = useQuery({
    queryKey: queryKeys.budgetVsActual(FISCAL_YEAR),
    queryFn: () => fetchBudgetVsActual(FISCAL_YEAR),
  });
  const blp = useQuery({
    queryKey: queryKeys.budgetLineProperty(FISCAL_YEAR),
    queryFn: () => fetchBudgetLineProperty(FISCAL_YEAR),
  });
  const monthlyPerf = useQuery({
    queryKey: queryKeys.performanceMonthly(FISCAL_YEAR),
    queryFn: () => fetchPerformanceMonthly(FISCAL_YEAR),
  });

  // Per-month aggregation. v_budget_vs_actual_monthly only returns rows when
  // budget.status='APPROVED'. While DRAFT we fall back to budget_lines_property
  // and v_property_performance_monthly directly so the dashboard still shows
  // numbers — clearly labelled.
  const usingFallback = !bvA.isLoading && (bvA.data ?? []).length === 0;

  const monthly = useMemo(() => {
    if (!usingFallback && bvA.data) {
      const acc: Record<number, { budget: number; actual: number }> = {};
      bvA.data.forEach((r) => {
        if (!acc[r.month]) acc[r.month] = { budget: 0, actual: 0 };
        acc[r.month].budget += r.budget_revenue ?? 0;
        acc[r.month].actual += r.actual_revenue;
      });
      return Array.from({ length: 12 }, (_, i) => ({
        month: i + 1,
        label: formatMonthShort(i + 1),
        budget: acc[i + 1]?.budget ?? 0,
        actual: acc[i + 1]?.actual ?? 0,
      }));
    }
    // Fallback path
    const budgetByMonth: Record<number, number> = {};
    (blp.data ?? []).forEach((r) => {
      budgetByMonth[r.month] = (budgetByMonth[r.month] ?? 0) + (r.revenue_amount ?? 0);
    });
    const actualByMonth: Record<number, number> = {};
    (monthlyPerf.data ?? []).forEach((r) => {
      actualByMonth[r.month] = (actualByMonth[r.month] ?? 0) + (r.gross_revenue ?? 0);
    });
    return Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      label: formatMonthShort(i + 1),
      budget: budgetByMonth[i + 1] ?? 0,
      actual: actualByMonth[i + 1] ?? 0,
    }));
  }, [bvA.data, blp.data, monthlyPerf.data, usingFallback]);

  // Top KPIs
  const totals = useMemo(() => {
    const budgetAnnual = monthly.reduce((a, m) => a + m.budget, 0);
    const realizedYTD = monthly.reduce((a, m) => a + m.actual, 0);
    // Forecast = realizedYTD + budget for remaining months (simple)
    const today = new Date();
    const isCurrentYear = today.getFullYear() === FISCAL_YEAR;
    const currentMonth = isCurrentYear ? today.getMonth() + 1 : 12;
    const remainingBudget = monthly
      .filter((m) => m.month > currentMonth)
      .reduce((a, m) => a + m.budget, 0);
    const forecast = realizedYTD + remainingBudget;
    return { budgetAnnual, realizedYTD, forecast };
  }, [monthly]);

  // Cumulative chart
  const cumulative = useMemo(() => {
    let cumB = 0, cumA = 0;
    return monthly.map((m) => {
      cumB += m.budget;
      cumA += m.actual;
      return { ...m, cumBudget: cumB, cumActual: cumA };
    });
  }, [monthly]);

  // Property table — aggregate budget_lines_property by property/placeholder
  const propertyTable = useMemo(() => {
    const byKey: Record<string, {
      key: string;
      isPlaceholder: boolean;
      label: string;
      budget: number;
      margin: number;
      property_id: string | null;
    }> = {};
    (blp.data ?? []).forEach((r) => {
      const key = r.property_id ?? `ph:${r.placeholder_label}`;
      if (!byKey[key]) {
        byKey[key] = {
          key,
          isPlaceholder: !r.property_id,
          label: r.property_label ?? r.placeholder_label ?? "—",
          budget: 0,
          margin: 0,
          property_id: r.property_id,
        };
      }
      byKey[key].budget += r.revenue_amount ?? 0;
      byKey[key].margin += r.margin_amount ?? 0;
    });
    // Add actual revenue per property from monthlyPerf
    const actualByProperty: Record<string, number> = {};
    (monthlyPerf.data ?? []).forEach((r) => {
      actualByProperty[r.property_id] = (actualByProperty[r.property_id] ?? 0) + (r.gross_revenue ?? 0);
    });
    return Object.values(byKey).map((row) => ({
      ...row,
      actual: row.property_id ? (actualByProperty[row.property_id] ?? 0) : 0,
    })).sort((a, b) => b.budget - a.budget);
  }, [blp.data, monthlyPerf.data]);

  const ghostGap = propertyTable
    .filter((p) => p.isPlaceholder)
    .reduce((a, p) => a + p.budget, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Budget vs Real ${FISCAL_YEAR}`}
        subtitle={
          usingFallback
            ? "Budget BUD2026_v1 ainda em DRAFT — a view oficial só mostra APPROVED. A tabela abaixo é gerada localmente a partir de budget_lines_property + v_property_performance_monthly."
            : "Vista oficial via v_budget_vs_actual_monthly."
        }
      />

      {usingFallback && (
        <div className="rounded-md bg-accent-light/60 px-4 py-3 text-sm text-accent ring-1 ring-inset ring-accent/30">
          O budget BUD2026_v1 está com <strong>status=DRAFT</strong>. Aprova manualmente no SQL editor (<code className="text-xs">UPDATE budgets SET status='APPROVED'</code>) para ativar a view oficial.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Budget Anual" value={totals.budgetAnnual} format="currency" loading={blp.isLoading} />
        <KpiCard
          label="Forecast Atual"
          value={totals.forecast}
          format="currency"
          helper="realizado + budget restante"
          loading={blp.isLoading || monthlyPerf.isLoading}
          trend={{
            value: totals.budgetAnnual > 0 ? (totals.forecast - totals.budgetAnnual) / totals.budgetAnnual : 0,
            period: "vs Budget",
          }}
        />
        <KpiCard
          label="Realized YTD"
          value={totals.realizedYTD}
          format="currency"
          loading={monthlyPerf.isLoading}
          trend={{
            value: totals.budgetAnnual > 0 ? (totals.realizedYTD - totals.budgetAnnual) / totals.budgetAnnual : 0,
            period: "% do plano anual",
          }}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cumulative Real vs Budget</CardTitle>
          <CardDescription>Linha sólida = realizado, tracejada = orçamentado.</CardDescription>
        </CardHeader>
        <CardContent>
          {(blp.isLoading || monthlyPerf.isLoading) ? <Skeleton className="h-72 w-full" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={cumulative} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E5E5E5" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#737373" />
                <YAxis tick={{ fontSize: 11 }} stroke="#737373" tickFormatter={(v) => formatEuro(v, { compact: true })} />
                <Tooltip formatter={euroTooltipFormatter} contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                <Legend />
                <Line type="monotone" dataKey="cumBudget" stroke="#737373" strokeDasharray="6 4" name="Budget cumul." dot={false} />
                <Line type="monotone" dataKey="cumActual" stroke="#1B3A2D" strokeWidth={2.5} name="Real cumul." dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Variance mês a mês</CardTitle>
          <CardDescription>Diferença € e % entre real e budget.</CardDescription>
        </CardHeader>
        <CardContent>
          {(blp.isLoading || monthlyPerf.isLoading) ? <Skeleton className="h-72 w-full" /> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mês</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Real</TableHead>
                  <TableHead className="text-right">Variance €</TableHead>
                  <TableHead className="text-right">Variance %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthly.map((m) => {
                  const variance = m.actual - m.budget;
                  const variancePct = m.budget > 0 ? variance / m.budget : null;
                  const cls =
                    variancePct == null ? "" :
                    variancePct < -0.10 ? "bg-danger/10" :
                    variancePct < -0.05 ? "bg-accent-light/40" :
                    variancePct >= 0    ? "bg-success/10" : "";
                  return (
                    <TableRow key={m.month} className={cn(cls)}>
                      <TableCell className="font-medium">{m.label}</TableCell>
                      <TableCell className="text-right num">{formatEuro(m.budget)}</TableCell>
                      <TableCell className="text-right num">{formatEuro(m.actual)}</TableCell>
                      <TableCell className={cn("text-right num", variance < 0 ? "text-danger" : "text-success")}>
                        {variance >= 0 ? "+" : ""}{formatEuro(variance)}
                      </TableCell>
                      <TableCell className={cn("text-right num", variancePct != null && variancePct < 0 ? "text-danger" : "text-success")}>
                        {formatPct(variancePct)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Por property</CardTitle>
          <CardDescription>
            {propertyTable.length} entradas · placeholders separados ·
            <strong className="text-danger ml-1">ghost gap: {formatEuro(ghostGap)}</strong> em casas que ainda não existem.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {blp.isLoading ? <Skeleton className="h-72 w-full" /> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Property</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Margem (Budget)</TableHead>
                  <TableHead className="text-right">Real</TableHead>
                  <TableHead className="text-right">Variance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {propertyTable.map((p) => {
                  const variance = p.actual - p.budget;
                  return (
                    <TableRow key={p.key}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {p.isPlaceholder && <Badge variant="outline">placeholder</Badge>}
                          <span className={cn(p.isPlaceholder && "text-muted-foreground")}>{p.label}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right num">{formatEuro(p.budget)}</TableCell>
                      <TableCell className="text-right num text-muted-foreground">{formatEuro(p.margin)}</TableCell>
                      <TableCell className="text-right num">{p.isPlaceholder ? "—" : formatEuro(p.actual)}</TableCell>
                      <TableCell className={cn("text-right num", !p.isPlaceholder && variance < 0 ? "text-danger" : "text-success")}>
                        {p.isPlaceholder ? "—" : `${variance >= 0 ? "+" : ""}${formatEuro(variance)}`}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
