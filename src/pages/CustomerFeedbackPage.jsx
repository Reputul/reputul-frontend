// CHANGED (old feedback links): /feedback/:customerId, from review emails sent before links had their own token.
// The customer's number in the address can be guessed, so this page looks nothing up and names nobody.
import React from "react";
import { CARD } from "../components/dashboard/DashboardSections";

export default function CustomerFeedbackPage() {
  return (
    <main className="min-h-screen bg-canvas text-ink px-4 py-10 lg:py-16">
      <section className={`${CARD} max-w-[560px] mx-auto p-6 space-y-3`} aria-labelledby="old-link-heading">
        <h1 id="old-link-heading" className="text-[24px] font-extrabold">
          This link has expired
        </h1>
        <p className="text-[15px] text-text-2">
          Thanks for wanting to share how it went. To leave feedback, use the link in a newer message from the business,
          or contact them directly.
        </p>
      </section>
    </main>
  );
}
