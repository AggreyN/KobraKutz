// GET /api/holidays?year=2026
// Returns US public holidays and long weekends from Nager.Date.
import { getHolidays, getLongWeekends } from "../lib/holidays.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET" });

  const year = Number(req.query.year) || new Date().getFullYear();
  if (year < 2000 || year > 2100) return res.status(400).json({ error: "Invalid year" });

  try {
    const [holidays, longWeekends] = await Promise.all([
      getHolidays(year),
      getLongWeekends(year),
    ]);
    res.setHeader("Cache-Control", "s-maxage=86400");
    res.status(200).json({ year, holidays, longWeekends });
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Could not load holidays" });
  }
}
