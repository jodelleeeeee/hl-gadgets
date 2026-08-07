import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettings, type Settings } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings | Payment Tracker System" },
      { name: "description", content: "Configure company name, currency and demo data." },
      { property: "og:title", content: "Settings | Payment Tracker System" },
      { property: "og:description", content: "Configure company name, currency and demo data." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings, save } = useSettings();
  const [form, setForm] = useState<Settings>(settings);

  useEffect(() => setForm(settings), [settings]);

  return (
    <AppLayout title="Settings" subtitle="System preferences and data">
      <div className="max-w-2xl space-y-6">
        <section className="rounded-xl border border-border bg-card p-5 shadow-card">
          <h2 className="text-lg font-semibold">General</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="company">Company name</Label>
              <Input
                id="company"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="admin">Admin display name</Label>
              <Input
                id="admin"
                value={form.adminName}
                onChange={(e) => setForm({ ...form, adminName: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="currency">Currency symbol</Label>
              <Input
                id="currency"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between rounded-lg border border-border p-4">
            <div>
              <p className="text-sm font-medium">Highlight overdue accounts</p>
              <p className="text-xs text-muted-foreground">Flag payments past their due date.</p>
            </div>
            <Switch
              checked={form.autoOverdue}
              onCheckedChange={(v) => setForm({ ...form, autoOverdue: v })}
            />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="penalty">Penalty per day late</Label>
              <Input
                id="penalty"
                type="number"
                min={0}
                step="1"
                value={form.penaltyPerDay}
                onChange={(e) => setForm({ ...form, penaltyPerDay: Number(e.target.value) })}
              />
              <p className="text-xs text-muted-foreground">
                Example: {form.currency}
                {form.penaltyPerDay} × 5 days late = {form.currency}
                {form.penaltyPerDay * 5} penalty.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="grace">Grace period (days)</Label>
              <Input
                id="grace"
                type="number"
                min={0}
                step="1"
                value={form.penaltyGraceDays}
                onChange={(e) => setForm({ ...form, penaltyGraceDays: Number(e.target.value) })}
              />
              <p className="text-xs text-muted-foreground">
                Days after the due date before a penalty starts.
              </p>
            </div>
          </div>


          <div className="mt-5 grid gap-2 sm:w-1/2">
            <Label htmlFor="duesoon">Due soon warning (days before due date)</Label>
            <Input
              id="duesoon"
              type="number"
              min={0}
              step="1"
              value={form.dueSoonDays}
              onChange={(e) => setForm({ ...form, dueSoonDays: Number(e.target.value) })}
            />
          </div>

          <div className="mt-5 flex gap-2">
            <Button
              onClick={() => {
                save(form);
                toast.success("Settings saved");
              }}
            >
              Save changes
            </Button>
            <Button variant="outline" onClick={() => setForm(settings)}>
              Cancel
            </Button>
          </div>
        </section>

      </div>
    </AppLayout>
  );
}
