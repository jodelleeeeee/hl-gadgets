import { format } from "date-fns";
import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate, money, type Client, type Payment } from "@/lib/store";

export type ReceiptData = { client: Client; payment: Payment; installmentLabel: string };

export function ReceiptDialog({
  data,
  companyName,
  currency,
  onOpenChange,
}: {
  data: ReceiptData | null;
  companyName: string;
  currency: string;
  onOpenChange: (v: boolean) => void;
}) {
  const c = data?.client;
  const p = data?.payment;
  const balance = c ? Math.max(0, c.balance) : 0;

  return (
    <Dialog open={!!data} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="print:hidden">
          <DialogTitle>Payment receipt</DialogTitle>
        </DialogHeader>

        <div
          id="receipt-print"
          className="mx-auto w-full max-w-[5.5in] border border-border bg-white p-4 text-[11px] leading-tight text-black"
        >
          <div className="border-b border-dashed border-black pb-2 text-center">
            <p className="text-sm font-extrabold uppercase tracking-wide">{companyName}</p>
            <p>Official Payment Receipt</p>
          </div>
          <div className="mt-2 flex justify-between">
            <span>
              Receipt No.: <b>{String(p?.receiptNo ?? 0).padStart(6, "0")}</b>
            </span>
            <span>Date: {p ? formatDate(p.paidOn) : ""}</span>
          </div>
          <div className="mt-2 space-y-0.5">
            <p>
              Client: <b>{c?.name}</b>
            </p>
            <p>Address: {c?.address}</p>
            <p>Contact: {c?.contact}</p>
            <p>
              Gadget: {c?.gadgetName} {c?.brand} {c?.model}
              {c?.serialNumber ? ` (SN: ${c.serialNumber})` : ""}
            </p>
          </div>
          <table className="mt-2 w-full border-t border-dashed border-black pt-1">
            <tbody>
              <tr>
                <td>Payment</td>
                <td className="text-right">{data?.installmentLabel}</td>
              </tr>
              <tr>
                <td>Amount paid</td>
                <td className="text-right font-bold">{money(p?.amount ?? 0, currency)}</td>
              </tr>
              <tr>
                <td>Penalty paid</td>
                <td className="text-right">{money(p?.penaltyPaid ?? 0, currency)}</td>
              </tr>
              <tr>
                <td>Remaining balance</td>
                <td className="text-right font-bold">{money(balance, currency)}</td>
              </tr>
            </tbody>
          </table>
          <div className="mt-3 border-t border-dashed border-black pt-2 text-center">
            <p>Thank you for your payment!</p>
            <p className="mt-3">_____________________</p>
            <p>Received by</p>
            <p className="mt-1 text-[9px]">
              Printed {format(new Date(), "MMM dd, yyyy h:mm a")}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 print:hidden">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="mr-2 size-4" />
            Print receipt
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
