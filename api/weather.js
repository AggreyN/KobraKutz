// Returns a 14-day forecast (rain chance + high temp) from Open-Meteo.
// Defaults to College Park, MD (where i cut hair!!"")
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET" });

  const lat = Number(req.query.lat ?? 38.99);
  const lon = Number(req.query.lon ?? -76.94);
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return res.status(400).json({ error: "lat and lon must be numbers" });
  }

 // the api url used to get weather info
 
  const url =
    "https://api.open-meteo.com/v1/forecast" +
    `?latitude=${lat}&longitude=${lon}` +
    "&daily=precipitation_probability_max,temperature_2m_max" +
    "&temperature_unit=fahrenheit&timezone=America/New_York&forecast_days=14";

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Open-Meteo returned ${response.status}`);
    const data = await response.json();

    // Turn the parallel arrays into one object per day
    const days = data.daily.time.map((date, i) => ({
      date,
      rainChance: data.daily.precipitation_probability_max[i],
      highF: Math.round(data.daily.temperature_2m_max[i]),
    }));

    res.setHeader("Cache-Control", "s-maxage=3600");
    res.status(200).json({ days });
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Could not load weather" });
  }
}
