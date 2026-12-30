// ADDED (text consent): whether a business can text its customers yet. null while checking. If we can't find out, the
// answer is false: email always works, and a text must never fail.
import { useEffect, useState } from "react";
import { previewAsk } from "../api/askApi";

export default function useTextingOn(token, businessId) {
  const [answer, setAnswer] = useState({ businessId: null, on: null });
  useEffect(() => {
    if (!token || !businessId) return undefined;
    let cancelled = false;
    const done = (on) => !cancelled && setAnswer({ businessId, on });
    previewAsk(token, businessId)
      .then((data) => done(data?.textingOn === true))
      .catch(() => done(false));
    return () => {
      cancelled = true;
    };
  }, [token, businessId]);
  return answer.businessId === businessId ? answer.on : null;
}
