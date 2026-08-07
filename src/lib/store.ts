import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { supabase } from "@/integrations/supabase/client";

export type Status = "Paid" | "Pending" | "Due Soon" | "Overdue";
export type Terms = "Monthly" | "Semi-Monthly" | "Weekly" | "Net 15" | "Net 30" | "Cash";

export const TERMS: Terms[] = ["Monthly", "Semi-Monthly", "Weekly", "Net 15", "Net 30", "Cash"];
export const STATUSES: Status[] = ["Paid", "Pending", "Due Soon", "Overdue"];

export type Payment = {
  id: string;
  receiptNo: number;
  amount: number;
  penaltyPaid: number;
  paidOn: string; // yyyy-mm-dd
  note: string;
};

export type ClientRecord = {
  id: string;
  createdAt: string;
  name: string;
  contact: string;
  purok: string;
  street: string;
  barangay: string;
  municipality: string;
  gadgetName: string;
  brand: string;
  model: string;
  serialNumber: string;
  price: number;
  downPayment: number;
  interestRate: number; // %
  interestAmount: number; // fixed amount (used when > 0)
  months: number;
  terms: Terms;
  startDate: string;
  dueDate: string; // first installment due date
  payments: Payment[];
};

export type ClientDraft = Omit<ClientRecord, "id" | "createdAt" | "payments">;

export type Installment = {
  index: number;
  label: string; // "First Payment"
  month: string; // "January"
  year: number;
  monthLabel: string; // "January 2027"
  dueDate: string;
  amount: number;
  paid: number;
  balance: number;
  status: Status;
  daysLate: number;
  penalty: number;
  total: number; // amount + penalty
};

export type Client = ClientRecord & {
  interest: number;
  totalAmount: number;
  financed: number;
  paid: number;
  balance: number;
  status: Status;
  daysLeft: number;
  monthly: number;
  installments: Installment[];
  penalty: number;
  nextDue: Installment | null;
  missedMonths: number;
  address: string;
};

export type Settings = {
  companyName: string;
  currency: string;
  adminName: string;
  autoOverdue: boolean;
  penaltyPerDay: number;
  penaltyGraceDays: number;
  dueSoonDays: number;
};

export const defaultSettings: Settings = {
  companyName: "HL Gadgets",
  currency: "₱",
  adminName: "Admin",
  autoOverdue: true,
  penaltyPerDay: 20,
  penaltyGraceDays: 0,
  dueSoonDays: 7,
};

/* ------------------------------------------------------------------ helpers */

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function addMonths(date: string, n: number) {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return date;
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function daysUntil(date: string) {
  const due = new Date(`${date}T00:00:00`).getTime();
  const now = new Date(`${today()}T00:00:00`).getTime();
  if (Number.isNaN(due)) return 0;
  return Math.round((due - now) / 86400000);
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function monthLabel(date: string) {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return date;
  return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

export function ordinal(n: number) {
  const names = [
    "First",
    "Second",
    "Third",
    "Fourth",
    "Fifth",
    "Sixth",
    "Seventh",
    "Eighth",
    "Ninth",
    "Tenth",
    "Eleventh",
    "Twelfth",
  ];
  return names[n - 1] ?? `${n}th`;
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function money(n: number, currency = "₱") {
  return `${currency}${n.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(d: string) {
  const date = new Date(`${d}T00:00:00`);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

export function fullAddress(c: {
  purok: string;
  street: string;
  barangay: string;
  municipality: string;
}) {
  return [
    c.purok && `Purok ${c.purok.replace(/^purok\s*/i, "")}`,
    c.street,
    c.barangay && `Brgy. ${c.barangay.replace(/^brgy\.?\s*/i, "")}`,
    c.municipality,
  ]
    .filter(Boolean)
    .join(", ");
}

/* --------------------------------------------------------------- derivation */

export function decorate(rec: ClientRecord, settings: Settings = defaultSettings): Client {
  const months = Math.max(1, Math.round(rec.months || 1));
  const interest =
    rec.interestAmount > 0 ? rec.interestAmount : round2((rec.price * rec.interestRate) / 100);
  const totalAmount = round2(rec.price + interest);
  const financed = Math.max(0, round2(totalAmount - rec.downPayment));
  const monthly = round2(financed / months);

  const totalPaid = rec.payments.reduce((t, p) => t + p.amount, 0);
  let pool = totalPaid;

  const installments: Installment[] = [];
  for (let i = 1; i <= months; i++) {
    const amount = i === months ? round2(financed - monthly * (months - 1)) : monthly;
    const paid = round2(Math.min(pool, amount));
    pool = round2(pool - paid);
    const balance = round2(Math.max(0, amount - paid));
    const dueDate = addMonths(rec.dueDate, i - 1);
    const d = new Date(`${dueDate}T00:00:00`);
    const daysLeft = daysUntil(dueDate);
    const daysLate = balance > 0 && daysLeft < 0 ? Math.abs(daysLeft) : 0;

    let status: Status = "Pending";
    if (balance <= 0) status = "Paid";
    else if (settings.autoOverdue && daysLeft < 0) status = "Overdue";
    else if (settings.autoOverdue && daysLeft <= settings.dueSoonDays) status = "Due Soon";

    const chargeableDays = Math.max(0, daysLate - Math.max(0, settings.penaltyGraceDays));
    const penalty = round2(chargeableDays * Math.max(0, settings.penaltyPerDay));

    installments.push({
      index: i,
      label: `${ordinal(i)} Payment`,
      month: MONTH_NAMES[d.getMonth()] ?? "",
      year: d.getFullYear(),
      monthLabel: monthLabel(dueDate),
      dueDate,
      amount,
      paid,
      balance,
      status,
      daysLate,
      penalty,
      total: round2(balance + penalty),
    });
  }

  const penalty = round2(installments.reduce((t, x) => t + x.penalty, 0));
  const missedMonths = installments.filter((x) => x.status === "Overdue").length;
  const nextDue = installments.find((x) => x.balance > 0) ?? null;

  const paid = round2(rec.downPayment + totalPaid);
  const balance = round2(Math.max(0, totalAmount - paid));

  let status: Status = "Pending";
  if (balance <= 0) status = "Paid";
  else if (nextDue) status = nextDue.status;

  return {
    ...rec,
    months,
    interest,
    totalAmount,
    financed,
    paid,
    balance,
    status,
    daysLeft: nextDue ? daysUntil(nextDue.dueDate) : 0,
    monthly,
    installments,
    penalty,
    nextDue,
    missedMonths,
    address: fullAddress(rec),
  };
}

export function dueLabel(c: Client) {
  if (c.status === "Paid") return "Fully paid";
  if (c.daysLeft < 0) return `${Math.abs(c.daysLeft)} day(s) overdue`;
  if (c.daysLeft === 0) return "Due today";
  return `Due in ${c.daysLeft} day(s)`;
}

/* ------------------------------------------------------------------- totals */

export function totalsForMonth(clients: Client[], monthKey: string) {
  const rows = clients.flatMap((c) =>
    c.installments.filter((x) => x.dueDate.slice(0, 7) === monthKey),
  );
  return {
    key: monthKey,
    label: monthLabel(`${monthKey}-01`),
    clients: new Set(
      clients
        .filter((c) => c.installments.some((x) => x.dueDate.slice(0, 7) === monthKey))
        .map((c) => c.id),
    ).size,
    count: rows.length,
    billed: round2(rows.reduce((t, x) => t + x.amount, 0)),
    collected: round2(rows.reduce((t, x) => t + x.paid, 0)),
    balance: round2(rows.reduce((t, x) => t + x.balance, 0)),
    penalty: round2(rows.reduce((t, x) => t + x.penalty, 0)),
    expected: round2(rows.reduce((t, x) => t + x.amount + x.penalty, 0)),
    toCollect: round2(rows.reduce((t, x) => t + x.balance + x.penalty, 0)),
  };
}

export function thisMonthTotals(clients: Client[]) {
  return totalsForMonth(clients, today().slice(0, 7));
}

export function collectionByMonth(clients: Client[], count = 6) {
  const start = `${today().slice(0, 7)}-01`;
  return Array.from({ length: count }, (_, i) =>
    totalsForMonth(clients, addMonths(start, i).slice(0, 7)),
  );
}

export function paidMonths(c: Client) {
  return c.installments.filter((x) => x.status === "Paid").map((x) => x.monthLabel);
}

/* ------------------------------------------------------------------ mapping */

type ClientRow = {
  id: string;
  created_at: string;
  name: string;
  contact: string;
  purok: string;
  street: string;
  barangay: string;
  municipality: string;
  gadget_name: string;
  brand: string;
  model: string;
  serial_number: string;
  price: number;
  down_payment: number;
  interest_rate: number;
  interest_amount: number;
  months: number;
  terms: string;
  start_date: string;
  due_date: string;
};

type PaymentRow = {
  id: string;
  client_id: string;
  receipt_no: number;
  amount: number;
  penalty_paid: number;
  paid_on: string;
  note: string;
};

function toRecord(row: ClientRow, payments: PaymentRow[]): ClientRecord {
  return {
    id: row.id,
    createdAt: row.created_at,
    name: row.name,
    contact: row.contact,
    purok: row.purok,
    street: row.street,
    barangay: row.barangay,
    municipality: row.municipality,
    gadgetName: row.gadget_name,
    brand: row.brand,
    model: row.model,
    serialNumber: row.serial_number,
    price: Number(row.price),
    downPayment: Number(row.down_payment),
    interestRate: Number(row.interest_rate),
    interestAmount: Number(row.interest_amount),
    months: row.months,
    terms: row.terms as Terms,
    startDate: row.start_date,
    dueDate: row.due_date,
    payments: payments
      .filter((p) => p.client_id === row.id)
      .map((p) => ({
        id: p.id,
        receiptNo: Number(p.receipt_no),
        amount: Number(p.amount),
        penaltyPaid: Number(p.penalty_paid),
        paidOn: p.paid_on,
        note: p.note,
      }))
      .sort((a, b) => a.paidOn.localeCompare(b.paidOn)),
  };
}

function toRow(d: ClientDraft) {
  return {
    name: d.name,
    contact: d.contact,
    purok: d.purok,
    street: d.street,
    barangay: d.barangay,
    municipality: d.municipality,
    gadget_name: d.gadgetName,
    brand: d.brand,
    model: d.model,
    serial_number: d.serialNumber,
    price: d.price,
    down_payment: d.downPayment,
    interest_rate: d.interestRate,
    interest_amount: d.interestAmount,
    months: d.months,
    terms: d.terms,
    start_date: d.startDate,
    due_date: d.dueDate,
  };
}

async function currentUserId() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("You must be signed in.");
  return data.user.id;
}

/* -------------------------------------------------------------------- hooks */

export function useSettings() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["settings"],
    queryFn: async (): Promise<Settings> => {
      const { data: row, error } = await supabase
        .from("app_settings")
        .select("*")
        .maybeSingle();
      if (error) throw error;
      if (!row) return defaultSettings;
      return {
        companyName: row.company_name,
        currency: row.currency,
        adminName: row.admin_name,
        autoOverdue: row.auto_overdue,
        penaltyPerDay: Number(row.penalty_per_day),
        penaltyGraceDays: row.penalty_grace_days,
        dueSoonDays: row.due_soon_days,
      };
    },
  });

  const mutation = useMutation({
    mutationFn: async (s: Settings) => {
      const user_id = await currentUserId();
      const { error } = await supabase.from("app_settings").upsert({
        user_id,
        company_name: s.companyName,
        currency: s.currency,
        admin_name: s.adminName,
        auto_overdue: s.autoOverdue,
        penalty_per_day: s.penaltyPerDay,
        penalty_grace_days: s.penaltyGraceDays,
        due_soon_days: s.dueSoonDays,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
      qc.invalidateQueries({ queryKey: ["clients"] });
    },
  });

  const save = useCallback((s: Settings) => mutation.mutateAsync(s), [mutation]);

  return { settings: data ?? defaultSettings, save, saving: mutation.isPending };
}

export function useClients() {
  const qc = useQueryClient();
  const { settings } = useSettings();

  const { data, isLoading } = useQuery({
    queryKey: ["clients"],
    queryFn: async (): Promise<ClientRecord[]> => {
      const [clientsRes, paymentsRes] = await Promise.all([
        supabase.from("clients").select("*").order("created_at", { ascending: false }),
        supabase.from("payments").select("*"),
      ]);
      if (clientsRes.error) throw clientsRes.error;
      if (paymentsRes.error) throw paymentsRes.error;
      const payments = (paymentsRes.data ?? []) as PaymentRow[];
      return ((clientsRes.data ?? []) as ClientRow[]).map((r) => toRecord(r, payments));
    },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["clients"] });

  const add = useCallback(async (draft: ClientDraft) => {
    const user_id = await currentUserId();
    const { error } = await supabase.from("clients").insert({ ...toRow(draft), user_id });
    if (error) throw error;
    await invalidate();
  }, []);

  const update = useCallback(async (id: string, draft: ClientDraft) => {
    const { error } = await supabase.from("clients").update(toRow(draft)).eq("id", id);
    if (error) throw error;
    await invalidate();
  }, []);

  const remove = useCallback(async (id: string) => {
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (error) throw error;
    await invalidate();
  }, []);

  const addPayment = useCallback(
    async (clientId: string, amount: number, penaltyPaid = 0, paidOn = today(), note = "") => {
      const user_id = await currentUserId();
      const { data: row, error } = await supabase
        .from("payments")
        .insert({
          user_id,
          client_id: clientId,
          amount,
          penalty_paid: penaltyPaid,
          paid_on: paidOn,
          note,
        })
        .select("*")
        .single();
      if (error) throw error;
      await invalidate();
      return row as PaymentRow;
    },
    [],
  );

  const deletePayment = useCallback(async (id: string) => {
    const { error } = await supabase.from("payments").delete().eq("id", id);
    if (error) throw error;
    await invalidate();
  }, []);

  const clients = (data ?? []).map((r) => decorate(r, settings));

  return { clients, ready: !isLoading, add, update, remove, addPayment, deletePayment };
}
