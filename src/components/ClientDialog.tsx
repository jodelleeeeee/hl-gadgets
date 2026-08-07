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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TERMS,
  addMonths,
  formatDate,
  money,
  today,
  type Client,
  type ClientDraft,
  type Terms,
} from "@/lib/store";

const empty: ClientDraft = {
  name: "",
  contact: "",
  purok: "",
  street: "",
  barangay: "",
  municipality: "",
  gadgetName: "",
  brand: "",
  model: "",
  serialNumber: "",
  price: 0,
  downPayment: 0,
  interestRate: 0,
  interestAmount: 0,
  months: 1,
  terms: "Monthly",
  startDate: today(),
  dueDate: addMonths(today(), 1),
};

export function ClientDialog({
  open,
  onOpenChange,
  initial,
  currency = "₱",
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Client | null;
  currency?: string;
  onSubmit: (draft: ClientDraft) => void | Promise<void>;
}) {
  const [draft, setDraft] = useState<ClientDraft>(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDraft(
      initial
        ? {
            name: initial.name,
            contact: initial.contact,
            purok: initial.purok,
            street: initial.street,
            barangay: initial.barangay,
            municipality: initial.municipality,
            gadgetName: initial.gadgetName,
            brand: initial.brand,
            model: initial.model,
            serialNumber: initial.serialNumber,
            price: initial.price,
            downPayment: initial.downPayment,
            interestRate: initial.interestRate,
            interestAmount: initial.interestAmount,
            months: initial.months,
            terms: initial.terms,
            startDate: initial.startDate,
            dueDate: initial.dueDate,
          }
        : empty,
    );
  }, [open, initial]);

  const set = (patch: Partial<ClientDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const num = (v: string) => Number(v) || 0;

  const months = Math.max(1, Math.round(draft.months || 1));
  const interest =
    draft.interestAmount > 0
      ? draft.interestAmount
      : Math.round(((draft.price * draft.interestRate) / 100) * 100) / 100;
  const total = draft.price + interest;
  const financed = Math.max(0, total - draft.downPayment);
  const monthly = Math.round((financed / months) * 100) / 100;

  const submit = async () => {
    if (!draft.name.trim()) return setError("Client name is required.");
    if (!draft.contact.trim()) return setError("Contact number is required.");
    if (!draft.barangay.trim()) return setError("Barangay is required.");
    if (!draft.gadgetName.trim()) return setError("Gadget name is required.");
    if (!(draft.price > 0)) return setError("Gadget price must be greater than zero.");
    if (draft.downPayment < 0) return setError("Down payment cannot be negative.");
    if (draft.downPayment > total) return setError("Down payment cannot exceed the total amount.");
    if (!draft.startDate) return setError("Loan start date is required.");
    if (!draft.dueDate) return setError("First due date is required.");
    setBusy(true);
    try {
      await onSubmit({
        ...draft,
        months,
        name: draft.name.trim(),
        contact: draft.contact.trim(),
        gadgetName: draft.gadgetName.trim(),
      });
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the client.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit client" : "Add client"}</DialogTitle>
          <DialogDescription>
            Interest, monthly amount, schedule, status and penalties are computed automatically.
          </DialogDescription>
        </DialogHeader>

        <h3 className="text-sm font-semibold">Client information</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              value={draft.name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="Juan Dela Cruz"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="contact">Contact no.</Label>
            <Input
              id="contact"
              value={draft.contact}
              onChange={(e) => set({ contact: e.target.value })}
              placeholder="0912-345-6789"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="purok">Purok</Label>
            <Input
              id="purok"
              value={draft.purok}
              onChange={(e) => set({ purok: e.target.value })}
              placeholder="1"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="street">Street</Label>
            <Input
              id="street"
              value={draft.street}
              onChange={(e) => set({ street: e.target.value })}
              placeholder="Rizal St."
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="brgy">Barangay</Label>
            <Input
              id="brgy"
              value={draft.barangay}
              onChange={(e) => set({ barangay: e.target.value })}
              placeholder="Poblacion"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="muni">Municipality</Label>
            <Input
              id="muni"
              value={draft.municipality}
              onChange={(e) => set({ municipality: e.target.value })}
              placeholder="Malaybalay"
            />
          </div>
        </div>

        <h3 className="mt-2 text-sm font-semibold">Gadget information</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="gadget">Gadget name</Label>
            <Input
              id="gadget"
              value={draft.gadgetName}
              onChange={(e) => set({ gadgetName: e.target.value })}
              placeholder="Smartphone"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="brand">Brand</Label>
            <Input
              id="brand"
              value={draft.brand}
              onChange={(e) => set({ brand: e.target.value })}
              placeholder="Samsung"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="model">Model</Label>
            <Input
              id="model"
              value={draft.model}
              onChange={(e) => set({ model: e.target.value })}
              placeholder="A15 5G"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="serial">Serial number (optional)</Label>
            <Input
              id="serial"
              value={draft.serialNumber}
              onChange={(e) => set({ serialNumber: e.target.value })}
            />
          </div>
        </div>

        <h3 className="mt-2 text-sm font-semibold">Loan information</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="price">Gadget price</Label>
            <Input
              id="price"
              type="number"
              min={0}
              step="0.01"
              value={draft.price || ""}
              onChange={(e) => set({ price: num(e.target.value) })}
              placeholder="10000"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="down">Down payment</Label>
            <Input
              id="down"
              type="number"
              min={0}
              step="0.01"
              value={draft.downPayment || ""}
              onChange={(e) => set({ downPayment: num(e.target.value) })}
              placeholder="2000"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="rate">Interest rate (%)</Label>
            <Input
              id="rate"
              type="number"
              min={0}
              step="0.01"
              value={draft.interestRate || ""}
              onChange={(e) => set({ interestRate: num(e.target.value) })}
              placeholder="10"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="fixed">Fixed interest amount (optional)</Label>
            <Input
              id="fixed"
              type="number"
              min={0}
              step="0.01"
              value={draft.interestAmount || ""}
              onChange={(e) => set({ interestAmount: num(e.target.value) })}
              placeholder="0"
            />
          </div>
          <div className="grid gap-2">
            <Label>Payment terms</Label>
            <Select value={draft.terms} onValueChange={(v) => set({ terms: v as Terms })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TERMS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="months">No. of months</Label>
            <Input
              id="months"
              type="number"
              min={1}
              step="1"
              value={draft.months || ""}
              onChange={(e) => set({ months: num(e.target.value) })}
              placeholder="6"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="start">Loan start date</Label>
            <Input
              id="start"
              type="date"
              value={draft.startDate}
              onChange={(e) => set({ startDate: e.target.value })}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="due">First due date</Label>
            <Input
              id="due"
              type="date"
              value={draft.dueDate}
              onChange={(e) => set({ dueDate: e.target.value })}
            />
          </div>
        </div>

        <div className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
          <p>
            Interest <span className="font-semibold text-foreground">{money(interest, currency)}</span>{" "}
            · Total payable{" "}
            <span className="font-semibold text-foreground">{money(total, currency)}</span> · Balance
            to finance{" "}
            <span className="font-semibold text-foreground">{money(financed, currency)}</span>
          </p>
          <p className="mt-1">
            {months} month(s) × {money(monthly, currency)} per month
            {draft.dueDate
              ? ` · first payment ${formatDate(draft.dueDate)}, last payment ${formatDate(
                  addMonths(draft.dueDate, months - 1),
                )}`
              : ""}
          </p>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? "Saving…" : initial ? "Save changes" : "Add client"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
