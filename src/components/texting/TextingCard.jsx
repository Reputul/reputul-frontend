// ADDED (texting setup): one dashboard card for whoever can request texting. Hiding it is remembered in this browser;
// it comes back only if the request needs a fix. Says nothing while loading or if the check fails.
import React, { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { MessageSquare, X } from "lucide-react";
import { BTN_OUTLINE, CARD } from "../dashboard/DashboardSections";
import { getTexting } from "../../api/textingApi";

const WORDS = {
  NOT_STARTED: {
    title: "Set up texting",
    text: "Texting is the easiest way for customers to see your review request. Your business needs to be approved first.",
    button: "Set up texting",
  },
  NEEDS_FIX: {
    title: "Your texting request needs a fix",
    text: "Something needs to change before your business can be approved.",
    button: "See what to fix",
  },
};

const TextingCard = ({ token, businessId }) => {
  const id = useId();
  const [texting, setTexting] = useState(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getTexting(token)
      .then((data) => !cancelled && setTexting(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  const words = WORDS[texting?.status];
  const key = `texting.card.hidden.${businessId}.${texting?.status}.${texting?.statusChangedAt || ""}`;
  if (!words || !texting.canRequest || hidden || localStorage.getItem(key)) return null;

  return (
    <section aria-labelledby={id} className={`${CARD} p-5 sm:p-6 flex items-start gap-4`}>
      <div className="w-11 h-11 rounded-lg bg-purple-50 hidden sm:flex items-center justify-center shrink-0">
        <MessageSquare className="w-5 h-5 text-[#7d2ae8]" aria-hidden="true" />
      </div>
      <div className="flex-1">
        <h2 id={id} className="text-lg font-bold text-slate-900">
          {words.title}
        </h2>
        <p className="mt-1 text-sm text-slate-700">{words.text}</p>
        <Link to="/settings/texting" className={`${BTN_OUTLINE} mt-3`}>
          {words.button}
        </Link>
      </div>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(key, "1");
          setHidden(true);
        }}
        aria-label={`Hide "${words.title}"`}
        className="h-11 w-11 -mr-2 -mt-2 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
      >
        <X size={20} aria-hidden="true" />
      </button>
    </section>
  );
};

export default TextingCard;
