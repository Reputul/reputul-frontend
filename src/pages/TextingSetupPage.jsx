// ADDED (texting setup): the "Set up texting" guide. The wording is Rj's (PLAN-TEXTING-SETUP.md): don't reword it.
import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, Circle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBusiness } from "../context/BusinessContext";
import { getTexting } from "../api/textingApi";
import { BTN_OUTLINE, CARD } from "../components/dashboard/DashboardSections";
import CopyButton from "../components/common/CopyButton";
import RequestTexting from "../components/texting/RequestTexting";
import { samples } from "../components/texting/texting";
import { jobWord } from "../utils/industries";

const P = ({ children }) => <p className="text-base text-slate-700">{children}</p>;
const List = ({ children }) => <ul className="list-disc pl-5 space-y-2 text-base text-slate-700">{children}</ul>;

const Sample = ({ title, label, text, note }) => (
  <div>
    {title && <h3 className="text-base font-bold text-slate-900 mb-2">{title}</h3>}
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm text-slate-900 break-words">{text}</p>
      <CopyButton text={text} label={label} className="mt-3" />
    </div>
    {note && <p className="mt-2 text-sm text-slate-700">{note}</p>}
  </div>
);

const Step = ({ number, title, done, children }) => (
  <section id={`step-${number}`} aria-labelledby={`step-${number}-title`} className={`${CARD} p-5 sm:p-6 space-y-5 scroll-mt-6`}>
    <h2 id={`step-${number}-title`} className="text-lg font-bold text-slate-900 flex items-start gap-2">
      {done && <CheckCircle2 size={22} className="text-green-600 shrink-0 mt-0.5" role="img" aria-label="Done" />}
      <span>
        <span className="uppercase">Step {number}:</span> {title}
      </span>
    </h2>
    {children}
  </section>
);

const storageKey = (businessId) => `texting.step1.${businessId}`;

const TextingSetupPage = () => {
  const { token } = useAuth();
  const { selectedBusiness } = useBusiness();
  const { hash } = useLocation();
  const [texting, setTexting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saidDone, setSaidDone] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setTexting(await getTexting(token));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  const businessId = selectedBusiness?.id;
  useEffect(() => {
    setSaidDone(!!businessId && localStorage.getItem(storageKey(businessId)) === "done");
  }, [businessId]);

  // "Why do I need this?" links to #why
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.();
  }, [hash, loading]);

  const tick = (e) => {
    setSaidDone(e.target.checked);
    if (!businessId) return;
    if (e.target.checked) localStorage.setItem(storageKey(businessId), "done");
    else localStorage.removeItem(storageKey(businessId));
  };

  const status = texting?.status || "NOT_STARTED";
  const wordingAdded = !!texting?.proof || status !== "NOT_STARTED"; // a request can't be sent without the picture
  const done = [wordingAdded || saidDone, status === "APPROVED", !!texting?.anyCustomerAgreed];
  const say = samples(selectedBusiness?.name || "your business", jobWord(selectedBusiness?.industry));

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <header className="space-y-3">
          <h1 className="text-2xl font-bold text-slate-900">Set up texting</h1>
          <P>
            Texting is the easiest way for customers to see your review request. Before Reputul can text your customers, two
            things need to be in place: your business gets approved for texting, and each customer agrees to get texts from you.
            It takes about 15 minutes of your time, then usually a few business days for approval. Email review requests keep
            working the whole time.
          </P>
        </header>

        <nav aria-label="Your progress" className={`${CARD} p-5 sm:p-6`}>
          <p className="text-sm font-medium text-slate-500 mb-2">{done.filter(Boolean).length} of 3 steps done</p>
          <ol className="space-y-1">
            {["Ask your customers if you can text them", "Turn on texting for your business", "Mark which customers agreed"].map((title, i) => (
              <li key={title}>
                <a
                  href={`#step-${i + 1}`}
                  className="min-h-[44px] flex items-center gap-3 text-sm font-medium text-slate-900 hover:text-[#7d2ae8] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                >
                  {done[i] ? (
                    <CheckCircle2 size={20} className="text-green-600 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle size={20} className="text-slate-400 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {i + 1}. {title}
                    <span className="sr-only">{done[i] ? " (done)" : " (not done yet)"}</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <section aria-labelledby="before-title" className={`${CARD} p-5 sm:p-6 space-y-3`}>
          <h2 id="before-title" className="text-lg font-bold text-slate-900">
            Before you start, have these ready:
          </h2>
          <List>
            <li>Your business's legal name, exactly as it appears on your IRS letter (EIN letter)</li>
            <li>Your EIN (tax ID number)</li>
            <li>Your business address</li>
            <li>Your website address</li>
            <li>A privacy policy and a terms page on your website that mention texting (Step 2 shows what they need)</li>
          </List>
        </section>

        <Step number={1} title="Ask your customers if you can text them" done={done[0]}>
          <P>The easiest way is to add one line to paperwork you already use. Pick whichever fits how you work.</P>
          <Sample title="On your estimates, invoices or contracts:" label="the wording for paperwork" text={say.paperwork} />
          <Sample
            title="On your booking or website form (as a checkbox the customer ticks themselves):"
            label="the wording for your website form"
            text={say.website}
            note="Don't pre-check the box. The customer has to tick it."
          />
          <Sample title="In person or on the phone:" label="the wording for in person or on the phone" text={say.inPerson} />
          <P>
            Tip: take a screenshot or photo of the wording you use. You'll upload it in Step 2 and we'll share it with the
            approval team.
          </P>
          {!wordingAdded && (
            <label className="min-h-[44px] flex items-center gap-3 text-sm font-medium text-slate-900">
              <input
                type="checkbox"
                checked={saidDone}
                onChange={tick}
                className="h-5 w-5 rounded border-slate-300 text-[#7d2ae8] focus:ring-purple-500"
              />
              I've done this
            </label>
          )}
        </Step>

        <Step number={2} title="Turn on texting for your business" done={done[1]}>
          <P>
            Phone carriers require every business that sends texts to be approved first. Reputul handles this for you. You just
            fill in your business details.
          </P>
          <List>
            <li>
              Legal business name: exactly as on your IRS letter, including "LLC" or "Inc." If it doesn't match, approval is
              usually rejected.
            </li>
            <li>EIN, business address, website.</li>
            <li>
              Your privacy policy link and your terms link. Each needs a section about texting. If yours don't have one, you can
              add these paragraphs (check with your own advisor if you're unsure):
            </li>
          </List>
          <Sample title="Privacy policy:" label="the privacy policy paragraph" text={say.privacy} />
          <Sample title="Terms:" label="the terms paragraph" text={say.terms} />
          <List>
            <li>The screenshot or photo from Step 1.</li>
            <li>A contact person and phone number in case the approval team has a question.</li>
          </List>
          <P>
            What happens next: we submit it for you. You'll see "In review" here, and we'll email you when it's approved. If
            anything needs fixing, we'll tell you exactly what in plain words.
          </P>
          <P>
            You don't need your own account with any texting company. Your business gets its own texting number through Reputul.
          </P>
          <RequestTexting
            token={token}
            business={selectedBusiness}
            texting={texting}
            loading={loading}
            failed={failed}
            onReload={load}
            onProof={(proof) => setTexting((prev) => ({ ...prev, proof }))}
          />
        </Step>

        <Step number={3} title="Mark which customers agreed" done={done[2]}>
          <P>
            When you add a customer, tick "Agreed to texts" and choose how they agreed. Only tick it if they really did.
            Customers who haven't agreed still get your review request by email.
          </P>
          <Link to="/customers" className={BTN_OUTLINE}>
            Go to Customers
          </Link>
        </Step>

        <section id="why" aria-labelledby="questions-title" className={`${CARD} p-5 sm:p-6 space-y-5 scroll-mt-6`}>
          <h2 id="questions-title" className="text-lg font-bold text-slate-900">
            Common questions
          </h2>
          {[
            [
              "Why do I need all this?",
              "Phone carriers and federal law require businesses to have permission before texting customers. Doing it right keeps your texts from being blocked.",
            ],
            [
              "What if a customer replies STOP?",
              "Reputul stops texting them right away and sends future requests by email. They can reply START to get texts again.",
            ],
            ["What will my customers see?", "Texts come from your business's own number and start with your business name."],
            [
              "What if I'm not approved?",
              "We'll show you what to fix. Most fixes are small, like a name that doesn't exactly match your IRS letter.",
            ],
          ].map(([question, answer]) => (
            <div key={question}>
              <h3 className="text-base font-bold text-slate-900 mb-1">{question}</h3>
              <P>{answer}</P>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};

export default TextingSetupPage;
