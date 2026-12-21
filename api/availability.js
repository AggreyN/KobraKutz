// GET /api/availability
//   -> the stylist's weekly working hours
// GET /api/availability?service=1&date=2026-11-24
//   -> open start times that fit that service's length on that date
import { supabase, requireSupabase } from "../lib/supabase.js";
import { toMinutes, toTime, findOpenSlots, dayOfWeek, isValidDate } from "../lib/time.js";
import { getHolidays } from "../lib/holidays.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET" });
  if (!requireSupabase(res)) return;

  const { service, date } = req.query;

  // No service/date: return working hours (the dashboard uses this)
  if (!service && !date) {
    const { data, error } = await supabase
      .from("availability")
      .select("day_of_week, start_time, end_time")
      .order("day_of_week");
    if (error) return res.status(500).json({ error: "Could not load working hours" });
    return res.status(200).json({ hours: data });
  }

  if (!service || !isValidDate(date || "")) {
    return res.status(400).json({ error: "Send both service and date (YYYY-MM-DD)" });
  }

  try {
    const result = await getOpenSlots(Number(service), date);
    res.status(200).json(result);
  } catch (error) {
    console.error(error);
    res.status(error.status || 500).json({ error: error.message });
  }
}

// Shared with /api/bookings so a booking is re-checked before it's saved
export async function getOpenSlots(serviceId, date) {
  const { data: svc } = await supabase
    .from("services")
    .select("duration_minutes")
    .eq("id", serviceId)
    .maybeSingle();
  if (!svc) throw Object.assign(new Error("Service not found"), { status: 404 });

  // Closed on public holidays
  const holidays = await getHolidays(Number(date.slice(0, 4))).catch(() => []);
  const holiday = holidays.find((h) => h.date === date) || null;
  if (holiday) return { date, holiday, closed: true, slots: [] };

  const { data: hours } = await supabase
    .from("availability")
    .select("start_time, end_time")
    .eq("day_of_week", dayOfWeek(date))
    .maybeSingle();
  if (!hours) return { date, holiday: null, closed: true, slots: [] };

  const { data: booked, error } = await supabase
    .from("bookings")
    .select("start_time, end_time")
    .eq("booking_date", date)
    .neq("status", "cancelled");
  if (error) throw new Error("Could not load bookings");

  const slots = findOpenSlots({
    open: toMinutes(hours.start_time),
    close: toMinutes(hours.end_time),
    duration: svc.duration_minutes,
    bookings: booked.map((b) => ({ start: toMinutes(b.start_time), end: toMinutes(b.end_time) })),
  });

  return { date, holiday: null, closed: false, duration: svc.duration_minutes, slots: slots.map(toTime) };
}
