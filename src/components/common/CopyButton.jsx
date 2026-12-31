// ADDED (texting setup): copies text and says so, on screen and to screen readers.
import React, { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

const CopyButton = ({ text, label, className = "" }) => {
  const [state, setState] = useState("idle"); // idle | copied | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 4000);
  };

  const Icon = state === "copied" ? Check : Copy;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="min-h-[44px] px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-sm inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
      >
        <Icon size={16} className={state === "copied" ? "text-green-600" : ""} aria-hidden="true" />
        {state === "copied" ? "Copied" : "Copy"}
      </button>
      <span role="status" className={state === "failed" ? "text-sm text-slate-700" : "sr-only"}>
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy. Select the text and copy it." : ""}
      </span>
    </span>
  );
};

export default CopyButton;
