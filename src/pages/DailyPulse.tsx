import { useQuery } from "@tanstack/react-query";
import { Calendar, Coins, Home, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { KpiCard } from "../components/kpi/KpiCard";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import {
  fetchActivePropertiesCount,
  fetchDailyCompanySnapshots,
  fetchOtbVsStly,
  fetchSalesPaceYtd,
  fetchTopPropertiesThisMonth,
  fetchTodaysCheckins,
  queryKeys,
} from "../lib/queries";
import { formatDate, formatEuro, euroTooltipFormatter, formatNumber } from "../lib/utils";

export default function DailyPulse() {
  const otb = useQuery({ queryKey: queryKeys.otbVsStly(), queryFn: fetchOtbVsStly });
  const pace = useQuery({ queryKey: queryKeys.salesPaceYtd(), queryFn: fetchSalesPaceYtd });
  const snapshots = useQuery({
    queryKey: queryKeys.dailyCompanySnapshots(30),
    queryFn: () => fetchDailyCompanySnapshots(30),
  });
  const top = useQuery({
    queryKey: ["top_properties_this_month"],
    queryFn: () => fetchTopPropertiesThisMonth(5),
  });
  const active = useQuery({
    queryKey: ["active_count"],
    queryFn: fetchActivePropertiesCount,
  });
  const checkins = useQuery({
    queryKey: ["todays_checkins"],
    queryFn: fetchTodaysCheckins,
  });

  // OTB delta — current revenue book vs same calendar point last year
  const otbDelta = otb.data?.otb_revenue_stly && otb.data.otb_revenue_stly > 0
    ? ((otb.data.otb_revenue_current_year ?? 0) - otb.data.otb_revenue_stly) / otb.data.otb_revenue_stly
    : 0;

  // Booking-pace YTD delta — sales velocity this year vs same window last year
  const paceDelta = pace.data?.sales_ytd_prior_year && pace.data.sales_ytd_prior_year > 0
    ? ((pace.data.sales_ytd_current_year ?? 0) - pace.data.sales_ytd_prior_year) / pace.data.sales_ytd_prior_year
    : 0;

  const paceData = [...(snapshots.data ?? [])]
    .slice(0, 30)
    .reverse()
    .map((s) => ({
      date: s.snapshot_date,
      revenue: s.new_revenue_24h ?? 0,
      reservations: s.new_reservations_24h ?? 0,
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Pulse"
        subtitle={`Snapshot ao dia · ${otb.data ? formatDate(otb.data.as_of_date) : ""}`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Vendas YTD"
          value={pace.data?.sales_ytd_current_year}
          format="currency"
          loading={pace.isLoading}
          trend={pace.data ? { value: paceDelta, period: "vs mesmo período" } : undefined}
          helper={pace.data ? `${pace.data.reservations_ytd_current_year ?? 0} reservas` : undefined}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          label="OTB do ano"
          value={otb.data?.otb_revenue_current_year}
          format="currency"
          loading={otb.isLoading}
          trend={otb.data ? { value: otbDelta, period: "vs STLY" } : undefined}
          helper="confirmado p/ ano"
          icon={<Coins className="h-4 w-4" />}
        />
        <KpiCard
          label="BOB Futuro"
          value={otb.data?.bob_revenue}
          format="currency"
          helper="check-ins futuros"
          loading={otb.isLoading}
          icon={<Calendar className="h-4 w-4" />}
        />
        <KpiCard
          label="Active Properties"
          value={active.data?.count}
          format="number"
          helper="em operação 2026"
          loading={active.isLoading}
          icon={<Home className="h-4 w-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Booking pace — últimos 30 dias</CardTitle>
          <CardDescription>
            Receita gerada por novas reservas dia a dia.
          </CardDescription>
        </CardHeader>
        <CardContent className="pl-2 pb-4">
          {snapshots.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : paceData.length === 0 ? (
            <EmptyState message="Sem snapshots diários ainda. O job que popula daily_company_snapshots arranca no Sprint 6." />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={paceData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="paceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1B3A2D" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#1B3A2D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E5E5E5" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#737373" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#737373"
                  tickFormatter={(v) => formatEuro(v, { compact: true })}
                />
                <Tooltip
                  formatter={euroTooltipFormatter}
                  labelFormatter={(d) => formatDate(d as string)}
                  contentStyle={{ fontSize: 12, borderRadius: 6 }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#1B3A2D"
                  strokeWidth={2}
                  fill="url(#paceFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top 5 properties — mês corrente</CardTitle>
            <CardDescription>Ordenadas por PA revenue.</CardDescription>
          </CardHeader>
          <CardContent>
            {top.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (top.data ?? []).length === 0 ? (
              <EmptyState message="Sem reservas confirmadas no mês corrente ainda." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Property</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead className="text-right">Reservas</TableHead>
                    <TableHead className="text-right">PA Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(top.data ?? []).map((r) => (
                    <TableRow key={r.property_id}>
                      <TableCell className="font-medium">{r.canonical_name ?? "—"}</TableCell>
                      <TableCell>
                        {r.current_tier && (
                          <Badge variant={tierVariant(r.current_tier)}>{r.current_tier}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right num">{formatNumber(r.reservations_count)}</TableCell>
                      <TableCell className="text-right num font-medium">
                        {formatEuro(r.pa_revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Check-ins de hoje</CardTitle>
            <CardDescription>
              {checkins.data ? `${checkins.data.length} hóspedes` : "—"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {checkins.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (checkins.data ?? []).length === 0 ? (
              <EmptyState message="Sem check-ins agendados para hoje." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Property</TableHead>
                    <TableHead>Pax</TableHead>
                    <TableHead>Noites</TableHead>
                    <TableHead className="text-right">Gross</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(checkins.data ?? []).map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.property_name ?? "—"}</TableCell>
                      <TableCell className="num">{r.pax ?? "—"}</TableCell>
                      <TableCell className="num">{r.nights}</TableCell>
                      <TableCell className="text-right num">{formatEuro(r.gross_total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function tierVariant(tier: string): "default" | "info" | "warning" {
  if (tier === "LUXURY") return "warning";
  if (tier === "PREMIUM") return "info";
  return "default";
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-sm text-muted-foreground py-6 text-center">{message}</div>
  );
}
