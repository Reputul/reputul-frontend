// ADDED (texting setup): a dot plus a word, never color alone (DESIGN.md "Status").
import React from "react";
import { STATUS } from "./texting";

const StatusChip = ({ status }) => {
  const { label, dot } = STATUS[status] || STATUS.NOT_STARTED;
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-900">
      <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
};

export default StatusChip;
