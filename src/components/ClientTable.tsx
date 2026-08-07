import { Eye, Pencil, Plus, Receipt, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ClientDialog } from "@/components/ClientDialog";
import { PaymentDialog } from "@/components/PaymentDialog";
import { ReceiptDialog, type ReceiptData } from "@/components/ReceiptDialog";
import { ScheduleDialog } from "@/components/ScheduleDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MONTH_NAMES,
  STATUSES,
  formatDate,
  money,
  useClients,
  useSettings,
  type Client,
  type ClientDraft,
  type Status,
} from "@/lib/store";
import { cn } from "@/lib/utils";

function StatusPill({ status }: { status: Status }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-semibold",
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

export function ClientTable({ title = "Clients and Payments" }: { title?: string }) {
  const { clients, ready, add, update, remove, addPayment } = useClients();
  const { settings } = useSettings();
  const currency = settings.currency;

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [month, setMonth] = useState<string>("all");
  const [year, setYear] = useState<string>("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [paying, setPaying] = useState<Client | null>(null);
  const [viewing, setViewing] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState<Client | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const years = useMemo(() => {
    const set = new Set<number>();
    clients.forEach((c) => c.installments.forEach((i) => set.add(i.year)));
    return [...set].sort();
  }, [clients]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      const matchQ =
        !q ||
        [c.name, c.contact, c.address, c.gadgetName, c.brand, c.model]
          .join(" ")
          .toLowerCase()
          .includes(q);
      const matchS = status === "all" || c.status === status;
      const matchM =
        month === "all" || c.installments.some((i) => i.month === month);
      const matchY = year === "all" || c.installments.some((i) => String(i.year) === year);
      return matchQ && matchS && matchM && matchY;
    });
  }, [clients, query, status, month, year]);

  const save = async (draft: ClientDraft) => {
    if (editing) {
      await update(editing.id, draft);
      toast.success("Client updated");
    } else {
      await add(draft);
      toast.success("Client added");
    }
  };

  const pay = async (amount: number, penaltyPaid: number, paidOn: string) => {
    if (!paying) return;
    const label = paying.nextDue ? `${paying.nextDue.label} — ${paying.nextDue.monthLabel}` : "Payment";
    const row = await addPayment(paying.id, amount, penaltyPaid, paidOn);
    toast.success(`Payment of ${money(amount, currency)} recorded`);
    setReceipt({
      client: { ...paying, balance: Math.max(0, paying.balance - amount) },
      payment: {
        id: row.id,
        receiptNo: Number(row.receipt_no),
        amount,
        penaltyPaid,
        paidOn,
        note: "",
      },
      installmentLabel: label,
    });
  };

  return (
    <section className="rounded-xl border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">
            {rows.length} of {clients.length} client(s)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, gadget, address…"
              className="w-56 pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All months</SelectItem>
              {MONTH_NAMES.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-28">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All years</SelectItem>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="mr-2 size-4" />
            Add Client
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60">
              <TableHead>Client</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Gadget</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Down</TableHead>
              <TableHead>Paid</TableHead>
              <TableHead>Balance</TableHead>
              <TableHead>Months</TableHead>
              <TableHead>Next payment</TableHead>
              <TableHead>Due date</TableHead>
              <TableHead>Penalty</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!ready ? (
              <TableRow>
                <TableCell colSpan={13} className="py-10 text-center text-muted-foreground">
                  Loading records…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={13} className="py-10 text-center text-muted-foreground">
                  No clients found.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((c) => (
                <TableRow
                  key={c.id}
                  className={cn(
                    c.status === "Overdue" && "bg-danger-soft/80",
                    c.status === "Due Soon" && "bg-warning-soft/70",
                    c.status === "Paid" && "bg-success-soft/40",
                  )}
                >
                  <TableCell className="min-w-40">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.address}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{c.contact}</TableCell>
                  <TableCell className="min-w-32 text-xs">
                    {c.gadgetName}
                    <span className="block text-muted-foreground">
                      {[c.brand, c.model].filter(Boolean).join(" ")}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{money(c.totalAmount, currency)}</TableCell>
                  <TableCell className="whitespace-nowrap">{money(c.downPayment, currency)}</TableCell>
                  <TableCell className="whitespace-nowrap text-success">
                    {money(c.paid, currency)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold">
                    {money(c.balance, currency)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {c.installments.filter((i) => i.status === "Paid").length}/{c.months} ·{" "}
                    {c.terms}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {c.nextDue ? `${c.nextDue.label} (${c.nextDue.monthLabel})` : "Completed"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {c.nextDue ? formatDate(c.nextDue.dueDate) : "—"}
                  </TableCell>
                  <TableCell
                    className={cn("whitespace-nowrap", c.penalty > 0 && "font-semibold text-destructive")}
                  >
                    {c.penalty > 0 ? money(c.penalty, currency) : "—"}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={c.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        title="View payment record"
                        onClick={() => setViewing(c)}
                      >
                        <Eye className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Record payment"
                        disabled={c.balance <= 0}
                        onClick={() => setPaying(c)}
                      >
                        <Receipt className="size-4 text-success" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Edit"
                        onClick={() => {
                          setEditing(c);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Delete"
                        onClick={() => setDeleting(c)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <ClientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing}
        currency={currency}
        onSubmit={save}
      />
      <PaymentDialog
        client={paying}
        currency={currency}
        onOpenChange={(v) => !v && setPaying(null)}
        onPay={pay}
      />
      <ScheduleDialog
        client={viewing}
        currency={currency}
        onOpenChange={(v) => !v && setViewing(null)}
        onPrintReceipt={(data) => setReceipt(data)}
      />
      <ReceiptDialog
        data={receipt}
        companyName={settings.companyName}
        currency={currency}
        onOpenChange={(v) => !v && setReceipt(null)}
      />

      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the client and all of their payment records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleting) return;
                await remove(deleting.id);
                toast.success("Client deleted");
                setDeleting(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
