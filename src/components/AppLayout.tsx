import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Settings as SettingsIcon,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/lib/store";
import { cn } from "@/lib/utils";

// Point directly to logo.png in the public folder
const logoUrl = "/logo.png";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/clients", label: "Clients", icon: Users },
  { to: "/payments", label: "Payments", icon: CreditCard },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

export function AppLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { settings } = useSettings();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    toast.success("Logged out");
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="flex min-h-screen bg-background font-sans">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex print:hidden">
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
          <img
            src={logoUrl}
            alt={`${settings.companyName} logo`}
            className="size-11 rounded-full object-cover"
          />
          <span className="text-sm font-extrabold uppercase tracking-widest">
            {settings.companyName}
          </span>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-card"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-5" />
                {label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={signOut}
          className="m-3 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <LogOut className="size-5" />
          Logout
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 md:px-8 print:hidden">
          <nav className="flex gap-1 overflow-x-auto md:hidden">
            {nav.map(({ to, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  "rounded-lg p-2",
                  pathname === to ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" />
              </Link>
            ))}
          </nav>
          <span className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
            <img src={logoUrl} alt="" className="size-6 rounded-full md:hidden" />
            {settings.companyName}
          </span>
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
              {settings.adminName.slice(0, 2).toUpperCase()}
            </span>
            <span className="text-sm font-medium">{settings.adminName}</span>
            <button
              onClick={signOut}
              className="ml-2 rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden"
              aria-label="Logout"
            >
              <LogOut className="size-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl print:hidden">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground print:hidden">{subtitle}</p>
          <div className="mt-6 space-y-6">{children}</div>
        </main>

        <footer className="border-t border-border bg-card px-4 py-4 text-center text-xs text-muted-foreground md:px-8 print:hidden">
          © {new Date().getFullYear()} {settings.companyName}. All rights reserved.
        </footer>
      </div>
    </div>
  );
}