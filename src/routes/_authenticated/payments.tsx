import { createFileRoute } from "@tanstack/react-router";

import { AppLayout } from "@/components/AppLayout";
import { ClientTable } from "@/components/ClientTable";
import { StatCard } from "@/components/StatCard";
import { money, thisMonthTotals, useClients, useSettings } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({
    meta: [
      { title: "Payments | Payment Tracker System" },
      { name: "description", content: "Review collected, pending and overdue payment amounts." },
      { property: "og:title", content: "Payments | Payment Tracker System" },
      { property: "og:description", content: "Review collected, pending and overdue amounts." },
    ],
  }),
  component: Payments,
});

function Payments() {
  const { clients } = useClients();
  const { settings } = useSettings();
  const month = thisMonthTotals(clients);
  const collected = clients.reduce((t, c) => t + c.paid, 0);
  const pending = clients
    .filter((c) => c.status === "Pending" || c.status === "Due Soon")
    .reduce((t, c) => t + c.balance, 0);
  const overdue = clients.filter((c) => c.status === "Overdue").reduce((t, c) => t + c.balance, 0);

  return (
    <AppLayout title="Payments" subtitle="All payment transactions and balances">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="info"
          label="To collect this month"
          value={money(month.expected, settings.currency)}
          hint={`Expected income this month — ${money(month.toCollect, settings.currency)} still unpaid`}
        />
        <StatCard
          tone="success"
          label="Collected"
          value={money(collected, settings.currency)}
          hint="Total paid amount (deducted from balances)"
        />
        <StatCard
          tone="warning"
          label="Pending"
          value={money(pending, settings.currency)}
          hint="Remaining balance not yet due"
        />
        <StatCard
          tone="danger"
          label="Overdue"
          value={money(overdue, settings.currency)}
          hint="Past due balance"
        />

        <StatCard
          tone="danger"
          label="Penalties"
          value={money(
            clients.reduce((t, c) => t + c.penalty, 0),
            settings.currency,
          )}
          hint="Auto-computed from late months"
        />

      </div>

      <ClientTable title="Payment Records" />
    </AppLayout>
  );
}
