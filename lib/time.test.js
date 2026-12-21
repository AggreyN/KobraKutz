// Quick checks for the slot logic: run with `npm test`.
import assert from "node:assert/strict";
import { toMinutes, toTime, findOpenSlots, dayOfWeek } from "./time.js";

assert.equal(toMinutes("09:30:00"), 570);
assert.equal(toTime(570), "09:30");
assert.equal(dayOfWeek("2026-11-26"), 4); // Thanksgiving 2026 is a Thursday

// Open 8:00-20:00, one booking 10:00-12:00, 2-hour service
const slots = findOpenSlots({
  open: 480, close: 1200, duration: 120,
  bookings: [{ start: 600, end: 720 }],
}).map(toTime);
assert.equal(slots[0], "08:00");
assert.ok(!slots.includes("09:00"), "9:00 would run into the 10:00 booking");
assert.ok(!slots.includes("11:00"), "11:00 starts during the booking");
assert.ok(slots.includes("12:00"));
assert.equal(slots.at(-1), "18:00"); // last 2-hour slot that ends by 20:00

// A 7-hour style can't fit in a 6-hour day
assert.deepEqual(findOpenSlots({ open: 600, close: 960, duration: 420, bookings: [] }), []);

console.log("All slot tests passed");
