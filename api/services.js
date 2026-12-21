// GET /api/services
// Returns the services the stylist offers (name, length, price, deposit).
import { supabase, requireSupabase } from "../lib/supabase.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET" });
  if (!requireSupabase(res)) return;

  const { data, error } = await supabase
    .from("services")
    .select("id, name, duration_minutes, price, deposit")
    .eq("active", true)
    .order("duration_minutes", { ascending: false });

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not load services" });
  }
  res.status(200).json({ services: data });
}
