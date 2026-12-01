export const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
export const RATE_LIMIT_MAX = 50;

export default {
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: RATE_LIMIT_MAX,
  // JSON body to match the rest of the API (the default is plain text)
  message: { error: "Too many requests, please try again later." },
};
