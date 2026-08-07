import { createFileRoute, Link } from "@tanstack/react-router";

<img
  src="/logo.png"
  alt="HL Gadgets Logo"
  className="size-16 rounded-full object-cover mx-auto mb-2"
/>
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HL Gadgets | Loan & Gadget Installment Management System" },
      {
        name: "description",
        content:
          "Web-based loan, gadget installment and payment management system: clients, monthly schedules, interest, penalties and printable receipts.",
      },
      { property: "og:title", content: "HL Gadgets | Loan & Gadget Installment System" },
      {
        property: "og:description",
        content:
          "Manage clients, installment schedules, interest, penalties and receipts in one dashboard.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-sidebar px-4 py-16 text-center font-sans text-sidebar-foreground">
      <img
  src="/logo.png"
  alt="HL Gadgets Logo"
  className="size-20 rounded-full object-cover mx-auto mb-4"
/>
      <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">
        Loan, Gadget Installment &amp; Payment Management System
      </h1>
      <p className="max-w-xl text-sm text-sidebar-foreground/80">
        Track clients, gadgets, monthly installments, interest, automatic penalties and printable
        receipts — all saved permanently in your secure database.
      </p>
      <Button asChild size="lg">
        <Link to="/auth">Admin login</Link>
      </Button>
    </main>
  );
}
