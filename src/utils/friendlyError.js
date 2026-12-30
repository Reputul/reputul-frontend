// ADDED (popups): turn an axios error into something an owner can read.
// Uses the server's `error` or `detail` (RFC 7807) only when it reads like a sentence; never a bare code
// ("INTERNAL_ERROR"), a Java exception, a stack trace or a wall of text. Otherwise the plain fallback.

const LOOKS_TECHNICAL = [
  /^[A-Z0-9_.]+$/, // bare code
  /\bat [\w$.]+\(/, // stack frame
  /(Exception|Error):/, // "java.lang.IllegalStateException: ..." / "TypeError: ..."
  /\b(java|javax|org|com)\.[a-z]+\./, // fully-qualified class names
  /\b(SQL|JDBC|Hibernate|NullPointer|stack trace)\b/i,
  /^\s*[[{<]/, // JSON or HTML
  /Request failed with status code/, // axios's own message
];

export function isReadableMessage(text) {
  if (typeof text !== "string") return false;
  const t = text.trim();
  if (t.length < 4 || t.length > 240) return false;
  if (!/\s/.test(t)) return false; // a single token isn't a sentence
  return !LOOKS_TECHNICAL.some((re) => re.test(t));
}

/** The server's message when it's a readable sentence, else `fallback`. */
export function friendlyError(err, fallback = "That didn't go through. Try again.") {
  if (!err?.response) {
    // No response at all: offline, CORS, timeout
    if (err && (err.code === "ERR_NETWORK" || err.message === "Network Error")) {
      return "Couldn't reach Reputul. Check your connection and try again.";
    }
    return fallback;
  }
  const data = err.response.data;
  const candidates = typeof data === "string" ? [] : [data?.error, data?.detail, data?.message];
  const text = candidates.find(isReadableMessage);
  return text ? text.trim() : fallback;
}
