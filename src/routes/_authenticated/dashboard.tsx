import { createFileRoute } from "@tanstack/react-router";

import { AppLayout } from "@/components/AppLayout";
import { ClientTable } from "@/components/ClientTable";
import { StatCard } from "@/components/StatCard";
import {
  collectionByMonth,
  money,
  monthLabel,
  thisMonthTotals,
  useClients,
  useSettings,
} from "@/lib/store";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard | Payment Tracker System" },
      {
        name: "description",
        content:
          "Track client payments, dues and overdue balances in one simple payment tracker dashboard.",
      },
      { property: "og:title", content: "Dashboard | Payment Tracker System" },
      {
        property: "og:description",
        content: "Track client payments, dues and overdue balances in one dashboard.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { clients } = useClients();
  const { settings } = useSettings();
  const count = (s: string) => clients.filter((c) => c.status === s).length;
  const month = thisMonthTotals(clients);
  const upcoming = collectionByMonth(clients, 6);

  return (
    <AppLayout title="Dashboard" subtitle="Payment overview and summary">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="info"
          label="Total Clients"
          value={clients.length}
          hint="All registered clients"
        />
        <StatCard
          tone="warning"
          label="Pending Payments"
          value={count("Pending")}
          hint="Payments not yet paid"
        />
        <StatCard
          tone="danger"
          label="Overdue / Due Soon"
          value={count("Overdue") + count("Due Soon")}
          hint="Past due or due within 3 days"
        />
        <StatCard
          tone="success"
          label="Paid Payments"
          value={count("Paid")}
          hint="All paid transactions"
        />
      </div>

      <section className="rounded-xl border border-border bg-card p-5 shadow-card">
        <h2 className="text-lg font-semibold">This month</h2>
        <p className="text-sm text-muted-foreground">
          Money expected for {monthLabel(new Date().toISOString().slice(0, 10))}, with payments
          already deducted.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border-2 border-primary/40 bg-primary/5 p-4">
            <p className="text-xs text-muted-foreground">
              Total to collect this month ({month.count} clients)
            </p>
            <p className="text-2xl font-bold text-primary">
              {money(month.expected, settings.currency)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Billed {money(month.billed, settings.currency)} + penalties{" "}
              {money(month.penalty, settings.currency)}
            </p>
          </div>
          <div className="rounded-lg border border-success/30 bg-success-soft p-4">
            <p className="text-xs text-muted-foreground">Already received</p>
            <p className="text-2xl font-bold text-success">
              {money(month.collected, settings.currency)}
            </p>
          </div>
          <div className="rounded-lg border border-destructive/30 bg-danger-soft p-4">
            <p className="text-xs text-muted-foreground">Still to collect</p>
            <p className="text-2xl font-bold text-destructive">
              {money(month.toCollect, settings.currency)}
            </p>
          </div>
          <div className="rounded-lg border border-destructive/30 bg-danger-soft p-4">
            <p className="text-xs text-muted-foreground">Total penalty (all months)</p>
            <p className="text-2xl font-bold text-destructive">
              {money(
                clients.reduce((t, c) => t + c.penalty, 0),
                settings.currency,
              )}
            </p>
          </div>
        </div>

        <h3 className="mt-6 text-sm font-semibold">Expected collection per month</h3>
        <div className="mt-2 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left">
              <tr>
                <th className="px-3 py-2 font-medium">Month</th>
                <th className="px-3 py-2 font-medium">Clients</th>
                <th className="px-3 py-2 font-medium">Expected</th>
                <th className="px-3 py-2 font-medium">Received</th>
                <th className="px-3 py-2 font-medium">To collect</th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map((m) => (
                <tr key={m.key} className="border-t border-border">
                  <td className="whitespace-nowrap px-3 py-2 font-medium">{m.label}</td>
                  <td className="px-3 py-2 text-muted-foreground">{m.clients}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-semibold">
                    {money(m.expected, settings.currency)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-success">
                    {money(m.collected, settings.currency)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-destructive">
                    {money(m.toCollect, settings.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>


      <ClientTable title="Clients and Payments" />
    </AppLayout>
  );
}
