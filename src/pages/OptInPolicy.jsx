import React from 'react';

// CHANGED (texting policy): Reputul has no number of its own. Wording approved by Rj on December 31, 2026; section 3 of
// TermsOfServicePage says the same about texts, so change both together.
const LINK = 'text-[#7d2ae8] font-medium hover:underline';

const OptInPolicy = () => (
  <div className="min-h-screen bg-slate-50">
    {/* CHANGED (one header): App.jsx already shows the shared Navbar here */}
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-10 text-slate-700 leading-relaxed">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Communication policy</h1>
          <p className="text-slate-500">Last updated: December 31, 2026</p>
        </div>

        <section aria-labelledby="policy-texts">
          <h2 id="policy-texts" className="text-xl font-bold text-slate-900 mb-3">Text messages</h2>
          <p className="mb-4">
            Reputul doesn't text people itself. Businesses that use Reputul text their own customers, from their own
            number, and only after the customer agrees.
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>What you'll get:</strong> review requests and follow-ups from that business.</li>
            <li><strong>How often:</strong> message frequency varies.</li>
            <li><strong>Cost:</strong> message and data rates may apply.</li>
            <li><strong>To stop or get help:</strong> reply STOP to opt out or HELP for help.</li>
            <li><strong>Your choice:</strong> agreeing isn't a condition of any purchase.</li>
            <li>
              <strong>Your number:</strong> mobile numbers and consent aren't shared with third parties for marketing.
            </li>
          </ul>
        </section>

        <section aria-labelledby="policy-emails">
          <h2 id="policy-emails" className="text-xl font-bold text-slate-900 mb-3">Emails from Reputul</h2>
          <p className="mb-4">
            If you have an account, we email you about it, such as password resets, new-review alerts and a daily
            summary of new reviews. How often depends on your reviews and settings. You can change alerts in Profile,
            Notifications.
          </p>
          <p>
            If you joined our early access list, we may email you product news. To stop, use the unsubscribe link or
            email <a href="mailto:support@reputul.com" className={LINK}>support@reputul.com</a>.
          </p>
        </section>

        <section aria-labelledby="policy-questions">
          <h2 id="policy-questions" className="text-xl font-bold text-slate-900 mb-3">Questions?</h2>
          <p>
            Email <a href="mailto:support@reputul.com" className={LINK}>support@reputul.com</a>. For how we handle your
            data, read our <a href="/privacy" className={LINK}>Privacy Policy</a>.
          </p>
          {/* CHANGED (truthful marketing): real address; Twilio checks it, so keep it the same as the homepage footer */}
          <p className="mt-2 text-slate-500">Reputul, LLC · Denver, CO</p>
        </section>
      </div>
    </main>

    <footer className="max-w-3xl mx-auto px-4 sm:px-6 pb-12 text-center text-sm text-slate-500">
      &copy; 2026 Reputul, LLC. All rights reserved.{' '}
      <a href="/privacy" className={LINK}>Privacy Policy</a> · <a href="/terms" className={LINK}>Terms of Service</a>
    </footer>
  </div>
);

export default OptInPolicy;
