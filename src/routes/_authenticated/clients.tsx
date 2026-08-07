import { createFileRoute } from "@tanstack/react-router";

import { AppLayout } from "@/components/AppLayout";
import { ClientTable } from "@/components/ClientTable";

export const Route = createFileRoute("/_authenticated/clients")({
  head: () => ({
    meta: [
      { title: "Clients | Payment Tracker System" },
      { name: "description", content: "Add, edit and manage every registered client account." },
      { property: "og:title", content: "Clients | Payment Tracker System" },
      { property: "og:description", content: "Add, edit and manage registered client accounts." },
    ],
  }),
  component: Clients,
});

function Clients() {
  return (
    <AppLayout title="Clients" subtitle="Manage registered client accounts">
      <ClientTable title="All Clients" />
    </AppLayout>
  );
}
