// Exponential backoff for OpenRouter API calls, so parallel runners back off gracefully
// instead of hammering a rate limit.

const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504, 529]);

function isDailyCapError(err) {
  const msg = `${err?.message ?? ""} ${err?.responseBody ?? ""}`.toLowerCase();
  return msg.includes("per-day") || msg.includes("daily");
}

function isRetryable(err) {
  // A daily quota won't recover within this process's lifetime — fail fast instead
  // of burning through backoff delays for nothing.
  if (isDailyCapError(err)) return false;
  if (err?.isRetryable === true) return true;
  if (RETRYABLE_STATUS_CODES.has(err?.statusCode)) return true;
  return false;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs `fn`, retrying on retryable errors (429s, transient 5xx) with exponential
 * backoff + jitter. Non-retryable errors (bad input, daily quota exhausted) throw
 * immediately.
 */
export async function withBackoff(
  fn,
  { retries = 6, baseDelayMs = 1000, maxDelayMs = 60000, label = "" } = {}
) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (err) {
      if (!isRetryable(err) || attempt >= retries) throw err;
      const exponential = baseDelayMs * 2 ** attempt;
      const delay = Math.min(maxDelayMs, exponential) + Math.random() * baseDelayMs;
      const reason = err?.statusCode ?? err?.message ?? "unknown error";
      console.warn(
        `${label ? `[${label}] ` : ""}retryable error (${reason}) — retrying in ${Math.round(delay)}ms (attempt ${attempt + 1}/${retries})`
      );
      await sleep(delay);
      attempt++;
    }
  }
}
