import { expect, test } from "vitest";
import { EXTRA_WRITES, MAX_MESSAGES, MAX_WRITES, ROOMS_PER_DAY } from "./limits";

// Cloudflare's free plan, per day (developers.cloudflare.com/durable-objects/platform/pricing).
const FREE_REQUESTS = 100_000;
const FREE_ROWS_WRITTEN = 100_000;
/** Incoming WebSocket messages are billed twenty to a request. */
const MESSAGES_PER_REQUEST = 20;

test("a day of rooms at their caps leaves room to spare in the free plan", () => {
  // The other half is for connecting, which the rate limits hold back.
  const requests = (ROOMS_PER_DAY * MAX_MESSAGES) / MESSAGES_PER_REQUEST;
  expect(requests).toBeLessThanOrEqual(FREE_REQUESTS / 2);

  // Each room also writes one row in the day's count.
  const rows = ROOMS_PER_DAY * (MAX_WRITES + EXTRA_WRITES + 1);
  expect(rows).toBeLessThanOrEqual(FREE_ROWS_WRITTEN * 0.8);
});
