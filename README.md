# Portugal Active — Dashboard (Sprint 2)

Dashboard React/TypeScript do Sprint 2, alimentado pela [Master Data SQL](https://github.com/ricardoviana-pa/Base-de-dados) (Supabase Postgres).

Substitui o dashboard antigo (`pa-guesty-api.portugalactive.workers.dev/dashboard`) que tinha 4 valores diferentes para a mesma métrica, ocupação a 0%, snapshots congelados há 7 semanas.

## Stack

- **Build:** Vite 8
- **UI:** React 19 + TypeScript + Tailwind CSS 3 (custom shadcn-style components)
- **Charts:** Recharts
- **Data:** TanStack Query + Supabase JS client (REST API)
- **Routing:** React Router v6
- **Icons:** lucide-react
- **Deployment:** Cloudflare Pages (auto-deploy on push to `main`)

## Páginas

| Rota | Página | Conteúdo |
|---|---|---|
| `/` | **Daily Pulse** | KPIs (OTB YTD vs STLY, BOB, Pace 7d, Active properties), booking pace 30d, Top 5 properties do mês, check-ins de hoje |
| `/performance` | **Performance** | Filtros (ano, tier, região, canal) + KPIs (Revenue, Reservas, ADR, Margem PA), revenue por mês (gross + PA), ADR por mês, channel mix, tier mix, tabela detalhada por property com export CSV |
| `/budget` | **Budget vs Real** | KPIs (Budget Anual, Forecast Atual, Realized YTD), cumulative chart real vs budget, variance mês a mês com cores, tabela por property com placeholders separados (ghost gap) |
| `/pipeline` | **Pipeline** | Quando o Pipedrive export estiver importado: KPIs (Open deals, Expected revenue, Avg deal, Conversion rate), Kanban por stage, Lost reasons, Lead sources |

## Setup local

```bash
git clone https://github.com/ricardoviana-pa/pa-dashboard.git
cd pa-dashboard
npm install

# Credenciais Supabase
cp .env.example .env.local
# Edita .env.local com VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY

npm run dev      # http://localhost:5173
npm run build    # produção → dist/
npm run preview  # serve a build de produção
```

## Variáveis de ambiente

```bash
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbG...
```

A **anon key** é segura para o frontend porque vai ser protegida por **RLS** (Row Level Security) no Sprint 5. Por agora, sem RLS, o gate é o **URL secreto** da Cloudflare Pages (subdomain random).

## Estrutura

```
src/
├── components/
│   ├── ui/                      ← shadcn-style primitives (card, button, table, badge, skeleton)
│   ├── kpi/                     ← KpiCard
│   └── layout/                  ← AppLayout, PageHeader
├── lib/
│   ├── supabase.ts              ← cliente Supabase JS
│   ├── queries.ts               ← fetcher functions + queryKeys (TanStack Query)
│   └── utils.ts                 ← cn(), formatEuro, formatPct, formatDate, ...
├── pages/
│   ├── DailyPulse.tsx
│   ├── Performance.tsx
│   ├── BudgetVsReal.tsx
│   └── Pipeline.tsx
├── types/
│   └── database.ts              ← tipos manuais (Sprint 5 substitui via supabase gen types)
├── App.tsx                      ← QueryClientProvider + BrowserRouter + Routes
├── main.tsx
└── index.css                    ← @tailwind + Inter fonts
```

## Queries SQL esperadas

Todas as queries usam `views` ou `tabelas` do schema Master Data:

| Página | Query |
|---|---|
| Daily Pulse | `v_otb_vs_stly`, `daily_company_snapshots`, `v_property_performance_monthly`, `v_reservation_current` (today's check-ins), `properties` (count active) |
| Performance | `v_property_performance_monthly`, `v_reservation_current` |
| Budget vs Real | `v_budget_vs_actual_monthly`, `budget_lines_property`, `v_property_performance_monthly` |
| Pipeline | `properties_pipeline`, `pipeline_stages` |

A view `v_budget_vs_actual_monthly` filtra por `budgets.status = 'APPROVED'`. Enquanto BUD2026_v1 estiver `DRAFT`, a página mostra um aviso e cai num modo de fallback que computa local­mente a partir de `budget_lines_property` + `v_property_performance_monthly`.

A view `v_otb_vs_stly` devolve uma única linha com OTB YTD, OTB STLY, BOB.

## Deployment — Cloudflare Pages

```
Build command:    npm run build
Build output:     dist
Node version:     20+
Env vars:         VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
```

1. Cloudflare dashboard → **Pages → Create a project → Connect to Git** → escolhe `ricardoviana-pa/pa-dashboard`
2. Aceita os defaults (build command/output já corretos para Vite)
3. Adiciona as duas env vars
4. Clica **Save and Deploy** — sai uma URL random tipo `pa-dashboard-9kj.pages.dev`
5. Mais tarde, **Custom domains → Add → dashboard.portugalactive.com** (Cloudflare DNS automaticamente cria o CNAME)

Sprint 2 vive na URL random como gate "URL secreto". Sprint 5 ativa Supabase Auth + RLS e expõe no `dashboard.portugalactive.com`.

## Decisões de design

- **shadcn por hand** — em vez de `npx shadcn-ui add` (que precisa de prompts interactivos), os primitives (`card`, `button`, `table`, `badge`, `skeleton`) estão escritos directamente em `src/components/ui/`. Mantém o mesmo design language; evita Radix dependencies extras.
- **Sem auth** — Sprint 2 não tem login. Sprint 5 adiciona Supabase Auth + RLS policies.
- **Sem persistência de UI state** — filtros perdem-se em refresh. Sprint 5 adiciona via Supabase user prefs.
- **TanStack Query staleTime 60s** — evita chuvas de requests; reset on demand.
- **Empty states explícitos** — quando uma view devolve 0 rows (típico em primeira utilização), mostra mensagem útil em vez de gráfico em branco.

## Sprint 3+

Sprint 3 (reconciliação fiscal vs EB Consultores) não toca no frontend.
Sprint 4 (live Guesty sync) trará valores frescos automáticamente — o dashboard re-fetcha em foco.
Sprint 5 traz auth + RLS + custom domain.
Sprint 6 traz `daily_company_snapshots` populada (cron 02:00) — o booking pace de 30d aparece.
Sprint 7 trará chat IA — botão extra na sidebar.
