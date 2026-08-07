import { Printer } from "lucide-react";

import type { ReceiptData } from "@/components/ReceiptDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, money, type Client, type Status } from "@/lib/store";
import { cn } from "@/lib/utils";

function Pill({ status }: { status: Status }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-medium",
        status === "Paid" && "border-success/30 bg-success-soft text-success",
        status === "Pending" && "border-warning/40 bg-warning-soft text-warning-foreground",
        status === "Due Soon" && "border-warning bg-warning text-warning-foreground",
        status === "Overdue" && "border-destructive bg-destructive text-destructive-foreground",
      )}
    >
      {status}
    </Badge>
  );
}

export function ScheduleDialog({
  client,
  currency,
  onOpenChange,
  onPrintReceipt,
}: {
  client: Client | null;
  currency: string;
  onOpenChange: (v: boolean) => void;
  onPrintReceipt?: (data: ReceiptData) => void;
}) {
  return (
    <Dialog open={!!client} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Payment record — {client?.name}</DialogTitle>
          <DialogDescription>
            {client?.gadgetName} {client?.brand} {client?.model} · price{" "}
            {money(client?.price ?? 0, currency)} + interest {money(client?.interest ?? 0, currency)}{" "}
            = {money(client?.totalAmount ?? 0, currency)} · down payment{" "}
            {money(client?.downPayment ?? 0, currency)} · {client?.terms} · {client?.months} month(s)
            × {money(client?.monthly ?? 0, currency)}
            {client?.address ? ` · ${client.address}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Months paid</p>
            <p className="text-xl font-bold text-success">
              {client?.installments.filter((i) => i.status === "Paid").length ?? 0} /{" "}
              {client?.months ?? 0}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Balance</p>
            <p className="text-xl font-bold">{money(client?.balance ?? 0, currency)}</p>
          </div>
          <div className="rounded-lg border border-destructive/30 bg-danger-soft p-3">
            <p className="text-xs text-muted-foreground">Missed months</p>
            <p className="text-xl font-bold text-destructive">{client?.missedMonths ?? 0}</p>
          </div>
          <div className="rounded-lg border border-destructive/30 bg-danger-soft p-3">
            <p className="text-xs text-muted-foreground">Total penalty</p>
            <p className="text-xl font-bold text-destructive">
              {money(client?.penalty ?? 0, currency)}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Payment</TableHead>
                <TableHead>Month</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Days late</TableHead>
                <TableHead>Penalty</TableHead>
                <TableHead>Total due</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {client?.installments.map((i) => (
                <TableRow
                  key={i.index}
                  className={cn(
                    i.status === "Overdue" && "bg-danger-soft/80",
                    i.status === "Due Soon" && "bg-warning-soft/70",
                    i.status === "Paid" && "bg-success-soft/40",
                  )}
                >
                  <TableCell className="whitespace-nowrap font-medium">{i.label}</TableCell>
                  <TableCell className="whitespace-nowrap">{i.month}</TableCell>
                  <TableCell>{i.year}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(i.dueDate)}</TableCell>
                  <TableCell>{money(i.amount, currency)}</TableCell>
                  <TableCell className="text-success">{money(i.paid, currency)}</TableCell>
                  <TableCell className="font-semibold">{money(i.balance, currency)}</TableCell>
                  <TableCell className={cn(i.daysLate > 0 && "font-semibold text-destructive")}>
                    {i.daysLate > 0 ? `${i.daysLate} day(s)` : "—"}
                  </TableCell>
                  <TableCell className={cn(i.penalty > 0 && "font-semibold text-destructive")}>
                    {i.penalty > 0 ? money(i.penalty, currency) : "—"}
                  </TableCell>
                  <TableCell className="font-semibold">{money(i.total, currency)}</TableCell>
                  <TableCell>
                    <Pill status={i.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <h3 className="text-sm font-semibold">Payment history</h3>
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Receipt no.</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Penalty paid</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {client && client.payments.length > 0 ? (
                client.payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{String(p.receiptNo).padStart(6, "0")}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(p.paidOn)}</TableCell>
                    <TableCell className="text-success">{money(p.amount, currency)}</TableCell>
                    <TableCell>{money(p.penaltyPaid, currency)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          onPrintReceipt?.({
                            client,
                            payment: p,
                            installmentLabel: `Payment on ${formatDate(p.paidOn)}`,
                          })
                        }
                      >
                        <Printer className="mr-2 size-4" />
                        Print
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                    No payments recorded yet (down payment only).
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
