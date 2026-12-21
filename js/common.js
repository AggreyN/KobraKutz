// Helpers shared by every page.

// Calls one of our /api endpoints and returns the JSON, or throws the API's error message
async function fetchJSON(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

// Today's date as "YYYY-MM-DD" in the business's time zone
function todayString() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}

// "2026-11-24" + 3 days -> "2026-11-27"
function addDays(date, days) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// "2026-11-24" -> "Tue, Nov 24"
function formatDate(date) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
  });
}

// "13:30" or "13:30:00" -> "1:30 PM"
function formatTime(time) {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

// 420 -> "7 hr", 45 -> "45 min", 90 -> "1 hr 30 min"
function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

function formatMoney(amount) {
  return `$${Number(amount).toFixed(0)}`;
}

// "08:00:00" -> 8.0 hours
function timeToHours(time) {
  const [h, m] = time.split(":").map(Number);
  return h + m / 60;
}

// Shows a message inside a container in place of its content
function showMessage(container, text) {
  container.innerHTML = "";
  const p = document.createElement("p");
  p.className = "muted";
  p.textContent = text;
  container.appendChild(p);
}
