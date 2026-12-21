// Time helpers. Times are stored in Supabase as "HH:MM:SS"
// in kobras local time so east coast type

// "09:30:00" -> 570
export function toMinutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// 570 -> "09:30"
export function toTime(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

// Every start time (every `step` minutes) where a service of `duration` minutes
// fits inside working hours without overlapping an existing booking.
// bookings: [{ start: minutes, end: minutes }]
export function findOpenSlots({ open, close, duration, bookings, step = 30 }) {
  const slots = [];
  for (let start = open; start + duration <= close; start += step) {
    const end = start + duration;
    const overlaps = bookings.some((b) => start < b.end && end > b.start);
    if (!overlaps) slots.push(start);
  }
  return slots;
}

// "2026-11-26" -> 4 (0 = Sunday ... 6 = Saturday) explaining dates type
export function dayOfWeek(date) {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}

export function isValidDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date));
}
