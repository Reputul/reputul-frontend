import React from 'react';
import { FileCheck, Smartphone, AlertCircle, Ban } from 'lucide-react';

const TermsOfServicePage = () => {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-[#7d2ae8] selection:text-white">
      {/* CHANGED (one header): removed this page's own bar and logo; App.jsx already shows the shared Navbar here */}

      {/* Header */}
      <div className="bg-slate-900 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7d2ae8]/20 text-[#cbb0f5] text-xs font-bold uppercase tracking-wider mb-6">
            Last updated: December 31, 2026
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Terms of Service</h1>
          <p className="text-xl text-slate-300 max-w-2xl leading-relaxed">
            Please read these terms carefully before using the Reputul platform. 
            By accessing or using our service, you agree to be bound by these terms.
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 md:p-12 space-y-12">
          
          <Section icon={<FileCheck className="text-[#7d2ae8]" />} title="1. Acceptance of Terms">
            <p>
              By accessing and using Reputul ("Service"), you accept and agree to be bound by the terms and provision of this agreement. In addition, when using these particular services, you shall be subject to any posted guidelines or rules applicable to such services.
            </p>
          </Section>

          <Section icon={<Ban className="text-red-500" />} title="2. Use License & Restrictions">
            <p>Permission is granted to temporarily download one copy of the materials (information or software) on Reputul's website for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:</p>
            <ul className="list-disc pl-5 space-y-2 mt-4 text-slate-600">
              <li>Modify or copy the materials;</li>
              <li>Use the materials for any commercial purpose, or for any public display (commercial or non-commercial);</li>
              <li>Attempt to decompile or reverse engineer any software contained on Reputul's website;</li>
              <li>Remove any copyright or other proprietary notations from the materials.</li>
            </ul>
          </Section>

          {/* CHANGED (texting policy): Reputul has no texting program of its own. Keep this the same as OptInPolicy.jsx */}
          <Section icon={<Smartphone className="text-blue-500" />} title="3. Text Messages">
            <p>
              Reputul doesn't text people itself. Businesses that use Reputul text their own customers, from their own
              number, and only after the customer agrees.
            </p>

            <div className="space-y-6 mt-6">
              <div>
                <h4 className="font-bold text-slate-900 mb-2">3.1. If you get texts from a business</h4>
                <ul className="list-disc pl-5 space-y-2 text-slate-600">
                  <li>Messages are review requests and follow-ups from that business.</li>
                  <li>Message frequency varies. Message and data rates may apply.</li>
                  <li>Reply <strong>STOP</strong> to opt out or <strong>HELP</strong> for help.</li>
                  <li>Agreeing isn't a condition of any purchase.</li>
                  <li>Mobile numbers and consent aren't shared with third parties for marketing.</li>
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-2">3.2. If you're a business that sends texts with Reputul</h4>
                <p>
                  You are responsible for getting each customer's consent before you text them. Only mark a customer as
                  agreeing to texts if they really did. A customer who replies STOP can't be texted again unless they
                  text START.
                </p>
              </div>
            </div>
          </Section>

          <Section icon={<AlertCircle className="text-orange-500" />} title="4. Disclaimer">
            <p>
              The materials on Reputul's website are provided on an 'as is' basis. Reputul makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.
            </p>
          </Section>

          <div className="border-t border-slate-200 pt-8 mt-8">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Contact Us</h3>
            <p className="text-slate-600 mb-4">If you have any questions about these Terms, please contact us:</p>
            <a href="mailto:support@reputul.com" className="text-[#7d2ae8] font-bold hover:underline">
              support@reputul.com
            </a>
          </div>

        </div>
      </div>
    </div>
  );
};

const Section = ({ icon, title, children }) => (
  <section>
    <div className="flex items-center gap-3 mb-4">
      <div className="p-2 bg-slate-100 rounded-lg">{icon}</div>
      <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
    </div>
    <div className="text-slate-600 leading-relaxed pl-12">
      {children}
    </div>
  </section>
);

export default TermsOfServicePage;