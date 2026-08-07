import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { money, today, type Client } from "@/lib/store";

export function PaymentDialog({
  client,
  currency,
  onOpenChange,
  onPay,
}: {
  client: Client | null;
  currency: string;
  onOpenChange: (v: boolean) => void;
  onPay: (amount: number, penaltyPaid: number, paidOn: string) => void | Promise<void>;
}) {
  const [value, setValue] = useState("");
  const [penalty, setPenalty] = useState("0");
  const [date, setDate] = useState(today());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!client) return;
    setError(null);
    setDate(today());
    setPenalty(String(client.nextDue?.penalty ?? 0));
    setValue(String(client.nextDue ? client.nextDue.balance : client.balance));
  }, [client]);

  const submit = async () => {
    const amount = Number(value);
    if (!client) return;
    if (!(amount > 0)) return setError("Enter a payment greater than zero.");
    if (amount > client.balance) return setError("Payment cannot exceed the remaining balance.");
    setBusy(true);
    try {
      await onPay(amount, Math.max(0, Number(penalty) || 0), date);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record the payment.");
    } finally {
      setBusy(false);
    }
  };

  const remaining = client ? Math.max(0, client.balance - (Number(value) || 0)) : 0;

  return (
    <Dialog open={!!client} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            {client?.name} —{" "}
            {client?.nextDue ? `${client.nextDue.label} (${client.nextDue.monthLabel}) · ` : ""}
            balance {money(client?.balance ?? 0, currency)}. The amount is applied automatically to
            the oldest unpaid month.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="pay-amount">Amount paid</Label>
            <Input
              id="pay-amount"
              type="number"
              min={0}
              step="0.01"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <div className="flex gap-2">
              {[0.25, 0.5, 1].map((f) => (
                <Button
                  key={f}
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setValue(String(Math.round((client?.balance ?? 0) * f * 100) / 100))
                  }
                >
                  {f === 1 ? "Full balance" : `${f * 100}%`}
                </Button>
              ))}
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pay-penalty">Penalty collected</Label>
            <Input
              id="pay-penalty"
              type="number"
              min={0}
              step="0.01"
              value={penalty}
              onChange={(e) => setPenalty(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Auto-computed penalty due: {money(client?.penalty ?? 0, currency)}
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pay-date">Payment date</Label>
            <Input
              id="pay-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
            Remaining balance after this payment:{" "}
            <span className="font-semibold text-foreground">{money(remaining, currency)}</span>
          </p>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? "Saving…" : "Save payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
