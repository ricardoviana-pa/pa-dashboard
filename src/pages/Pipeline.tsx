import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { KpiCard } from "../components/kpi/KpiCard";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { fetchPipeline, fetchPipelineStages, queryKeys } from "../lib/queries";
import { formatDate, formatEuro, formatNumber, formatPct } from "../lib/utils";
import type { PropertiesPipeline, PipelineStage } from "../types/database";

export default function Pipeline() {
  const deals = useQuery({ queryKey: queryKeys.pipeline(), queryFn: fetchPipeline });
  const stages = useQuery({ queryKey: queryKeys.pipelineStages(), queryFn: fetchPipelineStages });

  const kpis = useMemo(() => {
    const all = deals.data ?? [];
    const open = all.filter((d) => d.status === "OPEN");
    const won  = all.filter((d) => d.status === "WON").length;
    const lost = all.filter((d) => d.status === "LOST").length;
    const expected = open.reduce((a, d) => a + (d.expected_annual_revenue ?? 0), 0);
    const avg = open.length > 0 ? expected / open.length : 0;
    const conv = won + lost > 0 ? won / (won + lost) : 0;
    return { openCount: open.length, expected, avg, conv };
  }, [deals.data]);

  const byStage = useMemo(() => {
    const groups: Record<string, PropertiesPipeline[]> = {};
    (deals.data ?? [])
      .filter((d) => d.status === "OPEN")
      .forEach((d) => {
        const k = d.current_stage_id ?? "no_stage";
        (groups[k] = groups[k] || []).push(d);
      });
    return groups;
  }, [deals.data]);

  const orderedStages: PipelineStage[] = useMemo(() => {
    return (stages.data ?? [])
      .filter((s) => !s.is_won_stage && !s.is_lost_stage)
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
  }, [stages.data]);

  if (deals.isLoading || stages.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Pipeline" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if ((deals.data ?? []).length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Pipeline" subtitle="Aquisição de novas propriedades — Pipedrive sync." />
        <Card>
          <CardContent className="py-12">
            <div className="text-center space-y-2">
              <div className="text-base font-medium">Nenhuma deal ainda.</div>
              <div className="text-sm text-muted-foreground">
                O export do Pipedrive está pendente do Sprint 0 (referido em
                <code className="mx-1 px-1 bg-surface rounded">Pipedrive_Export_Sprint0.md</code>).
                Assim que o ficheiro estiver populado e importado para
                <code className="mx-1 px-1 bg-surface rounded">properties_pipeline</code>, esta página acende.
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Pipeline" subtitle="Deals abertos, ganhos e perdidos do Pipedrive." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Open Deals" value={kpis.openCount} format="number" />
        <KpiCard label="Expected Revenue" value={kpis.expected} format="currency" helper="anual estimado" />
        <KpiCard label="Avg Deal" value={kpis.avg} format="currency" />
        <KpiCard label="Conversion Rate" value={kpis.conv} format="percent" helper="won / (won + lost)" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kanban — open deals por stage</CardTitle>
          <CardDescription>
            Cada coluna é um stage. Cards mostram título, expected revenue e dias na stage.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {orderedStages.map((s) => {
              const cards = byStage[s.id] ?? [];
              return (
                <div key={s.id} className="min-w-[260px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {s.name}
                    </div>
                    <Badge variant="secondary">{cards.length}</Badge>
                  </div>
                  <div className="space-y-2">
                    {cards.map((d) => (
                      <div key={d.id} className="rounded-md border border-border bg-card p-3 hover:shadow-sm transition-shadow">
                        <div className="text-sm font-medium leading-tight">{d.title}</div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {d.contact_name ?? "—"}
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-xs num font-medium">
                            {formatEuro(d.expected_annual_revenue, { compact: true })}
                          </span>
                          {d.expected_close_date && (
                            <span className="text-xs text-muted-foreground">
                              {formatDate(d.expected_close_date)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                    {cards.length === 0 && (
                      <div className="text-xs text-muted-foreground text-center py-4">vazio</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Lost deals — por reason</CardTitle>
            <CardDescription>Análise de oportunidades perdidas.</CardDescription>
          </CardHeader>
          <CardContent>
            <LossReasonsTable deals={deals.data ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lead sources</CardTitle>
            <CardDescription>Por origem com taxa de conversão.</CardDescription>
          </CardHeader>
          <CardContent>
            <LeadSourcesTable deals={deals.data ?? []} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function LossReasonsTable({ deals }: { deals: PropertiesPipeline[] }) {
  const lost = deals.filter((d) => d.status === "LOST");
  if (lost.length === 0) {
    return <div className="text-sm text-muted-foreground py-4 text-center">Sem deals perdidas.</div>;
  }
  const byReason: Record<string, number> = {};
  lost.forEach((d) => {
    const k = d.loss_reason_id ?? "(none)";
    byReason[k] = (byReason[k] ?? 0) + 1;
  });
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Reason</TableHead>
          <TableHead className="text-right">Count</TableHead>
          <TableHead className="text-right">% do total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Object.entries(byReason).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
          <TableRow key={k}>
            <TableCell className="text-xs font-mono">{k}</TableCell>
            <TableCell className="text-right num">{formatNumber(v)}</TableCell>
            <TableCell className="text-right num text-muted-foreground">{formatPct(v / lost.length)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function LeadSourcesTable({ deals }: { deals: PropertiesPipeline[] }) {
  const bySource: Record<string, { open: number; won: number; lost: number }> = {};
  deals.forEach((d) => {
    const k = d.lead_source_id ?? "(none)";
    if (!bySource[k]) bySource[k] = { open: 0, won: 0, lost: 0 };
    if (d.status === "OPEN") bySource[k].open += 1;
    if (d.status === "WON") bySource[k].won += 1;
    if (d.status === "LOST") bySource[k].lost += 1;
  });
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Source</TableHead>
          <TableHead className="text-right">Open</TableHead>
          <TableHead className="text-right">Won</TableHead>
          <TableHead className="text-right">Lost</TableHead>
          <TableHead className="text-right">Conv %</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Object.entries(bySource).map(([k, v]) => {
          const decided = v.won + v.lost;
          const conv = decided > 0 ? v.won / decided : null;
          return (
            <TableRow key={k}>
              <TableCell className="text-xs font-mono">{k}</TableCell>
              <TableCell className="text-right num">{v.open}</TableCell>
              <TableCell className="text-right num">{v.won}</TableCell>
              <TableCell className="text-right num">{v.lost}</TableCell>
              <TableCell className="text-right num">{formatPct(conv)}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
