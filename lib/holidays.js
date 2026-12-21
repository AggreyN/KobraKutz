// Gets US public holidays from Nager.Date, caching them so we don't call the API
// on every page load: first in memory, then in the Supabase holiday_cache table.
import { supabase } from "./supabase.js";

const memoryCache = new Map();
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export async function getHolidays(year) {
  if (memoryCache.has(year)) return memoryCache.get(year);

  if (supabase) {
    const { data } = await supabase
      .from("holiday_cache")
      .select("data, fetched_at")
      .eq("year", year)
      .maybeSingle();
    if (data && Date.now() - new Date(data.fetched_at).getTime() < ONE_DAY_MS) {
      memoryCache.set(year, data.data);
      return data.data;
    }
  }

  const response = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/US`);
  if (!response.ok) throw new Error(`Nager.Date returned ${response.status}`);
  const raw = await response.json();

  // Keep nationwide holidays only, and only the fields the pages use
  const holidays = raw
    .filter((h) => h.global)
    .map((h) => ({ date: h.date, name: h.name, localName: h.localName }));

  memoryCache.set(year, holidays);
  if (supabase) {
    await supabase
      .from("holiday_cache")
      .upsert({ year, data: holidays, fetched_at: new Date().toISOString() });
  }
  return holidays;
}

export async function getLongWeekends(year) {
  const response = await fetch(`https://date.nager.at/api/v3/LongWeekend/${year}/US`);
  if (!response.ok) throw new Error(`Nager.Date returned ${response.status}`);
  const raw = await response.json();
  return raw.map((w) => ({
    startDate: w.startDate,
    endDate: w.endDate,
    dayCount: w.dayCount,
  }));
}
