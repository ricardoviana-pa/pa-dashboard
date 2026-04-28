/**
 * TanStack Query keys + fetcher functions. Each function reads from a Supabase
 * view or table. Frontend components consume these via `useQuery`.
 */
import { supabase } from "./supabase";
import type {
  OtbVsStly,
  SalesPaceYtd,
  PropertyPerformanceMonthly,
  ReservationCurrent,
  ReservationMargin,
  BudgetVsActualMonthly,
  BudgetLineProperty,
  BudgetLineCompany,
  Property,
  PropertiesPipeline,
  PipelineStage,
  DailyCompanySnapshot,
} from "../types/database";

export const queryKeys = {
  otbVsStly: () => ["otb_vs_stly"] as const,
  salesPaceYtd: () => ["sales_pace_ytd"] as const,
  dailyCompanySnapshots: (limit: number) => ["daily_company_snapshots", limit] as const,
  performanceMonthly: (year: number, month?: number) =>
    ["v_property_performance_monthly", year, month] as const,
  reservationCurrent: (filters: ReservationFilters) =>
    ["v_reservation_current", filters] as const,
  reservationMargin: (from: string, to: string) =>
    ["v_reservation_margin", from, to] as const,
  budgetVsActual: (year: number) => ["v_budget_vs_actual_monthly", year] as const,
  budgetLineProperty: (year: number) => ["budget_lines_property", year] as const,
  budgetLineCompany: (year: number) => ["budget_lines_company", year] as const,
  properties: (status?: string) => ["properties", status] as const,
  pipeline: () => ["properties_pipeline"] as const,
  pipelineStages: () => ["pipeline_stages"] as const,
  channels: () => ["channels"] as const,
};

export interface ReservationFilters {
  from?: string;
  to?: string;
  tier?: string;
  region?: string;
  channel?: string;
  propertyIds?: string[];
}

// ─── Daily Pulse ─────────────────────────────────────────────────────────────

export async function fetchOtbVsStly(): Promise<OtbVsStly | null> {
  const { data, error } = await supabase
    .from("v_otb_vs_stly")
    .select("*")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as OtbVsStly | null;
}

export async function fetchSalesPaceYtd(): Promise<SalesPaceYtd | null> {
  const { data, error } = await supabase
    .from("v_sales_pace_ytd")
    .select("*")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as SalesPaceYtd | null;
}

export async function fetchDailyCompanySnapshots(limit: number): Promise<DailyCompanySnapshot[]> {
  const { data, error } = await supabase
    .from("daily_company_snapshots")
    .select("*")
    .order("snapshot_date", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as DailyCompanySnapshot[];
}

export async function fetchTopPropertiesThisMonth(limit = 5): Promise<PropertyPerformanceMonthly[]> {
  const now = new Date();
  const { data, error } = await supabase
    .from("v_property_performance_monthly")
    .select("*")
    .eq("year", now.getFullYear())
    .eq("month", now.getMonth() + 1)
    .order("pa_revenue", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as PropertyPerformanceMonthly[];
}

export async function fetchActivePropertiesCount(): Promise<{ count: number }> {
  const { count, error } = await supabase
    .from("properties")
    .select("*", { count: "exact", head: true })
    .eq("status", "ACTIVE");
  if (error) throw error;
  return { count: count ?? 0 };
}

export async function fetchTodaysCheckins(): Promise<ReservationCurrent[]> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("v_reservation_current")
    .select("*")
    .eq("checkin_date", today)
    .in("status", ["CONFIRMED", "COMPLETED"])
    .order("checkin_date");
  if (error) throw error;
  return (data ?? []) as ReservationCurrent[];
}

// ─── Performance ─────────────────────────────────────────────────────────────

export async function fetchPerformanceMonthly(year: number): Promise<PropertyPerformanceMonthly[]> {
  const { data, error } = await supabase
    .from("v_property_performance_monthly")
    .select("*")
    .eq("year", year)
    .order("pa_revenue", { ascending: false, nullsFirst: false });
  if (error) throw error;
  return (data ?? []) as PropertyPerformanceMonthly[];
}

export async function fetchReservationsCurrent(filters: ReservationFilters): Promise<ReservationCurrent[]> {
  let q = supabase.from("v_reservation_current").select("*").in("status", ["CONFIRMED", "COMPLETED"]);
  if (filters.from) q = q.gte("checkin_date", filters.from);
  if (filters.to) q = q.lte("checkin_date", filters.to);
  if (filters.tier) q = q.eq("current_tier", filters.tier);
  if (filters.region) q = q.eq("region", filters.region);
  if (filters.channel) q = q.eq("channel", filters.channel);
  if (filters.propertyIds && filters.propertyIds.length > 0) q = q.in("property_id", filters.propertyIds);
  const { data, error } = await q.limit(10000);
  if (error) throw error;
  return (data ?? []) as ReservationCurrent[];
}

export async function fetchReservationMargin(from: string, to: string): Promise<ReservationMargin[]> {
  const { data, error } = await supabase
    .from("v_reservation_margin")
    .select("*")
    .gte("checkin_date", from)
    .lte("checkin_date", to)
    .limit(10000);
  if (error) throw error;
  return (data ?? []) as ReservationMargin[];
}

// ─── Budget ──────────────────────────────────────────────────────────────────

export async function fetchBudgetVsActual(year: number): Promise<BudgetVsActualMonthly[]> {
  const { data, error } = await supabase
    .from("v_budget_vs_actual_monthly")
    .select("*")
    .eq("year", year)
    .order("month");
  if (error) throw error;
  return (data ?? []) as BudgetVsActualMonthly[];
}

export async function fetchBudgetLineProperty(year: number): Promise<BudgetLineProperty[]> {
  const { data, error } = await supabase
    .from("budget_lines_property")
    .select("*")
    .eq("year", year)
    .order("month");
  if (error) throw error;
  return (data ?? []) as BudgetLineProperty[];
}

export async function fetchBudgetLineCompany(year: number): Promise<BudgetLineCompany[]> {
  const { data, error } = await supabase
    .from("budget_lines_company")
    .select("*")
    .eq("year", year)
    .order("month");
  if (error) throw error;
  return (data ?? []) as BudgetLineCompany[];
}

// ─── Pipeline ────────────────────────────────────────────────────────────────

export async function fetchPipeline(): Promise<PropertiesPipeline[]> {
  const { data, error } = await supabase.from("properties_pipeline").select("*").limit(1000);
  if (error) throw error;
  return (data ?? []) as PropertiesPipeline[];
}

export async function fetchPipelineStages(): Promise<PipelineStage[]> {
  const { data, error } = await supabase
    .from("pipeline_stages")
    .select("*")
    .eq("active", true)
    .order("display_order");
  if (error) throw error;
  return (data ?? []) as PipelineStage[];
}

// ─── Properties (catalog) ────────────────────────────────────────────────────

export async function fetchProperties(status?: string): Promise<Property[]> {
  let q = supabase.from("properties").select(
    "id, canonical_name, display_name, region, city, current_tier, tipologia, bedrooms, status"
  );
  if (status) q = q.eq("status", status);
  const { data, error } = await q.order("canonical_name").limit(2000);
  if (error) throw error;
  return (data ?? []) as Property[];
}
