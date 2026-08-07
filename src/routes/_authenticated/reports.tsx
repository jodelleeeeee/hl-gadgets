import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { AppLayout } from "@/components/AppLayout";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, money, useClients, useSettings } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({
    meta: [
      { title: "Reports | Payment Tracker System" },
      { name: "description", content: "Visual breakdown of payment status and monthly billing." },
      { property: "og:title", content: "Reports | Payment Tracker System" },
      { property: "og:description", content: "Visual breakdown of payment status and billing." },
    ],
  }),
  component: Reports,
});

function Reports() {
  const { clients } = useClients();
  const { settings } = useSettings();

  const byStatus = useMemo(
    () =>
      (["Paid", "Pending", "Due Soon", "Overdue"] as const).map((s) => ({
        name: s,
        value: clients
          .filter((c) => c.status === s)
          .reduce((t, c) => t + (s === "Paid" ? c.paid : c.balance), 0),
        count: clients.filter((c) => c.status === s).length,
      })),
    [clients],
  );

  const byMonth = useMemo(() => {
    const map = new Map<string, number>();
    clients.forEach((c) =>
      c.installments.forEach((i) => {
        const key = i.month;
        map.set(key, (map.get(key) ?? 0) + i.amount);
      }),
    );
    return [...map.entries()].map(([name, total]) => ({ name, total }));
  }, [clients]);

  const colors = ["var(--success)", "var(--warning)", "var(--warning)", "var(--destructive)"];

  const exportCsv = () => {
    const header =
      "Client,Contact,Address,Amount,Down Payment,Terms,Months,Payment,Month,Due Date,Amount Due,Paid,Balance,Days Late,Penalty,Status";
    const body = clients
      .flatMap((c) =>
        c.installments.map((i) =>
          [
            c.name,
            c.contact,
            `"${(c.address ?? "").replace(/"/g, '""')}"`,
            c.totalAmount,
            c.downPayment,
            c.terms,
            c.months,
            i.label,
            i.month,
            i.dueDate,
            i.amount,
            i.paid,
            i.balance,
            i.daysLate,
            i.penalty,
            i.status,
          ].join(","),
        ),
      )
      .join("\n");
    const url = URL.createObjectURL(new Blob([`${header}\n${body}`], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "payment-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported");
  };


  return (
    <AppLayout title="Reports" subtitle="Payment analytics and export">
      <div className="flex justify-end">
        <Button onClick={exportCsv} variant="outline">
          <Download className="size-4" /> Export CSV
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <h2 className="text-lg font-semibold">Amount by status</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                  {byStatus.map((_, i) => (
                    <Cell key={i} fill={colors[i]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => money(v, settings.currency)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-card">
          <h2 className="text-lg font-semibold">Billing by due month</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip formatter={(v: number) => money(v, settings.currency)} />
                <Bar dataKey="total" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <h2 className="text-lg font-semibold">Status summary</h2>
        <div className="mt-4 overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Status</TableHead>
                <TableHead>Records</TableHead>
                <TableHead>Total amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {byStatus.map((s) => (
                <TableRow key={s.name}>
                  <TableCell>
                    {s.name}
                  </TableCell>
                  <TableCell>{s.count}</TableCell>
                  <TableCell>{money(s.value, settings.currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </AppLayout>
  );
}
