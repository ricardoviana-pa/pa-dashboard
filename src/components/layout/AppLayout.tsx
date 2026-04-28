import { NavLink, Outlet } from "react-router-dom";
import { BarChart3, Home, PieChart, TrendingUp, Workflow, Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "../../lib/utils";

const NAV = [
  { to: "/",            label: "Daily Pulse",   icon: Home },
  { to: "/performance", label: "Performance",   icon: BarChart3 },
  { to: "/budget",      label: "Budget vs Real", icon: TrendingUp },
  { to: "/pipeline",    label: "Pipeline",      icon: Workflow },
];

export function AppLayout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Sidebar — fixed on lg+, drawer on mobile */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-primary text-primary-foreground transform transition-transform lg:translate-x-0 lg:static lg:inset-auto",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center gap-3 px-6 py-6 border-b border-primary-600">
          <PieChart className="h-6 w-6 text-accent" />
          <div>
            <div className="font-semibold tracking-tight">Portugal Active</div>
            <div className="text-xs text-primary-50/70">Master Dashboard</div>
          </div>
        </div>
        <nav className="px-3 py-4 space-y-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-600 text-primary-foreground"
                    : "text-primary-50/80 hover:bg-primary-600 hover:text-primary-foreground"
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 px-6 py-4 text-xs text-primary-50/50 border-t border-primary-600">
          Sprint 2 · sem auth · URL secreto
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col lg:ml-0">
        <header className="sticky top-0 z-20 flex items-center gap-4 px-4 lg:px-8 h-16 border-b border-border bg-card/80 backdrop-blur">
          <button
            type="button"
            className="lg:hidden p-2 -ml-2 rounded-md hover:bg-surface"
            onClick={() => setOpen((s) => !s)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex-1" />
          <div className="text-xs text-muted-foreground">
            {new Intl.DateTimeFormat("pt-PT", {
              weekday: "long", day: "numeric", month: "long", year: "numeric",
            }).format(new Date())}
          </div>
        </header>
        <main className="flex-1 px-4 lg:px-8 py-6 lg:py-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
