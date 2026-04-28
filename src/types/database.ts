/**
 * Hand-rolled types for the views and tables we read from. Sprint 2 ships these
 * inline; Sprint 5 will replace them with output of `supabase gen types typescript`.
 */

export interface OtbVsStly {
  otb_revenue_current_year: number | null;
  otb_reservations_current_year: number | null;
  otb_revenue_stly: number | null;
  otb_reservations_stly: number | null;
  bob_revenue: number | null;
  as_of_date: string;
}

export interface SalesPaceYtd {
  sales_ytd_current_year: number | null;
  reservations_ytd_current_year: number | null;
  sales_ytd_prior_year: number | null;
  reservations_ytd_prior_year: number | null;
  as_of_date: string;
}

export interface PropertyPerformanceMonthly {
  property_id: string;
  canonical_name: string | null;
  region: string | null;
  current_tier: "STANDARD" | "PREMIUM" | "LUXURY" | null;
  year: number;
  month: number;
  reservations_count: number;
  total_nights: number | null;
  gross_revenue: number | null;
  pa_revenue: number | null;
  owner_share: number | null;
  adr: number | null;
  avg_los: number | null;
}

export interface ReservationCurrent {
  id: string;
  source_system: string;
  source_id: string;
  channel: string;
  booked_at: string;
  property_id: string;
  property_name: string | null;
  region: string | null;
  current_tier: "STANDARD" | "PREMIUM" | "LUXURY" | null;
  tipologia: string | null;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";
  checkin_date: string;
  checkout_date: string;
  nights: number;
  adults: number | null;
  children: number | null;
  babies: number | null;
  pax: number | null;
  gross_total: number;
  cleaning_fee_gross: number;
  channel_commission: number;
  channel_commission_pct: number | null;
  pa_commission_rate: number;
  net_stay: number | null;
  pa_revenue_gross: number | null;
  owner_share: number | null;
  vat_stay: number;
  lead_time_days: number | null;
}

export interface ReservationMargin {
  reservation_id: string;
  property_id: string;
  property_name: string | null;
  checkin_date: string;
  gross_total: number;
  pa_revenue_gross: number | null;
  direct_cleaning_cost: number;
  direct_laundry_cost: number;
  margin_direct: number | null;
  margin_direct_pct: number | null;
}

export interface BudgetVsActualMonthly {
  entity_id: string;
  year: number;
  month: number;
  property_id: string | null;
  placeholder_label: string | null;
  property_label: string | null;
  budget_revenue: number | null;
  actual_revenue: number;
  variance_revenue: number;
  variance_pct: number | null;
  budget_margin: number | null;
  budget_margin_pct: number | null;
}

export interface BudgetLineProperty {
  id: number;
  budget_id: string;
  property_id: string | null;
  placeholder_label: string | null;
  property_label: string | null;
  year: number;
  month: number;
  occupancy_pct: number | null;
  num_reservations: number | null;
  avg_daily_rate: number | null;
  revenue_amount: number | null;
  owner_share_amount: number | null;
  platform_fees_amount: number | null;
  marketing_amount: number | null;
  cleaning_amount: number | null;
  maintenance_amount: number | null;
  checkin_amount: number | null;
  onboarding_amount: number | null;
  other_amount: number | null;
  margin_amount: number | null;
  margin_pct: number | null;
}

export interface BudgetLineCompany {
  id: number;
  budget_id: string;
  year: number;
  month: number;
  category: string;
  subcategory: string | null;
  amount: number;
  notes: string | null;
}

export interface Property {
  id: string;
  canonical_name: string;
  display_name: string;
  region: string | null;
  city: string | null;
  current_tier: "STANDARD" | "PREMIUM" | "LUXURY" | null;
  tipologia: string | null;
  bedrooms: number | null;
  status: "DRAFT" | "ONBOARDING" | "ACTIVE" | "PAUSED" | "OFFBOARDED";
}

export interface PropertiesPipeline {
  id: string;
  pipedrive_deal_id: string | null;
  title: string;
  property_address: string | null;
  property_type: string | null;
  contact_name: string | null;
  contact_email: string | null;
  current_stage_id: string | null;
  status: "OPEN" | "WON" | "LOST" | "ARCHIVED";
  lead_source_id: string | null;
  loss_reason_id: string | null;
  expected_annual_revenue: number | null;
  expected_pa_revenue: number | null;
  pipedrive_created_at: string | null;
  expected_close_date: string | null;
}

export interface PipelineStage {
  id: string;
  pipedrive_stage_id: string | null;
  name: string;
  display_order: number | null;
  pipeline_name: string | null;
  is_won_stage: boolean;
  is_lost_stage: boolean;
  active: boolean;
}

export interface DailyCompanySnapshot {
  id: number;
  snapshot_date: string;
  active_properties: number | null;
  paused_properties: number | null;
  onboarding_properties: number | null;
  otb_revenue_ytd: number | null;
  otb_revenue_current_year: number | null;
  bob_revenue: number | null;
  realized_revenue_ytd: number | null;
  new_reservations_24h: number | null;
  new_revenue_24h: number | null;
  cancellations_24h: number | null;
  estimated_pa_revenue_ytd: number | null;
  open_pipeline_deals: number | null;
}

// Minimal shape for supabase-js generic constraints — Sprint 5 replaces with full schema.
export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
