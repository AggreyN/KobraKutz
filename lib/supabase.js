// One shared Supabase client for every /api function.
// The service role key stays on the server (Vercel env vars nor in browser.
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
 const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase = url && key ? createClient(url, key) : null;

// Call to the datase.
export function requireSupabase(res) {
  if (!supabase) {
    res.status(500).json({
      error: "Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    });
    return false;
  }
  return true;
}
