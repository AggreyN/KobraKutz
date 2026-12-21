// GET  /api/bookings?from=2026-11-01  -> bookings on or after that date
// POST /api/bookings                  -> create a booking
//   body: { client_name, client_phone, service_id, date, start_time }
import { supabase, requireSupabase } from "../lib/supabase.js";
import { toMinutes, toTime, isValidDate } from "../lib/time.js";
import { getOpenSlots } from "./availability.js";

export default async function handler(req, res) {
  if (!requireSupabase(res)) return;
  if (req.method === "GET") return listBookings(req, res);
  if (req.method === "POST") return createBooking(req, res);
  res.status(405).json({ error: "Use GET or POST" });
}

async function listBookings(req, res) {
  const from = req.query.from;
  let query = supabase
    .from("bookings")
    .select("id, client_name, booking_date, start_time, end_time, deposit_status, status, services(name, price, deposit)")
    .neq("status", "cancelled")
    .order("booking_date")
    .order("start_time");
  if (from && isValidDate(from)) query = query.gte("booking_date", from);

  const { data, error } = await query;
  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not load bookings" });
  }
  res.status(200).json({ bookings: data });
}

async function createBooking(req, res) {
  const { client_name, client_phone, service_id, date, start_time } = req.body || {};

  if (!client_name?.trim() || !service_id || !isValidDate(date || "") || !/^\d{2}:\d{2}$/.test(start_time || "")) {
    return res.status(400).json({ error: "Name, service, date, and start time are required" });
  }

  try {
    // Re-check the slot so two clients can't grab the same time
    const { slots, duration } = await getOpenSlots(Number(service_id), date);
    if (!slots.includes(start_time)) {
      return res.status(409).json({ error: "That time was just taken. Please pick another slot." });
    }
    // Saves the booking 
    const { data, error } = await supabase
      .from("bookings")
      .insert({
        client_name: client_name.trim(),
        client_phone: client_phone?.trim() || null,
        service_id: Number(service_id),
        booking_date: date,
        start_time,
        end_time: toTime(toMinutes(start_time) + duration),
      })
      .select()
      .single();
    if (error) throw error;

    res.status(201).json({ booking: data });
  } catch (error) {
    console.error(error);
    res.status(error.status || 500).json({ error: error.message || "Could not create booking" });
  }
}
