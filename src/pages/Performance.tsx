import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { KpiCard } from "../components/kpi/KpiCard";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { fetchPerformanceMonthly, fetchReservationsCurrent, queryKeys } from "../lib/queries";
import { formatEuro, euroTooltipFormatter, formatMonthShort, formatNumber, formatPct } from "../lib/utils";

const TIERS = ["", "STANDARD", "PREMIUM", "LUXURY"] as const;
const REGIONS = ["", "ALTO_MINHO", "PORTO", "ALGARVE", "DOURO", "OTHER"] as const;
const CHANNELS = ["", "AIRBNB", "BOOKING", "DIRECT", "VRBO", "OLIVERS_TRAVEL", "MANUAL", "OTHER"] as const;

const CHART_COLORS = ["#1B3A2D", "#C46B2E", "#2C5F7C", "#2D7A4F", "#B5403A", "#737373"];

export default function Performance() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [tier, setTier] = useState<string>("");
  const [region, setRegion] = useState<string>("");
  const [channel, setChannel] = useState<string>("");

  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;

  const monthly = useQuery({
    queryKey: queryKeys.performanceMonthly(year),
    queryFn: () => fetchPerformanceMonthly(year),
  });

  const reservations = useQuery({
    queryKey: queryKeys.reservationCurrent({
      from: yearStart, to: yearEnd, tier, region, channel,
    }),
    queryFn: () => fetchReservationsCurrent({
      from: yearStart,
      to: yearEnd,
      tier: tier || undefined,
      region: region || undefined,
      channel: channel || undefined,
    }),
  });

  // KPIs computed from current reservations
  const kpis = useMemo(() => {
    const rs = reservations.data ?? [];
    const totalRevenue = rs.reduce((a, r) => a + (r.gross_total ?? 0), 0);
    const totalNights = rs.reduce((a, r) => a + (r.nights ?? 0), 0);
    const adr = totalNights > 0 ? totalRevenue / totalNights : 0;
    const paRevenue = rs.reduce((a, r) => a + (r.pa_revenue_gross ?? 0), 0);
    const margin = totalRevenue > 0 ? paRevenue / totalRevenue : 0;
    return { count: rs.length, totalRevenue, adr, margin, paRevenue };
  }, [reservations.data]);

  // Monthly aggregates
  const monthlyAgg = useMemo(() => {
    const acc: Record<number, { revenue: number; pa: number; reservations: number; nights: number }> = {};
    (monthly.data ?? []).forEach((r) => {
      const m = r.month;
      if (!acc[m]) acc[m] = { revenue: 0, pa: 0, reservations: 0, nights: 0 };
      acc[m].revenue += r.gross_revenue ?? 0;
      acc[m].pa += r.pa_revenue ?? 0;
      acc[m].reservations += r.reservations_count;
      acc[m].nights += r.total_nights ?? 0;
    });
    return Array.from({ length: 12 }, (_, i) => ({
      month: formatMonthShort(i + 1),
      revenue: acc[i + 1]?.revenue ?? 0,
      pa: acc[i + 1]?.pa ?? 0,
      adr: acc[i + 1] && acc[i + 1].nights > 0 ? acc[i + 1].revenue / acc[i + 1].nights : 0,
      reservations: acc[i + 1]?.reservations ?? 0,
    }));
  }, [monthly.data]);

  // Channel mix
  const channelMix = useMemo(() => {
    const map = new Map<string, number>();
    (reservations.data ?? []).forEach((r) => {
      map.set(r.channel, (map.get(r.channel) ?? 0) + (r.gross_total ?? 0));
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [reservations.data]);

  const tierMix = useMemo(() => {
    const map = new Map<string, number>();
    (reservations.data ?? []).forEach((r) => {
      const t = r.current_tier ?? "—";
      map.set(t, (map.get(t) ?? 0) + (r.gross_total ?? 0));
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [reservations.data]);

  // Property table aggregated from monthly view
  const propertyAgg = useMemo(() => {
    const acc: Record<string, {
      property_id: string; canonical_name: string; tier: string | null; region: string | null;
      reservations: number; nights: number; revenue: number; pa: number; owner: number;
    }> = {};
    (monthly.data ?? []).forEach((r) => {
      const k = r.property_id;
      if (!acc[k]) {
        acc[k] = {
          property_id: r.property_id,
          canonical_name: r.canonical_name ?? "—",
          tier: r.current_tier,
          region: r.region,
          reservations: 0, nights: 0, revenue: 0, pa: 0, owner: 0,
        };
      }
      acc[k].reservations += r.reservations_count;
      acc[k].nights += r.total_nights ?? 0;
      acc[k].revenue += r.gross_revenue ?? 0;
      acc[k].pa += r.pa_revenue ?? 0;
      acc[k].owner += r.owner_share ?? 0;
    });
    return Object.values(acc).sort((a, b) => b.pa - a.pa);
  }, [monthly.data]);

  function exportCsv() {
    const rows = [
      ["Property", "Tier", "Region", "Reservas", "Nights", "Gross", "PA Revenue", "Owner Share", "ADR"],
      ...propertyAgg.map((p) => [
        p.canonical_name, p.tier ?? "", p.region ?? "",
        p.reservations, p.nights, p.revenue.toFixed(2), p.pa.toFixed(2),
        p.owner.toFixed(2), (p.nights > 0 ? p.revenue / p.nights : 0).toFixed(2),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `performance-${year}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Performance" subtitle="Análise por property, mês, tier, canal." />

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <FilterSelect label="Ano" value={String(year)} onChange={(v) => setYear(Number(v))}
            options={[2024, 2025, 2026].map((y) => ({ value: String(y), label: String(y) }))} />
          <FilterSelect label="Tier" value={tier} onChange={setTier}
            options={TIERS.map((t) => ({ value: t, label: t || "Todos" }))} />
          <FilterSelect label="Região" value={region} onChange={setRegion}
            options={REGIONS.map((r) => ({ value: r, label: r ? r.replace("_", " ") : "Todas" }))} />
          <FilterSelect label="Canal" value={channel} onChange={setChannel}
            options={CHANNELS.map((c) => ({ value: c, label: c || "Todos" }))} />
          <div className="flex-1" />
          <Button variant="outline" size="sm" onClick={exportCsv}>Export CSV</Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Revenue" value={kpis.totalRevenue} format="currency" loading={reservations.isLoading} />
        <KpiCard label="Reservas" value={kpis.count} format="number" loading={reservations.isLoading} />
        <KpiCard label="ADR" value={kpis.adr} format="currency" helper="por noite" loading={reservations.isLoading} />
        <KpiCard label="Margem PA" value={kpis.margin} format="percent" helper={`PA revenue ${formatEuro(kpis.paRevenue)}`} loading={reservations.isLoading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Revenue por mês</CardTitle>
            <CardDescription>Soma de gross + PA revenue por mês de check-in.</CardDescription>
          </CardHeader>
          <CardContent>
            {monthly.isLoading ? <Skeleton className="h-72 w-full" /> : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthlyAgg} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#E5E5E5" strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#737373" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#737373" tickFormatter={(v) => formatEuro(v, { compact: true })} />
                  <Tooltip formatter={euroTooltipFormatter} contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                  <Legend />
                  <Bar dataKey="revenue" fill="#1B3A2D" name="Gross" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pa" fill="#C46B2E" name="PA Revenue" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>ADR por mês</CardTitle>
            <CardDescription>Average Daily Rate (gross / nights).</CardDescription>
          </CardHeader>
          <CardContent>
            {monthly.isLoading ? <Skeleton className="h-72 w-full" /> : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={monthlyAgg} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#E5E5E5" strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#737373" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#737373" tickFormatter={(v) => formatEuro(v, { compact: true })} />
                  <Tooltip formatter={euroTooltipFormatter} contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                  <Line type="monotone" dataKey="adr" stroke="#1B3A2D" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Channel mix</CardTitle>
            <CardDescription>Receita por canal de reserva.</CardDescription>
          </CardHeader>
          <CardContent>
            {reservations.isLoading ? <Skeleton className="h-72 w-full" /> : channelMix.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-8">Sem dados.</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={channelMix} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100}>
                    {channelMix.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={euroTooltipFormatter} contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tier mix</CardTitle>
            <CardDescription>Receita por tier (Standard/Premium/Luxury).</CardDescription>
          </CardHeader>
          <CardContent>
            {reservations.isLoading ? <Skeleton className="h-72 w-full" /> : tierMix.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-8">Sem dados.</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={tierMix} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100}>
                    {tierMix.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={euroTooltipFormatter} contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Property breakdown</CardTitle>
          <CardDescription>{propertyAgg.length} properties · ordenadas por PA revenue · ano {year}</CardDescription>
        </CardHeader>
        <CardContent>
          {monthly.isLoading ? <Skeleton className="h-96 w-full" /> : propertyAgg.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-8">Sem dados.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Property</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>Região</TableHead>
                  <TableHead className="text-right">Reservas</TableHead>
                  <TableHead className="text-right">Noites</TableHead>
                  <TableHead className="text-right">Gross</TableHead>
                  <TableHead className="text-right">PA Revenue</TableHead>
                  <TableHead className="text-right">Owner Share</TableHead>
                  <TableHead className="text-right">ADR</TableHead>
                  <TableHead className="text-right">PA %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {propertyAgg.map((p) => {
                  const adr = p.nights > 0 ? p.revenue / p.nights : null;
                  const paPct = p.revenue > 0 ? p.pa / p.revenue : null;
                  return (
                    <TableRow key={p.property_id}>
                      <TableCell className="font-medium">{p.canonical_name}</TableCell>
                      <TableCell>{p.tier && <Badge variant={tierVariant(p.tier)}>{p.tier}</Badge>}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.region?.replace("_", " ") ?? "—"}</TableCell>
                      <TableCell className="text-right num">{formatNumber(p.reservations)}</TableCell>
                      <TableCell className="text-right num">{formatNumber(p.nights)}</TableCell>
                      <TableCell className="text-right num">{formatEuro(p.revenue)}</TableCell>
                      <TableCell className="text-right num font-medium">{formatEuro(p.pa)}</TableCell>
                      <TableCell className="text-right num">{formatEuro(p.owner)}</TableCell>
                      <TableCell className="text-right num">{formatEuro(adr)}</TableCell>
                      <TableCell className="text-right num text-muted-foreground">{formatPct(paPct)}</TableCell>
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

function FilterSelect({
  label, value, onChange, options,
}: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="flex items-center gap-2">
      <label className="text-xs text-muted-foreground">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-md border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

function tierVariant(tier: string): "default" | "info" | "warning" {
  if (tier === "LUXURY") return "warning";
  if (tier === "PREMIUM") return "info";
  return "default";
}
